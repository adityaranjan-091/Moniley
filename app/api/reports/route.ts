import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/server/auth";
import { query } from "@/lib/server/db";
import { fromPaise, getReportDateRanges } from "@/lib/server/validation";

const EXPENSE_COLORS = [
  "#f43f5e",
  "#ec4899",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#6366f1",
  "#e11d48",
];
const INCOME_COLORS = [
  "#10b981",
  "#059669",
  "#22d3ee",
  "#3b82f6",
  "#14b8a6",
  "#84cc16",
  "#06b6d4",
];

export async function GET(req: Request) {
  const authResult = await requireAuth(req);
  if (authResult.response) return authResult.response;
  const { user } = authResult;

  try {
    const url = new URL(req.url);
    const type: "monthly" | "yearly" =
      url.searchParams.get("type") === "yearly" ? "yearly" : "monthly";
    const parsedMonth = Number.parseInt(
      url.searchParams.get("month") || "",
      10,
    );
    const parsedYear = Number.parseInt(url.searchParams.get("year") || "", 10);

    const now = new Date();
    const targetYear =
      Number.isFinite(parsedYear) && parsedYear >= 1970 && parsedYear <= 2100
        ? parsedYear
        : now.getUTCFullYear();
    const targetMonth =
      Number.isFinite(parsedMonth) && parsedMonth >= 0 && parsedMonth <= 11
        ? parsedMonth
        : now.getUTCMonth();

    const { currentStart, currentEnd, previousStart, previousEnd } =
      getReportDateRanges(type, targetYear, targetMonth);
    const isMonthly = type === "monthly";

    const [totalsRes, bucketsRes, catTotalsRes, topRes] = await Promise.all([
      query<{
        current_income_paise: string;
        current_expense_paise: string;
        previous_income_paise: string;
        previous_expense_paise: string;
        income_count: number;
        expense_count: number;
      }>(
        `
          SELECT
            COALESCE(SUM(CASE WHEN type = 'income' AND date >= $2::date AND date <= $3::date THEN amount_paise ELSE 0 END), 0) AS current_income_paise,
            COALESCE(SUM(CASE WHEN type = 'expense' AND date >= $2::date AND date <= $3::date THEN amount_paise ELSE 0 END), 0) AS current_expense_paise,
            COALESCE(SUM(CASE WHEN type = 'income' AND date >= $4::date AND date <= $5::date THEN amount_paise ELSE 0 END), 0) AS previous_income_paise,
            COALESCE(SUM(CASE WHEN type = 'expense' AND date >= $4::date AND date <= $5::date THEN amount_paise ELSE 0 END), 0) AS previous_expense_paise,
            COUNT(CASE WHEN type = 'income' AND date >= $2::date AND date <= $3::date THEN 1 END)::int AS income_count,
            COUNT(CASE WHEN type = 'expense' AND date >= $2::date AND date <= $3::date THEN 1 END)::int AS expense_count
          FROM transactions
          WHERE user_uid = $1 AND date >= $4::date AND date <= $3::date
        `,
        [user.uid, currentStart, currentEnd, previousStart, previousEnd],
      ),
      query<{ bucket: number; type: "income" | "expense"; total_paise: string }>(
        `
          SELECT
            CASE
              WHEN $4::boolean THEN EXTRACT(DAY FROM date)::int
              ELSE EXTRACT(MONTH FROM date)::int
            END AS bucket,
            type::text AS type,
            COALESCE(SUM(amount_paise), 0) AS total_paise
          FROM transactions
          WHERE user_uid = $1 AND date >= $2::date AND date <= $3::date
          GROUP BY bucket, type
          ORDER BY bucket ASC
        `,
        [user.uid, currentStart, currentEnd, isMonthly],
      ),
      query<{
        name: string;
        type: "income" | "expense";
        color: string;
        total_paise: string;
      }>(
        `
          SELECT
            t.category_name AS name,
            t.type::text AS type,
            COALESCE(c.color, '') AS color,
            COALESCE(SUM(t.amount_paise), 0) AS total_paise
          FROM transactions t
          LEFT JOIN categories c ON c.id = t.category_id
          WHERE t.user_uid = $1 AND t.date >= $2::date AND t.date <= $3::date
          GROUP BY t.category_name, t.type, c.color
          ORDER BY total_paise DESC
        `,
        [user.uid, currentStart, currentEnd],
      ),
      query<{
        id: string;
        description: string;
        category_name: string;
        amount_paise: string;
        date: string;
      }>(
        `
          SELECT id, description, category_name, amount_paise, date::text AS date
          FROM transactions
          WHERE user_uid = $1
            AND type = 'expense'
            AND date >= $2::date
            AND date <= $3::date
          ORDER BY amount_paise DESC
          LIMIT 5
        `,
        [user.uid, currentStart, currentEnd],
      ),
    ]);

    const totals = totalsRes.rows[0];
    const currentIncome = fromPaise(totals?.current_income_paise);
    const currentExpense = fromPaise(totals?.current_expense_paise);
    const previousIncome = fromPaise(totals?.previous_income_paise);
    const previousExpense = fromPaise(totals?.previous_expense_paise);
    const incomeTransactions = totals?.income_count || 0;
    const expenseTransactions = totals?.expense_count || 0;

    const summary = {
      income: currentIncome,
      expense: currentExpense,
      net: currentIncome - currentExpense,
    };
    const comparison = {
      income: previousIncome,
      expense: previousExpense,
      net: previousIncome - previousExpense,
    };

    const bucketMap = new Map<string, number>();
    for (const row of bucketsRes.rows) {
      bucketMap.set(
        `${row.bucket}:${row.type}`,
        (bucketMap.get(`${row.bucket}:${row.type}`) || 0) +
          fromPaise(row.total_paise),
      );
    }

    const chartData: Array<{ name: string; income: number; expense: number }> =
      [];
    if (isMonthly) {
      const daysInMonth = new Date(
        Date.UTC(targetYear, targetMonth + 1, 0),
      ).getUTCDate();
      for (let d = 1; d <= daysInMonth; d++) {
        chartData.push({
          name: `${d}`,
          income: bucketMap.get(`${d}:income`) || 0,
          expense: bucketMap.get(`${d}:expense`) || 0,
        });
      }
    } else {
      for (let m = 1; m <= 12; m++) {
        const monthName = new Date(
          Date.UTC(targetYear, m - 1, 1),
        ).toLocaleString("en-US", { month: "short", timeZone: "UTC" });
        chartData.push({
          name: monthName,
          income: bucketMap.get(`${m}:income`) || 0,
          expense: bucketMap.get(`${m}:expense`) || 0,
        });
      }
    }

    const categoryBreakdown = catTotalsRes.rows
      .filter((r) => r.type === "expense")
      .map((r, i) => ({
        name: r.name || "Uncategorized",
        value: fromPaise(r.total_paise),
        color: r.color || EXPENSE_COLORS[i % EXPENSE_COLORS.length],
      }));

    const incomeBreakdown = catTotalsRes.rows
      .filter((r) => r.type === "income")
      .map((r, i) => ({
        name: r.name || "Uncategorized",
        value: fromPaise(r.total_paise),
        color: r.color || INCOME_COLORS[i % INCOME_COLORS.length],
      }));

    const topTransactions = topRes.rows.map((t) => ({
      id: t.id,
      description: t.description || t.category_name || "Unnamed",
      category: t.category_name || "Uncategorized",
      amount: fromPaise(t.amount_paise),
      date: String(t.date).slice(0, 10),
    }));

    const totalTransactions = incomeTransactions + expenseTransactions;
    const savingsRate =
      summary.income > 0 ? (summary.net / summary.income) * 100 : 0;

    const daysInPeriod = isMonthly
      ? new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate()
      : (targetYear % 4 === 0 && targetYear % 100 !== 0) ||
          targetYear % 400 === 0
        ? 366
        : 365;

    const dailyAverageExpense =
      daysInPeriod > 0 ? summary.expense / daysInPeriod : 0;
    const dailyAverageIncome =
      daysInPeriod > 0 ? summary.income / daysInPeriod : 0;

    let highestSpendPeriod = { name: "N/A", amount: 0 };
    if (chartData.length > 0) {
      const peak = chartData.reduce(
        (max, d) => (d.expense > max.expense ? d : max),
        chartData[0],
      );
      if (peak.expense > 0) {
        if (isMonthly) {
          const dayNum = Number.parseInt(peak.name, 10);
          const dateObj = new Date(Date.UTC(targetYear, targetMonth, dayNum));
          highestSpendPeriod = {
            name: dateObj.toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
              timeZone: "UTC",
            }),
            amount: peak.expense,
          };
        } else {
          highestSpendPeriod = { name: peak.name, amount: peak.expense };
        }
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        summary,
        comparison,
        chartData,
        categoryBreakdown,
        incomeBreakdown,
        topTransactions,
        insights: {
          savingsRate: Math.round(savingsRate * 10) / 10,
          dailyAverageExpense: Math.round(dailyAverageExpense),
          dailyAverageIncome: Math.round(dailyAverageIncome),
          highestSpendPeriod,
          totalTransactions,
          incomeTransactions,
          expenseTransactions,
        },
        period: { type, month: targetMonth, year: targetYear },
      },
    });
  } catch (error) {
    console.error("GET /api/reports error:", error);
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 },
    );
  }
}
