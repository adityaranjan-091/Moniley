import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/server/auth";
import { query } from "@/lib/server/db";
import { ensureUserRow } from "@/lib/server/users";

export async function GET(req: Request) {
  const authResult = await requireAuth(req);
  if (authResult.response) return authResult.response;
  const { user } = authResult;

  try {
    await ensureUserRow(user);

    const [userRes, txCountRes, budgetCountRes] = await Promise.all([
      query<{
        name: string;
        email: string;
        image: string;
        created_at: string;
      }>(
        `SELECT name, email, image, created_at FROM users WHERE uid = $1`,
        [user.uid],
      ),
      query<{ count: number }>(
        `SELECT COUNT(*)::int AS count FROM transactions WHERE user_uid = $1`,
        [user.uid],
      ),
      query<{ count: number }>(
        `SELECT COUNT(*)::int AS count FROM budgets WHERE user_uid = $1`,
        [user.uid],
      ),
    ]);

    const u = userRes.rows[0];
    return NextResponse.json({
      success: true,
      data: {
        name: u?.name || user.name || "",
        email: u?.email || user.email,
        image: u?.image || "",
        memberSince: u?.created_at || new Date().toISOString(),
        transactionCount: txCountRes.rows[0]?.count || 0,
        budgetCount: budgetCountRes.rows[0]?.count || 0,
      },
    });
  } catch (error) {
    console.error("GET /api/profile error:", error);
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
    const body = await req.json().catch(() => ({}));
    const name = typeof body.name === "string" ? body.name.trim() : undefined;
    const image = typeof body.image === "string" ? body.image : undefined;

    await ensureUserRow(user, name, image);
    return NextResponse.json({ success: true, message: "Profile synced" });
  } catch (error) {
    console.error("POST /api/profile error:", error);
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
    const { name } = await req.json();
    const trimmedName = typeof name === "string" ? name.trim() : "";

    if (!trimmedName) {
      return NextResponse.json(
        { success: false, message: "Name is required" },
        { status: 400 },
      );
    }

    await ensureUserRow(user, trimmedName);
    await query(
      `UPDATE users SET name = $2, updated_at = NOW() WHERE uid = $1`,
      [user.uid, trimmedName],
    );

    return NextResponse.json({ success: true, message: "Profile updated" });
  } catch (error) {
    console.error("PATCH /api/profile error:", error);
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 },
    );
  }
}
