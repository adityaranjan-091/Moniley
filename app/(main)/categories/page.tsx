"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import AddCategoryModal from "@/components/categories/AddCategoryModal";
import { useAuth } from "@/hooks/use-auth";
import { apiFetch } from "@/lib/client/api-client";
import type { TransactionType } from "@/lib/types";

type CategoryWithStats = {
  _id: string;
  name: string;
  type: TransactionType;
  color: string;
  icon: string;
  spent: number;
  percentage: number;
};

export default function CategoriesPage() {
  const { user, loading: authLoading } = useAuth();
  const [categories, setCategories] = useState<CategoryWithStats[]>([]);
  const [activeTab, setActiveTab] = useState<TransactionType>("expense");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await apiFetch(
        `/api/categories?type=${activeTab}&includeStats=true`,
      );
      const json = await res.json();
      if (json.success) {
        setCategories(json.categories || []);
      }
    } catch (e) {
      console.error("Failed to load categories", e);
    } finally {
      setLoading(false);
    }
  }, [activeTab, user]);

  useEffect(() => {
    if (authLoading || !user) return;
    const timer = setTimeout(() => void fetchData(), 0);
    return () => clearTimeout(timer);
  }, [authLoading, fetchData, user]);

  const handleAddCategory = async (newCat: {
    name: string;
    color: string;
    icon: string;
  }) => {
    try {
      const res = await apiFetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: activeTab,
          ...newCat,
        }),
      });
      const json = await res.json();
      if (json.success) {
        await fetchData();
      }
    } catch (e) {
      console.error("Failed to add category", e);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this category?")) return;
    try {
      const res = await apiFetch(
        `/api/categories?id=${encodeURIComponent(id)}`,
        { method: "DELETE" },
      );
      if (res.ok) {
        setCategories((prev) => prev.filter((c) => c._id !== id));
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Categories</h1>
          <p className="text-muted-foreground">
            Manage and analyze your {activeTab} sources.
          </p>
        </div>
        <Button onClick={() => setIsModalOpen(true)} className="gap-2">
          <Plus className="h-4 w-4" /> New Category
        </Button>
      </div>

      <div className="flex space-x-1 rounded-xl bg-muted p-1 w-fit">
        {(["expense", "income"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-all ${
              activeTab === tab
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:bg-background/50 hover:text-foreground"
            } capitalize`}
          >
            {tab}s
          </button>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {authLoading || loading ? (
          <div className="col-span-full py-12 text-center text-muted-foreground">
            Loading...
          </div>
        ) : categories.length === 0 ? (
          <div className="col-span-full py-12 text-center text-muted-foreground border-2 border-dashed rounded-xl">
            No categories found. Create one to get started.
          </div>
        ) : (
          categories.map((cat) => (
            <div
              key={cat._id}
              className="group relative overflow-hidden rounded-xl border bg-card p-5 shadow-sm transition-all hover:shadow-md"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-10 w-10 items-center justify-center rounded-lg text-lg"
                    style={{
                      backgroundColor: `${cat.color}20`,
                      color: cat.color,
                    }}
                  >
                    {cat.icon}
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground">
                      {cat.name}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      {activeTab === "expense" ? "Spent" : "Earned"}: ₹
                      {cat.spent.toLocaleString("en-IN")}
                    </p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive"
                  onClick={() => handleDelete(cat._id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>

              <div className="mt-4">
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-muted-foreground">Contribution</span>
                  <span className="font-medium">
                    {cat.percentage.toFixed(0)}%
                  </span>
                </div>
                <Progress
                  value={cat.percentage}
                  className="h-1.5"
                  indicatorColor={cat.color}
                />
              </div>
            </div>
          ))
        )}
      </div>

      <AddCategoryModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        type={activeTab}
        onAdd={handleAddCategory}
      />
    </div>
  );
}
