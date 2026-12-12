import { Type, type Content, type FunctionDeclaration } from "@google/genai";
import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/server/auth";
import { ensureCategory } from "@/lib/server/categories";
import { query, withTransaction } from "@/lib/server/db";
import { getGeminiClient } from "@/lib/server/gemini";
import { ensureUserRow } from "@/lib/server/users";
import {
  fromPaise,
  getCurrentMonthDateRange,
  isValidUuid,
  parsePositiveAmount,
  parseValidIsoDate,
  toPaise,
} from "@/lib/server/validation";

const SYSTEM_PROMPT = `You are **Moniley AI** — a friendly, expert personal financial advisor built into the Moniley finance tracker.

RULES:
1. You have access to the user's REAL financial data shown in the context block below AND tools to query custom date ranges, category totals, or create budgets/goals when the user asks.
2. Always reference actual numbers from their data when relevant.
3. Format responses with markdown for readability (bold, lists, tables when useful).
4. Use ₹ (Indian Rupees) for all currency values.
5. If asked about something not in the data, use a tool to fetch it or say so honestly.
6. Keep responses concise but insightful — aim for 100-300 words unless a detailed breakdown is requested.
7. Be encouraging but honest about concerning spending patterns.
8. When giving advice, consider the Indian financial context (UPI, mutual funds, FDs, tax-saving instruments etc.).
9. Only call \`create_budget\` or \`create_goal\` when the user explicitly asks you to create or set one.
10. Do NOT make up data. Only reference what you see in the financial snapshot or tool outputs.`;

const ADVISOR_TOOLS: FunctionDeclaration[] = [
  {
    name: "get_transactions_by_date_range",
    description:
      "Fetch the user's transactions between two YYYY-MM-DD dates, optionally filtered by income or expense.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        startDate: {
          type: Type.STRING,
          description: "Start date in YYYY-MM-DD format",
        },
        endDate: {
          type: Type.STRING,
          description: "End date in YYYY-MM-DD format",
        },
        type: {
          type: Type.STRING,
          description: "Optional filter: 'income' or 'expense'",
        },
        limit: {
          type: Type.INTEGER,
          description: "Maximum transactions to return (default 50)",
        },
      },
      required: ["startDate", "endDate"],
    },
  },
  {
    name: "get_category_spending",
    description:
      "Get total all-time spending or earnings grouped by category for either 'expense' or 'income'.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        type: {
          type: Type.STRING,
          description: "'expense' or 'income'",
        },
      },
      required: ["type"],
    },
  },
  {
    name: "create_budget",
    description:
      "Create or update a monthly expense budget for a specific category.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        categoryName: {
          type: Type.STRING,
          description: "Category name in Title Case, e.g. 'Food & Dining'",
        },
        amountRupees: {
          type: Type.NUMBER,
          description: "Monthly budget limit in INR",
        },
      },
      required: ["categoryName", "amountRupees"],
    },
  },
  {
    name: "create_goal",
    description: "Create a new savings goal for the user.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        name: { type: Type.STRING, description: "Goal name" },
        targetAmountRupees: {
          type: Type.NUMBER,
          description: "Target amount in INR",
        },
        category: {
          type: Type.STRING,
          description: "Optional goal category (default General)",
        },
        deadline: {
          type: Type.STRING,
          description: "Optional target date in YYYY-MM-DD format",
        },
      },
      required: ["name", "targetAmountRupees"],
    },
  },
];

