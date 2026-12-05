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
import { useAuth } from "@/hooks/use-auth";
import { apiFetch } from "@/lib/client/api-client";

const emptySubscribe = () => () => {};

export default function GeneralSettingsPage() {
  const { user, loading: authLoading } = useAuth();
  const { setTheme, theme } = useTheme();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const [currency, setCurrency] = useState("INR");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const loadSettings = useCallback(async () => {
    if (!user) return;
    try {
      const res = await apiFetch("/api/settings");
      const json = await res.json();
      if (json.success && json.settings?.general?.currency) {
        setCurrency(json.settings.general.currency);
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
    setStatusMessage(null);
    try {
      const res = await apiFetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ general: { currency: value } }),
      });
      if (res.ok) {
        setStatusMessage("Preference saved.");
        setTimeout(() => setStatusMessage(null), 2500);
      }
    } catch (err) {
      console.error("Failed to save currency preference", err);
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
        <div className="flex items-center gap-3">
          <Select value={currency} onValueChange={handleCurrencyChange}>
            <SelectTrigger id="currency" className="w-[200px]">
              <SelectValue placeholder="Select Currency" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="INR">INR (₹)</SelectItem>
            </SelectContent>
          </Select>
          {statusMessage && (
            <span className="text-xs text-muted-foreground">
              {statusMessage}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
