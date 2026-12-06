import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/server/auth";
import { query } from "@/lib/server/db";
import { ensureUserRow } from "@/lib/server/users";
import {
  fromPaise,
  isValidUuid,
  parseNonNegativeAmount,
  parsePositiveAmount,
  parseValidIsoDate,
  toPaise,
} from "@/lib/server/validation";

interface GoalRow {
  id: string;
  name: string;
  target_amount_paise: string;
  current_amount_paise: string;
  category: string;
  deadline: string | null;
  created_at: string;
}

function mapGoal(row: GoalRow) {
  return {
    id: row.id,
    name: row.name,
    targetAmount: fromPaise(row.target_amount_paise),
    currentAmount: fromPaise(row.current_amount_paise),
    category: row.category,
    deadline: row.deadline ? String(row.deadline).slice(0, 10) : null,
    createdAt: row.created_at,
  };
}

export async function GET(req: Request) {
  const authResult = await requireAuth(req);
  if (authResult.response) return authResult.response;
  const { user } = authResult;

  try {
    const [goalsRes, totalsRes] = await Promise.all([
      query<GoalRow>(
        `
          SELECT
            id, name, target_amount_paise, current_amount_paise,
            category, deadline::text AS deadline, created_at
          FROM goals
          WHERE user_uid = $1
          ORDER BY created_at DESC
        `,
        [user.uid],
      ),
      query<{ income_paise: string; expense_paise: string }>(
        `
          SELECT
            COALESCE(SUM(CASE WHEN type = 'income' THEN amount_paise ELSE 0 END), 0) AS income_paise,
            COALESCE(SUM(CASE WHEN type = 'expense' THEN amount_paise ELSE 0 END), 0) AS expense_paise
          FROM transactions
          WHERE user_uid = $1
        `,
        [user.uid],
      ),
    ]);

    const totals = totalsRes.rows[0];
    const currentSavings =
      fromPaise(totals?.income_paise) - fromPaise(totals?.expense_paise);

    return NextResponse.json(
      {
        success: true,
        goals: goalsRes.rows.map(mapGoal),
        currentSavings,
      },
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

    await ensureUserRow(user);

    const parsedDeadline =
      typeof deadline === "string" && deadline.trim()
        ? parseValidIsoDate(deadline)
        : null;

    const res = await query<GoalRow>(
      `
        INSERT INTO goals (
          user_uid, name, target_amount_paise, current_amount_paise, category, deadline
        )
        VALUES ($1, $2, $3, $4, $5, $6::date)
        RETURNING
          id, name, target_amount_paise, current_amount_paise,
          category, deadline::text AS deadline, created_at
      `,
      [
        user.uid,
        trimmedName,
        toPaise(parsedTarget),
        toPaise(parsedCurrent),
        typeof category === "string" && category.trim()
          ? category.trim()
          : "General",
        parsedDeadline,
      ],
    );

    return NextResponse.json(
      { success: true, goal: mapGoal(res.rows[0]) },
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

export async function PATCH(req: Request) {
  const authResult = await requireAuth(req);
  if (authResult.response) return authResult.response;
  const { user } = authResult;

  try {
    const { id, deltaAmount, name, targetAmount, currentAmount, category, deadline } =
      await req.json();

    if (!isValidUuid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid or missing goal ID" },
        { status: 400 },
      );
    }

    if (deltaAmount !== undefined) {
      const parsedDelta = parsePositiveAmount(deltaAmount);
      if (parsedDelta === null) {
        return NextResponse.json(
          { success: false, message: "Contribution must be positive" },
          { status: 400 },
        );
      }

      const res = await query<GoalRow>(
        `
          UPDATE goals
          SET
            current_amount_paise = current_amount_paise + $3,
            updated_at = NOW()
          WHERE id = $1 AND user_uid = $2
          RETURNING
            id, name, target_amount_paise, current_amount_paise,
            category, deadline::text AS deadline, created_at
        `,
        [id, user.uid, toPaise(parsedDelta)],
      );

      if (res.rowCount === 0) {
        return NextResponse.json(
          { success: false, message: "Goal not found" },
          { status: 404 },
        );
      }

      return NextResponse.json(
        { success: true, goal: mapGoal(res.rows[0]) },
        { status: 200 },
      );
    }

    const sets: string[] = ["updated_at = NOW()"];
    const params: unknown[] = [id, user.uid];

    if (typeof name === "string" && name.trim()) {
      params.push(name.trim());
      sets.push(`name = $${params.length}`);
    }
    if (targetAmount !== undefined) {
      const parsed = parsePositiveAmount(targetAmount);
      if (parsed === null) {
        return NextResponse.json(
          { success: false, message: "targetAmount must be positive" },
          { status: 400 },
        );
      }
      params.push(toPaise(parsed));
      sets.push(`target_amount_paise = $${params.length}`);
    }
    if (currentAmount !== undefined) {
      const parsed = parseNonNegativeAmount(currentAmount);
      if (parsed === null) {
        return NextResponse.json(
          { success: false, message: "currentAmount must be non-negative" },
          { status: 400 },
        );
      }
      params.push(toPaise(parsed));
      sets.push(`current_amount_paise = $${params.length}`);
    }
    if (typeof category === "string") {
      params.push(category.trim() || "General");
      sets.push(`category = $${params.length}`);
    }
    if (deadline !== undefined) {
      params.push(
        typeof deadline === "string" && deadline.trim()
          ? parseValidIsoDate(deadline)
          : null,
      );
      sets.push(`deadline = $${params.length}::date`);
    }

    const res = await query<GoalRow>(
      `
        UPDATE goals
        SET ${sets.join(", ")}
        WHERE id = $1 AND user_uid = $2
        RETURNING
          id, name, target_amount_paise, current_amount_paise,
          category, deadline::text AS deadline, created_at
      `,
      params,
    );

    if (res.rowCount === 0) {
      return NextResponse.json(
        { success: false, message: "Goal not found" },
        { status: 404 },
      );
    }

    return NextResponse.json(
      { success: true, goal: mapGoal(res.rows[0]) },
      { status: 200 },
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
    const id = url.searchParams.get("id");

    if (!isValidUuid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid or missing goal ID" },
        { status: 400 },
      );
    }

    const res = await query(
      `DELETE FROM goals WHERE id = $1 AND user_uid = $2`,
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
    console.error("DELETE /api/goals error:", error);
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 },
    );
  }
}
