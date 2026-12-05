import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/server/auth";
import { getDb } from "@/lib/server/mongodb";
import { getUtcPeriodBounds } from "@/lib/server/validation";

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

interface ReportFacetResult {
  currentTotals: Array<{ _id: string; total: number; count: number }>;
  previousTotals: Array<{ _id: string; total: number }>;
  chartBuckets: Array<{
    _id: { bucket: number; type: string };
    total: number;
  }>;
  expenseCategories: Array<{ _id: string; total: number }>;
  incomeCategories: Array<{ _id: string; total: number }>;
  topExpenses: Array<{
    _id: string;
    description?: string;
    category?: string;
    amount: number;
    date: Date;
  }>;
}

export async function GET(req: Request) {
  const authResult = await requireAuth(req);
  if (authResult.response) return authResult.response;
  const { user } = authResult;

  try {
    const url = new URL(req.url);
    const rawType = url.searchParams.get("type");
    const type: "monthly" | "yearly" =
      rawType === "yearly" ? "yearly" : "monthly";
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
      getUtcPeriodBounds(type, targetYear, targetMonth);

    const db = await getDb();
    const bucketExpression =
      type === "monthly"
        ? { $dayOfMonth: { date: "$date", timezone: "UTC" } }
        : { $month: { date: "$date", timezone: "UTC" } };

    const facetArr = await db
      .collection("transactions")
      .aggregate<ReportFacetResult>([
        {
          $match: {
            userId: user.userId,
            date: { $gte: previousStart, $lte: currentEnd },
          },
        },
        {
          $facet: {
            currentTotals: [
              { $match: { date: { $gte: currentStart, $lte: currentEnd } } },
              {
                $group: {
                  _id: "$type",
                  total: { $sum: "$amount" },
                  count: { $sum: 1 },
                },
              },
            ],
            previousTotals: [
              {
                $match: { date: { $gte: previousStart, $lte: previousEnd } },
              },
              { $group: { _id: "$type", total: { $sum: "$amount" } } },
            ],
            chartBuckets: [
              { $match: { date: { $gte: currentStart, $lte: currentEnd } } },
              {
                $group: {
                  _id: { bucket: bucketExpression, type: "$type" },
                  total: { $sum: "$amount" },
                },
              },
            ],
            expenseCategories: [
              {
                $match: {
                  type: "expense",
                  date: { $gte: currentStart, $lte: currentEnd },
                },
              },
              {
                $group: {
                  _id: { $ifNull: ["$category", "Uncategorized"] },
                  total: { $sum: "$amount" },
                },
              },
              { $sort: { total: -1 } },
            ],
            incomeCategories: [
              {
                $match: {
                  type: "income",
                  date: { $gte: currentStart, $lte: currentEnd },
                },
              },
              {
                $group: {
                  _id: { $ifNull: ["$category", "Uncategorized"] },
                  total: { $sum: "$amount" },
                },
              },
              { $sort: { total: -1 } },
            ],
            topExpenses: [
              {
                $match: {
                  type: "expense",
                  date: { $gte: currentStart, $lte: currentEnd },
                },
              },
              { $sort: { amount: -1 } },
              { $limit: 5 },
              {
                $project: {
                  description: 1,
                  category: 1,
                  amount: 1,
                  date: 1,
                },
              },
            ],
          },
        },
      ])
      .toArray();

    const facet = facetArr[0] || {
      currentTotals: [],
      previousTotals: [],
      chartBuckets: [],
      expenseCategories: [],
      incomeCategories: [],
      topExpenses: [],
    };

    let currentIncome = 0;
    let currentExpense = 0;
    let incomeTransactions = 0;
    let expenseTransactions = 0;

    for (const row of facet.currentTotals) {
      if (row._id === "income") {
        currentIncome = Number(row.total) || 0;
        incomeTransactions = row.count || 0;
      } else if (row._id === "expense") {
        currentExpense = Number(row.total) || 0;
        expenseTransactions = row.count || 0;
      }
    }

    let previousIncome = 0;
    let previousExpense = 0;
    for (const row of facet.previousTotals) {
      if (row._id === "income") previousIncome = Number(row.total) || 0;
      else if (row._id === "expense") previousExpense = Number(row.total) || 0;
    }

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
    for (const row of facet.chartBuckets) {
      bucketMap.set(
        `${row._id.bucket}:${row._id.type}`,
        Number(row.total) || 0,
      );
    }

    const chartData: Array<{ name: string; income: number; expense: number }> =
      [];
    if (type === "monthly") {
      const daysInMonth = new Date(
        Date.UTC(targetYear, targetMonth + 1, 0),
      ).getUTCDate();
      for (let day = 1; day <= daysInMonth; day++) {
        chartData.push({
          name: `${day}`,
          income: bucketMap.get(`${day}:income`) || 0,
          expense: bucketMap.get(`${day}:expense`) || 0,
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

    const allCategoryNames = [
      ...new Set([
        ...facet.expenseCategories.map((c) => c._id),
        ...facet.incomeCategories.map((c) => c._id),
      ]),
    ];

    const categoryDocs =
      allCategoryNames.length > 0
        ? await db
            .collection("categories")
            .find({ userId: user.userId, name: { $in: allCategoryNames } })
            .toArray()
        : [];
    const colorMap = new Map<string, string>();
    for (const c of categoryDocs) {
      if (c.color) colorMap.set(c.name, c.color);
    }

    const categoryBreakdown = facet.expenseCategories.map((row, index) => ({
      name: row._id,
      value: Number(row.total) || 0,
      color:
        colorMap.get(row._id) || EXPENSE_COLORS[index % EXPENSE_COLORS.length],
    }));

    const incomeBreakdown = facet.incomeCategories.map((row, index) => ({
      name: row._id,
      value: Number(row.total) || 0,
      color:
        colorMap.get(row._id) || INCOME_COLORS[index % INCOME_COLORS.length],
    }));

    const topTransactions = facet.topExpenses.map((t) => ({
      _id: t._id,
      description: t.description || t.category || "Unnamed",
      category: t.category || "Uncategorized",
      amount: Number(t.amount) || 0,
      date: t.date,
    }));

    const totalTransactions = incomeTransactions + expenseTransactions;
    const savingsRate =
      summary.income > 0 ? (summary.net / summary.income) * 100 : 0;

    const daysInPeriod =
      type === "monthly"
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
        if (type === "monthly") {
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
