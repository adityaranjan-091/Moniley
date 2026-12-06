"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/components/ui/toaster";
import { useAuth } from "@/hooks/use-auth";
import { apiFetch } from "@/lib/client/api-client";
import type { Transaction, TransactionType } from "@/lib/types";

interface TransactionManagerProps {
  type: TransactionType;
}

const PAGE_SIZE = 25;

const CONFIG = {
  income: {
    heading: "Add Income",
    listHeading: "Recent Incomes",
    emptyText: "No incomes found for this filter.",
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
    defaultColor: "#10b981",
    defaultIcon: "📈",
  },
  expense: {
    heading: "Expenses",
    listHeading: "Recent Expenses",
    emptyText: "No expenses found for this filter.",
    addedText: "Expense added",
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
    defaultColor: "#8b5cf6",
    defaultIcon: "📉",
  },
} as const;

export default function TransactionManager({ type }: TransactionManagerProps) {
  const { user, loading: authLoading } = useAuth();
  const { toast } = useToast();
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
    { id: string; name: string }[]
  >([]);
  const [items, setItems] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [filterStartDate, setFilterStartDate] = useState("");
  const [filterEndDate, setFilterEndDate] = useState("");
  const [isCategorizing, setIsCategorizing] = useState(false);

  const [editingItem, setEditingItem] = useState<Transaction | null>(null);
  const [editSaving, setEditSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Transaction | null>(null);

  const loadData = useCallback(
    async (offset = 0, append = false) => {
      if (!user) return;
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }

      try {
        const txParams = new URLSearchParams({
          type,
          limit: String(PAGE_SIZE + 1),
          offset: String(offset),
        });
        if (filterStartDate) txParams.set("startDate", filterStartDate);
        if (filterEndDate) txParams.set("endDate", filterEndDate);

        const [txRes, catRes] = await Promise.all([
          apiFetch(`/api/transactions?${txParams.toString()}`),
          append
            ? Promise.resolve(null)
            : apiFetch(`/api/categories?type=${type}`),
        ]);
        if (!txRes.ok) throw new Error(`Failed to fetch ${type}s`);

        const txJson = (await txRes.json()) as { transactions: Transaction[] };
        const fetched = txJson.transactions || [];
        const pageSlice = fetched.slice(0, PAGE_SIZE);

        setHasMore(fetched.length > PAGE_SIZE);
        setItems((prev) => (append ? [...prev, ...pageSlice] : pageSlice));

        if (catRes && catRes.ok) {
          const catJson = (await catRes.json()) as {
            categories: Array<{ id: string; name: string }>;
          };
          setCategoriesList(
            (catJson.categories || []).map((c) => ({ id: c.id, name: c.name })),
          );
        }
      } catch (err) {
        console.error(`Failed to load ${type}s:`, err);
        toast({ title: `Failed to load ${type}s`, variant: "error" });
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [filterEndDate, filterStartDate, toast, type, user],
  );

  useEffect(() => {
    if (authLoading || !user) return;
    const timer = setTimeout(() => void loadData(0, false), 0);
    return () => clearTimeout(timer);
  }, [authLoading, loadData, user]);

  async function handleSmartCategorize() {
    if (!smartInput.trim()) return;
    try {
      setIsCategorizing(true);
      const res = await apiFetch("/api/smart-categorize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: smartInput,
          type,
          categories: categoriesList.map((c) => c.name),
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
        toast({ title: "Form auto-filled by AI", variant: "success" });
      } else {
        toast({
          title: json.message || "Failed to auto-categorize",
          variant: "error",
        });
      }
    } catch {
      toast({ title: "Error calling smart categorization", variant: "error" });
    } finally {
      setIsCategorizing(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!description.trim() || !Number.isFinite(numericAmount) || numericAmount <= 0) {
      toast({
        title: `Please provide a valid ${cfg.descLabel.toLowerCase()} and positive amount`,
        variant: "error",
      });
      return;
    }

    try {
      setLoading(true);
      const categoryName = category.trim() || "Other";

      const res = await apiFetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          amount: numericAmount,
          category: categoryName,
          date: date || new Date().toISOString().slice(0, 10),
          description: description.trim(),
          notes: type === "income" ? notes.trim() : "",
        }),
      });
      if (!res.ok) throw new Error(`Failed to add ${type}`);

      setAmount("");
      setDescription("");
      setNotes("");
      setCategory("");
      toast({ title: cfg.addedText, variant: "success" });
      await loadData(0, false);
    } catch (err) {
      console.error(`Failed to add ${type}:`, err);
      toast({ title: `Failed to add ${type}`, variant: "error" });
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingItem) return;
    if (
      !editingItem.description.trim() ||
      !Number.isFinite(editingItem.amount) ||
      editingItem.amount <= 0
    ) {
      toast({
        title: "Description and positive amount are required",
        variant: "error",
      });
      return;
    }

    setEditSaving(true);
    try {
      const categoryName = editingItem.category.trim() || "Other";

      const res = await apiFetch("/api/transactions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingItem.id,
          type,
          amount: editingItem.amount,
          category: categoryName,
          date: editingItem.date,
          description: editingItem.description.trim(),
          notes: editingItem.notes?.trim() || "",
        }),
      });
      if (!res.ok) throw new Error("Failed to update transaction");

      setEditingItem(null);
      toast({ title: "Transaction updated", variant: "success" });
      await loadData(0, false);
    } catch (err) {
      console.error("Failed to update transaction:", err);
      toast({ title: "Failed to update transaction", variant: "error" });
    } finally {
      setEditSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    setDeleteTarget(null);
    try {
      const res = await apiFetch(`/api/transactions?id=${id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete transaction");
      setItems((prev) => prev.filter((item) => item.id !== id));
      toast({ title: "Transaction deleted", variant: "success" });
    } catch (err) {
      console.error(err);
      toast({ title: "Failed to delete transaction", variant: "error" });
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
                  <option key={c.id} value={c.name} />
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
          </div>
        </form>
      </div>

      {/* Date Range Filters */}
      <div className="mb-4 flex flex-wrap items-end gap-3 rounded-lg border bg-card p-3">
        <div>
          <Label htmlFor={`${type}-from`} className="text-xs text-muted-foreground">
            From
          </Label>
          <Input
            id={`${type}-from`}
            type="date"
            value={filterStartDate}
            onChange={(e) => setFilterStartDate(e.target.value)}
            className="h-8 w-40 text-xs"
          />
        </div>
        <div>
          <Label htmlFor={`${type}-to`} className="text-xs text-muted-foreground">
            To
          </Label>
          <Input
            id={`${type}-to`}
            type="date"
            value={filterEndDate}
            onChange={(e) => setFilterEndDate(e.target.value)}
            className="h-8 w-40 text-xs"
          />
        </div>
        {(filterStartDate || filterEndDate) && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 text-xs"
            onClick={() => {
              setFilterStartDate("");
              setFilterEndDate("");
            }}
          >
            Clear Filter
          </Button>
        )}
      </div>

      <div className={cfg.summaryClass}>
        <div className="text-sm">{items.length} record(s) loaded</div>
        <div className={cfg.totalClass}>
          Total: ₹
          {total.toLocaleString("en-IN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}
        </div>
      </div>

      <section className="space-y-4">
        <h2 className="text-xl font-medium">{cfg.listHeading}</h2>
        {loading && items.length === 0 ? (
          <div className="text-sm text-muted-foreground">Loading...</div>
        ) : items.length === 0 ? (
          <div className="text-sm text-muted-foreground p-6 bg-muted/20 rounded-lg text-center">
            {cfg.emptyText}
          </div>
        ) : (
          <ul className="space-y-2.5">
            {items.map((item) => (
              <li
                key={item.id}
                className="group bg-card border rounded-lg p-4 flex justify-between items-center hover:shadow-md transition-all"
              >
                <div className="flex flex-col gap-1">
                  <div className="font-medium text-foreground">
                    {item.description || item.category}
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
                <div className="text-right flex items-center gap-2 sm:gap-3">
                  <div className={cfg.amountClass}>
                    {cfg.amountPrefix} ₹{Number(item.amount).toFixed(2)}
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Edit transaction"
                    className="h-8 w-8 opacity-70 group-hover:opacity-100 text-muted-foreground hover:text-foreground"
                    onClick={() => setEditingItem(item)}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Delete transaction"
                    className="h-8 w-8 opacity-70 group-hover:opacity-100 text-destructive hover:text-destructive hover:bg-destructive/10"
                    onClick={() => setDeleteTarget(item)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}

        {hasMore && (
          <div className="flex justify-center pt-2">
            <Button
              variant="outline"
              disabled={loadingMore}
              onClick={() => void loadData(items.length, true)}
            >
              {loadingMore ? "Loading..." : "Load More"}
            </Button>
          </div>
        )}
      </section>

      {/* Edit Modal */}
      <Dialog
        open={!!editingItem}
        onOpenChange={(open) => !open && setEditingItem(null)}
      >
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Edit Transaction</DialogTitle>
          </DialogHeader>
          {editingItem && (
            <form onSubmit={handleSaveEdit} className="grid gap-4 py-2">
              <div className="grid gap-2">
                <Label htmlFor="edit-desc">{cfg.descLabel}</Label>
                <Input
                  id="edit-desc"
                  value={editingItem.description}
                  onChange={(e) =>
                    setEditingItem({
                      ...editingItem,
                      description: e.target.value,
                    })
                  }
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-amount">Amount (₹)</Label>
                <Input
                  id="edit-amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={editingItem.amount}
                  onChange={(e) =>
                    setEditingItem({
                      ...editingItem,
                      amount: Number(e.target.value),
                    })
                  }
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-category">Category</Label>
                <Input
                  id="edit-category"
                  list={cfg.datalistId}
                  value={editingItem.category}
                  onChange={(e) =>
                    setEditingItem({
                      ...editingItem,
                      category: e.target.value,
                    })
                  }
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-date">Date</Label>
                <Input
                  id="edit-date"
                  type="date"
                  value={editingItem.date}
                  onChange={(e) =>
                    setEditingItem({ ...editingItem, date: e.target.value })
                  }
                  required
                />
              </div>
              {type === "income" && (
                <div className="grid gap-2">
                  <Label htmlFor="edit-notes">Notes</Label>
                  <Input
                    id="edit-notes"
                    value={editingItem.notes || ""}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        notes: e.target.value,
                      })
                    }
                  />
                </div>
              )}
              <DialogFooter>
                <Button type="submit" disabled={editSaving}>
                  {editSaving ? "Saving..." : "Save Changes"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete transaction?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove &ldquo;
              {deleteTarget?.description || deleteTarget?.category}&rdquo;.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-destructive hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
