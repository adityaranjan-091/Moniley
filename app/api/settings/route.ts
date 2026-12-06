import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/server/auth";
import { query, withTransaction } from "@/lib/server/db";
import { ensureUserRow } from "@/lib/server/users";
import type { UserSettings } from "@/lib/types";

export async function GET(req: Request) {
  const authResult = await requireAuth(req);
  if (authResult.response) return authResult.response;
  const { user } = authResult;

  try {
    await ensureUserRow(user);
    const res = await query<{ settings: UserSettings | null }>(
      `SELECT settings FROM users WHERE uid = $1`,
      [user.uid],
    );
    return NextResponse.json({
      success: true,
      settings: res.rows[0]?.settings || {},
    });
  } catch (err) {
    console.error("Failed to fetch settings:", err);
    return NextResponse.json(
      { error: "Failed to fetch settings" },
      { status: 500 },
    );
  }
}

export async function PATCH(req: Request) {
  const authResult = await requireAuth(req);
  if (authResult.response) return authResult.response;
  const { user } = authResult;

  try {
    const body = (await req.json()) as UserSettings;
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Invalid settings payload" },
        { status: 400 },
      );
    }

    await ensureUserRow(user);

    const updatedSettings = await withTransaction(async (client) => {
      const currentRes = await client.query<{ settings: UserSettings | null }>(
        `SELECT settings FROM users WHERE uid = $1 FOR UPDATE`,
        [user.uid],
      );
      const current = currentRes.rows[0]?.settings || {};

      const merged: UserSettings = {
        ...current,
        ...(body.general
          ? { general: { ...current.general, ...body.general } }
          : {}),
        ...(body.notifications
          ? {
              notifications: {
                ...current.notifications,
                ...body.notifications,
              },
            }
          : {}),
      };

      await client.query(
        `UPDATE users
         SET settings = $2::jsonb, updated_at = NOW()
         WHERE uid = $1`,
        [user.uid, JSON.stringify(merged)],
      );

      return merged;
    });

    return NextResponse.json({
      success: true,
      settings: updatedSettings,
    });
  } catch (err) {
    console.error("Failed to update settings:", err);
    return NextResponse.json(
      { error: "Failed to update settings" },
      { status: 500 },
    );
  }
}
