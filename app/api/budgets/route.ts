import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/server/auth";
import { ensureCategory } from "@/lib/server/categories";
import { getDb } from "@/lib/server/mongodb";
import {
  getUtcMonthBounds,
  parseObjectId,
  parsePositiveAmount,
} from "@/lib/server/validation";

export async function GET(req: Request) {
  const authResult = await requireAuth(req);
  if (authResult.response) return authResult.response;
  const { user } = authResult;

  try {
    const db = await getDb();
    const { start, end } = getUtcMonthBounds();

    const [budgets, spendingRows] = await Promise.all([
      db.collection("budgets").find({ userId: user.userId }).toArray(),
      db
        .collection("transactions")
        .aggregate<{
          _id: { categoryId: string | null; category: string | null };
          total: number;
        }>([
          {
            $match: {
              userId: user.userId,
              type: "expense",
              date: { $gte: start, $lte: end },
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
        ])
        .toArray(),
    ]);

    const spendingById = new Map<string, number>();
    const spendingByName = new Map<string, number>();

    for (const row of spendingRows) {
      const amount = Number(row.total) || 0;
      if (row._id.categoryId) {
        spendingById.set(
          row._id.categoryId,
          (spendingById.get(row._id.categoryId) || 0) + amount,
        );
      }
      if (row._id.category) {
        spendingByName.set(
          row._id.category,
          (spendingByName.get(row._id.category) || 0) + amount,
        );
      }
    }

    const budgetsWithStats = budgets.map((b) => {
      const idKey = b.categoryId ? b.categoryId.toString() : null;
      const spentByIdVal = idKey ? spendingById.get(idKey) : undefined;
      const spent =
        spentByIdVal !== undefined
          ? spentByIdVal
          : spendingByName.get(b.category) || 0;
      const percentage = b.amount > 0 ? (spent / b.amount) * 100 : 0;

      return {
        ...b,
        spent,
        percentage,
      };
    });

    return NextResponse.json(
      { success: true, budgets: budgetsWithStats },
      { status: 200 },
    );
  } catch (error) {
    console.error("GET /api/budgets error:", error);
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 },
    );
  }
}

export async function POST(req: Request) {
  const authResult = await requireAuth(req);
  if (authResult.response) return authResult.response;
  const { user } = authResult;

  try {
    const { category, amount } = await req.json();
    const categoryName = typeof category === "string" ? category.trim() : "";
    const parsedAmount = parsePositiveAmount(amount);

    if (!categoryName || parsedAmount === null) {
      return NextResponse.json(
        {
          success: false,
          message: "Category and a positive budget amount are required",
        },
        { status: 400 },
      );
    }

    const db = await getDb();
    const categoryId = await ensureCategory(
      db,
      user.userId,
      categoryName,
      "expense",
    );

    const now = new Date();
    await db.collection("budgets").updateOne(
      { userId: user.userId, category: categoryName },
      {
        $set: {
          userId: user.userId,
          category: categoryName,
          categoryId,
          amount: parsedAmount,
          updatedAt: now,
        },
        $setOnInsert: {
          createdAt: now,
        },
      },
      { upsert: true },
    );

    return NextResponse.json(
      { success: true, message: "Budget saved" },
      { status: 200 },
    );
  } catch (error) {
    console.error("POST /api/budgets error:", error);
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 },
    );
  }
}

export async function DELETE(req: Request) {
  const authResult = await requireAuth(req);
  if (authResult.response) return authResult.response;
  const { user } = authResult;

  try {
    const url = new URL(req.url);
    const objectId = parseObjectId(url.searchParams.get("id"));

    if (!objectId) {
      return NextResponse.json(
        { success: false, message: "Invalid or missing budget ID" },
        { status: 400 },
      );
    }

    const db = await getDb();
    const result = await db
      .collection("budgets")
      .deleteOne({ _id: objectId, userId: user.userId });

    if (result.deletedCount === 1) {
      return NextResponse.json(
        { success: true, message: "Deleted" },
        { status: 200 },
      );
    }

    return NextResponse.json(
      { success: false, message: "Not found" },
      { status: 404 },
    );
  } catch (error) {
    console.error("DELETE /api/budgets error:", error);
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 },
    );
  }
}
