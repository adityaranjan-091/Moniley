import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/server/auth";
import { getDb } from "@/lib/server/mongodb";
import {
  parseNonNegativeAmount,
  parseObjectId,
  parsePositiveAmount,
} from "@/lib/server/validation";

export async function POST(req: Request) {
  const authResult = await requireAuth(req);
  if (authResult.response) return authResult.response;
  const { user } = authResult;

  try {
    const { name, targetAmount, currentAmount, category, deadline } =
      await req.json();

    const trimmedName = typeof name === "string" ? name.trim() : "";
    const parsedTarget = parsePositiveAmount(targetAmount);
    const parsedCurrent =
      currentAmount !== undefined ? parseNonNegativeAmount(currentAmount) : 0;

    if (!trimmedName || parsedTarget === null || parsedCurrent === null) {
      return NextResponse.json(
        { success: false, message: "Invalid goal name or target amount" },
        { status: 400 },
      );
    }

    const now = new Date();
    const goal = {
      userId: user.userId,
      name: trimmedName,
      targetAmount: parsedTarget,
      currentAmount: parsedCurrent,
      category:
        typeof category === "string" && category.trim()
          ? category.trim()
          : "General",
      deadline: typeof deadline === "string" ? deadline : "",
      createdAt: now,
      updatedAt: now,
    };

    const db = await getDb();
    const result = await db.collection("goals").insertOne(goal);

    return NextResponse.json(
      { success: true, goal: { ...goal, _id: result.insertedId } },
      { status: 201 },
    );
  } catch (error) {
    console.error("POST /api/goals error:", error);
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
    const db = await getDb();
    const [goals, totals] = await Promise.all([
      db
        .collection("goals")
        .find({ userId: user.userId })
        .sort({ createdAt: -1 })
        .toArray(),
      db
        .collection("transactions")
        .aggregate<{ _id: string; total: number }>([
          { $match: { userId: user.userId } },
          { $group: { _id: "$type", total: { $sum: "$amount" } } },
        ])
        .toArray(),
    ]);

    let income = 0;
    let expense = 0;
    for (const row of totals) {
      if (row._id === "income") income = Number(row.total) || 0;
      if (row._id === "expense") expense = Number(row.total) || 0;
    }

    return NextResponse.json(
      { success: true, goals, currentSavings: income - expense },
      { status: 200 },
    );
  } catch (error) {
    console.error("GET /api/goals error:", error);
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 },
    );
  }
}

export async function PATCH(req: Request) {
  const authResult = await requireAuth(req);
  if (authResult.response) return authResult.response;
  const { user } = authResult;

  try {
    const { _id, name, targetAmount, currentAmount, category, deadline } =
      await req.json();

    const objectId = parseObjectId(_id);
    if (!objectId) {
      return NextResponse.json(
        { success: false, message: "Invalid or missing goal ID" },
        { status: 400 },
      );
    }

    const updateFields: Record<string, unknown> = { updatedAt: new Date() };
    if (typeof name === "string" && name.trim()) {
      updateFields.name = name.trim();
    }
    if (targetAmount !== undefined) {
      const parsed = parsePositiveAmount(targetAmount);
      if (parsed === null) {
        return NextResponse.json(
          { success: false, message: "targetAmount must be positive" },
          { status: 400 },
        );
      }
      updateFields.targetAmount = parsed;
    }
    if (currentAmount !== undefined) {
      const parsed = parseNonNegativeAmount(currentAmount);
      if (parsed === null) {
        return NextResponse.json(
          { success: false, message: "currentAmount must be non-negative" },
          { status: 400 },
        );
      }
      updateFields.currentAmount = parsed;
    }
    if (typeof category === "string") updateFields.category = category.trim();
    if (typeof deadline === "string") updateFields.deadline = deadline;

    const db = await getDb();
    const result = await db
      .collection("goals")
      .updateOne(
        { _id: objectId, userId: user.userId },
        { $set: updateFields },
      );

    if (result.matchedCount === 1) {
      return NextResponse.json(
        { success: true, message: "Goal updated" },
        { status: 200 },
      );
    }

    return NextResponse.json(
      { success: false, message: "Goal not found" },
      { status: 404 },
    );
  } catch (error) {
    console.error("PATCH /api/goals error:", error);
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
        { success: false, message: "Invalid or missing goal ID" },
        { status: 400 },
      );
    }

    const db = await getDb();
    const result = await db
      .collection("goals")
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
    console.error("DELETE /api/goals error:", error);
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 },
    );
  }
}
