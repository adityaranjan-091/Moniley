"use client";

const FORMULA_PREFIX = /^[=+\-@\t\r]/;

function escapeCsvCell(value: string | number | null | undefined): string {
  const raw = String(value ?? "");
  const safe = FORMULA_PREFIX.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export interface CsvTransactionRow {
  date?: string | Date;
  createdAt?: string | Date;
  description?: string;
  category?: string;
  type?: string;
  amount: number;
}

export function downloadTransactionsCsv(
  transactions: CsvTransactionRow[],
  filename = "transactions.csv",
): void {
  const headers = ["Date", "Description", "Category", "Type", "Amount"];
  const rows = transactions.map((t) => {
    const rawDate = t.date || t.createdAt;
    const formattedDate = rawDate
      ? new Date(rawDate).toLocaleDateString("en-IN")
      : "";

    return [
      escapeCsvCell(formattedDate),
      escapeCsvCell(t.description),
      escapeCsvCell(t.category),
      escapeCsvCell(t.type),
      Number(t.amount) || 0,
    ].join(",");
  });

  const csvContent = [headers.join(","), ...rows].join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
