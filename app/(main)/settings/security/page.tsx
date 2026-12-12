"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { CheckCircle2, Loader2, ShieldCheck } from "lucide-react";
import { useToast } from "@/components/ui/toaster";
import { useAuth } from "@/hooks/use-auth";

export default function SecuritySettingsPage() {
  const {
    user,
    loading: authLoading,
    changePassword,
    sendPasswordReset,
  } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [passwords, setPasswords] = useState({
    current: "",
    new: "",
    confirm: "",
  });

  const isPasswordAccount =
    user?.providerData?.some(
      (provider) => provider.providerId === "password",
    ) ?? false;

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (passwords.new.length < 8) {
      toast({
        title: "New password must be at least 8 characters",
        variant: "error",
      });
      return;
    }

    if (passwords.new !== passwords.confirm) {
      toast({ title: "New passwords do not match", variant: "error" });
      return;
    }

    setLoading(true);
    try {
      await changePassword(passwords.current, passwords.new);
      toast({ title: "Password changed successfully", variant: "success" });
      setPasswords({ current: "", new: "", confirm: "" });
    } catch (error) {
      console.error(error);
      toast({
        title: "Password update failed",
        description: error instanceof Error ? error.message : "An error occurred.",
        variant: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSendReset = async () => {
    try {
      if (!user?.email) return;
      await sendPasswordReset(user.email);
      toast({ title: "Password reset email sent", variant: "success" });
    } catch (error) {
      console.error(error);
      toast({
        title: "Failed to send reset email",
        description:
          error instanceof Error ? error.message : "Please try again.",
        variant: "error",
      });
    }
  };

  if (authLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const providers =
    user?.providerData
      ?.map((p) =>
        p.providerId === "google.com" ? "Google" : "Email & Password",
      )
      .join(", ") || "Firebase Auth";

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium">Security</h3>
        <p className="text-sm text-muted-foreground">
          Manage your password and authentication status.
        </p>
      </div>
      <Separator />

      <div className="space-y-4">
        <h4 className="text-sm font-medium">Change Password</h4>
        {!isPasswordAccount ? (
          <div className="space-y-3 rounded-lg border p-4 text-sm text-muted-foreground">
            <p>
              This account signs in with Google, so password changes are managed
              through your Google account.
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={handleSendReset}
              disabled={!user?.email}
            >
              Send Password Reset Email
            </Button>
          </div>
        ) : (
          <form
            onSubmit={handleChangePassword}
            className="space-y-4 rounded-lg border p-4"
          >
            <div className="grid gap-2">
              <Label htmlFor="current">Current Password</Label>
              <Input
                id="current"
                type="password"
                value={passwords.current}
                onChange={(e) =>
                  setPasswords({ ...passwords, current: e.target.value })
                }
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="new">New Password</Label>
              <Input
                id="new"
                type="password"
                value={passwords.new}
                onChange={(e) =>
                  setPasswords({ ...passwords, new: e.target.value })
                }
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="confirm">Confirm New Password</Label>
              <Input
                id="confirm"
                type="password"
                value={passwords.confirm}
                onChange={(e) =>
                  setPasswords({ ...passwords, confirm: e.target.value })
                }
                required
              />
            </div>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Update Password
            </Button>
          </form>
        )}
      </div>

      <Separator />

      <div className="space-y-4">
        <h4 className="text-sm font-medium flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-primary" />
          Authentication Details
        </h4>
        <div className="rounded-lg border divide-y text-sm">
          <div className="flex items-center justify-between p-4">
            <span className="text-muted-foreground">Sign-in Method</span>
            <span className="font-medium">{providers}</span>
          </div>
          <div className="flex items-center justify-between p-4">
            <span className="text-muted-foreground">Email Verification</span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <CheckCircle2
                className={`h-4 w-4 ${user?.emailVerified ? "text-emerald-500" : "text-muted-foreground"}`}
              />
              {user?.emailVerified ? "Verified" : "Unverified"}
            </span>
          </div>
          {user?.metadata?.lastSignInTime && (
            <div className="flex items-center justify-between p-4">
              <span className="text-muted-foreground">Last Sign-in</span>
              <span className="font-medium">
                {new Date(user.metadata.lastSignInTime).toLocaleString()}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
