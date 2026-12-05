"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/hooks/use-auth";
import { apiFetch } from "@/lib/client/api-client";
import type { NotificationSettings } from "@/lib/types";

const DEFAULT_NOTIFICATIONS: NotificationSettings = {
  emailNotifications: true,
  pushNotifications: false,
  inAppNotifications: true,
  budgetAlerts: true,
  largeTransactionAlerts: true,
  lowBalanceAlerts: false,
  goalMilestones: true,
};

export default function NotificationsSettingsPage() {
  const { user, loading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [settings, setSettings] = useState<NotificationSettings>(
    DEFAULT_NOTIFICATIONS,
  );

  const fetchSettings = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await apiFetch("/api/settings");
      const json = await res.json();
      if (json.success && json.settings?.notifications) {
        setSettings({
          ...DEFAULT_NOTIFICATIONS,
          ...json.settings.notifications,
        });
      }
    } catch (error) {
      console.error("Failed to load notification settings", error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (authLoading || !user) return;
    const timer = setTimeout(() => void fetchSettings(), 0);
    return () => clearTimeout(timer);
  }, [authLoading, fetchSettings, user]);

  const handleToggle = (key: keyof NotificationSettings) => {
    setSettings((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    setStatusMessage(null);
    try {
      const res = await apiFetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notifications: settings }),
      });
      if (res.ok) {
        setStatusMessage("Preferences saved!");
      } else {
        setStatusMessage("Failed to save preferences.");
      }
    } catch (error) {
      console.error("Failed to save settings", error);
      setStatusMessage("Failed to save preferences.");
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium">Notifications</h3>
        <p className="text-sm text-muted-foreground">
          Configure how you receive alerts and updates.
        </p>
      </div>
      <Separator />

      <div className="space-y-4">
        <h4 className="text-sm font-medium">Channels</h4>
        <div className="flex items-center justify-between rounded-lg border p-4">
          <div className="space-y-0.5">
            <Label className="text-base">Email Notifications</Label>
            <p className="text-sm text-muted-foreground">
              Receive daily summaries and critical alerts via email.
            </p>
          </div>
          <Switch
            checked={settings.emailNotifications}
            onCheckedChange={() => handleToggle("emailNotifications")}
          />
        </div>
        <div className="flex items-center justify-between rounded-lg border p-4">
          <div className="space-y-0.5">
            <Label className="text-base">Push Notifications</Label>
            <p className="text-sm text-muted-foreground">
              Receive real-time alerts on your device.
            </p>
          </div>
          <Switch
            checked={settings.pushNotifications}
            onCheckedChange={() => handleToggle("pushNotifications")}
          />
        </div>
        <div className="flex items-center justify-between rounded-lg border p-4">
          <div className="space-y-0.5">
            <Label className="text-base">In-App Notifications</Label>
            <p className="text-sm text-muted-foreground">
              Show badges and alerts within the dashboard.
            </p>
          </div>
          <Switch
            checked={settings.inAppNotifications}
            onCheckedChange={() => handleToggle("inAppNotifications")}
          />
        </div>
      </div>

      <Separator />

      <div className="space-y-4">
        <h4 className="text-sm font-medium">Alert Preferences</h4>
        <div className="grid gap-4">
          <div className="flex items-center justify-between rounded-lg border p-4">
            <div className="space-y-0.5">
              <Label className="text-base" htmlFor="budget">
                Budget Alerts
              </Label>
              <p className="text-sm text-muted-foreground">
                Notify when exceeding 80% of budget.
              </p>
            </div>
            <Switch
              id="budget"
              checked={settings.budgetAlerts}
              onCheckedChange={() => handleToggle("budgetAlerts")}
            />
          </div>
          <div className="flex items-center justify-between rounded-lg border p-4">
            <div className="space-y-0.5">
              <Label className="text-base" htmlFor="large">
                Large Transaction Alerts
              </Label>
              <p className="text-sm text-muted-foreground">
                Notify for transactions over ₹10,000.
              </p>
            </div>
            <Switch
              id="large"
              checked={settings.largeTransactionAlerts}
              onCheckedChange={() => handleToggle("largeTransactionAlerts")}
            />
          </div>
          <div className="flex items-center justify-between rounded-lg border p-4">
            <div className="space-y-0.5">
              <Label className="text-base" htmlFor="low">
                Low Balance Alerts
              </Label>
              <p className="text-sm text-muted-foreground">
                Notify when balance drops below ₹1,000.
              </p>
            </div>
            <Switch
              id="low"
              checked={settings.lowBalanceAlerts}
              onCheckedChange={() => handleToggle("lowBalanceAlerts")}
            />
          </div>
          <div className="flex items-center justify-between rounded-lg border p-4">
            <div className="space-y-0.5">
              <Label className="text-base" htmlFor="goals">
                Goal Milestones
              </Label>
              <p className="text-sm text-muted-foreground">
                Celebrate when you reach a savings goal.
              </p>
            </div>
            <Switch
              id="goals"
              checked={settings.goalMilestones}
              onCheckedChange={() => handleToggle("goalMilestones")}
            />
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Button onClick={handleSave} disabled={saving}>
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Save Preferences
        </Button>
        {statusMessage && (
          <span className="text-sm text-muted-foreground">{statusMessage}</span>
        )}
      </div>
    </div>
  );
}
