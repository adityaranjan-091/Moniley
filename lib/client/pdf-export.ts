"use client";

import { format } from "date-fns";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { ReportData } from "@/lib/types";

function formatPdfCurrency(amount: number): string {
  return `Rs. ${Number(amount || 0).toLocaleString("en-IN")}`;
}

export function exportReportPdf(
  data: ReportData,
  reportType: "monthly" | "yearly",
  selectedYear: string,
  selectedMonth: string,
): void {
  const doc = new jsPDF();
  const dateStr =
    reportType === "monthly"
      ? format(
          new Date(parseInt(selectedYear, 10), parseInt(selectedMonth, 10)),
          "MMMM yyyy",
        )
      : selectedYear;

  doc.setFontSize(22);
  doc.setTextColor(34, 34, 34);
  doc.text("Financial Report", 14, 20);
  doc.setFontSize(12);
  doc.setTextColor(100, 100, 100);
  doc.text(dateStr, 14, 28);

  doc.setFontSize(14);
  doc.setTextColor(34, 34, 34);
  doc.text("Summary", 14, 40);

  const summaryData = [
    ["Total Income", formatPdfCurrency(data.summary.income)],
    ["Total Expenses", formatPdfCurrency(data.summary.expense)],
    ["Net Savings", formatPdfCurrency(data.summary.net)],
    ["Savings Rate", `${data.insights.savingsRate}%`],
    ["Daily Avg Expense", formatPdfCurrency(data.insights.dailyAverageExpense)],
    ["Total Transactions", `${data.insights.totalTransactions}`],
  ];

  autoTable(doc, {
    startY: 44,
    head: [["Metric", "Value"]],
    body: summaryData,
    theme: "grid",
    headStyles: { fillColor: [16, 185, 129] },
  });

  type DocWithAutoTable = jsPDF & { lastAutoTable?: { finalY: number } };

  if (data.categoryBreakdown?.length > 0) {
    const finalY = (doc as DocWithAutoTable).lastAutoTable?.finalY || 90;
    doc.setFontSize(14);
    doc.text("Expense Breakdown", 14, finalY + 12);

    autoTable(doc, {
      startY: finalY + 16,
      head: [["Category", "Amount"]],
      body: data.categoryBreakdown.map((item) => [
        item.name,
        formatPdfCurrency(item.value),
      ]),
      theme: "grid",
      headStyles: { fillColor: [244, 63, 94] },
    });
  }

  if (data.topTransactions?.length > 0) {
    const finalY = (doc as DocWithAutoTable).lastAutoTable?.finalY || 140;
    doc.setFontSize(14);
    doc.text("Top Expenses", 14, finalY + 12);

    autoTable(doc, {
      startY: finalY + 16,
      head: [["Description", "Category", "Amount", "Date"]],
      body: data.topTransactions.map((t) => [
        t.description,
        t.category,
        formatPdfCurrency(t.amount),
        new Date(t.date).toLocaleDateString("en-IN"),
      ]),
      theme: "grid",
      headStyles: { fillColor: [139, 92, 246] },
    });
  }

  const suffix =
    reportType === "monthly" ? `-${parseInt(selectedMonth, 10) + 1}` : "";
  doc.save(`moniley-report-${reportType}-${selectedYear}${suffix}.pdf`);
}
