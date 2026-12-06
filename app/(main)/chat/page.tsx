"use client";

import React, { useEffect, useState, useRef, useCallback } from "react";
import {
  Send,
  Plus,
  MessageSquare,
  Trash2,
  Loader2,
  PanelLeftClose,
  PanelLeftOpen,
  ArrowDown,
  User,
  Zap,
  TrendingUp,
  PiggyBank,
  Target,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toaster";
import { useAuth } from "@/hooks/use-auth";
import { apiFetch } from "@/lib/client/api-client";
import {
  AssistantAvatar,
  renderMarkdown,
  TypingIndicator,
} from "@/components/chat/MarkdownContent";
import type { ChatConversation, ChatMessage } from "@/lib/types";

const SUGGESTED_PROMPTS = [
  {
    icon: TrendingUp,
    title: "Monthly Overview",
    prompt: "Give me a detailed overview of my spending this month.",
    gradient: "from-primary/20 to-primary/5",
    iconColor: "text-primary",
  },
  {
    icon: PiggyBank,
    title: "Savings Tips",
    prompt: "Where can I cut back and save more money?",
    gradient: "from-teal-500/20 to-teal-500/5",
    iconColor: "text-teal-500",
  },
  {
    icon: Target,
    title: "Budget Check",
    prompt: "Am I on track with my budgets this month?",
    gradient: "from-emerald-400/20 to-emerald-400/5",
    iconColor: "text-emerald-500",
  },
  {
    icon: Zap,
    title: "Smart Insights",
    prompt: "Analyze my spending patterns and give me insights.",
    gradient: "from-cyan-500/20 to-cyan-500/5",
    iconColor: "text-cyan-500",
  },
];

function formatTimeAgo(dateStr: string, nowMs: number | null): string {
  if (nowMs === null) return "";
  const diff = Math.max(0, nowMs - new Date(dateStr).getTime());
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export default function ChatPage() {
  const { user, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const sessionReady = !authLoading && !!user;

  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<
    string | null
  >(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [showScrollBtn, setShowScrollBtn] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [nowMs, setNowMs] = useState<number | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const updateNow = () => setNowMs(Date.now());
    const initTimer = setTimeout(updateNow, 0);
    const interval = setInterval(updateNow, 60000);
    return () => {
      clearTimeout(initTimer);
      clearInterval(interval);
    };
  }, []);

  const fetchConversations = useCallback(async () => {
    if (!user) return;
    try {
      const res = await apiFetch("/api/chat/history");
      if (!res.ok) throw new Error("Failed to fetch conversations");
      const json = (await res.json()) as { conversations: ChatConversation[] };
      setConversations(json.conversations || []);
    } catch (e) {
      console.error("Failed to fetch conversations", e);
    } finally {
      setLoadingHistory(false);
    }
  }, [user]);

  useEffect(() => {
    if (authLoading || !user) return;
    const timer = setTimeout(() => void fetchConversations(), 0);
    return () => clearTimeout(timer);
  }, [authLoading, fetchConversations, user]);

  const loadConversation = useCallback(
    async (convId: string) => {
      if (!user) return;
      try {
        const res = await apiFetch(
          `/api/chat/history?conversationId=${encodeURIComponent(convId)}`,
        );
        if (!res.ok) throw new Error("Failed to load conversation");
        const json = (await res.json()) as {
          conversation?: { messages: ChatMessage[] };
        };
        const conv = json.conversation;
        if (conv) {
          setMessages(
            conv.messages.map((m) => ({
              id: m.id,
              role: m.role === "assistant" ? "assistant" : "user",
              content: m.content,
              createdAt: m.createdAt,
            })),
          );
          setActiveConversationId(convId);
        }
      } catch (e) {
        console.error("Failed to load conversation", e);
        toast({ title: "Failed to load conversation", variant: "error" });
      }
    },
    [toast, user],
  );

  const startNewChat = () => {
    setActiveConversationId(null);
    setMessages([]);
    setInput("");
    textareaRef.current?.focus();
  };

  const handleDeleteConversation = async (
    convId: string,
    e: React.MouseEvent,
  ) => {
    e.stopPropagation();
    try {
      const res = await apiFetch(
        `/api/chat/history?id=${encodeURIComponent(convId)}`,
        { method: "DELETE" },
      );
      if (!res.ok) throw new Error("Failed to delete conversation");
      setConversations((prev) => prev.filter((c) => c.id !== convId));
      if (activeConversationId === convId) startNewChat();
    } catch (err) {
      console.error("Failed to delete conversation", err);
      toast({ title: "Failed to delete conversation", variant: "error" });
    }
  };

  const scrollToBottom = useCallback((smooth = true) => {
    messagesEndRef.current?.scrollIntoView({
      behavior: smooth ? "smooth" : "instant",
    });
  }, []);

  useEffect(() => {
    scrollToBottom(false);
  }, [messages.length, scrollToBottom]);

  const handleScroll = useCallback(() => {
    const el = chatContainerRef.current;
    if (!el) return;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
    setShowScrollBtn(!atBottom);
  }, []);

  const sendMessage = async (text?: string) => {
    const msgText = (text || input).trim();
    if (!msgText || isStreaming || !sessionReady) return;

    const userMsg: ChatMessage = { role: "user", content: msgText };
    setMessages((prev) => [
      ...prev,
      userMsg,
      { role: "assistant", content: "" },
    ]);
    setInput("");
    setIsStreaming(true);

    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }

    try {
      const res = await apiFetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: msgText,
          conversationId: activeConversationId,
        }),
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => null);
        throw new Error(errJson?.message || "Chat request failed");
      }

      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      if (!reader) throw new Error("No reader");

      let accumulated = "";
      let sseBuffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        sseBuffer += decoder.decode(value, { stream: true });
        const lines = sseBuffer.split("\n");
        sseBuffer = lines.pop() ?? "";

        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line.startsWith("data: ")) continue;

          try {
            const payload = JSON.parse(line.slice(6));

            if (payload.error) {
              throw new Error(payload.error);
            }

            if (payload.done) {
              if (payload.conversationId) {
                setActiveConversationId(payload.conversationId);
                void fetchConversations();
              }
              break;
            }

            if (payload.text) {
              accumulated += payload.text;
              const currentAccum = accumulated;
              setMessages((prev) => {
                const updated = [...prev];
                updated[updated.length - 1] = {
                  role: "assistant",
                  content: currentAccum,
                };
                return updated;
              });
            }
          } catch (parseErr) {
            if (parseErr instanceof SyntaxError) continue;
            throw parseErr;
          }
        }
      }
    } catch (err) {
      console.error("Send message error:", err);
      const errMsg =
        err instanceof Error
          ? err.message
          : "Sorry, I encountered an error. Please try again.";
      setMessages((prev) => {
        const updated = [...prev];
        updated[updated.length - 1] = {
          role: "assistant",
          content: errMsg,
        };
        return updated;
      });
    } finally {
      setIsStreaming(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendMessage();
    }
  };

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    const el = e.target;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  };

  const filteredConversations = conversations.filter((conv) =>
    conv.title.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  return (
    <div className="h-[calc(100svh-3.5rem)] -m-6 md:-m-8">
      <div
        className="flex h-full overflow-hidden border border-border/60 bg-background/80 shadow-[0_24px_70px_-35px_rgba(15,23,42,0.35)] backdrop-blur-xl relative"
        style={{
          background:
            "linear-gradient(180deg, color-mix(in oklch, var(--card), white 6%) 0%, color-mix(in oklch, var(--card), var(--background) 16%) 100%)",
        }}
      >
        {sidebarOpen && (
          <div
            className="absolute inset-0 z-20 bg-background/50 backdrop-blur-sm md:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        <div
          className={`flex flex-col border-r border-border/60 shrink-0 min-h-0 transition-transform duration-300 ease-in-out md:transition-all overflow-hidden absolute md:relative z-30 h-full ${
            sidebarOpen
              ? "w-[280px] md:w-[20rem] translate-x-0"
              : "w-[280px] md:w-0 -translate-x-full md:translate-x-0"
          }`}
          style={{
            background:
              "linear-gradient(180deg, color-mix(in oklch, var(--card), white 4%) 0%, color-mix(in oklch, var(--card), var(--background) 30%) 100%)",
          }}
        >
          <div className="px-4 pt-5 pb-3 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-foreground tracking-tight">
                Conversations
              </span>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 rounded-xl hover:bg-primary/15 md:hidden"
                  onClick={() => setSidebarOpen(false)}
                >
                  <PanelLeftClose className="w-4 h-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 rounded-xl hover:bg-primary/15 transition-all duration-300 hover:scale-105"
                  onClick={startNewChat}
                  title="New Chat"
                >
                  <Plus className="w-4 h-4 text-primary" />
                </Button>
              </div>
            </div>

            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground/60" />
              <input
                type="text"
                placeholder="Search conversations…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-background/60 border border-border/50 placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-primary/30 focus:border-primary/40 transition-all"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-2 pb-2 space-y-0.5 scrollbar-thin">
            {loadingHistory ? (
              <div className="flex flex-col items-center justify-center py-12 gap-3">
                <Loader2 className="w-5 h-5 animate-spin text-primary/50" />
                <p className="text-xs text-muted-foreground/60">
                  Loading chats…
                </p>
              </div>
            ) : filteredConversations.length === 0 ? (
              <div className="text-center py-12 px-4">
                <div
                  className="w-14 h-14 rounded-2xl mx-auto mb-3 flex items-center justify-center"
                  style={{
                    background:
                      "linear-gradient(135deg, color-mix(in oklch, var(--primary), transparent 85%) 0%, color-mix(in oklch, var(--primary), transparent 95%) 100%)",
                  }}
                >
                  <MessageSquare className="w-6 h-6 text-primary/40" />
                </div>
                <p className="text-xs font-medium text-muted-foreground/70 mb-1">
                  {searchQuery ? "No results found" : "No conversations yet"}
                </p>
                <p className="text-[10px] text-muted-foreground/50">
                  {searchQuery
                    ? "Try a different search"
                    : "Start a new chat to begin"}
                </p>
              </div>
            ) : (
              filteredConversations.map((conv) => (
                <div
                  key={conv.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => loadConversation(conv.id)}
                  onKeyDown={(e) =>
                    e.key === "Enter" && loadConversation(conv.id)
                  }
                  className={`group w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm cursor-pointer transition-all duration-300 ease-out relative overflow-hidden ${
                    activeConversationId === conv.id
                      ? "bg-primary/10 text-foreground border border-primary/20 shadow-[0_2px_10px_color-mix(in_oklch,var(--primary),transparent_90%)]"
                      : "text-muted-foreground hover:text-foreground hover:bg-card/80 border border-transparent"
                  }`}
                >
                  <div
                    className={`flex items-center justify-center w-7 h-7 rounded-lg shrink-0 transition-colors ${
                      activeConversationId === conv.id
                        ? "bg-primary/15"
                        : "bg-muted/50 group-hover:bg-primary/10"
                    }`}
                  >
                    <MessageSquare
                      className={`w-3.5 h-3.5 transition-colors ${
                        activeConversationId === conv.id
                          ? "text-primary"
                          : "text-muted-foreground/50 group-hover:text-primary/70"
                      }`}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p
                      className={`truncate text-[13px] leading-tight ${
                        activeConversationId === conv.id
                          ? "font-semibold"
                          : "font-medium"
                      }`}
                    >
                      {conv.title}
                    </p>
                    <p className="text-[10px] opacity-50 mt-0.5">
                      {formatTimeAgo(conv.updatedAt, nowMs)}
                    </p>
                  </div>
                  <button
                    onClick={(e) => handleDeleteConversation(conv.id, e)}
                    className="opacity-0 group-hover:opacity-100 transition-all duration-200 p-1.5 hover:bg-destructive/10 hover:text-destructive rounded-lg"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="px-4 py-3 border-t border-border/40">
            <p className="text-[10px] text-muted-foreground/40 text-center">
              {conversations.length} conversation
              {conversations.length !== 1 ? "s" : ""}
            </p>
          </div>
        </div>

        <div className="flex-1 flex flex-col min-w-0 min-h-0 relative">
          <div
            className="absolute inset-0 pointer-events-none opacity-25"
            style={{
              backgroundImage:
                "radial-gradient(color-mix(in oklch, var(--primary), transparent 96%) 1px, transparent 1px)",
              backgroundSize: "26px 26px",
            }}
          />

          <div className="absolute top-4 left-4 z-20">
            <Button
              variant="outline"
              size="icon"
              className="h-9 w-9 shrink-0 rounded-xl bg-background/40 backdrop-blur-md border-border/50 hover:bg-primary/10 transition-colors shadow-sm"
              onClick={() => setSidebarOpen(!sidebarOpen)}
            >
              {sidebarOpen ? (
                <PanelLeftClose className="w-4 h-4" />
              ) : (
                <PanelLeftOpen className="w-4 h-4" />
              )}
            </Button>
          </div>

          <div
            ref={chatContainerRef}
            onScroll={handleScroll}
            className="relative z-10 flex-1 overflow-y-auto scroll-smooth min-h-0"
          >
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full max-w-4xl mx-auto text-center px-4 md:px-6 py-6 mt-8 md:mt-0">
                <h2 className="text-xl md:text-2xl font-bold text-foreground mb-2 tracking-tight">
                  Hi! I&apos;m your Financial Advisor
                </h2>
                <p className="text-sm text-muted-foreground mb-6 max-w-md leading-relaxed">
                  I have real-time access to your financial data and can query
                  custom date ranges or set budgets and goals for you.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-lg">
                  {SUGGESTED_PROMPTS.map((sp) => {
                    const Icon = sp.icon;
                    return (
                      <button
                        key={sp.title}
                        onClick={() => void sendMessage(sp.prompt)}
                        className="group relative flex items-start gap-3 p-4 rounded-2xl bg-card/60 border border-border/40 hover:border-primary/40 hover:shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:-translate-y-0.5 transition-all duration-300 text-left overflow-hidden"
                        style={{ backdropFilter: "blur(12px)" }}
                      >
                        <div
                          className={`absolute inset-0 bg-linear-to-br ${sp.gradient} opacity-0 group-hover:opacity-100 transition-opacity duration-300`}
                        />
                        <div
                          className={`relative z-10 flex items-center justify-center w-9 h-9 rounded-xl shrink-0 bg-linear-to-br ${sp.gradient} transition-transform duration-300 group-hover:scale-110`}
                        >
                          <Icon className={`w-4 h-4 ${sp.iconColor}`} />
                        </div>
                        <div className="relative z-10 min-w-0">
                          <p className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">
                            {sp.title}
                          </p>
                          <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2 leading-relaxed">
                            {sp.prompt}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="max-w-4xl mx-auto px-4 pt-14 pb-6 md:py-6 space-y-1">
                {messages.map((msg, idx) => (
                  <div
                    key={msg.id || idx}
                    className={`flex gap-3 py-3 animate-in fade-in slide-in-from-bottom-2 duration-300 ${
                      msg.role === "user" ? "justify-end" : "justify-start"
                    }`}
                  >
                    {msg.role === "assistant" && (
                      <div className="shrink-0 mt-1">
                        <AssistantAvatar size="sm" />
                      </div>
                    )}

                    <div
                      className={`max-w-[90%] md:max-w-[78%] rounded-2xl px-4 py-3 transition-all ${
                        msg.role === "user"
                          ? "rounded-br-[4px] text-primary-foreground shadow-md"
                          : "rounded-bl-[4px] border border-border/40 shadow-sm"
                      }`}
                      style={
                        msg.role === "user"
                          ? {
                              background:
                                "linear-gradient(135deg, var(--primary) 0%, color-mix(in oklch, var(--primary), black 20%) 100%)",
                              boxShadow:
                                "0 4px 15px color-mix(in oklch, var(--primary), transparent 60%)",
                            }
                          : {
                              background:
                                "color-mix(in oklch, var(--card), var(--background) 10%)",
                            }
                      }
                    >
                      {msg.role === "assistant" ? (
                        msg.content ? (
                          <div className="prose-sm">
                            {renderMarkdown(msg.content)}
                          </div>
                        ) : (
                          <TypingIndicator />
                        )
                      ) : (
                        <p className="text-sm leading-relaxed whitespace-pre-wrap">
                          {msg.content}
                        </p>
                      )}
                    </div>

                    {msg.role === "user" && (
                      <div className="shrink-0 mt-1">
                        <div
                          className="flex items-center justify-center w-8 h-8 rounded-xl overflow-hidden"
                          style={{
                            background:
                              "linear-gradient(135deg, var(--primary) 0%, color-mix(in oklch, var(--primary), black 25%) 100%)",
                          }}
                        >
                          <User className="w-4 h-4 text-primary-foreground" />
                        </div>
                      </div>
                    )}
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          {showScrollBtn && (
            <div className="absolute bottom-32 left-1/2 -translate-x-1/2 z-20 animate-in fade-in slide-in-from-bottom-2 duration-200">
              <Button
                variant="secondary"
                size="icon"
                className="rounded-full shadow-lg h-9 w-9 border border-border/50 hover:bg-primary/10 hover:border-primary/30 transition-all"
                onClick={() => scrollToBottom()}
              >
                <ArrowDown className="w-4 h-4" />
              </Button>
            </div>
          )}

          <div
            className="relative z-10 px-4 py-4 md:pb-6"
            style={{
              background:
                "linear-gradient(to top, var(--background) 40%, transparent)",
            }}
          >
            <div className="max-w-4xl mx-auto">
              <div className="relative flex items-end gap-2 p-1.5 rounded-3xl border border-border/40 bg-card/60 backdrop-blur-xl shadow-lg transition-all duration-300 focus-within:border-primary/50 focus-within:shadow-[0_8px_30px_color-mix(in_oklch,var(--primary),transparent_85%)] focus-within:-translate-y-1">
                <textarea
                  ref={textareaRef}
                  value={input}
                  onChange={handleInput}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask about your finances…"
                  disabled={isStreaming}
                  rows={1}
                  className="flex-1 resize-none rounded-2xl bg-transparent px-4 py-3 text-sm placeholder:text-muted-foreground/40 focus:outline-none disabled:opacity-50 transition-all max-h-40 scrollbar-thin leading-relaxed"
                />
                <Button
                  onClick={() => void sendMessage()}
                  disabled={!input.trim() || isStreaming}
                  size="icon"
                  className={`h-10 w-10 rounded-full shrink-0 flex items-center justify-center transition-all duration-300 ${
                    input.trim() && !isStreaming
                      ? "hover:scale-105 active:scale-95"
                      : "opacity-40 bg-muted cursor-not-allowed"
                  }`}
                  style={
                    input.trim() && !isStreaming
                      ? {
                          background:
                            "linear-gradient(135deg, var(--primary) 0%, color-mix(in oklch, var(--primary), black 20%) 100%)",
                          boxShadow:
                            "0 4px 15px color-mix(in oklch, var(--primary), transparent 50%)",
                          color: "var(--primary-foreground)",
                        }
                      : { color: "var(--foreground)" }
                  }
                >
                  {isStreaming ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                </Button>
              </div>
              <div className="flex items-center justify-center gap-2 mt-2.5">
                <p className="text-[10px] text-muted-foreground/50">
                  Moniley AI uses your financial data for personalized advice ·
                  Enter to send, Shift+Enter for new line
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
