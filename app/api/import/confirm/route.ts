import crypto from "crypto";
import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/server/auth";
import { ensureCategoriesBatch } from "@/lib/server/categories";
import { getDb } from "@/lib/server/mongodb";
import { parsePositiveAmount, parseValidDate } from "@/lib/server/validation";
import type { TransactionType } from "@/lib/types";

interface ImportRowInput {
  date?: string;
  description?: string;
  amount?: unknown;
  type?: string;
  category?: string;
}

export async function POST(req: Request) {
  const authResult = await requireAuth(req);
  if (authResult.response) return authResult.response;
  const { user } = authResult;

  try {
    const { transactions } = await req.json();

    if (!Array.isArray(transactions) || transactions.length === 0) {
      return NextResponse.json(
        { success: false, message: "Missing transactions array." },
        { status: 400 },
      );
    }

    const validRows = (transactions as ImportRowInput[])
      .map((t) => {
        const amount = parsePositiveAmount(t.amount);
        if (amount === null) return null;
        const type: TransactionType =
          t.type === "income" ? "income" : "expense";
        const category =
          typeof t.category === "string" && t.category.trim()
            ? t.category.trim().slice(0, 50)
            : "Other";

        return {
          type,
          amount,
          category,
          description:
            typeof t.description === "string"
              ? t.description.trim().slice(0, 200)
              : "",
          date: t.date,
        };
      })
      .filter((row): row is NonNullable<typeof row> => row !== null);

    if (validRows.length === 0) {
      return NextResponse.json(
        { success: false, message: "No valid transactions to import." },
        { status: 400 },
      );
    }

    const db = await getDb();
    const categoryMap = await ensureCategoriesBatch(
      db,
      user.userId,
      validRows.map((r) => ({ name: r.category, type: r.type })),
    );

    const batchId = crypto.randomUUID();
    const now = new Date();

    const docs = validRows.map((row) => ({
      userId: user.userId,
      type: row.type,
      amount: row.amount,
      categoryId: categoryMap.get(`${row.type}:${row.category}`),
      category: row.category,
      description: row.description,
      notes: "",
      date: parseValidDate(row.date, now),
      source: "import",
      batchId,
      createdAt: now,
      updatedAt: now,
    }));

    const result = await db.collection("transactions").insertMany(docs);

    return NextResponse.json(
      {
        success: true,
        inserted: result.insertedCount,
        batchId,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("POST /api/import/confirm error:", error);
    return NextResponse.json(
      { success: false, message: "Server error during import." },
      { status: 500 },
    );
  }
}
