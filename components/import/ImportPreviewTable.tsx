"use client";

import React from "react";
import { Check, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import type { ParsedImportTransaction } from "@/lib/types";

interface ImportPreviewTableProps {
  transactions: ParsedImportTransaction[];
  categories: string[];
  onToggleSelect: (tempId: string) => void;
  onUpdateField: (
    tempId: string,
    field: keyof ParsedImportTransaction,
    value: string | number,
  ) => void;
  onRemoveRow: (tempId: string) => void;
}

export default function ImportPreviewTable({
  transactions,
  categories,
  onToggleSelect,
  onUpdateField,
  onRemoveRow,
}: ImportPreviewTableProps) {
  return (
    <div className="rounded-xl border bg-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/40">
              <th className="px-4 py-3 text-left w-10">
                <span className="sr-only">Select</span>
              </th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                Date
              </th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                Description
              </th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                Amount
              </th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                Type
              </th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                Category
              </th>
              <th className="px-4 py-3 w-10">
                <span className="sr-only">Remove</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {transactions.map((t) => (
              <tr
                key={t._tempId}
                className={`border-b last:border-0 transition-colors ${
                  t.selected ? "bg-background" : "bg-muted/20 opacity-60"
                }`}
              >
                <td className="px-4 py-2.5">
                  <button
                    type="button"
                    onClick={() => onToggleSelect(t._tempId)}
                    className={`h-5 w-5 rounded border flex items-center justify-center transition-colors ${
                      t.selected
                        ? "bg-primary border-primary text-primary-foreground"
                        : "border-border hover:border-primary/50"
                    }`}
                  >
                    {t.selected && <Check className="h-3 w-3" />}
                  </button>
                </td>

                <td className="px-4 py-2.5">
                  <Input
                    type="date"
                    value={t.date}
                    onChange={(e) =>
                      onUpdateField(t._tempId, "date", e.target.value)
                    }
                    className="h-8 text-xs w-36 bg-transparent border-transparent hover:border-border focus:border-border"
                  />
                </td>

                <td className="px-4 py-2.5">
                  <Input
                    value={t.description}
                    onChange={(e) =>
                      onUpdateField(t._tempId, "description", e.target.value)
                    }
                    className="h-8 text-xs bg-transparent border-transparent hover:border-border focus:border-border"
                  />
                </td>

                <td className="px-4 py-2.5">
                  <Input
                    type="number"
                    value={t.amount}
                    onChange={(e) =>
                      onUpdateField(
                        t._tempId,
                        "amount",
                        Number(e.target.value),
                      )
                    }
                    className="h-8 text-xs w-24 bg-transparent border-transparent hover:border-border focus:border-border"
                    step="0.01"
                    min="0.01"
                  />
                </td>

                <td className="px-4 py-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateField(
                        t._tempId,
                        "type",
                        t.type === "income" ? "expense" : "income",
                      )
                    }
                    className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
                      t.type === "income"
                        ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                        : "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                    }`}
                  >
                    {t.type === "income" ? "Income" : "Expense"}
                  </button>
                </td>

                <td className="px-4 py-2.5">
                  <Input
                    value={t.category}
                    onChange={(e) =>
                      onUpdateField(t._tempId, "category", e.target.value)
                    }
                    list="import-categories"
                    className="h-8 text-xs bg-transparent border-transparent hover:border-border focus:border-border"
                  />
                </td>

                <td className="px-4 py-2.5">
                  <button
                    type="button"
                    onClick={() => onRemoveRow(t._tempId)}
                    className="text-muted-foreground hover:text-destructive transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <datalist id="import-categories">
        {categories.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
    </div>
  );
}
