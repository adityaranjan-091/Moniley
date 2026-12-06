import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/server/auth";
import { query, withTransaction } from "@/lib/server/db";

export async function DELETE(req: Request) {
  const authResult = await requireAuth(req);
  if (authResult.response) return authResult.response;
  const { user } = authResult;

  try {
    const url = new URL(req.url);
    const type = url.searchParams.get("type");

    if (type === "reset") {
      await withTransaction(async (client) => {
        await client.query(`DELETE FROM transactions WHERE user_uid = $1`, [
          user.uid,
        ]);
        await client.query(`DELETE FROM budgets WHERE user_uid = $1`, [
          user.uid,
        ]);
        await client.query(`DELETE FROM goals WHERE user_uid = $1`, [
          user.uid,
        ]);
        await client.query(
          `DELETE FROM chat_conversations WHERE user_uid = $1`,
          [user.uid],
        );
        await client.query(
          `DELETE FROM categories WHERE user_uid = $1 AND is_default = FALSE`,
          [user.uid],
        );
      });

      return NextResponse.json({ success: true });
    }

    if (type === "account") {
      await query(`DELETE FROM users WHERE uid = $1`, [user.uid]);
      return NextResponse.json({ success: true });
    }

    return NextResponse.json(
      { error: "Invalid delete type. Expected 'reset' or 'account'." },
      { status: 400 },
    );
  } catch (err) {
    console.error("Failed to delete user data:", err);
    return NextResponse.json(
      { error: "Failed to delete user data" },
      { status: 500 },
    );
  }
}
