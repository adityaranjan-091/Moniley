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
import { useAuth } from "@/hooks/use-auth";
import { apiFetch } from "@/lib/client/api-client";
import { downloadTransactionsCsv } from "@/lib/client/csv-export";

export default function DataSettingsPage() {
  const { user, deleteCurrentUser } = useAuth();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleExportCSV = async () => {
    if (!user) return;
    setStatusMessage(null);
    try {
      const res = await apiFetch("/api/transactions");
      const json = await res.json();

      if (json.success && Array.isArray(json.transactions)) {
        downloadTransactionsCsv(json.transactions);
      } else {
        setStatusMessage("No transactions available to export.");
      }
    } catch (error) {
      console.error(error);
      setStatusMessage("Failed to export data.");
    }
  };

  const handleResetData = async () => {
    setBusy(true);
    setStatusMessage(null);
    try {
      const res = await apiFetch("/api/settings/data?type=reset", {
        method: "DELETE",
      });
      if (res.ok) {
        setStatusMessage("Data reset successfully.");
        router.refresh();
      } else {
        setStatusMessage("Failed to reset data.");
      }
    } catch (error) {
      console.error(error);
      setStatusMessage("Failed to reset data.");
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!user) return;
    setBusy(true);
    setStatusMessage(null);
    try {
      const token = await user.getIdToken();
      await deleteCurrentUser();
      await fetch("/api/settings/data?type=account", {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
        keepalive: true,
      });
      router.push("/login");
    } catch (error) {
      console.error(error);
      setStatusMessage(
        error instanceof Error ? error.message : "Failed to delete account.",
      );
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

      {statusMessage && (
        <div className="rounded-lg border bg-muted/40 px-4 py-2.5 text-sm text-foreground">
          {statusMessage}
        </div>
      )}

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
