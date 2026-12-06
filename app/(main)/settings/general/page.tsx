"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/components/ui/toaster";
import { useAuth } from "@/hooks/use-auth";
import { apiFetch } from "@/lib/client/api-client";
import type { UserSettings } from "@/lib/types";

const emptySubscribe = () => () => {};

export default function GeneralSettingsPage() {
  const { user, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const { setTheme, theme } = useTheme();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const [currency, setCurrency] = useState("INR");
  const [allSettings, setAllSettings] = useState<UserSettings>({});

  const loadSettings = useCallback(async () => {
    if (!user) return;
    try {
      const res = await apiFetch("/api/settings");
      if (!res.ok) throw new Error("Failed to load settings");
      const json = (await res.json()) as { settings?: UserSettings };
      const existing = json.settings || {};
      setAllSettings(existing);
      if (existing.general?.currency) {
        setCurrency(existing.general.currency);
      }
    } catch (err) {
      console.error("Failed to load general settings", err);
    }
  }, [user]);

  useEffect(() => {
    if (authLoading || !user) return;
    const timer = setTimeout(() => void loadSettings(), 0);
    return () => clearTimeout(timer);
  }, [authLoading, loadSettings, user]);

  const handleCurrencyChange = async (value: string) => {
    setCurrency(value);
    const updated: UserSettings = {
      ...allSettings,
      general: { ...allSettings.general, currency: value },
    };
    setAllSettings(updated);
    try {
      const res = await apiFetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          general: { ...allSettings.general, currency: value },
        }),
      });
      if (!res.ok) throw new Error("Failed to save settings");
      toast({ title: "Preference saved", variant: "success" });
    } catch (err) {
      console.error("Failed to save currency preference", err);
      toast({ title: "Failed to save preference", variant: "error" });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium">General</h3>
        <p className="text-sm text-muted-foreground">
          Customize the appearance and behavior of the application.
        </p>
      </div>
      <Separator />

      <div className="space-y-4">
        <div className="flex flex-col space-y-2">
          <Label htmlFor="theme">Theme</Label>
          <span className="text-[0.8rem] text-muted-foreground">
            Select the theme for the dashboard.
          </span>
        </div>
        <Select
          onValueChange={setTheme}
          value={mounted ? theme || "system" : "system"}
        >
          <SelectTrigger id="theme" className="w-[200px]">
            <SelectValue placeholder="Select a theme" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="light">Light</SelectItem>
            <SelectItem value="dark">Dark</SelectItem>
            <SelectItem value="system">System</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Separator />

      <div className="space-y-4">
        <div className="flex flex-col space-y-2">
          <Label htmlFor="currency">Currency</Label>
          <span className="text-[0.8rem] text-muted-foreground">
            Select your preferred currency for display.
          </span>
        </div>
        <Select value={currency} onValueChange={handleCurrencyChange}>
          <SelectTrigger id="currency" className="w-[200px]">
            <SelectValue placeholder="Select Currency" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="INR">INR (₹)</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
