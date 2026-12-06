import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/server/auth";
import { query } from "@/lib/server/db";
import { fromPaise, getCurrentMonthDateRange } from "@/lib/server/validation";

const FALLBACK_COLORS = [
  "#8b5cf6",
  "#ec4899",
  "#f59e0b",
  "#3b82f6",
  "#10b981",
  "#ef4444",
  "#6366f1",
];

export async function GET(req: Request) {
  const authResult = await requireAuth(req);
  if (authResult.response) return authResult.response;
  const { user } = authResult;

  try {
    const url = new URL(req.url);
    const search = (url.searchParams.get("search") || "").trim();
    const { startDate, endDate } = getCurrentMonthDateRange();

    const searchPattern = search ? `%${search}%` : null;

    const [summaryRes, breakdownRes, recentRes, alertsRes] = await Promise.all([
      query<{
        all_income_paise: string;
        all_expense_paise: string;
        monthly_income_paise: string;
        monthly_expense_paise: string;
      }>(
        `
          SELECT
            COALESCE(SUM(CASE WHEN type = 'income' THEN amount_paise ELSE 0 END), 0) AS all_income_paise,
            COALESCE(SUM(CASE WHEN type = 'expense' THEN amount_paise ELSE 0 END), 0) AS all_expense_paise,
            COALESCE(SUM(CASE WHEN type = 'income' AND date >= $2::date AND date <= $3::date THEN amount_paise ELSE 0 END), 0) AS monthly_income_paise,
            COALESCE(SUM(CASE WHEN type = 'expense' AND date >= $2::date AND date <= $3::date THEN amount_paise ELSE 0 END), 0) AS monthly_expense_paise
          FROM transactions
          WHERE user_uid = $1
        `,
        [user.uid, startDate, endDate],
      ),
      query<{ name: string; color: string; total_paise: string }>(
        `
          SELECT
            t.category_name AS name,
            COALESCE(c.color, '') AS color,
            COALESCE(SUM(t.amount_paise), 0) AS total_paise
          FROM transactions t
          LEFT JOIN categories c ON c.id = t.category_id
          WHERE t.user_uid = $1
            AND t.type = 'expense'
            AND t.date >= $2::date
            AND t.date <= $3::date
          GROUP BY t.category_name, c.color
          ORDER BY total_paise DESC
        `,
        [user.uid, startDate, endDate],
      ),
      query<{
        id: string;
        description: string;
        category_name: string;
        amount_paise: string;
        type: "income" | "expense";
        date: string;
      }>(
        `
          SELECT
            id, description, category_name, amount_paise,
            type::text AS type, date::text AS date
          FROM transactions
          WHERE user_uid = $1
            AND ($2::text IS NULL OR description ILIKE $2 OR category_name ILIKE $2)
          ORDER BY date DESC, created_at DESC
          LIMIT 5
        `,
        [user.uid, searchPattern],
      ),
      query<{
        id: string;
        category: string;
        amount_paise: string;
        spent_paise: string;
      }>(
        `
          SELECT
            b.id,
            c.name AS category,
            b.amount_paise,
            COALESCE(SUM(t.amount_paise), 0) AS spent_paise
          FROM budgets b
          INNER JOIN categories c ON c.id = b.category_id
          LEFT JOIN transactions t
            ON t.user_uid = b.user_uid
            AND t.type = 'expense'
            AND t.date >= $2::date
            AND t.date <= $3::date
            AND (t.category_id = b.category_id OR (t.category_id IS NULL AND t.category_name = c.name))
          WHERE b.user_uid = $1
          GROUP BY b.id, c.name, b.amount_paise
        `,
        [user.uid, startDate, endDate],
      ),
    ]);

    const summary = summaryRes.rows[0];
    const allIncome = fromPaise(summary?.all_income_paise);
    const allExpense = fromPaise(summary?.all_expense_paise);
    const monthlyIncome = fromPaise(summary?.monthly_income_paise);
    const monthlyExpense = fromPaise(summary?.monthly_expense_paise);

    const expenseBreakdown = breakdownRes.rows.map((r, i) => ({
      name: r.name || "Uncategorized",
      value: fromPaise(r.total_paise),
      color: r.color || FALLBACK_COLORS[i % FALLBACK_COLORS.length],
    }));

    const recentTransactions = recentRes.rows.map((t) => ({
      id: t.id,
      description: t.description,
      category: t.category_name,
      amount: fromPaise(t.amount_paise),
      type: t.type,
      date: String(t.date).slice(0, 10),
    }));

    const budgetAlerts = alertsRes.rows
      .map((b) => {
        const amount = fromPaise(b.amount_paise);
        const spent = fromPaise(b.spent_paise);
        const percentage = amount > 0 ? (spent / amount) * 100 : 0;
        return { id: b.id, category: b.category, percentage, spent, amount };
      })
      .filter((b) => b.percentage >= 80)
      .sort((a, b) => b.percentage - a.percentage);

    return NextResponse.json(
      {
        success: true,
        data: {
          totalBalance: allIncome - allExpense,
          monthlyIncome,
          monthlyExpense,
          netSavings: monthlyIncome - monthlyExpense,
          expenseBreakdown,
          recentTransactions,
          budgetAlerts,
        },
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("GET /api/dashboard error:", error);
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 },
    );
  }
}
