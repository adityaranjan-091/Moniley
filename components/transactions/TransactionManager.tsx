"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { apiFetch } from "@/lib/client/api-client";
import type { TransactionType } from "@/lib/types";

interface TransactionItem {
  _id: string;
  amount: number;
  description: string;
  category?: string;
  date: string | Date;
  notes?: string;
  type: TransactionType;
}

interface TransactionManagerProps {
  type: TransactionType;
}

const CONFIG = {
  income: {
    heading: "Add Income",
    listHeading: "Recent Incomes",
    emptyText: "No incomes yet.",
    deleteConfirm: "Delete this income?",
    addedText: "Income added",
    submitLabel: "Add Income",
    descLabel: "Source",
    descPlaceholder: "e.g., Salary, Freelance",
    catPlaceholder: "e.g. Freelance",
    smartPlaceholder: "e.g., Received my salary of ₹80000 yesterday",
    datalistId: "income-categories",
    smartBoxClass:
      "bg-linear-to-br from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/30 p-4 rounded-xl border border-green-200 dark:border-green-800/50",
    smartLabelClass:
      "flex items-center gap-2 text-sm font-medium text-green-800 dark:text-green-300 mb-3",
    smartInputClass:
      "bg-white/80 dark:bg-background/80 border-green-200 dark:border-green-800/50 focus-visible:ring-green-500 shadow-inner",
    smartBtnClass:
      "bg-green-600 hover:bg-green-700 text-white whitespace-nowrap min-w-32.5 shadow-sm transition-all shadow-green-600/20",
    smartHintClass:
      "text-xs text-green-600/80 dark:text-green-400/70 mt-2.5 font-medium tracking-tight",
    summaryClass:
      "mb-4 flex items-center justify-between bg-green-50 dark:bg-green-900/20 p-4 rounded-lg border border-green-100 dark:border-green-800",
    totalClass: "text-lg font-bold text-green-700 dark:text-green-400",
    amountPrefix: "+",
    amountClass: "font-semibold text-green-600 dark:text-green-400",
    submitBtnClass:
      "w-full md:w-auto bg-green-600 hover:bg-green-700 text-white",
  },
  expense: {
    heading: "Expenses",
    listHeading: "Recent Expenses",
    emptyText: "No expenses recorded yet.",
    deleteConfirm: "Delete this expense?",
    addedText: "Expense added successfully",
    submitLabel: "Add Expense",
    descLabel: "Description",
    descPlaceholder: "e.g., Coffee, Groceries",
    catPlaceholder: "e.g. Dining Out",
    smartPlaceholder: "e.g., Bought 2 coffees for ₹150 yesterday",
    datalistId: "expense-categories",
    smartBoxClass:
      "bg-linear-to-br from-indigo-50 to-purple-50 dark:from-indigo-950/30 dark:to-purple-950/30 p-4 rounded-xl border border-indigo-200 dark:border-indigo-800/50",
    smartLabelClass:
      "flex items-center gap-2 text-sm font-medium text-indigo-800 dark:text-indigo-300 mb-3",
    smartInputClass:
      "bg-white/80 dark:bg-background/80 border-indigo-200 dark:border-indigo-800/50 focus-visible:ring-indigo-500 shadow-inner",
    smartBtnClass:
      "bg-indigo-600 hover:bg-indigo-700 text-white whitespace-nowrap min-w-32.5 shadow-sm transition-all shadow-indigo-600/20",
    smartHintClass:
      "text-xs text-indigo-600/80 dark:text-indigo-400/70 mt-2.5 font-medium tracking-tight",
    summaryClass:
      "mb-4 flex items-center justify-between bg-secondary/50 p-4 rounded-lg",
    totalClass: "text-lg font-bold text-primary",
    amountPrefix: "-",
    amountClass: "font-bold text-rose-500",
    submitBtnClass: "w-full md:w-auto",
  },
} as const;