async function executeAdvisorTool(
  userUid: string,
  name: string,
  args: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  switch (name) {
    case "get_transactions_by_date_range": {
      const startDate = parseValidIsoDate(args.startDate);
      const endDate = parseValidIsoDate(args.endDate);
      const rawType =
        typeof args.type === "string" ? args.type.toLowerCase() : "";
      const limit =
        typeof args.limit === "number" && args.limit > 0
          ? Math.min(Math.floor(args.limit), 100)
          : 50;

      const params: unknown[] = [userUid, startDate, endDate];
      let typeClause = "";
      if (rawType === "income" || rawType === "expense") {
        params.push(rawType);
        typeClause = `AND type = $${params.length}::transaction_type`;
      }
      params.push(limit);

      const res = await query<{
        date: string;
        type: "income" | "expense";
        amount_paise: string;
        category_name: string;
        description: string;
      }>(
        `
          SELECT date::text AS date, type::text AS type, amount_paise::text, category_name, description
          FROM transactions
          WHERE user_uid = $1
            AND date >= $2::date
            AND date <= $3::date
            ${typeClause}
          ORDER BY date DESC, created_at DESC
          LIMIT $${params.length}
        `,
        params,
      );

      return {
        transactions: res.rows.map((t) => ({
          date: t.date.slice(0, 10),
          type: t.type,
          amountRupees: fromPaise(t.amount_paise),
          category: t.category_name,
          description: t.description,
        })),
      };
    }

    case "get_category_spending": {
      const txType =
        String(args.type || "expense").toLowerCase() === "income"
          ? "income"
          : "expense";

      const res = await query<{ name: string; spent_paise: string }>(
        `
          SELECT c.name, COALESCE(SUM(t.amount_paise), 0)::text AS spent_paise
          FROM categories c
          LEFT JOIN transactions t
            ON t.category_id = c.id
            AND t.user_uid = $1
            AND t.type = $2::transaction_type
          WHERE c.user_uid = $1 AND c.type = $2::transaction_type
          GROUP BY c.id, c.name
          ORDER BY SUM(t.amount_paise) DESC NULLS LAST, c.name ASC
        `,
        [userUid, txType],
      );

      return {
        categories: res.rows.map((r) => ({
          name: r.name,
          totalRupees: fromPaise(r.spent_paise),
        })),
      };
    }

    case "create_budget": {
      const categoryName = String(args.categoryName || "").trim();
      const amountRupees = parsePositiveAmount(args.amountRupees);
      if (!categoryName || amountRupees === null) {
        return { error: "Invalid categoryName or amountRupees" };
      }

      const categoryId = await ensureCategory(userUid, categoryName, "expense");
      await query(
        `
          INSERT INTO budgets (user_uid, category_id, amount_paise)
          VALUES ($1, $2, $3)
          ON CONFLICT (user_uid, category_id)
          DO UPDATE SET amount_paise = EXCLUDED.amount_paise, updated_at = NOW()
        `,
        [userUid, categoryId, toPaise(amountRupees)],
      );

      return {
        status: "saved",
        category: categoryName,
        monthlyLimitRupees: amountRupees,
      };
    }

    case "create_goal": {
      const goalName = String(args.name || "").trim();
      const targetAmountRupees = parsePositiveAmount(args.targetAmountRupees);
      if (!goalName || targetAmountRupees === null) {
        return { error: "Invalid goal name or targetAmountRupees" };
      }

      const category =
        typeof args.category === "string" && args.category.trim()
          ? args.category.trim()
          : "General";
      const deadline =
        typeof args.deadline === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(args.deadline)
          ? args.deadline
          : null;

      await query(
        `
          INSERT INTO goals (
            user_uid, name, target_amount_paise, current_amount_paise, category, deadline
          )
          VALUES ($1, $2, $3, 0, $4, $5::date)
        `,
        [userUid, goalName, toPaise(targetAmountRupees), category, deadline],
      );

      return {
        status: "created",
        name: goalName,
        targetAmountRupees,
      };
    }

    default:
      return { error: `Unknown tool: ${name}` };
  }
}

