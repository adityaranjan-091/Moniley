import type { Db } from "mongodb";
import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/server/auth";
import { getGeminiClient } from "@/lib/server/gemini";
import { getDb } from "@/lib/server/mongodb";
import { getUtcMonthBounds, parseObjectId } from "@/lib/server/validation";

interface ChatFacetResult {
  allTimeTotals: Array<{ _id: string; total: number }>;
  monthlyTotals: Array<{ _id: string; total: number }>;
  monthlyCategorySpending: Array<{
    _id: { categoryId: string | null; category: string | null };
    total: number;
  }>;
}

async function fetchFinancialContext(db: Db, userId: string): Promise<string> {
  const now = new Date();
  const { start: startOfMonth, end: endOfMonth } = getUtcMonthBounds(now);

  const [facetArr, recentTransactions, budgets, categories, goals] =
    await Promise.all([
      db
        .collection("transactions")
        .aggregate<ChatFacetResult>([
          { $match: { userId } },
          {
            $facet: {
              allTimeTotals: [
                { $group: { _id: "$type", total: { $sum: "$amount" } } },
              ],
              monthlyTotals: [
                { $match: { date: { $gte: startOfMonth, $lte: endOfMonth } } },
                { $group: { _id: "$type", total: { $sum: "$amount" } } },
              ],
              monthlyCategorySpending: [
                {
                  $match: {
                    type: "expense",
                    date: { $gte: startOfMonth, $lte: endOfMonth },
                  },
                },
                {
                  $group: {
                    _id: {
                      categoryId: {
                        $cond: [
                          { $ifNull: ["$categoryId", false] },
                          { $toString: "$categoryId" },
                          null,
                        ],
                      },
                      category: "$category",
                    },
                    total: { $sum: "$amount" },
                  },
                },
              ],
            },
          },
        ])
        .toArray(),
      db
        .collection("transactions")
        .find({ userId })
        .sort({ date: -1, createdAt: -1 })
        .limit(25)
        .toArray(),
      db.collection("budgets").find({ userId }).toArray(),
      db.collection("categories").find({ userId }).toArray(),
      db
        .collection("goals")
        .find({ userId })
        .toArray()
        .catch(() => []),
    ]);

  const facet = facetArr[0] || {
    allTimeTotals: [],
    monthlyTotals: [],
    monthlyCategorySpending: [],
  };

  let allIncome = 0;
  let allExpense = 0;
  for (const row of facet.allTimeTotals) {
    if (row._id === "income") allIncome = Number(row.total) || 0;
    if (row._id === "expense") allExpense = Number(row.total) || 0;
  }

  let monthlyIncome = 0;
  let monthlyExpense = 0;
  for (const row of facet.monthlyTotals) {
    if (row._id === "income") monthlyIncome = Number(row.total) || 0;
    if (row._id === "expense") monthlyExpense = Number(row.total) || 0;
  }

  const netSavings = monthlyIncome - monthlyExpense;
  const savingsRate =
    monthlyIncome > 0
      ? ((netSavings / monthlyIncome) * 100).toFixed(1)
      : "0.0";

  const spendingById = new Map<string, number>();
  const spendingByName = new Map<string, number>();
  for (const row of facet.monthlyCategorySpending) {
    const amt = Number(row.total) || 0;
    if (row._id.categoryId) {
      spendingById.set(
        row._id.categoryId,
        (spendingById.get(row._id.categoryId) || 0) + amt,
      );
    }
    const nameKey = row._id.category || "Uncategorized";
    spendingByName.set(nameKey, (spendingByName.get(nameKey) || 0) + amt);
  }

  const budgetLines = budgets.map((b) => {
    const idKey = b.categoryId ? b.categoryId.toString() : null;
    const spent =
      (idKey ? spendingById.get(idKey) : undefined) ??
      spendingByName.get(b.category) ??
      0;
    const pct = b.amount > 0 ? Math.round((spent / b.amount) * 100) : 0;
    const icon = pct > 100 ? "🔴" : pct > 75 ? "⚠️" : "✅";
    return `- ${b.category}: ₹${spent.toLocaleString("en-IN")}/₹${b.amount.toLocaleString("en-IN")} (${pct}%) ${icon}`;
  });

  const expenseBreakdown = Array.from(spendingByName.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([cat, amt]) => `- ${cat}: ₹${amt.toLocaleString("en-IN")}`)
    .join("\n");

  const recentTxLines = recentTransactions.map((t, i) => {
    const d = new Date(t.date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
    });
    const label = t.type === "income" ? "Income" : "Expense";
    return `${i + 1}. [${label}] ₹${Number(t.amount).toLocaleString("en-IN")} - ${t.description || t.category} (${t.category}) - ${d}`;
  });

  const allTimeBalance = allIncome - allExpense;
  const goalLines = goals.map((g) => {
    const effectiveAmount = g.currentAmount > 0 ? g.currentAmount : Math.max(allTimeBalance, 0);
    const pct =
      g.targetAmount > 0
        ? Math.min(Math.round((effectiveAmount / g.targetAmount) * 100), 100)
        : 0;
    return `- ${g.name}: Target ₹${Number(g.targetAmount).toLocaleString("en-IN")} (${pct}% covered by current savings${g.deadline ? `, due ${g.deadline}` : ""})`;
  });

  const incomeCategories = categories
    .filter((c) => c.type === "income")
    .map((c) => c.name);
  const expenseCategories = categories
    .filter((c) => c.type === "expense")
    .map((c) => c.name);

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

