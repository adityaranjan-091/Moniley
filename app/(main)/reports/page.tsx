"use client";

import { useCallback, useEffect, useState } from "react";
import { format } from "date-fns";
import {
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import {
  Loader2,
  Download,
  TrendingUp,
  TrendingDown,
  PiggyBank,
  Receipt,
  Target,
  Flame,
  BarChart3,
  Activity,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  BreakdownPieCard,
  InsightCard,
  SummaryCard,
} from "@/components/reports/ReportCards";
import { useAuth } from "@/hooks/use-auth";
import { apiFetch } from "@/lib/client/api-client";
import { exportReportPdf } from "@/lib/client/pdf-export";
import type { ReportData } from "@/lib/types";

export default function ReportsPage() {
  const { user, loading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [reportType, setReportType] = useState<"monthly" | "yearly">("monthly");
  const [selectedMonth, setSelectedMonth] = useState<string>(() =>
    String(new Date().getMonth()),
  );
  const [selectedYear, setSelectedYear] = useState<string>(() =>
    String(new Date().getFullYear()),
  );
  const [chartView, setChartView] = useState<"bar" | "area">("bar");
  const [data, setData] = useState<ReportData | null>(null);

  const fetchReport = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const targetYear = Number.parseInt(selectedYear, 10);
      const targetMonth = Number.parseInt(selectedMonth, 10);
      const params = new URLSearchParams({
        type: reportType,
        year: String(targetYear),
        month: String(targetMonth),
      });
      const res = await apiFetch(`/api/reports?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to fetch report");
      const json = (await res.json()) as { data: ReportData };
      setData(json.data);
    } catch (error) {
      console.error("Failed to fetch report:", error);
    } finally {
      setLoading(false);
    }
  }, [reportType, selectedMonth, selectedYear, user]);

  useEffect(() => {
    if (authLoading || !user) return;
    const timer = setTimeout(() => void fetchReport(), 0);
    return () => clearTimeout(timer);
  }, [authLoading, fetchReport, user]);

  if ((authLoading || loading) && !data) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="animate-spin h-8 w-8 text-primary" />
          <p className="text-sm text-muted-foreground">
            Crunching your numbers...
          </p>
        </div>
      </div>
    );
  }

  const periodLabel =
    reportType === "monthly"
      ? format(
          new Date(parseInt(selectedYear, 10), parseInt(selectedMonth, 10)),
          "MMMM yyyy",
        )
      : selectedYear;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Financial Reports
          </h1>
          <p className="text-muted-foreground mt-1">
            {data ? (
              <>
                Insights for{" "}
                <span className="font-medium text-foreground">
                  {periodLabel}
                </span>
              </>
            ) : (
              "Visualize your financial health."
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={reportType}
            onValueChange={(v: "monthly" | "yearly") => setReportType(v)}
          >
            <SelectTrigger className="w-30" id="report-type-select">
              <SelectValue placeholder="Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="monthly">Monthly</SelectItem>
              <SelectItem value="yearly">Yearly</SelectItem>
            </SelectContent>
          </Select>

          <Select value={selectedYear} onValueChange={setSelectedYear}>
            <SelectTrigger className="w-25" id="report-year-select">
              <SelectValue placeholder="Year" />
            </SelectTrigger>
            <SelectContent>
              {Array.from({ length: 5 }).map((_, i) => {
                const y = new Date().getFullYear() - i;
                return (
                  <SelectItem key={y} value={String(y)}>
                    {y}
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>

          {reportType === "monthly" && (
            <Select value={selectedMonth} onValueChange={setSelectedMonth}>
              <SelectTrigger className="w-32.5" id="report-month-select">
                <SelectValue placeholder="Month" />
              </SelectTrigger>
              <SelectContent>
                {Array.from({ length: 12 }).map((_, i) => (
                  <SelectItem key={i} value={String(i)}>
                    {format(new Date(2000, i, 1), "MMMM")}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          <Button
            onClick={() =>
              data &&
              exportReportPdf(data, reportType, selectedYear, selectedMonth)
            }
            disabled={!data}
            variant="outline"
            size="sm"
            className="gap-1.5"
            id="export-pdf-btn"
          >
            <Download className="h-4 w-4" />
            <span className="hidden sm:inline">Export PDF</span>
          </Button>
        </div>
      </div>

      {data && (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            <SummaryCard
              title="Total Income"
              value={data.summary.income}
              prevValue={data.comparison.income}
              icon={<TrendingUp className="h-4 w-4" />}
              color="emerald"
              invertComparison={false}
            />
            <SummaryCard
              title="Total Expenses"
              value={data.summary.expense}
              prevValue={data.comparison.expense}
              icon={<TrendingDown className="h-4 w-4" />}
              color="rose"
              invertComparison={true}
            />
            <SummaryCard
              title="Net Savings"
              value={data.summary.net}
              prevValue={data.comparison.net}
              icon={<PiggyBank className="h-4 w-4" />}
              color={data.summary.net >= 0 ? "emerald" : "rose"}
              invertComparison={false}
            />
          </div>

          <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
            <InsightCard
              title="Savings Rate"
              value={`${data.insights.savingsRate}%`}
              subtitle={
                data.insights.savingsRate >= 20
                  ? "Great discipline! 🎯"
                  : data.insights.savingsRate > 0
                    ? "Room to improve"
                    : "Spending exceeds income"
              }
              icon={<Target className="h-4 w-4" />}
              accent={
                data.insights.savingsRate >= 20
                  ? "text-emerald-500"
                  : data.insights.savingsRate > 0
                    ? "text-amber-500"
                    : "text-rose-500"
              }
            />
            <InsightCard
              title="Daily Avg Spend"
              value={`₹${data.insights.dailyAverageExpense.toLocaleString("en-IN")}`}
              subtitle={`₹${data.insights.dailyAverageIncome.toLocaleString("en-IN")} avg income`}
              icon={<Activity className="h-4 w-4" />}
              accent="text-blue-500"
            />
            <InsightCard
              title="Transactions"
              value={`${data.insights.totalTransactions}`}
              subtitle={`${data.insights.incomeTransactions} in · ${data.insights.expenseTransactions} out`}
              icon={<Receipt className="h-4 w-4" />}
              accent="text-violet-500"
            />
            <InsightCard
              title={
                reportType === "monthly"
                  ? "Highest Spend Day"
                  : "Highest Spend Month"
              }
              value={data.insights.highestSpendPeriod.name}
              subtitle={
                data.insights.highestSpendPeriod.amount > 0
                  ? `₹${data.insights.highestSpendPeriod.amount.toLocaleString("en-IN")} spent`
                  : "No spending data"
              }
              icon={<Flame className="h-4 w-4" />}
              accent="text-orange-500"
            />
          </div>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div>
                <CardTitle>
                  {reportType === "monthly"
                    ? "Daily Spending Trend"
                    : "Monthly Financial Trend"}
                </CardTitle>
                <CardDescription>Income vs Expenses over time</CardDescription>
              </div>
              <div className="flex items-center gap-1 bg-muted rounded-lg p-0.5">
                <Button
                  variant={chartView === "bar" ? "default" : "ghost"}
                  size="sm"
                  className="h-7 px-2.5 text-xs"
                  onClick={() => setChartView("bar")}
                >
                  <BarChart3 className="h-3.5 w-3.5 mr-1" />
                  Bar
                </Button>
                <Button
                  variant={chartView === "area" ? "default" : "ghost"}
                  size="sm"
                  className="h-7 px-2.5 text-xs"
                  onClick={() => setChartView("area")}
                >
                  <Activity className="h-3.5 w-3.5 mr-1" />
                  Area
                </Button>
              </div>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  {chartView === "bar" ? (
                    <BarChart data={data.chartData}>
                      <defs>
                        <linearGradient
                          id="gradIncome"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="5%"
                            stopColor="#10b981"
                            stopOpacity={0.9}
                          />
                          <stop
                            offset="95%"
                            stopColor="#10b981"
                            stopOpacity={0.3}
                          />
                        </linearGradient>
                        <linearGradient
                          id="gradExpense"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="5%"
                            stopColor="#f43f5e"
                            stopOpacity={0.9}
                          />
                          <stop
                            offset="95%"
                            stopColor="#f43f5e"
                            stopOpacity={0.3}
                          />
                        </linearGradient>
                      </defs>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        className="stroke-muted"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="name"
                        stroke="#888888"
                        fontSize={11}
                        tickLine={false}
                        axisLine={false}
                      />
                      <YAxis
                        stroke="#888888"
                        fontSize={11}
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={(value) =>
                          `₹${value >= 1000 ? `${(value / 1000).toFixed(0)}k` : value}`
                        }
                      />
                      <Tooltip
                        cursor={{ fill: "hsl(var(--muted) / 0.3)" }}
                        contentStyle={{
                          borderRadius: "10px",
                          border: "1px solid hsl(var(--border))",
                          boxShadow: "0 4px 12px -2px rgb(0 0 0 / 0.1)",
                          fontSize: "13px",
                        }}
                        formatter={(value) => [
                          `₹${Number(value || 0).toLocaleString("en-IN")}`,
                        ]}
                      />
                      <Legend />
                      <Bar
                        dataKey="income"
                        fill="url(#gradIncome)"
                        radius={[4, 4, 0, 0]}
                        name="Income"
                      />
                      <Bar
                        dataKey="expense"
                        fill="url(#gradExpense)"
                        radius={[4, 4, 0, 0]}
                        name="Expense"
                      />
                    </BarChart>
                  ) : (
                    <AreaChart data={data.chartData}>
                      <defs>
                        <linearGradient
                          id="areaIncome"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="5%"
                            stopColor="#10b981"
                            stopOpacity={0.3}
                          />
                          <stop
                            offset="95%"
                            stopColor="#10b981"
                            stopOpacity={0}
                          />
                        </linearGradient>
                        <linearGradient
                          id="areaExpense"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="5%"
                            stopColor="#f43f5e"
                            stopOpacity={0.3}
                          />
                          <stop
                            offset="95%"
                            stopColor="#f43f5e"
                            stopOpacity={0}
                          />
                        </linearGradient>
                      </defs>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        className="stroke-muted"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="name"
                        stroke="#888888"
                        fontSize={11}
                        tickLine={false}
                        axisLine={false}
                      />
                      <YAxis
                        stroke="#888888"
                        fontSize={11}
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={(value) =>
                          `₹${value >= 1000 ? `${(value / 1000).toFixed(0)}k` : value}`
                        }
                      />
                      <Tooltip
                        contentStyle={{
                          borderRadius: "10px",
                          border: "1px solid hsl(var(--border))",
                          boxShadow: "0 4px 12px -2px rgb(0 0 0 / 0.1)",
                          fontSize: "13px",
                        }}
                        formatter={(value) => [
                          `₹${Number(value || 0).toLocaleString("en-IN")}`,
                        ]}
                      />
                      <Legend />
                      <Area
                        type="monotone"
                        dataKey="income"
                        stroke="#10b981"
                        strokeWidth={2}
                        fill="url(#areaIncome)"
                        name="Income"
                      />
                      <Area
                        type="monotone"
                        dataKey="expense"
                        stroke="#f43f5e"
                        strokeWidth={2}
                        fill="url(#areaExpense)"
                        name="Expense"
                      />
                    </AreaChart>
                  )}
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-4 md:grid-cols-2">
            <BreakdownPieCard
              title="Expense Breakdown"
              description="Where your money went"
              dotColorClass="bg-rose-500"
              emptyLabel="No expenses recorded."
              items={data.categoryBreakdown}
              total={data.summary.expense}
            />
            <BreakdownPieCard
              title="Income Sources"
              description="Where your money came from"
              dotColorClass="bg-emerald-500"
              emptyLabel="No income recorded."
              items={data.incomeBreakdown}
              total={data.summary.income}
            />
          </div>

          {data.topTransactions.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Flame className="h-4 w-4 text-orange-500" />
                  Biggest Expenses
                </CardTitle>
                <CardDescription>
                  Your top spending transactions this period
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b text-muted-foreground">
                        <th className="text-left font-medium py-2.5 pr-4">#</th>
                        <th className="text-left font-medium py-2.5 pr-4">
                          Description
                        </th>
                        <th className="text-left font-medium py-2.5 pr-4">
                          Category
                        </th>
                        <th className="text-right font-medium py-2.5 pr-4">
                          Amount
                        </th>
                        <th className="text-right font-medium py-2.5">Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.topTransactions.map((t, i) => (
                        <tr
                          key={t.id}
                          className="border-b last:border-0 hover:bg-muted/30 transition-colors"
                        >
                          <td className="py-3 pr-4 text-muted-foreground">
                            {i + 1}
                          </td>
                          <td className="py-3 pr-4 font-medium">
                            {t.description}
                          </td>
                          <td className="py-3 pr-4">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-secondary text-secondary-foreground">
                              {t.category}
                            </span>
                          </td>
                          <td className="py-3 pr-4 text-right font-semibold text-rose-500">
                            ₹{t.amount.toLocaleString("en-IN")}
                          </td>
                          <td className="py-3 text-right text-muted-foreground">
                            {new Date(t.date).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                            })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {!data && !loading && (
        <div className="flex flex-col items-center justify-center h-64 text-center">
          <BarChart3 className="h-12 w-12 text-muted-foreground/40 mb-4" />
          <p className="text-muted-foreground text-lg font-medium">
            No report data available
          </p>
          <p className="text-muted-foreground/70 text-sm mt-1">
            Add some transactions to see your financial insights here.
          </p>
        </div>
      )}
    </div>
  );
}
