import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/server/auth";
import { ensureCategory } from "@/lib/server/categories";
import { query } from "@/lib/server/db";
import { ensureUserRow } from "@/lib/server/users";
import {
  fromPaise,
  getCurrentMonthDateRange,
  isValidUuid,
  parsePositiveAmount,
  toPaise,
} from "@/lib/server/validation";

export async function GET(req: Request) {
  const authResult = await requireAuth(req);
  if (authResult.response) return authResult.response;
  const { user } = authResult;

  try {
    const { startDate, endDate } = getCurrentMonthDateRange();

    const res = await query<{
      id: string;
      category_id: string;
      category: string;
      category_color: string;
      category_icon: string;
      amount_paise: string;
      spent_paise: string;
    }>(
      `
        SELECT
          b.id,
          b.category_id,
          c.name AS category,
          c.color AS category_color,
          c.icon AS category_icon,
          b.amount_paise,
          COALESCE(SUM(t.amount_paise), 0) AS spent_paise
        FROM budgets b
        INNER JOIN categories c ON c.id = b.category_id
        LEFT JOIN transactions t
          ON t.user_uid = b.user_uid
          AND t.type = 'expense'
          AND t.date >= $2::date
          AND t.date <= $3::date
          AND (t.category_id = b.category_id OR (t.category_id IS NULL AND t.category_name = c.name))
        WHERE b.user_uid = $1
        GROUP BY b.id, b.category_id, c.name, c.color, c.icon, b.amount_paise
        ORDER BY c.name ASC
      `,
      [user.uid, startDate, endDate],
    );

    const budgets = res.rows.map((r) => {
      const amount = fromPaise(r.amount_paise);
      const spent = fromPaise(r.spent_paise);
      return {
        id: r.id,
        categoryId: r.category_id,
        category: r.category,
        categoryColor: r.category_color,
        categoryIcon: r.category_icon,
        amount,
        spent,
        percentage: amount > 0 ? (spent / amount) * 100 : 0,
      };
    });

    return NextResponse.json({ success: true, budgets }, { status: 200 });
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

    await ensureUserRow(user);
    const categoryId = await ensureCategory(user.uid, categoryName, "expense");

    await query(
      `
        INSERT INTO budgets (user_uid, category_id, amount_paise)
        VALUES ($1, $2, $3)
        ON CONFLICT (user_uid, category_id)
        DO UPDATE SET amount_paise = EXCLUDED.amount_paise, updated_at = NOW()
      `,
      [user.uid, categoryId, toPaise(parsedAmount)],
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
    const id = url.searchParams.get("id");

    if (!isValidUuid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid or missing budget ID" },
        { status: 400 },
      );
    }

    const res = await query(
      `DELETE FROM budgets WHERE id = $1 AND user_uid = $2`,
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
    console.error("DELETE /api/budgets error:", error);
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 },
    );
  }
}
