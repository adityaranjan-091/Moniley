"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Calendar, CreditCard, PieChart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/components/ui/toaster";
import { useAuth } from "@/hooks/use-auth";
import { apiFetch } from "@/lib/client/api-client";

export default function ProfilePage() {
  const { user, loading: authLoading, updateDisplayName } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState<{
    name?: string;
    email: string;
    image?: string;
    memberSince: string;
    transactionCount: number;
    budgetCount: number;
  } | null>(null);
  const [name, setName] = useState("");

  const fetchProfile = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await apiFetch("/api/profile");
      if (!res.ok) throw new Error("Failed to load profile");
      const json = (await res.json()) as {
        data: {
          name?: string;
          email: string;
          image?: string;
          memberSince: string;
          transactionCount: number;
          budgetCount: number;
        };
      };
      const p = json.data;
      const resolvedName = p.name || user.displayName || "";

      setProfile({
        name: resolvedName,
        email: p.email || user.email || "",
        image: p.image || user.photoURL || "",
        memberSince: p.memberSince || new Date().toISOString(),
        transactionCount: p.transactionCount || 0,
        budgetCount: p.budgetCount || 0,
      });
      setName(resolvedName);
    } catch (error) {
      console.error("Failed to fetch profile", error);
      toast({ title: "Failed to load profile", variant: "error" });
    } finally {
      setLoading(false);
    }
  }, [toast, user]);

  useEffect(() => {
    if (authLoading || !user) return;
    const timer = setTimeout(() => void fetchProfile(), 0);
    return () => clearTimeout(timer);
  }, [authLoading, fetchProfile, user]);

  async function handleUpdateProfile(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    setSaving(true);
    try {
      const [apiRes] = await Promise.all([
        apiFetch("/api/profile", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: trimmed }),
        }),
        updateDisplayName(trimmed),
      ]);
      if (!apiRes.ok) throw new Error("Failed to update profile");
      setProfile((prev) => (prev ? { ...prev, name: trimmed } : prev));
      toast({ title: "Profile updated", variant: "success" });
    } catch (error) {
      console.error(error);
      toast({ title: "Failed to update profile", variant: "error" });
    } finally {
      setSaving(false);
    }
  }

  if (authLoading || loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="animate-spin h-8 w-8 text-primary" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="text-center p-8 text-destructive">User not found</div>
    );
  }

  return (
    <div className="space-y-8 p-4 md:p-8 max-w-4xl mx-auto">
      <div className="flex flex-col md:flex-row gap-8">
        <Card className="w-full md:w-1/3 h-fit">
          <CardHeader className="flex flex-col items-center text-center">
            <Avatar className="h-24 w-24 mb-4">
              <AvatarImage src={user?.photoURL || profile.image} />
              <AvatarFallback className="text-2xl bg-primary/10 text-primary">
                {user?.displayName?.charAt(0) ||
                  profile.name?.charAt(0) ||
                  "U"}
              </AvatarFallback>
            </Avatar>
            <CardTitle>{profile.name || user?.displayName || "User"}</CardTitle>
            <CardDescription>{profile.email || user?.email}</CardDescription>
          </CardHeader>
          <Separator />
          <CardContent className="pt-6 space-y-4">
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              <Calendar className="h-4 w-4" />
              <span>
                Joined {new Date(profile.memberSince).toLocaleDateString()}
              </span>
            </div>
          </CardContent>
        </Card>

        <div className="flex-1 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Edit Profile</CardTitle>
              <CardDescription>
                Update your personal information
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleUpdateProfile} className="space-y-4">
                <div className="grid gap-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    value={profile.email}
                    disabled
                    className="bg-muted"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="name">Display Name</Label>
                  <Input
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your Name"
                    required
                  />
                </div>
                <Button type="submit" disabled={saving}>
                  {saving && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Save Changes
                </Button>
              </form>
            </CardContent>
          </Card>

          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Total Transactions
                </CardTitle>
                <CreditCard className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {profile.transactionCount}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Active Budgets
                </CardTitle>
                <PieChart className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{profile.budgetCount}</div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
