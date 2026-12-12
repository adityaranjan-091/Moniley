import type { PoolClient } from "pg";
import { query } from "@/lib/server/db";
import type { TransactionType } from "@/lib/types";

export async function ensureCategory(
  userUid: string,
  name: string,
  type: TransactionType,
  client?: PoolClient,
): Promise<string> {
  const cleanName = name.trim() || "Other";
  const color = type === "income" ? "#10b981" : "#8b5cf6";
  const icon = type === "income" ? "📈" : "📉";
  const runner = client
    ? (text: string, params?: unknown[]) =>
        client.query<{ id: string }>(text, params)
    : (text: string, params?: unknown[]) => query<{ id: string }>(text, params);

  const res = await runner(
    `
      INSERT INTO categories (user_uid, name, type, color, icon)
      VALUES ($1, $2, $3::transaction_type, $4, $5)
      ON CONFLICT (user_uid, name, type)
      DO UPDATE SET updated_at = NOW()
      RETURNING id
    `,
    [userUid, cleanName, type, color, icon],
  );

  return res.rows[0].id;
}

export async function ensureCategoriesBatch(
  client: PoolClient,
  userUid: string,
  items: Array<{ name: string; type: TransactionType }>,
): Promise<Map<string, string>> {
  const uniquePairs = new Map<
    string,
    { name: string; type: TransactionType }
  >();

  for (const item of items) {
    const cleanName = item.name.trim() || "Other";
    const key = `${item.type}:${cleanName}`;
    if (!uniquePairs.has(key)) {
      uniquePairs.set(key, { name: cleanName, type: item.type });
    }
  }

  const categoryMap = new Map<string, string>();
  if (uniquePairs.size === 0) return categoryMap;

  const names: string[] = [];
  const types: string[] = [];
  const colors: string[] = [];
  const icons: string[] = [];

  for (const { name, type } of uniquePairs.values()) {
    names.push(name);
    types.push(type);
    colors.push(type === "income" ? "#10b981" : "#8b5cf6");
    icons.push(type === "income" ? "📈" : "📉");
  }

  const res = await client.query<{
    id: string;
    name: string;
    type: TransactionType;
  }>(
    `
      INSERT INTO categories (user_uid, name, type, color, icon)
      SELECT $1, u.name, u.type::transaction_type, u.color, u.icon
      FROM UNNEST($2::text[], $3::text[], $4::text[], $5::text[])
        AS u(name, type, color, icon)
      ON CONFLICT (user_uid, name, type)
      DO UPDATE SET updated_at = NOW()
      RETURNING id, name, type::text AS type
    `,
    [userUid, names, types, colors, icons],
  );

  for (const row of res.rows) {
    categoryMap.set(`${row.type}:${row.name}`, row.id);
  }

  return categoryMap;
}
