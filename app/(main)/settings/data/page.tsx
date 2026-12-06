"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download, AlertTriangle, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/components/ui/toaster";
import { useAuth } from "@/hooks/use-auth";
import { apiFetch } from "@/lib/client/api-client";
import { downloadTransactionsCsv } from "@/lib/client/csv-export";
import type { Transaction } from "@/lib/types";

export default function DataSettingsPage() {
  const { user, deleteCurrentUser } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const handleExportCSV = async () => {
    if (!user) return;
    try {
      const res = await apiFetch("/api/transactions?limit=5000");
      if (!res.ok) throw new Error("Failed to export data");
      const json = (await res.json()) as { transactions: Transaction[] };
      const rows = (json.transactions || []).map((t) => ({
        date: t.date,
        createdAt: t.createdAt,
        description: t.description,
        category: t.category,
        type: t.type,
        amount: t.amount,
      }));

      if (rows.length > 0) {
        downloadTransactionsCsv(rows);
        toast({ title: "Transactions exported", variant: "success" });
      } else {
        toast({ title: "No transactions available to export" });
      }
    } catch (error) {
      console.error(error);
      toast({ title: "Failed to export data", variant: "error" });
    }
  };

  const handleResetData = async () => {
    setBusy(true);
    try {
      const res = await apiFetch("/api/settings/data?type=reset", {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to reset data");
      toast({ title: "All financial data reset", variant: "success" });
      router.refresh();
    } catch (error) {
      console.error(error);
      toast({ title: "Failed to reset data", variant: "error" });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!user) return;
    setBusy(true);
    try {
      const token = await user.getIdToken();
      await deleteCurrentUser();
      await fetch("/api/settings/data?type=account", {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
        keepalive: true,
      });
      toast({ title: "Account deleted", variant: "success" });
      router.push("/login");
    } catch (error) {
      console.error(error);
      toast({
        title: "Account deletion failed",
        description:
          error instanceof Error
            ? error.message
            : "Please sign in again before deleting your account.",
        variant: "error",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium">Data Management</h3>
        <p className="text-sm text-muted-foreground">
          Export your data or manage your account existence.
        </p>
      </div>
      <Separator />

      <div className="space-y-4">
        <h4 className="text-sm font-medium">Export Data</h4>
        <div className="flex flex-col gap-4 sm:flex-row">
          <Button
            variant="outline"
            className="flex items-center gap-2"
            onClick={handleExportCSV}
          >
            <Download className="h-4 w-4" />
            Export Transactions (CSV)
          </Button>
          <Button
            variant="outline"
            className="flex items-center gap-2"
            onClick={() => router.push("/reports")}
          >
            <FileText className="h-4 w-4" />
            Go to Reports (PDF)
          </Button>
        </div>
      </div>

      <Separator />

      <div className="space-y-4">
        <h4 className="text-sm font-medium text-destructive flex items-center gap-2">
          <AlertTriangle className="h-4 w-4" />
          Danger Zone
        </h4>
        <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-4 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium">Reset Data</p>
              <p className="text-xs text-muted-foreground">
                Delete all transactions, budgets, and goals. Account remains.
              </p>
            </div>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" size="sm" disabled={busy}>
                  Reset Data
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This action cannot be undone. This will permanently delete
                    your financial data.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleResetData}
                    className="bg-destructive hover:bg-destructive/90"
                  >
                    Continue
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
          <Separator className="bg-destructive/20" />
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium">Delete Account</p>
              <p className="text-xs text-muted-foreground">
                Permanently remove your account and all data.
              </p>
            </div>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" size="sm" disabled={busy}>
                  Delete Account
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This action cannot be undone. This will permanently delete
                    your account and remove your data from our servers.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleDeleteAccount}
                    className="bg-destructive hover:bg-destructive/90"
                  >
                    Delete Account
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      </div>
    </div>
  );
}
