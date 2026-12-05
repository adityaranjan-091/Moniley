import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/server/auth";
import { getDb } from "@/lib/server/mongodb";
import { escapeRegExp, getUtcMonthBounds } from "@/lib/server/validation";

const FALLBACK_COLORS = [
  "#8b5cf6",
  "#ec4899",
  "#f59e0b",
  "#3b82f6",
  "#10b981",
  "#ef4444",
  "#6366f1",
];

interface DashboardFacetResult {
  allTimeTotals: Array<{ _id: string; total: number }>;
  monthlyTotals: Array<{ _id: string; total: number }>;
  monthlyExpenseBreakdown: Array<{ _id: string; total: number }>;
}

export async function GET(req: Request) {
  const authResult = await requireAuth(req);
  if (authResult.response) return authResult.response;
  const { user } = authResult;

  try {
    const url = new URL(req.url);
    const search = (url.searchParams.get("search") || "").trim();

    const db = await getDb();
    const { start: startOfMonth, end: endOfMonth } = getUtcMonthBounds();

    const recentMatch: Record<string, unknown> = { userId: user.userId };
    if (search) {
      const regex = new RegExp(escapeRegExp(search), "i");
      recentMatch.$or = [
        { description: { $regex: regex } },
        { category: { $regex: regex } },
      ];
    }

    const [facetArr, recentTransactions] = await Promise.all([
      db
        .collection("transactions")
        .aggregate<DashboardFacetResult>([
          { $match: { userId: user.userId } },
          {
            $facet: {
              allTimeTotals: [
                { $group: { _id: "$type", total: { $sum: "$amount" } } },
              ],
              monthlyTotals: [
                { $match: { date: { $gte: startOfMonth, $lte: endOfMonth } } },
                { $group: { _id: "$type", total: { $sum: "$amount" } } },
              ],
              monthlyExpenseBreakdown: [
                {
                  $match: {
                    type: "expense",
                    date: { $gte: startOfMonth, $lte: endOfMonth },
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
            },
          },
        ])
        .toArray(),
      db
        .collection("transactions")
        .find(recentMatch)
        .sort({ date: -1, createdAt: -1 })
        .limit(5)
        .toArray(),
    ]);

    const facet = facetArr[0] || {
      allTimeTotals: [],
      monthlyTotals: [],
      monthlyExpenseBreakdown: [],
    };

    const sumByType = (rows: Array<{ _id: string; total: number }>) => {
      let income = 0;
      let expense = 0;
      for (const row of rows) {
        if (row._id === "income") income = Number(row.total) || 0;
        if (row._id === "expense") expense = Number(row.total) || 0;
      }
      return { income, expense };
    };

    const allTime = sumByType(facet.allTimeTotals);
    const monthly = sumByType(facet.monthlyTotals);

    const uniqueCategories = facet.monthlyExpenseBreakdown.map((r) => r._id);
    const categoryDocs =
      uniqueCategories.length > 0
        ? await db
            .collection("categories")
            .find({
              userId: user.userId,
              name: { $in: uniqueCategories },
              type: "expense",
            })
            .toArray()
        : [];

    const colorMap = new Map<string, string>();
    for (const c of categoryDocs) {
      if (c.color) colorMap.set(c.name, c.color);
    }

    const expenseBreakdown = facet.monthlyExpenseBreakdown.map((row, index) => ({
      name: row._id,
      value: Number(row.total) || 0,
      color:
        colorMap.get(row._id) ||
        FALLBACK_COLORS[index % FALLBACK_COLORS.length],
    }));

    return NextResponse.json(
      {
        success: true,
        data: {
          totalBalance: allTime.income - allTime.expense,
          monthlyIncome: monthly.income,
          monthlyExpense: monthly.expense,
          netSavings: monthly.income - monthly.expense,
          expenseBreakdown,
          recentTransactions,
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