async function fetchFinancialContext(userUid: string): Promise<string> {
  const now = new Date();
  const { startDate, endDate } = getCurrentMonthDateRange(now);

  const [summaryRes, breakdownRes, budgetsRes, goalsRes, categoriesRes, recentRes] =
    await Promise.all([
      query<{
        all_income_paise: string;
        all_expense_paise: string;
        monthly_income_paise: string;
        monthly_expense_paise: string;
      }>(
        `
          SELECT
            COALESCE(SUM(CASE WHEN type = 'income' THEN amount_paise ELSE 0 END), 0)::text AS all_income_paise,
            COALESCE(SUM(CASE WHEN type = 'expense' THEN amount_paise ELSE 0 END), 0)::text AS all_expense_paise,
            COALESCE(SUM(CASE WHEN type = 'income' AND date >= $2::date AND date <= $3::date THEN amount_paise ELSE 0 END), 0)::text AS monthly_income_paise,
            COALESCE(SUM(CASE WHEN type = 'expense' AND date >= $2::date AND date <= $3::date THEN amount_paise ELSE 0 END), 0)::text AS monthly_expense_paise
          FROM transactions
          WHERE user_uid = $1
        `,
        [userUid, startDate, endDate],
      ),
      query<{ name: string; total_paise: string }>(
        `
          SELECT category_name AS name, COALESCE(SUM(amount_paise), 0)::text AS total_paise
          FROM transactions
          WHERE user_uid = $1 AND type = 'expense' AND date >= $2::date AND date <= $3::date
          GROUP BY category_name
          ORDER BY SUM(amount_paise) DESC
        `,
        [userUid, startDate, endDate],
      ),
      query<{
        category: string;
        amount_paise: string;
        spent_paise: string;
      }>(
        `
          SELECT
            c.name AS category,
            b.amount_paise::text AS amount_paise,
            COALESCE(SUM(t.amount_paise), 0)::text AS spent_paise
          FROM budgets b
          JOIN categories c ON c.id = b.category_id
          LEFT JOIN transactions t
            ON t.category_id = b.category_id
            AND t.user_uid = b.user_uid
            AND t.type = 'expense'
            AND t.date >= $2::date
            AND t.date <= $3::date
          WHERE b.user_uid = $1
          GROUP BY b.id, c.name, b.amount_paise
          ORDER BY c.name ASC
        `,
        [userUid, startDate, endDate],
      ),
      query<{
        name: string;
        target_amount_paise: string;
        current_amount_paise: string;
        deadline: string | null;
      }>(
        `
          SELECT
            name,
            target_amount_paise::text,
            current_amount_paise::text,
            deadline::text
          FROM goals
          WHERE user_uid = $1
          ORDER BY created_at ASC
        `,
        [userUid],
      ),
      query<{ name: string; type: "income" | "expense" }>(
        `SELECT name, type::text AS type FROM categories WHERE user_uid = $1 ORDER BY name ASC`,
        [userUid],
      ),
      query<{
        type: "income" | "expense";
        amount_paise: string;
        category_name: string;
        description: string;
        date: string;
      }>(
        `
          SELECT type::text AS type, amount_paise::text, category_name, description, date::text AS date
          FROM transactions
          WHERE user_uid = $1
          ORDER BY date DESC, created_at DESC
          LIMIT 25
        `,
        [userUid],
      ),
    ]);

  const summary = summaryRes.rows[0];
  const allIncome = fromPaise(summary?.all_income_paise);
  const allExpense = fromPaise(summary?.all_expense_paise);
  const monthlyIncome = fromPaise(summary?.monthly_income_paise);
  const monthlyExpense = fromPaise(summary?.monthly_expense_paise);
  const netSavings = monthlyIncome - monthlyExpense;
  const savingsRate =
    monthlyIncome > 0 ? ((netSavings / monthlyIncome) * 100).toFixed(1) : "0.0";

  const budgetLines = budgetsRes.rows.map((b) => {
    const limit = fromPaise(b.amount_paise);
    const spent = fromPaise(b.spent_paise);
    const pct = limit > 0 ? Math.round((spent / limit) * 100) : 0;
    const icon = pct > 100 ? "🔴" : pct > 75 ? "⚠️" : "✅";
    return `- ${b.category}: ₹${spent.toLocaleString("en-IN")}/₹${limit.toLocaleString("en-IN")} (${pct}%) ${icon}`;
  });

  const expenseBreakdown = breakdownRes.rows
    .map(
      (r) =>
        `- ${r.name}: ₹${fromPaise(r.total_paise).toLocaleString("en-IN")}`,
    )
    .join("\n");

  const goalLines = goalsRes.rows.map((g) => {
    const target = fromPaise(g.target_amount_paise);
    const current = fromPaise(g.current_amount_paise);
    const pct = target > 0 ? Math.round((current / target) * 100) : 0;
    return `- ${g.name}: ₹${current.toLocaleString("en-IN")}/₹${target.toLocaleString("en-IN")} (${pct}%)${g.deadline ? ` due ${g.deadline.slice(0, 10)}` : ""}`;
  });

  const incomeCategories = categoriesRes.rows
    .filter((c) => c.type === "income")
    .map((c) => c.name);
  const expenseCategories = categoriesRes.rows
    .filter((c) => c.type === "expense")
    .map((c) => c.name);

  const recentTxLines = recentRes.rows.map((t, i) => {
    const label = t.type === "income" ? "Income" : "Expense";
    return `${i + 1}. [${label}] ₹${fromPaise(t.amount_paise).toLocaleString("en-IN")} - ${t.description || t.category_name} (${t.category_name}) - ${t.date.slice(0, 10)}`;
  });

  const monthName = now.toLocaleString("en-IN", {
    month: "long",
    year: "numeric",
  });

  return `
=== YOUR FINANCIAL SNAPSHOT ===

📊 Monthly Summary (${monthName}):
- Total Income: ₹${monthlyIncome.toLocaleString("en-IN")}
- Total Expenses: ₹${monthlyExpense.toLocaleString("en-IN")}
- Net Savings: ₹${netSavings.toLocaleString("en-IN")}
- Savings Rate: ${savingsRate}%

💰 All-Time Balance: ₹${(allIncome - allExpense).toLocaleString("en-IN")}

${budgetLines.length > 0 ? `🎯 Budget Status (This Month):\n${budgetLines.join("\n")}` : "🎯 No budgets configured yet."}

${expenseBreakdown ? `📉 Expense Breakdown (This Month):\n${expenseBreakdown}` : ""}

${goalLines.length > 0 ? `🏆 Savings Goals:\n${goalLines.join("\n")}` : ""}

📂 Income Categories: ${incomeCategories.length > 0 ? incomeCategories.join(", ") : "None"}
📂 Expense Categories: ${expenseCategories.length > 0 ? expenseCategories.join(", ") : "None"}

📋 Recent Transactions:
${recentTxLines.length > 0 ? recentTxLines.join("\n") : "No transactions yet."}
`.trim();
}

