import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/server/auth";
import { ensureCategoriesBatch } from "@/lib/server/categories";
import { withTransaction } from "@/lib/server/db";
import { ensureUserRow } from "@/lib/server/users";
import {
  parsePositiveAmount,
  parseValidIsoDate,
  toPaise,
} from "@/lib/server/validation";
import type { TransactionType } from "@/lib/types";

interface ImportRowInput {
  date?: unknown;
  description?: unknown;
  amount?: unknown;
  type?: unknown;
  category?: unknown;
}

interface NormalizedImportRow {
  date: string;
  description: string;
  amountPaise: number;
  type: TransactionType;
  category: string;
}

export async function POST(req: Request) {
  const authResult = await requireAuth(req);
  if (authResult.response) return authResult.response;
  const { user } = authResult;

  try {
    const body = (await req.json()) as { transactions?: ImportRowInput[] };
    const rawRows = body?.transactions;

    if (!Array.isArray(rawRows) || rawRows.length === 0) {
      return NextResponse.json(
        { error: "At least one transaction is required to import" },
        { status: 400 },
      );
    }

    if (rawRows.length > 1000) {
      return NextResponse.json(
        { error: "Maximum 1,000 transactions can be imported per batch" },
        { status: 400 },
      );
    }

    const normalized: NormalizedImportRow[] = [];
    for (const row of rawRows) {
      const amount = parsePositiveAmount(row?.amount);
      if (amount === null) continue;

      const type: TransactionType =
        row?.type === "income" ? "income" : "expense";
      const category =
        typeof row?.category === "string" && row.category.trim()
          ? row.category.trim().slice(0, 60)
          : "Other";
      const description =
        typeof row?.description === "string" && row.description.trim()
          ? row.description.trim().slice(0, 200)
          : "Imported transaction";

      normalized.push({
        date: parseValidIsoDate(row?.date),
        description,
        amountPaise: toPaise(amount),
        type,
        category,
      });
    }

    if (normalized.length === 0) {
      return NextResponse.json(
        { error: "No valid transactions with positive amounts to import" },
        { status: 400 },
      );
    }

    await ensureUserRow(user);
    const batchId = randomUUID();

    await withTransaction(async (client) => {
      const categoryMap = await ensureCategoriesBatch(
        client,
        user.uid,
        normalized.map((item) => ({ name: item.category, type: item.type })),
      );

      const categoryIds: Array<string | null> = [];
      const categoryNames: string[] = [];
      const types: string[] = [];
      const amountPaises: number[] = [];
      const descriptions: string[] = [];
      const dates: string[] = [];

      for (const item of normalized) {
        const key = `${item.type}:${item.category}`;
        categoryIds.push(categoryMap.get(key) ?? null);
        categoryNames.push(item.category);
        types.push(item.type);
        amountPaises.push(item.amountPaise);
        descriptions.push(item.description);
        dates.push(item.date);
      }

      await client.query(
        `
          INSERT INTO transactions (
            user_uid,
            category_id,
            category_name,
            type,
            amount_paise,
            description,
            notes,
            date,
            source,
            batch_id
          )
          SELECT
            $1,
            NULLIF(u.category_id, '')::uuid,
            u.category_name,
            u.type::transaction_type,
            u.amount_paise,
            u.description,
            '',
            u.date::date,
            'import',
            $8
          FROM UNNEST(
            $2::text[],
            $3::text[],
            $4::text[],
            $5::bigint[],
            $6::text[],
            $7::text[]
          ) AS u(category_id, category_name, type, amount_paise, description, date)
        `,
        [
          user.uid,
          categoryIds.map((id) => id ?? ""),
          categoryNames,
          types,
          amountPaises,
          descriptions,
          dates,
          batchId,
        ],
      );
    });

    return NextResponse.json(
      {
        success: true,
        inserted: normalized.length,
        batchId,
      },
      { status: 201 },
    );
  } catch (err) {
    console.error("Failed to confirm CSV import:", err);
    return NextResponse.json(
      { error: "Failed to import transactions" },
      { status: 500 },
    );
  }
}
