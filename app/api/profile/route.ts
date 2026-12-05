import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/server/auth";
import { getDb } from "@/lib/server/mongodb";

export async function GET(req: Request) {
  const authResult = await requireAuth(req);
  if (authResult.response) return authResult.response;
  const { user } = authResult;

  try {
    const db = await getDb();

    const [existingUser, transactionCount, budgetCount] = await Promise.all([
      db.collection("users").findOne({ email: user.userId }),
      db.collection("transactions").countDocuments({ userId: user.userId }),
      db.collection("budgets").countDocuments({ userId: user.userId }),
    ]);

    let userDoc = existingUser;
    if (!userDoc) {
      const now = new Date();
      await db.collection("users").updateOne(
        { email: user.userId },
        {
          $setOnInsert: {
            email: user.email,
            firebaseUid: user.uid,
            name: user.name || "",
            image: "",
            createdAt: now,
          },
          $set: { updatedAt: now },
        },
        { upsert: true },
      );
      userDoc = await db.collection("users").findOne({ email: user.userId });
    }

    const memberSince =
      userDoc?.createdAt || userDoc?._id?.getTimestamp() || new Date();

    return NextResponse.json({
      success: true,
      data: {
        name: userDoc?.name || user.name || "",
        email: userDoc?.email || user.email,
        image: userDoc?.image || "",
        memberSince,
        transactionCount,
        budgetCount,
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
    const name =
      typeof body.name === "string" ? body.name.trim() : user.name || "";
    const image = typeof body.image === "string" ? body.image : "";
    const now = new Date();

    const db = await getDb();
    await db.collection("users").updateOne(
      { email: user.userId },
      {
        $setOnInsert: {
          email: user.email,
          createdAt: now,
        },
        $set: {
          firebaseUid: user.uid,
          ...(name ? { name } : {}),
          ...(image ? { image } : {}),
          updatedAt: now,
        },
      },
      { upsert: true },
    );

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

    const db = await getDb();
    const now = new Date();
    await db.collection("users").updateOne(
      { email: user.userId },
      {
        $set: {
          name: trimmedName,
          email: user.email,
          firebaseUid: user.uid,
          updatedAt: now,
        },
        $setOnInsert: {
          createdAt: now,
        },
      },
      { upsert: true },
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
