"use client";

import React from "react";
import { Bot } from "lucide-react";

export function renderMarkdown(text: string): React.ReactNode[] {
  const lines = text.split("\n");
  const elements: React.ReactNode[] = [];
  let listItems: React.ReactNode[] = [];
  let listKey = 0;

  const flushList = () => {
    if (listItems.length > 0) {
      elements.push(
        <ul
          key={`list-${listKey++}`}
          className="my-2 ml-4 space-y-1.5 list-none"
        >
          {listItems}
        </ul>,
      );
      listItems = [];
    }
  };

  const processInline = (line: string): React.ReactNode[] => {
    const parts: React.ReactNode[] = [];
    const regex = /(\*\*(.+?)\*\*)|(`(.+?)`)/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = regex.exec(line)) !== null) {
      if (match.index > lastIndex) {
        parts.push(line.slice(lastIndex, match.index));
      }
      if (match[2]) {
        parts.push(
          <strong key={match.index} className="font-semibold text-foreground">
            {match[2]}
          </strong>,
        );
      } else if (match[4]) {
        parts.push(
          <code
            key={match.index}
            className="rounded-md bg-primary/10 px-1.5 py-0.5 text-xs font-mono text-primary border border-primary/10"
          >
            {match[4]}
          </code>,
        );
      }
      lastIndex = regex.lastIndex;
    }
    if (lastIndex < line.length) {
      parts.push(line.slice(lastIndex));
    }
    return parts.length > 0 ? parts : [line];
  };

  lines.forEach((line, idx) => {
    const trimmed = line.trim();

    if (trimmed === "") {
      flushList();
      elements.push(<div key={`br-${idx}`} className="h-2" />);
      return;
    }

    if (trimmed.startsWith("### ")) {
      flushList();
      elements.push(
        <h4
          key={idx}
          className="mt-4 mb-1.5 text-sm font-bold text-foreground flex items-center gap-2"
        >
          <span className="w-1 h-4 rounded-full bg-primary/60 shrink-0" />
          {processInline(trimmed.slice(4))}
        </h4>,
      );
      return;
    }

    if (trimmed.startsWith("## ")) {
      flushList();
      elements.push(
        <h3
          key={idx}
          className="mt-4 mb-1.5 text-base font-bold text-foreground flex items-center gap-2"
        >
          <span className="w-1.5 h-5 rounded-full bg-primary/60 shrink-0" />
          {processInline(trimmed.slice(3))}
        </h3>,
      );
      return;
    }

    if (
      trimmed.startsWith("- ") ||
      trimmed.startsWith("* ") ||
      /^\d+\.\s/.test(trimmed)
    ) {
      const content = trimmed.replace(/^[-*]\s|^\d+\.\s/, "");
      listItems.push(
        <li
          key={idx}
          className="text-sm leading-relaxed flex items-start gap-2"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-primary/50 mt-2 shrink-0" />
          <span>{processInline(content)}</span>
        </li>,
      );
      return;
    }

    flushList();
    elements.push(
      <p key={idx} className="text-sm leading-relaxed">
        {processInline(trimmed)}
      </p>,
    );
  });

  flushList();
  return elements;
}

export function TypingIndicator() {
  return (
    <div className="flex items-center gap-3 py-1">
      <div className="flex gap-1.5 items-center">
        {[0, 200, 400].map((delay) => (
          <span key={delay} className="relative flex h-2 w-2">
            <span
              className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary/40"
              style={{
                animationDuration: "1.4s",
                animationDelay: `${delay}ms`,
              }}
            />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-primary/70" />
          </span>
        ))}
      </div>
      <span className="text-xs text-muted-foreground animate-pulse">
        Analyzing your finances…
      </span>
    </div>
  );
}

export function AssistantAvatar({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const config = {
    sm: { container: "w-8 h-8 rounded-xl", icon: "w-4 h-4" },
    md: { container: "w-10 h-10 rounded-2xl", icon: "w-5 h-5" },
    lg: { container: "w-20 h-20 rounded-3xl", icon: "w-10 h-10" },
  };

  return (
    <div
      className={`flex items-center justify-center ${config[size].container}`}
      style={{
        background:
          "linear-gradient(145deg, var(--primary), color-mix(in oklch, var(--primary), black 25%))",
        boxShadow:
          "0 4px 14px color-mix(in oklch, var(--primary), transparent 65%)",
      }}
    >
      <Bot className={`${config[size].icon} text-primary-foreground`} />
    </div>
  );
}
