"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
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
import GoalCard, { type GoalCardItem } from "@/components/goals/GoalCard";
import AddGoalModal from "@/components/goals/AddGoalModal";
import { useAuth } from "@/hooks/use-auth";
import { apiFetch } from "@/lib/client/api-client";

export default function GoalsPage() {
  const { user, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const [goals, setGoals] = useState<GoalCardItem[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<GoalCardItem | null>(null);
  const [totalNetSavings, setTotalNetSavings] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchGoals = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await apiFetch("/api/goals");
      if (!res.ok) throw new Error("Failed to fetch goals");
      const json = (await res.json()) as {
        goals: GoalCardItem[];
        currentSavings: number;
      };

      setTotalNetSavings(json.currentSavings || 0);
      setGoals(json.goals || []);
    } catch (err) {
      console.error("Failed to fetch goals", err);
      toast({ title: "Failed to load goals", variant: "error" });
    } finally {
      setLoading(false);
    }
  }, [toast, user]);

  useEffect(() => {
    if (authLoading || !user) return;
    const timer = setTimeout(() => void fetchGoals(), 0);
    return () => clearTimeout(timer);
  }, [authLoading, fetchGoals, user]);

  const handleAddGoal = async (newGoal: {
    name: string;
    targetAmount: number;
    currentAmount: number;
    category: string;
    deadline: string;
  }) => {
    try {
      const res = await apiFetch("/api/goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newGoal.name,
          targetAmount: newGoal.targetAmount,
          currentAmount: newGoal.currentAmount,
          category: newGoal.category,
          deadline: newGoal.deadline || null,
        }),
      });
      if (!res.ok) throw new Error("Failed to create goal");
      toast({ title: "Goal created", variant: "success" });
      await fetchGoals();
    } catch (err) {
      console.error("Failed to create goal", err);
      toast({ title: "Failed to create goal", variant: "error" });
    }
  };

  const handleContribute = async (id: string, amountRupees: number) => {
    try {
      const res = await apiFetch("/api/goals", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          deltaAmount: amountRupees,
        }),
      });
      if (!res.ok) throw new Error("Failed to update goal");
      setGoals((prev) =>
        prev.map((g) =>
          g.id === id
            ? { ...g, currentAmount: g.currentAmount + amountRupees }
            : g,
        ),
      );
      toast({
        title: `Allocated ₹${amountRupees.toLocaleString("en-IN")} to goal`,
        variant: "success",
      });
    } catch (err) {
      console.error("Failed to contribute to goal", err);
      toast({ title: "Failed to update goal", variant: "error" });
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    setDeleteTarget(null);
    try {
      const res = await apiFetch(`/api/goals?id=${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete goal");
      setGoals((prev) => prev.filter((g) => g.id !== id));
      toast({ title: "Goal removed", variant: "success" });
    } catch (err) {
      console.error("Failed to delete goal", err);
      toast({ title: "Failed to delete goal", variant: "error" });
    }
  };

  const totalAllocated = goals.reduce((sum, g) => sum + g.currentAmount, 0);
  const unallocated = totalNetSavings - totalAllocated;

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            Financial Goals
          </h1>
          <p className="text-muted-foreground">
            Track your savings and allocate funds toward each milestone.
          </p>
        </div>
        <Button onClick={() => setIsModalOpen(true)} className="gap-2">
          <Plus className="h-4 w-4" /> New Goal
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl bg-linear-to-br from-primary/90 to-primary p-6 text-primary-foreground shadow-lg">
          <p className="text-sm font-medium opacity-80">Total Net Savings</p>
          <h2 className="mt-1 text-4xl font-bold">
            {authLoading || loading
              ? "..."
              : `₹${totalNetSavings.toLocaleString("en-IN")}`}
          </h2>
          <p className="mt-2 text-xs opacity-70">
            Calculated from all-time Income minus Expenses
          </p>
        </div>

        <div className="rounded-xl border bg-card p-6 shadow-sm flex flex-col justify-between">
          <div>
            <p className="text-sm font-medium text-muted-foreground">
              Allocated to Goals / Unallocated
            </p>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-3xl font-bold text-foreground">
                ₹{totalAllocated.toLocaleString("en-IN")}
              </span>
              <span className="text-sm text-muted-foreground">
                allocated · ₹{unallocated.toLocaleString("en-IN")} available
              </span>
            </div>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Use &ldquo;Add Funds&rdquo; on any goal card to allocate savings
            directly.
          </p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {goals.map((goal) => (
          <GoalCard
            key={goal.id}
            goal={goal}
            onContribute={handleContribute}
            onDelete={setDeleteTarget}
          />
        ))}

        {!loading && goals.length === 0 && (
          <div className="col-span-full border-2 border-dashed rounded-xl p-12 text-center text-muted-foreground">
            <p>
              No goals set yet. Click &ldquo;New Goal&rdquo; to get started!
            </p>
          </div>
        )}
      </div>

      <AddGoalModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onAdd={handleAddGoal}
      />

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete goal?</AlertDialogTitle>
            <AlertDialogDescription>
              &ldquo;{deleteTarget?.name}&rdquo; will be permanently removed.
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
