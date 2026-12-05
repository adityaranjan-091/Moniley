import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/server/auth";
import { getDb } from "@/lib/server/mongodb";
import { parseObjectId } from "@/lib/server/validation";

export async function GET(req: Request) {
  const authResult = await requireAuth(req);
  if (authResult.response) return authResult.response;
  const { user } = authResult;

  try {
    const url = new URL(req.url);
    const conversationId = url.searchParams.get("conversationId");
    const db = await getDb();

    if (conversationId) {
      const objectId = parseObjectId(conversationId);
      if (!objectId) {
        return NextResponse.json(
          { success: false, message: "Invalid conversationId" },
          { status: 400 },
        );
      }

      const conversation = await db.collection("chat_conversations").findOne({
        _id: objectId,
        userId: user.userId,
      });

      if (!conversation) {
        return NextResponse.json(
          { success: false, message: "Conversation not found" },
          { status: 404 },
        );
      }

      return NextResponse.json(
        { success: true, conversation },
        { status: 200 },
      );
    }

    const conversations = await db
      .collection("chat_conversations")
      .find({ userId: user.userId })
      .project({ title: 1, createdAt: 1, updatedAt: 1 })
      .sort({ updatedAt: -1 })
      .limit(50)
      .toArray();

    return NextResponse.json(
      { success: true, conversations },
      { status: 200 },
    );
  } catch (error) {
    console.error("GET /api/chat/history error:", error);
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
    const objectId = parseObjectId(url.searchParams.get("id"));

    if (!objectId) {
      return NextResponse.json(
        { success: false, message: "Invalid or missing conversation id" },
        { status: 400 },
      );
    }

    const db = await getDb();
    const result = await db
      .collection("chat_conversations")
      .deleteOne({ _id: objectId, userId: user.userId });

    if (result.deletedCount === 1) {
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
    console.error("DELETE /api/chat/history error:", error);
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 },
    );
  }
}
