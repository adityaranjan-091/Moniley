import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/server/auth";
import { getDb } from "@/lib/server/mongodb";
import { parseObjectId } from "@/lib/server/validation";

export async function POST(req: Request) {
  const authResult = await requireAuth(req);
  if (authResult.response) return authResult.response;
  const { user } = authResult;

  try {
    const { name, type, color, icon } = await req.json();

    const trimmedName = typeof name === "string" ? name.trim() : "";
    if (!trimmedName || (type !== "income" && type !== "expense")) {
      return NextResponse.json(
        { success: false, message: "Missing or invalid category name/type" },
        { status: 400 },
      );
    }

    const db = await getDb();
    const existing = await db.collection("categories").findOne({
      userId: user.userId,
      name: trimmedName,
      type,
    });

    if (existing) {
      return NextResponse.json(
        { success: false, message: "Category already exists" },
        { status: 409 },
      );
    }

    const now = new Date();
    const category = {
      userId: user.userId,
      name: trimmedName,
      type,
      color: typeof color === "string" && color ? color : "#10b981",
      icon: typeof icon === "string" && icon ? icon : "🪙",
      createdAt: now,
      updatedAt: now,
    };

    const result = await db.collection("categories").insertOne(category);

    return NextResponse.json(
      { success: true, category: { ...category, _id: result.insertedId } },
      { status: 201 },
    );
  } catch (error) {
    console.error("POST /api/categories error:", error);
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 },
    );
  }
}

export async function GET(req: Request) {
  const authResult = await requireAuth(req);
  if (authResult.response) return authResult.response;
  const { user } = authResult;

  try {
    const url = new URL(req.url);
    const type = url.searchParams.get("type");
    const includeStats = url.searchParams.get("includeStats") === "true";

    const query: Record<string, unknown> = { userId: user.userId };
    if (type === "income" || type === "expense") {
      query.type = type;
    }

    const db = await getDb();
    const categories = await db
      .collection("categories")
      .find(query)
      .sort({ name: 1 })
      .toArray();

    if (!includeStats) {
      return NextResponse.json(
        { success: true, categories },
        { status: 200 },
      );
    }

    const matchStage: Record<string, unknown> = { userId: user.userId };
    if (type === "income" || type === "expense") {
      matchStage.type = type;
    }

    const stats = await db
      .collection("transactions")
      .aggregate<{ _id: string; total: number }>([
        { $match: matchStage },
        { $group: { _id: "$category", total: { $sum: "$amount" } } },
      ])
      .toArray();

    const spentByName = new Map<string, number>();
    let totalSpent = 0;
    for (const row of stats) {
      const amt = Number(row.total) || 0;
      spentByName.set(row._id || "Uncategorized", amt);
      totalSpent += amt;
    }

    const categoriesWithStats = categories.map((cat) => {
      const spent = spentByName.get(cat.name) || 0;
      return {
        ...cat,
        spent,
        percentage: totalSpent > 0 ? (spent / totalSpent) * 100 : 0,
      };
    });

    return NextResponse.json(
      { success: true, categories: categoriesWithStats, totalSpent },
      { status: 200 },
    );
  } catch (error) {
    console.error("GET /api/categories error:", error);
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
        { success: false, message: "Invalid or missing category ID" },
        { status: 400 },
      );
    }

    const db = await getDb();
    const result = await db
      .collection("categories")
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
    console.error("DELETE /api/categories error:", error);
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 },
    );
  }
}
