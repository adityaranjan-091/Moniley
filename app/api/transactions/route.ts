import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/server/auth";
import { ensureCategory } from "@/lib/server/categories";
import { getDb } from "@/lib/server/mongodb";
import {
  parseObjectId,
  parsePositiveAmount,
  parseValidDate,
} from "@/lib/server/validation";

export async function POST(req: Request) {
  const authResult = await requireAuth(req);
  if (authResult.response) return authResult.response;
  const { user } = authResult;

  try {
    const body = await req.json();
    const { type, amount, category, date, description, notes } = body;

    if (type !== "income" && type !== "expense") {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid type. Must be 'income' or 'expense'",
        },
        { status: 400 },
      );
    }

    const parsedAmount = parsePositiveAmount(amount);
    if (parsedAmount === null) {
      return NextResponse.json(
        { success: false, message: "Amount must be a positive number" },
        { status: 400 },
      );
    }

    const db = await getDb();
    const categoryName =
      typeof category === "string" && category.trim()
        ? category.trim()
        : "Other";
    const categoryId = await ensureCategory(db, user.userId, categoryName, type);

    const now = new Date();
    const transaction = {
      userId: user.userId,
      type,
      amount: parsedAmount,
      categoryId,
      category: categoryName,
      description: typeof description === "string" ? description.trim() : "",
      notes: typeof notes === "string" ? notes.trim() : "",
      date: parseValidDate(date, now),
      createdAt: now,
      updatedAt: now,
    };

    const result = await db.collection("transactions").insertOne(transaction);

    return NextResponse.json(
      {
        success: true,
        transaction: { ...transaction, _id: result.insertedId },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("POST /api/transactions error:", error);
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

    const query: Record<string, unknown> = { userId: user.userId };
    if (type === "income" || type === "expense") {
      query.type = type;
    }

    const db = await getDb();
    const transactions = await db
      .collection("transactions")
      .find(query)
      .sort({ date: -1, createdAt: -1 })
      .toArray();

    return NextResponse.json(
      { success: true, transactions },
      { status: 200 },
    );
  } catch (error) {
    console.error("GET /api/transactions error:", error);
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
        { success: false, message: "Invalid or missing transaction ID" },
        { status: 400 },
      );
    }

    const db = await getDb();
    const result = await db
      .collection("transactions")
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
    console.error("DELETE /api/transactions error:", error);
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 },
    );
  }
}
