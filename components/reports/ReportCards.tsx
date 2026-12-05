"use client";

import React from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

export function SummaryCard({
  title,
  value,
  prevValue,
  icon,
  color,
  invertComparison,
}: {
  title: string;
  value: number;
  prevValue: number;
  icon: React.ReactNode;
  color: "emerald" | "rose" | "blue";
  invertComparison: boolean;
}) {
  const diff = value - prevValue;
  const percentage = prevValue !== 0 ? (diff / Math.abs(prevValue)) * 100 : 0;
  const isGood = invertComparison ? diff <= 0 : diff >= 0;

  const colorMap = {
    emerald: {
      bg: "bg-emerald-500/10",
      text: "text-emerald-600 dark:text-emerald-400",
      icon: "text-emerald-500",
    },
    rose: {
      bg: "bg-rose-500/10",
      text: "text-rose-600 dark:text-rose-400",
      icon: "text-rose-500",
    },
    blue: {
      bg: "bg-blue-500/10",
      text: "text-blue-600 dark:text-blue-400",
      icon: "text-blue-500",
    },
  };

  const c = colorMap[color];

  return (
    <Card className="relative overflow-hidden">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <div className={`p-1.5 rounded-lg ${c.bg}`}>
          <span className={c.icon}>{icon}</span>
        </div>
      </CardHeader>
      <CardContent>
        <div className={`text-2xl font-bold ${c.text}`}>
          ₹{Math.abs(value).toLocaleString("en-IN")}
        </div>
        {prevValue !== 0 && percentage !== 0 && (
          <div className="flex items-center gap-1 mt-1.5">
            {isGood ? (
              <ArrowUpRight className="h-3.5 w-3.5 text-emerald-500" />
            ) : (
              <ArrowDownRight className="h-3.5 w-3.5 text-rose-500" />
            )}
            <span
              className={`text-xs font-medium ${isGood ? "text-emerald-500" : "text-rose-500"}`}
            >
              {Math.abs(percentage).toFixed(1)}%
            </span>
            <span className="text-xs text-muted-foreground">
              vs last period
            </span>
          </div>
        )}
        {prevValue === 0 && (
          <p className="text-xs text-muted-foreground mt-1.5">
            No prior data to compare
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export function InsightCard({
  title,
  value,
  subtitle,
  icon,
  accent,
}: {
  title: string;
  value: string;
  subtitle: string;
  icon: React.ReactNode;
  accent: string;
}) {
  return (
    <Card>
      <CardContent className="pt-5 pb-4">
        <div className="flex items-center gap-2 text-muted-foreground mb-2">
          <span className={accent}>{icon}</span>
          <span className="text-xs font-medium uppercase tracking-wider">
            {title}
          </span>
        </div>
        <div className={`text-xl font-bold ${accent}`}>{value}</div>
        <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>
      </CardContent>
    </Card>
  );
}

export function BreakdownPieCard({
  title,
  description,
  dotColorClass,
  emptyLabel,
  items,
  total,
}: {
  title: string;
  description: string;
  dotColorClass: string;
  emptyLabel: string;
  items: Array<{ name: string; value: number; color: string }>;
  total: number;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <div className={`h-2 w-2 rounded-full ${dotColorClass}`} />
          {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <div className="flex h-48 items-center justify-center text-muted-foreground text-sm">
            {emptyLabel}
          </div>
        ) : (
          <div className="flex flex-col lg:flex-row items-center gap-4">
            <div className="w-full lg:w-1/2">
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={items}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={85}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {items.map((entry, index) => (
                      <Cell key={`${title}-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) =>
                      `₹${Number(value ?? 0).toLocaleString("en-IN")}`
                    }
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="w-full lg:w-1/2 space-y-2">
              {items.map((item) => (
                <div
                  key={item.name}
                  className="flex items-center justify-between text-sm"
                >
                  <div className="flex items-center gap-2">
                    <div
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="truncate max-w-36">{item.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium">
                      ₹{item.value.toLocaleString("en-IN")}
                    </span>
                    <span className="text-muted-foreground text-xs w-10 text-right">
                      {total > 0
                        ? `${((item.value / total) * 100).toFixed(0)}%`
                        : "0%"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