export default function TransactionManager({ type }: TransactionManagerProps) {
  const { user, loading: authLoading } = useAuth();
  const cfg = CONFIG[type];

  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [smartInput, setSmartInput] = useState("");
  const [date, setDate] = useState<string>(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [category, setCategory] = useState("");
  const [notes, setNotes] = useState("");
  const [categoriesList, setCategoriesList] = useState<
    { _id: string; name: string }[]
  >([]);
  const [items, setItems] = useState<TransactionItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [isCategorizing, setIsCategorizing] = useState(false);
  const [message, setMessage] = useState<{
    text: string;
    isError?: boolean;
  } | null>(null);

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [txRes, catRes] = await Promise.all([
        apiFetch(`/api/transactions?type=${type}`),
        apiFetch(`/api/categories?type=${type}`),
      ]);
      const [txJson, catJson] = await Promise.all([
        txRes.json(),
        catRes.json(),
      ]);

      if (txJson.success) {
        setItems(txJson.transactions || []);
      } else {
        setMessage({
          text: txJson.message || `Failed to load ${type}s`,
          isError: true,
        });
      }
      if (catJson.success) {
        setCategoriesList(catJson.categories || []);
      }
    } catch {
      setMessage({ text: `Failed to load ${type}s`, isError: true });
    } finally {
      setLoading(false);
    }
  }, [type, user]);

  useEffect(() => {
    if (authLoading || !user) return;
    const timer = setTimeout(() => void loadData(), 0);
    return () => clearTimeout(timer);
  }, [authLoading, loadData, user]);

  async function handleSmartCategorize() {
    if (!smartInput.trim()) return;
    try {
      setIsCategorizing(true);
      setMessage(null);
      const res = await apiFetch("/api/smart-categorize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: smartInput,
          type,
        }),
      });
      const json = await res.json();
      if (json.success && json.data) {
        if (json.data.amount) setAmount(String(json.data.amount));
        if (json.data.category) setCategory(json.data.category);
        if (json.data.date) setDate(json.data.date);
        if (
          json.data.description &&
          json.data.description !== "Uncategorized"
        ) {
          setDescription(json.data.description);
        }
      } else {
        setMessage({
          text: json.message || "Failed to auto-categorize",
          isError: true,
        });
      }
    } catch {
      setMessage({ text: "Error calling smart categorization", isError: true });
    } finally {
      setIsCategorizing(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);

    if (!description.trim() || !amount || Number(amount) <= 0) {
      setMessage({
        text: `Please provide a valid ${cfg.descLabel.toLowerCase()} and positive amount`,
        isError: true,
      });
      return;
    }

    try {
      setLoading(true);
      const res = await apiFetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          amount: Number(amount),
          description: description.trim(),
          category: category.trim(),
          date,
          notes: type === "income" ? notes.trim() : "",
        }),
      });
      const json = await res.json();
      if (json.success) {
        setItems((prev) => [json.transaction, ...prev]);
        setAmount("");
        setDescription("");
        setNotes("");
        setCategory("");
        setMessage({ text: cfg.addedText });
        setTimeout(() => setMessage(null), 3000);
      } else {
        setMessage({
          text: json.message || `Failed to add ${type}`,
          isError: true,
        });
      }
    } catch {
      setMessage({ text: "Server error", isError: true });
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm(cfg.deleteConfirm)) return;
    try {
      const res = await apiFetch(`/api/transactions?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setItems((prev) => prev.filter((item) => item._id !== id));
      } else {
        setMessage({ text: "Failed to delete", isError: true });
      }
    } catch {
      setMessage({ text: "Error deleting transaction", isError: true });
    }
  }

  const total = items.reduce((sum, item) => sum + Number(item.amount || 0), 0);

  return (
    <div className="max-w-3xl mx-auto py-4">
      <h1 className="text-2xl font-semibold mb-4 text-foreground">
        {cfg.heading}
      </h1>

      <div className="mb-6 bg-card border rounded-xl p-6 shadow-sm">
        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6">
          <div className={cfg.smartBoxClass}>
            <label className={cfg.smartLabelClass}>✨ AI Smart Entry</label>
            <div className="flex flex-col sm:flex-row gap-3">
              <Input
                placeholder={cfg.smartPlaceholder}
                value={smartInput}
                onChange={(e) => setSmartInput(e.target.value)}
                className={cfg.smartInputClass}
              />
              <Button
                type="button"
                className={cfg.smartBtnClass}
                onClick={handleSmartCategorize}
                disabled={isCategorizing || !smartInput.trim()}
              >
                {isCategorizing ? "Thinking..." : "Auto-fill Form"}
              </Button>
            </div>
            <p className={cfg.smartHintClass}>
              Just type what happened, and we&apos;ll automatically fill out the
              form below.
            </p>
          </div>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-muted/50" />
            </div>
            <div className="relative flex justify-center text-[10px] font-semibold uppercase tracking-wider">
              <span className="bg-card px-3 text-muted-foreground">
                Or Enter Manually
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">
                {cfg.descLabel}
              </label>
              <Input
                placeholder={cfg.descPlaceholder}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Amount</label>
              <Input
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                type="number"
                step="0.01"
                min="0.01"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Category</label>
              <Input
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder={cfg.catPlaceholder}
                list={cfg.datalistId}
              />
              <datalist id={cfg.datalistId}>
                {categoriesList.map((c) => (
                  <option key={c._id} value={c.name} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Date</label>
              <Input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
          </div>

          {type === "income" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Notes</label>
                <Input
                  placeholder="Optional notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            </div>
          )}

          <div className="flex items-center gap-3 mt-2">
            <Button
              type="submit"
              disabled={loading}
              className={cfg.submitBtnClass}
            >
              {loading ? "Saving..." : cfg.submitLabel}
            </Button>
            {message && (
              <span
                className={`text-sm font-medium ${
                  message.isError ? "text-destructive" : "text-green-600"
                }`}
              >
                {message.text}
              </span>
            )}
          </div>
        </form>
      </div>

      <div className={cfg.summaryClass}>
        <div className="text-sm">{items.length} record(s)</div>
        <div className={cfg.totalClass}>
          Total: ₹{total.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </div>
      </div>

      <section>
        <h2 className="text-xl font-medium mb-3">{cfg.listHeading}</h2>
        {loading && items.length === 0 ? (
          <div className="text-sm">Loading...</div>
        ) : items.length === 0 ? (
          <div className="text-sm text-muted-foreground p-6 bg-muted/20 rounded-lg text-center">
            {cfg.emptyText}
          </div>
        ) : (
          <ul className="space-y-2.5">
            {items.map((item) => (
              <li
                key={item._id}
                className="group bg-card border rounded-lg p-4 flex justify-between items-center hover:shadow-md transition-all"
              >
                <div className="flex flex-col gap-1">
                  <div className="font-medium text-foreground">
                    {item.description}
                  </div>
                  <div className="text-xs text-muted-foreground flex items-center gap-2">
                    {item.category && (
                      <span className="bg-secondary px-2 py-0.5 rounded text-secondary-foreground">
                        {item.category}
                      </span>
                    )}
                    <span>{new Date(item.date).toLocaleDateString()}</span>
                    {item.notes && <span>• {item.notes}</span>}
                  </div>
                </div>
                <div className="text-right flex items-center gap-4">
                  <div className={cfg.amountClass}>
                    {cfg.amountPrefix} ₹{Number(item.amount).toFixed(2)}
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive hover:bg-destructive/10"
                    onClick={() => handleDelete(item._id)}
                  >
                    Delete
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
