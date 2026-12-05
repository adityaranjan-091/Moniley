import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/server/auth";
import { getDb } from "@/lib/server/mongodb";

export async function GET(req: Request) {
  const authResult = await requireAuth(req);
  if (authResult.response) return authResult.response;
  const { user } = authResult;

  try {
    const db = await getDb();
    const userDoc = await db
      .collection("users")
      .findOne({ email: user.userId }, { projection: { settings: 1 } });

    return NextResponse.json(
      { success: true, settings: userDoc?.settings || {} },
      { status: 200 },
    );
  } catch (error) {
    console.error("GET /api/settings error:", error);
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
    const { notifications, general } = await req.json();

    const setFields: Record<string, unknown> = {
      updatedAt: new Date(),
      email: user.email,
      firebaseUid: user.uid,
    };

    if (notifications && typeof notifications === "object") {
      setFields["settings.notifications"] = notifications;
    }
    if (general && typeof general === "object") {
      setFields["settings.general"] = general;
    }

    const db = await getDb();
    await db.collection("users").updateOne(
      { email: user.userId },
      {
        $set: setFields,
        $setOnInsert: { createdAt: new Date() },
      },
      { upsert: true },
    );

    return NextResponse.json({ success: true, message: "Settings updated" });
  } catch (error) {
    console.error("PATCH /api/settings error:", error);
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 },
    );
  }
}
