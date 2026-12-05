"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  PiggyBank,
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

function DashboardContent() {
  const { user, loading: authLoading } = useAuth();
  const searchParams = useSearchParams();
  const search = searchParams.get("search") || "";

  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await apiFetch(
        `/api/dashboard?search=${encodeURIComponent(search)}`,
      );
      const json = await res.json();
      if (json.success) {
        setData(json.data);
      }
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
      <h1 className="text-3xl font-bold">Welcome to Moniley</h1>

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
                    key={t._id}
                    className="flex items-center justify-between border-b pb-2 last:border-0 last:pb-0"
                  >
                    <div className="space-y-1">
                      <p className="text-sm font-medium leading-none">
                        {t.description || t.category}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(t.date).toLocaleDateString()}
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
