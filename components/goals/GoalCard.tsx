"use client";

import React, { useState } from "react";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Trash2, CheckCircle2, AlertCircle, PlusCircle } from "lucide-react";

export type GoalCardItem = {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  category?: string;
  deadline?: string | null;
};

type GoalCardProps = {
  goal: GoalCardItem;
  onContribute: (id: string, amountRupees: number) => Promise<void>;
  onDelete: (goal: GoalCardItem) => void;
};

export default function GoalCard({
  goal,
  onContribute,
  onDelete,
}: GoalCardProps) {
  const [adding, setAdding] = useState(false);
  const [contribution, setContribution] = useState("");
  const [saving, setSaving] = useState(false);

  const isCompleted = goal.currentAmount >= goal.targetAmount;
  const progress =
    goal.targetAmount > 0
      ? Math.max(0, Math.min((goal.currentAmount / goal.targetAmount) * 100, 100))
      : 0;
  const remaining = Math.max(goal.targetAmount - goal.currentAmount, 0);

  const handleAddContribution = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(contribution);
    if (!Number.isFinite(amount) || amount <= 0) return;
    setSaving(true);
    try {
      await onContribute(goal.id, amount);
      setContribution("");
      setAdding(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="relative overflow-hidden rounded-xl border bg-card p-6 shadow-sm transition-all hover:shadow-md">
      <div className="flex items-start justify-between">
        <div>
          <span className="mb-1 inline-block rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
            {goal.category || "General"}
          </span>
          <h3 className="text-lg font-semibold text-foreground">{goal.name}</h3>
          {goal.deadline && (
            <p className="text-xs text-muted-foreground">
              Target: {new Date(goal.deadline).toLocaleDateString()}
            </p>
          )}
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
          onClick={() => onDelete(goal)}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>

      <div className="mt-6 space-y-2">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-sm font-medium text-muted-foreground">Target</p>
            <p className="text-xl font-bold text-foreground">
              ₹{goal.targetAmount.toLocaleString("en-IN")}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-muted-foreground">Allocated</p>
            <p
              className={`font-semibold ${isCompleted ? "text-green-600" : "text-orange-600"}`}
            >
              ₹{goal.currentAmount.toLocaleString("en-IN")}
            </p>
          </div>
        </div>

        <Progress value={progress} className="h-2" />

        <div className="mt-4 flex items-center justify-between gap-2 rounded-lg bg-muted/50 p-3">
          <div className="flex items-center gap-2">
            {isCompleted ? (
              <>
                <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0" />
                <p className="text-sm font-medium text-green-700 dark:text-green-400">
                  Goal reached!
                </p>
              </>
            ) : (
              <>
                <AlertCircle className="h-5 w-5 text-orange-500 shrink-0" />
                <p className="text-sm font-medium text-orange-700 dark:text-orange-400">
                  ₹{remaining.toLocaleString("en-IN")} left
                </p>
              </>
            )}
          </div>
          {!adding && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 gap-1 text-xs text-primary"
              onClick={() => setAdding(true)}
            >
              <PlusCircle className="h-3.5 w-3.5" />
              Add Funds
            </Button>
          )}
        </div>

        {adding && (
          <form onSubmit={handleAddContribution} className="flex gap-2 pt-2">
            <Input
              type="number"
              min="1"
              step="0.01"
              placeholder="Amount (₹)"
              value={contribution}
              onChange={(e) => setContribution(e.target.value)}
              className="h-8 text-xs"
              required
            />
            <Button type="submit" size="sm" className="h-8 text-xs" disabled={saving}>
              {saving ? "..." : "Save"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 text-xs"
              onClick={() => setAdding(false)}
            >
              Cancel
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
