import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/server/auth";
import { query } from "@/lib/server/db";
import { ensureUserRow } from "@/lib/server/users";
import { fromPaise, isValidUuid } from "@/lib/server/validation";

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

    await ensureUserRow(user);

    const existing = await query(
      `SELECT id FROM categories WHERE user_uid = $1 AND name = $2 AND type = $3::transaction_type`,
      [user.uid, trimmedName, type],
    );
    if ((existing.rowCount ?? 0) > 0) {
      return NextResponse.json(
        { success: false, message: "Category already exists" },
        { status: 409 },
      );
    }

    const res = await query<{
      id: string;
      name: string;
      type: "income" | "expense";
      color: string;
      icon: string;
      is_default: boolean;
      created_at: string;
    }>(
      `
        INSERT INTO categories (user_uid, name, type, color, icon)
        VALUES ($1, $2, $3::transaction_type, $4, $5)
        RETURNING id, name, type::text AS type, color, icon, is_default, created_at
      `,
      [
        user.uid,
        trimmedName,
        type,
        typeof color === "string" && color ? color : "#10b981",
        typeof icon === "string" && icon ? icon : "🪙",
      ],
    );

    const row = res.rows[0];
    return NextResponse.json(
      {
        success: true,
        category: {
          id: row.id,
          name: row.name,
          type: row.type,
          color: row.color,
          icon: row.icon,
          isDefault: row.is_default,
          createdAt: row.created_at,
        },
      },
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

    if (includeStats && (type === "income" || type === "expense")) {
      const res = await query<{
        id: string;
        name: string;
        type: "income" | "expense";
        color: string;
        icon: string;
        spent_paise: string;
      }>(
        `
          SELECT
            c.id,
            c.name,
            c.type::text AS type,
            c.color,
            c.icon,
            COALESCE(SUM(t.amount_paise), 0) AS spent_paise
          FROM categories c
          LEFT JOIN transactions t
            ON t.user_uid = c.user_uid
            AND t.type = c.type
            AND (t.category_id = c.id OR (t.category_id IS NULL AND t.category_name = c.name))
          WHERE c.user_uid = $1 AND c.type = $2::transaction_type
          GROUP BY c.id, c.name, c.type, c.color, c.icon
          ORDER BY c.name ASC
        `,
        [user.uid, type],
      );

      const totalSpent = res.rows.reduce(
        (sum, r) => sum + fromPaise(r.spent_paise),
        0,
      );
      const categories = res.rows.map((r) => {
        const spent = fromPaise(r.spent_paise);
        return {
          id: r.id,
          name: r.name,
          type: r.type,
          color: r.color,
          icon: r.icon,
          spent,
          percentage: totalSpent > 0 ? (spent / totalSpent) * 100 : 0,
        };
      });

      return NextResponse.json(
        { success: true, categories, totalSpent },
        { status: 200 },
      );
    }

    const conditions = ["user_uid = $1"];
    const params: unknown[] = [user.uid];
    if (type === "income" || type === "expense") {
      params.push(type);
      conditions.push(`type = $${params.length}::transaction_type`);
    }

    const res = await query<{
      id: string;
      name: string;
      type: "income" | "expense";
      color: string;
      icon: string;
      is_default: boolean;
      created_at: string;
    }>(
      `
        SELECT id, name, type::text AS type, color, icon, is_default, created_at
        FROM categories
        WHERE ${conditions.join(" AND ")}
        ORDER BY name ASC
      `,
      params,
    );

    return NextResponse.json(
      {
        success: true,
        categories: res.rows.map((r) => ({
          id: r.id,
          name: r.name,
          type: r.type,
          color: r.color,
          icon: r.icon,
          isDefault: r.is_default,
          createdAt: r.created_at,
        })),
      },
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
    const id = url.searchParams.get("id");

    if (!isValidUuid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid or missing category ID" },
        { status: 400 },
      );
    }

    const res = await query(
      `DELETE FROM categories WHERE id = $1 AND user_uid = $2`,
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
    console.error("DELETE /api/categories error:", error);
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 },
    );
  }
}
