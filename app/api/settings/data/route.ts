import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/server/auth";
import { getDb } from "@/lib/server/mongodb";

export async function DELETE(req: Request) {
  const authResult = await requireAuth(req);
  if (authResult.response) return authResult.response;
  const { user } = authResult;

  try {
    const url = new URL(req.url);
    const type = url.searchParams.get("type");
    const db = await getDb();

    if (type === "reset") {
      await Promise.all([
        db.collection("transactions").deleteMany({ userId: user.userId }),
        db.collection("budgets").deleteMany({ userId: user.userId }),
        db.collection("goals").deleteMany({ userId: user.userId }),
        db.collection("chat_conversations").deleteMany({ userId: user.userId }),
        db
          .collection("categories")
          .deleteMany({ userId: user.userId, isDefault: { $ne: true } }),
      ]);
      return NextResponse.json({
        success: true,
        message: "Data reset successfully",
      });
    }

    if (type === "account") {
      await Promise.all([
        db.collection("users").deleteOne({ email: user.userId }),
        db.collection("transactions").deleteMany({ userId: user.userId }),
        db.collection("budgets").deleteMany({ userId: user.userId }),
        db.collection("goals").deleteMany({ userId: user.userId }),
        db.collection("chat_conversations").deleteMany({ userId: user.userId }),
        db.collection("categories").deleteMany({ userId: user.userId }),
      ]);
      return NextResponse.json({
        success: true,
        message: "Account data deleted successfully",
      });
    }

    return NextResponse.json(
      { success: false, message: "Invalid type" },
      { status: 400 },
    );
  } catch (error) {
    console.error("DELETE /api/settings/data error:", error);
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 },
    );
  }
}