export async function POST(req: Request) {
  const authResult = await requireAuth(req);
  if (authResult.response) return authResult.response;
  const { user } = authResult;

  try {
    const { message, conversationId } = await req.json();
    const trimmedMessage = typeof message === "string" ? message.trim() : "";

    if (!trimmedMessage) {
      return NextResponse.json(
        { success: false, message: "Message is required" },
        { status: 400 },
      );
    }

    await ensureUserRow(user);

    const financialContext = await fetchFinancialContext(user.uid);

    let activeConversationId: string | null = null;
    let historyMessages: Array<{ role: string; content: string }> = [];

    if (typeof conversationId === "string" && isValidUuid(conversationId.trim())) {
      const convCheck = await query<{ id: string }>(
        `SELECT id FROM chat_conversations WHERE id = $1 AND user_uid = $2`,
        [conversationId.trim(), user.uid],
      );
      if (convCheck.rows.length > 0) {
        activeConversationId = convCheck.rows[0].id;
        const msgRes = await query<{ role: string; content: string }>(
          `
            SELECT role, content
            FROM (
              SELECT role, content, created_at
              FROM chat_messages
              WHERE conversation_id = $1 AND user_uid = $2
              ORDER BY created_at DESC
              LIMIT 20
            ) recent
            ORDER BY created_at ASC
          `,
          [activeConversationId, user.uid],
        );
        historyMessages = msgRes.rows;
      }
    }

    if (!activeConversationId) {
      const title =
        trimmedMessage.length > 60
          ? `${trimmedMessage.slice(0, 57)}...`
          : trimmedMessage;
      const created = await query<{ id: string }>(
        `
          INSERT INTO chat_conversations (user_uid, title)
          VALUES ($1, $2)
          RETURNING id
        `,
        [user.uid, title],
      );
      activeConversationId = created.rows[0].id;
    }

    const contents: Content[] = [
      ...historyMessages.map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      })),
      { role: "user", parts: [{ text: trimmedMessage }] },
    ];

    const ai = getGeminiClient();
    const systemInstruction = `${SYSTEM_PROMPT}\n\n--- USER'S FINANCIAL DATA (Today: ${new Date().toISOString().slice(0, 10)}) ---\n${financialContext}\n--- END FINANCIAL DATA ---`;

    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        try {
          let fullResponse = "";
          const workingContents = [...contents];

          for (let round = 0; round < 4; round++) {
            const responseStream = await ai.models.generateContentStream({
              model: "gemini-2.5-flash",
              contents: workingContents,
              config: {
                systemInstruction,
                tools: [{ functionDeclarations: ADVISOR_TOOLS }],
              },
            });

            const pendingCalls: Array<{
              id?: string;
              name: string;
              args: Record<string, unknown>;
            }> = [];

            for await (const chunk of responseStream) {
              if (chunk.functionCalls?.length) {
                for (const fc of chunk.functionCalls) {
                  if (fc.name) {
                    pendingCalls.push({
                      id: fc.id,
                      name: fc.name,
                      args: (fc.args || {}) as Record<string, unknown>,
                    });
                  }
                }
              }

              const text = chunk.text || "";
              if (text) {
                fullResponse += text;
                controller.enqueue(
                  encoder.encode(`data: ${JSON.stringify({ text })}\n\n`),
                );
              }
            }

            if (pendingCalls.length === 0) {
              break;
            }

            const toolResults = await Promise.all(
              pendingCalls.map(async (call) => ({
                call,
                output: await executeAdvisorTool(
                  user.uid,
                  call.name,
                  call.args,
                ),
              })),
            );

            workingContents.push({
              role: "model",
              parts: pendingCalls.map((c) => ({
                functionCall: { id: c.id, name: c.name, args: c.args },
              })),
            });

            workingContents.push({
              role: "user",
              parts: toolResults.map(({ call, output }) => ({
                functionResponse: {
                  id: call.id,
                  name: call.name,
                  response: { output },
                },
              })),
            });
          }

          await withTransaction(async (client) => {
            await client.query(
              `
                INSERT INTO chat_messages (conversation_id, user_uid, role, content)
                VALUES ($1, $2, 'user', $3), ($1, $2, 'assistant', $4)
              `,
              [activeConversationId, user.uid, trimmedMessage, fullResponse],
            );
            await client.query(
              `UPDATE chat_conversations SET updated_at = NOW() WHERE id = $1 AND user_uid = $2`,
              [activeConversationId, user.uid],
            );
          });

          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({
                done: true,
                conversationId: activeConversationId,
              })}\n\n`,
            ),
          );
          controller.close();
        } catch (err) {
          console.error("Stream error:", err);
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({ error: "Stream interrupted" })}\n\n`,
            ),
          );
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    console.error("POST /api/chat error:", error);
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 },
    );
  }
}
