"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, Trash2, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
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
import AddBudgetModal from "@/components/budgets/AddBudgetModal";
import { useAuth } from "@/hooks/use-auth";
import { apiFetch } from "@/lib/client/api-client";
import type { BudgetWithStats } from "@/lib/types";

type CategoryOption = {
  _id: string;
  name: string;
};

export default function BudgetsPage() {
  const { user, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const [budgets, setBudgets] = useState<BudgetWithStats[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<BudgetWithStats | null>(
    null,
  );

  const fetchData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [budgetsRes, catsRes] = await Promise.all([
        apiFetch("/api/budgets"),
        apiFetch("/api/categories?type=expense"),
      ]);
      if (!budgetsRes.ok || !catsRes.ok) {
        throw new Error("Failed to fetch budgets");
      }

      const budgetsJson = (await budgetsRes.json()) as {
        budgets: BudgetWithStats[];
      };
      const catsJson = (await catsRes.json()) as {
        categories: Array<{ id: string; name: string }>;
      };

      setBudgets(budgetsJson.budgets || []);
      setCategories(
        (catsJson.categories || []).map((c) => ({ _id: c.id, name: c.name })),
      );
    } catch (e) {
      console.error("Failed to load budgets", e);
      toast({ title: "Failed to load budgets", variant: "error" });
    } finally {
      setLoading(false);
    }
  }, [toast, user]);

  useEffect(() => {
    if (authLoading || !user) return;
    const timer = setTimeout(() => void fetchData(), 0);
    return () => clearTimeout(timer);
  }, [authLoading, fetchData, user]);

  const handleAddBudget = async (newBudget: {
    category: string;
    amount: number;
  }) => {
    try {
      const res = await apiFetch("/api/budgets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: newBudget.category.trim(),
          amount: newBudget.amount,
        }),
      });
      if (!res.ok) throw new Error("Failed to save budget");

      toast({ title: "Budget saved", variant: "success" });
      await fetchData();
    } catch (e) {
      console.error("Failed to add budget", e);
      toast({ title: "Failed to save budget", variant: "error" });
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    setDeleteTarget(null);
    try {
      const res = await apiFetch(`/api/budgets?id=${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete budget");
      setBudgets((prev) => prev.filter((b) => b.id !== id));
      toast({ title: "Budget deleted", variant: "success" });
    } catch (e) {
      console.error(e);
      toast({ title: "Failed to delete budget", variant: "error" });
    }
  };

  const getProgressColor = (percentage: number) => {
    if (percentage >= 100) return "#EF4444";
    if (percentage >= 80) return "#F59E0B";
    return "#10B981";
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            Monthly Budgets
          </h1>
          <p className="text-muted-foreground">
            Track your spending limits and stay disciplined.
          </p>
        </div>
        <Button onClick={() => setIsModalOpen(true)} className="gap-2">
          <Plus className="h-4 w-4" /> Set Budget
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {authLoading || loading ? (
          <div className="col-span-full py-12 text-center text-muted-foreground">
            Loading...
          </div>
        ) : budgets.length === 0 ? (
          <div className="col-span-full py-12 text-center text-muted-foreground border-2 border-dashed rounded-xl">
            No budgets set. Create one to get started.
          </div>
        ) : (
          budgets.map((budget) => {
            const isOverBudget = budget.percentage > 100;
            const color = getProgressColor(budget.percentage);

            return (
              <div
                key={budget.id}
                className="group relative overflow-hidden rounded-xl border bg-card p-5 shadow-sm transition-all hover:shadow-md"
              >
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="font-semibold text-lg text-foreground">
                      {budget.category}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      Limit: ₹{budget.amount.toLocaleString("en-IN")}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive"
                    onClick={() => setDeleteTarget(budget)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span
                      className={
                        isOverBudget
                          ? "font-bold text-destructive"
                          : "text-muted-foreground"
                      }
                    >
                      ₹{budget.spent.toLocaleString("en-IN")} spent
                    </span>
                    <span className="font-medium text-muted-foreground">
                      {budget.percentage.toFixed(0)}%
                    </span>
                  </div>

                  <Progress
                    value={Math.min(budget.percentage, 100)}
                    className="h-2"
                    indicatorColor={color}
                  />

                  {isOverBudget && (
                    <div className="flex items-center gap-1 text-xs text-destructive mt-2 font-medium">
                      <AlertTriangle className="h-3 w-3" />
                      <span>
                        Over budget by ₹
                        {(budget.spent - budget.amount).toLocaleString("en-IN")}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      <AddBudgetModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onAdd={handleAddBudget}
        categories={categories}
      />

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete budget?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the monthly spending limit for{" "}
              {deleteTarget?.category}. Your transactions will not be affected.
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