💰 All-Time Balance: ₹${allTimeBalance.toLocaleString("en-IN")}

${budgetLines.length > 0 ? `🎯 Budget Status (This Month):\n${budgetLines.join("\n")}` : "🎯 No budgets configured yet."}

${expenseBreakdown ? `📉 Expense Breakdown (This Month):\n${expenseBreakdown}` : ""}

${goalLines.length > 0 ? `🏆 Savings Goals:\n${goalLines.join("\n")}` : ""}

📂 Income Categories: ${incomeCategories.length > 0 ? incomeCategories.join(", ") : "None"}
📂 Expense Categories: ${expenseCategories.length > 0 ? expenseCategories.join(", ") : "None"}

📋 Recent Transactions:
${recentTxLines.length > 0 ? recentTxLines.join("\n") : "No transactions yet."}
`.trim();
}

const SYSTEM_PROMPT = `You are **Moniley AI** — a friendly, expert personal financial advisor built into the Moniley finance tracker.

RULES:
1. You have access to the user's REAL financial data shown in the context block below. Use it to give **specific, personalized, actionable** advice.
2. Always reference actual numbers from their data when relevant.
3. Format responses with markdown for readability (bold, lists, tables when useful).
4. Use ₹ (Indian Rupees) for all currency values.
5. If asked about something not in the data, say so honestly.
6. Keep responses concise but insightful — aim for 100-300 words unless a detailed breakdown is requested.
7. Be encouraging but honest about concerning spending patterns.
8. When giving advice, consider the Indian financial context (UPI, mutual funds, FDs, tax-saving instruments etc.).
9. You can suggest creating budgets, setting goals, or adjusting spending habits based on their data.
10. Do NOT make up data. Only reference what you see in the financial snapshot.`;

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

    const db = await getDb();
    const financialContext = await fetchFinancialContext(db, user.userId);

    const parsedConvId = conversationId ? parseObjectId(conversationId) : null;
    if (conversationId && !parsedConvId) {
      return NextResponse.json(
        { success: false, message: "Invalid conversationId" },
        { status: 400 },
      );
    }

    let conversation = parsedConvId
      ? await db.collection("chat_conversations").findOne({
          _id: parsedConvId,
          userId: user.userId,
        })
      : null;

    if (!conversation) {
      const title =
        trimmedMessage.length > 60
          ? `${trimmedMessage.slice(0, 57)}...`
          : trimmedMessage;
      const now = new Date();
      const result = await db.collection("chat_conversations").insertOne({
        userId: user.userId,
        title,
        messages: [],
        createdAt: now,
        updatedAt: now,
      });
      conversation = {
        _id: result.insertedId,
        userId: user.userId,
        title,
        messages: [],
      };
    }

    const historyMessages = Array.isArray(conversation.messages)
      ? conversation.messages.slice(-20)
      : [];
    const geminiHistory = historyMessages.map(
      (m: { role: string; content: string }) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      }),
    );

    const ai = getGeminiClient();
    const systemInstruction = `${SYSTEM_PROMPT}\n\n--- USER'S FINANCIAL DATA ---\n${financialContext}\n--- END FINANCIAL DATA ---`;

    const response = await ai.models.generateContentStream({
      model: "gemini-2.5-flash",
      contents: [
        ...geminiHistory,
        { role: "user", parts: [{ text: trimmedMessage }] },
      ],
      config: {
        systemInstruction,
      },
    });

    let fullResponse = "";
    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of response) {
            const text = chunk.text || "";
            if (text) {
              fullResponse += text;
              controller.enqueue(
                encoder.encode(`data: ${JSON.stringify({ text })}\n\n`),
              );
            }
          }

          const now = new Date();
          await db.collection("chat_conversations").updateOne(
            { _id: conversation._id, userId: user.userId },
            {
              $push: {
                messages: {
                  $each: [
                    { role: "user", content: trimmedMessage, timestamp: now },
                    {
                      role: "assistant",
                      content: fullResponse,
                      timestamp: now,
                    },
                  ],
                  $slice: -100,
                },
              } as never,
              $set: { updatedAt: now },
            },
          );

          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({
                done: true,
                conversationId: conversation._id.toString(),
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
