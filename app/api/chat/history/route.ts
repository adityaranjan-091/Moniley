import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/server/auth";
import { query } from "@/lib/server/db";
import { isValidUuid } from "@/lib/server/validation";

interface ConversationRow {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

interface MessageRow {
  id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
}

export async function GET(req: Request) {
  const authResult = await requireAuth(req);
  if (authResult.response) return authResult.response;
  const { user } = authResult;

  try {
    const url = new URL(req.url);
    const conversationId = url.searchParams.get("conversationId");

    if (conversationId) {
      if (!isValidUuid(conversationId)) {
        return NextResponse.json(
          { error: "Invalid conversation id" },
          { status: 400 },
        );
      }

      const convRes = await query<ConversationRow>(
        `SELECT id, title, created_at, updated_at
         FROM chat_conversations
         WHERE id = $1 AND user_uid = $2`,
        [conversationId, user.uid],
      );

      if (convRes.rows.length === 0) {
        return NextResponse.json(
          { error: "Conversation not found" },
          { status: 404 },
        );
      }

      const msgRes = await query<MessageRow>(
        `SELECT id, role, content, created_at
         FROM chat_messages
         WHERE conversation_id = $1 AND user_uid = $2
         ORDER BY created_at ASC`,
        [conversationId, user.uid],
      );

      const conv = convRes.rows[0];
      return NextResponse.json({
        success: true,
        conversation: {
          id: conv.id,
          title: conv.title,
          createdAt: conv.created_at,
          updatedAt: conv.updated_at,
          messages: msgRes.rows.map((m) => ({
            id: m.id,
            role: m.role,
            content: m.content,
            createdAt: m.created_at,
          })),
        },
      });
    }

    const listRes = await query<ConversationRow>(
      `SELECT id, title, created_at, updated_at
       FROM chat_conversations
       WHERE user_uid = $1
       ORDER BY updated_at DESC
       LIMIT 50`,
      [user.uid],
    );

    return NextResponse.json({
      success: true,
      conversations: listRes.rows.map((c) => ({
        id: c.id,
        title: c.title,
        createdAt: c.created_at,
        updatedAt: c.updated_at,
      })),
    });
  } catch (err) {
    console.error("Failed to fetch chat history:", err);
    return NextResponse.json(
      { error: "Failed to fetch chat history" },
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
        { error: "Invalid conversation id" },
        { status: 400 },
      );
    }

    const result = await query(
      `DELETE FROM chat_conversations WHERE id = $1 AND user_uid = $2`,
      [id, user.uid],
    );

    if ((result.rowCount ?? 0) === 0) {
      return NextResponse.json(
        { error: "Conversation not found" },
        { status: 404 },
      );
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Failed to delete chat conversation:", err);
    return NextResponse.json(
      { error: "Failed to delete chat conversation" },
      { status: 500 },
    );
  }
}
