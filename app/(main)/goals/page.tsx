"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import GoalCard, { type GoalCardItem } from "@/components/goals/GoalCard";
import AddGoalModal from "@/components/goals/AddGoalModal";
import { useAuth } from "@/hooks/use-auth";
import { apiFetch } from "@/lib/client/api-client";

export default function GoalsPage() {
  const { user, loading: authLoading } = useAuth();
  const [goals, setGoals] = useState<GoalCardItem[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentSavings, setCurrentSavings] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchGoals = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await apiFetch("/api/goals");
      const json = await res.json();
      if (json.success) {
        setGoals(json.goals || []);
        setCurrentSavings(Number(json.currentSavings) || 0);
      }
    } catch (err) {
      console.error("Failed to fetch goals", err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (authLoading || !user) return;
    const timer = setTimeout(() => void fetchGoals(), 0);
    return () => clearTimeout(timer);
  }, [authLoading, fetchGoals, user]);

  const handleAddGoal = async (newGoal: {
    name: string;
    targetAmount: number;
    category: string;
    deadline: string;
  }) => {
    const res = await apiFetch("/api/goals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newGoal),
    });
    const json = await res.json();
    if (json.success && json.goal) {
      setGoals((prev) => [json.goal, ...prev]);
    }
  };

  const handleDeleteGoal = async (id: string) => {
    if (!confirm("Remove this goal?")) return;
    try {
      const res = await apiFetch(`/api/goals?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setGoals((prev) => prev.filter((g) => g._id !== id));
      }
    } catch (err) {
      console.error("Failed to delete goal", err);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            Financial Goals
          </h1>
          <p className="text-muted-foreground">
            Track your savings and achieve your dreams.
          </p>
        </div>
        <Button onClick={() => setIsModalOpen(true)} className="gap-2">
          <Plus className="h-4 w-4" /> New Goal
        </Button>
      </div>

      <div className="rounded-xl bg-linear-to-br from-primary/90 to-primary p-6 text-primary-foreground shadow-lg">
        <p className="text-sm font-medium opacity-80">Available Savings</p>
        <h2 className="mt-1 text-4xl font-bold">
          {authLoading || loading
            ? "..."
            : `₹${currentSavings.toLocaleString("en-IN")}`}
        </h2>
        <p className="mt-2 text-xs opacity-70">
          Calculated from your Incomes - Expenses
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {goals.map((goal) => (
          <GoalCard
            key={goal._id}
            goal={goal}
            currentSavings={currentSavings}
            onDelete={handleDeleteGoal}
          />
        ))}

        {!loading && goals.length === 0 && (
          <div className="col-span-full border-2 border-dashed rounded-xl p-12 text-center text-muted-foreground">
            <p>No goals set yet. Click &ldquo;New Goal&rdquo; to get started!</p>
          </div>
        )}
      </div>

      <AddGoalModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onAdd={handleAddGoal}
      />
    </div>
  );
}
