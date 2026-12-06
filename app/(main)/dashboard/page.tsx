"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  PiggyBank,
  AlertTriangle,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from "recharts";
import { useAuth } from "@/hooks/use-auth";
import { apiFetch } from "@/lib/client/api-client";
import type { DashboardData } from "@/lib/types";

interface BudgetAlert {
  id: string;
  category: string;
  percentage: number;
  spent: number;
  amount: number;
}

function DashboardContent() {
  const { user, loading: authLoading } = useAuth();
  const searchParams = useSearchParams();
  const search = (searchParams.get("search") || "").trim();

  const [data, setData] = useState<DashboardData | null>(null);
  const [budgetAlerts, setBudgetAlerts] = useState<BudgetAlert[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      const res = await apiFetch(
        `/api/dashboard${params.toString() ? `?${params.toString()}` : ""}`,
      );
      if (!res.ok) throw new Error("Failed to load dashboard");
      const json = (await res.json()) as {
        data: DashboardData & { budgetAlerts?: BudgetAlert[] };
      };
      setData(json.data);
      setBudgetAlerts(json.data.budgetAlerts || []);
    } catch (e) {
      console.error("Failed to load dashboard", e);
    } finally {
      setLoading(false);
    }
  }, [search, user]);

  useEffect(() => {
    if (authLoading || !user) return;
    const timer = setTimeout(() => void fetchData(), 0);
    return () => clearTimeout(timer);
  }, [authLoading, fetchData, user]);

  if (authLoading || loading) {
    return (
      <div className="p-8 text-center text-muted-foreground">
        Loading dashboard...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-8 text-center text-destructive">
        Failed to load data.
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-3xl font-bold">Welcome to Moniley</h1>
        {search && (
          <p className="text-sm text-muted-foreground">
            Filtering recent transactions by &ldquo;{search}&rdquo;
          </p>
        )}
      </div>

      {budgetAlerts.length > 0 && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-foreground">
                Budget Threshold Alert
              </p>
              <p className="text-xs text-muted-foreground">
                {budgetAlerts
                  .slice(0, 3)
                  .map(
                    (a) =>
                      `${a.category} (${a.percentage.toFixed(0)}%: ₹${a.spent.toLocaleString("en-IN")}/₹${a.amount.toLocaleString("en-IN")})`,
                  )
                  .join(" · ")}
              </p>
            </div>
          </div>
          <Link
            href="/budgets"
            className="text-xs font-semibold text-primary hover:underline shrink-0"
          >
            Review Budgets →
          </Link>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          title="Total Balance"
          value={data.totalBalance}
          icon={<Wallet className="h-4 w-4 text-muted-foreground" />}
        />
        <StatsCard
          title="Monthly Income"
          value={data.monthlyIncome}
          icon={<TrendingUp className="h-4 w-4 text-emerald-500" />}
          textColor="text-emerald-500"
        />
        <StatsCard
          title="Monthly Expenses"
          value={data.monthlyExpense}
          icon={<TrendingDown className="h-4 w-4 text-rose-500" />}
          textColor="text-rose-500"
        />
        <StatsCard
          title="Net Savings"
          value={data.netSavings}
          icon={<PiggyBank className="h-4 w-4 text-blue-500" />}
          textColor={data.netSavings >= 0 ? "text-blue-500" : "text-rose-500"}
        />
      </div>

      <div className="grid gap-4 grid-cols-1 lg:grid-cols-7">
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Recent Transactions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.recentTransactions.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No recent transactions.
                </p>
              ) : (
                data.recentTransactions.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between border-b pb-2 last:border-0 last:pb-0"
                  >
                    <div className="space-y-1">
                      <p className="text-sm font-medium leading-none">
                        {t.description || t.category}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {t.category} • {new Date(t.date).toLocaleDateString()}
                      </p>
                    </div>
                    <div
                      className={`font-medium ${t.type === "income" ? "text-emerald-500" : ""}`}
                    >
                      {t.type === "income" ? "+" : "-"}₹
                      {t.amount.toLocaleString("en-IN")}
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Expense Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-75 w-full">
              {data.expenseBreakdown.length === 0 ? (
                <div className="flex h-full items-center justify-center text-muted-foreground text-sm">
                  No expenses this month.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={data.expenseBreakdown}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={2}
                      dataKey="value"
                    >
                      {data.expenseBreakdown.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) =>
                        `₹${Number(value || 0).toLocaleString("en-IN")}`
                      }
                    />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-muted-foreground">
          Loading dashboard...
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}

function StatsCard({
  title,
  value,
  icon,
  textColor,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  textColor?: string;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        {icon}
      </CardHeader>
      <CardContent>
        <div className={`text-2xl font-bold ${textColor ?? ""}`}>
          ₹{value.toLocaleString("en-IN")}
        </div>
      </CardContent>
    </Card>
  );
}
