import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/server/auth";
import { ensureCategory } from "@/lib/server/categories";
import { query } from "@/lib/server/db";
import { ensureUserRow } from "@/lib/server/users";
import {
  fromPaise,
  isValidUuid,
  parsePositiveAmount,
  parseValidIsoDate,
  toPaise,
} from "@/lib/server/validation";

interface TransactionRow {
  id: string;
  type: "income" | "expense";
  amount_paise: string;
  category_id: string | null;
  category_name: string;
  description: string;
  notes: string;
  date: string;
  source: string;
  batch_id: string | null;
  created_at: string;
}

function mapTransaction(row: TransactionRow) {
  return {
    id: row.id,
    type: row.type,
    amount: fromPaise(row.amount_paise),
    categoryId: row.category_id,
    category: row.category_name,
    description: row.description,
    notes: row.notes,
    date:
      typeof row.date === "string"
        ? row.date.slice(0, 10)
        : new Date(row.date).toISOString().slice(0, 10),
    source: row.source,
    batchId: row.batch_id,
    createdAt: row.created_at,
  };
}

export async function GET(req: Request) {
  const authResult = await requireAuth(req);
  if (authResult.response) return authResult.response;
  const { user } = authResult;

  try {
    const url = new URL(req.url);
    const type = url.searchParams.get("type");
    const startDate = url.searchParams.get("startDate");
    const endDate = url.searchParams.get("endDate");
    const rawLimit = Number.parseInt(url.searchParams.get("limit") || "", 10);
    const rawOffset = Number.parseInt(url.searchParams.get("offset") || "", 10);

    const conditions = ["user_uid = $1"];
    const params: unknown[] = [user.uid];

    if (type === "income" || type === "expense") {
      params.push(type);
      conditions.push(`type = $${params.length}::transaction_type`);
    }
    if (startDate && /^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
      params.push(startDate);
      conditions.push(`date >= $${params.length}::date`);
    }
    if (endDate && /^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
      params.push(endDate);
      conditions.push(`date <= $${params.length}::date`);
    }

    let limitClause = "";
    if (Number.isFinite(rawLimit) && rawLimit > 0) {
      params.push(Math.min(rawLimit, 5000));
      limitClause += ` LIMIT $${params.length}`;
    }
    if (Number.isFinite(rawOffset) && rawOffset >= 0) {
      params.push(rawOffset);
      limitClause += ` OFFSET $${params.length}`;
    }

    const res = await query<TransactionRow>(
      `
        SELECT
          id,
          type::text AS type,
          amount_paise,
          category_id,
          category_name,
          description,
          notes,
          date::text AS date,
          source,
          batch_id,
          created_at
        FROM transactions
        WHERE ${conditions.join(" AND ")}
        ORDER BY date DESC, created_at DESC
        ${limitClause}
      `,
      params,
    );

    return NextResponse.json(
      { success: true, transactions: res.rows.map(mapTransaction) },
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

export async function POST(req: Request) {
  const authResult = await requireAuth(req);
  if (authResult.response) return authResult.response;
  const { user } = authResult;

  try {
    const { type, amount, category, date, description, notes } =
      await req.json();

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

    await ensureUserRow(user);

    const categoryName =
      typeof category === "string" && category.trim()
        ? category.trim()
        : "Other";
    const categoryId = await ensureCategory(user.uid, categoryName, type);

    const res = await query<TransactionRow>(
      `
        INSERT INTO transactions (
          user_uid, category_id, category_name, type, amount_paise,
          description, notes, date, source
        )
        VALUES ($1, $2, $3, $4::transaction_type, $5, $6, $7, $8::date, 'manual')
        RETURNING
          id, type::text AS type, amount_paise, category_id, category_name,
          description, notes, date::text AS date, source, batch_id, created_at
      `,
      [
        user.uid,
        categoryId,
        categoryName,
        type,
        toPaise(parsedAmount),
        typeof description === "string" ? description.trim() : "",
        typeof notes === "string" ? notes.trim() : "",
        parseValidIsoDate(date),
      ],
    );

    return NextResponse.json(
      { success: true, transaction: mapTransaction(res.rows[0]) },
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

export async function PATCH(req: Request) {
  const authResult = await requireAuth(req);
  if (authResult.response) return authResult.response;
  const { user } = authResult;

  try {
    const { id, type, amount, category, date, description, notes } =
      await req.json();

    if (!isValidUuid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid transaction ID" },
        { status: 400 },
      );
    }

    const existing = await query<{ type: "income" | "expense" }>(
      `SELECT type::text AS type FROM transactions WHERE id = $1 AND user_uid = $2`,
      [id, user.uid],
    );
    if (existing.rowCount === 0) {
      return NextResponse.json(
        { success: false, message: "Transaction not found" },
        { status: 404 },
      );
    }

    const txType =
      type === "income" || type === "expense" ? type : existing.rows[0].type;

    const parsedAmount = parsePositiveAmount(amount);
    if (parsedAmount === null) {
      return NextResponse.json(
        { success: false, message: "Amount must be a positive number" },
        { status: 400 },
      );
    }

    const categoryName =
      typeof category === "string" && category.trim()
        ? category.trim()
        : "Other";
    const categoryId = await ensureCategory(user.uid, categoryName, txType);

    const res = await query<TransactionRow>(
      `
        UPDATE transactions
        SET
          category_id = $3,
          category_name = $4,
          type = $5::transaction_type,
          amount_paise = $6,
          description = $7,
          notes = $8,
          date = $9::date,
          updated_at = NOW()
        WHERE id = $1 AND user_uid = $2
        RETURNING
          id, type::text AS type, amount_paise, category_id, category_name,
          description, notes, date::text AS date, source, batch_id, created_at
      `,
      [
        id,
        user.uid,
        categoryId,
        categoryName,
        txType,
        toPaise(parsedAmount),
        typeof description === "string" ? description.trim() : "",
        typeof notes === "string" ? notes.trim() : "",
        parseValidIsoDate(date),
      ],
    );

    return NextResponse.json(
      { success: true, transaction: mapTransaction(res.rows[0]) },
      { status: 200 },
    );
  } catch (error) {
    console.error("PATCH /api/transactions error:", error);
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
    const id = url.searchParams.get("id");

    if (!isValidUuid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid or missing transaction ID" },
        { status: 400 },
      );
    }

    const res = await query(
      `DELETE FROM transactions WHERE id = $1 AND user_uid = $2`,
      [id, user.uid],
    );

    if (res.rowCount === 1) {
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
