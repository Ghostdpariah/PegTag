"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import {
  getAutoRefreshRulesAction,
  updateAutoRefreshRulesAction,
  type AutoRefreshRules,
} from "@/app/actions/auto-refresh";

export default function DevAutoRefreshPage() {
  const [rules, setRules] = useState<AutoRefreshRules | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [thresholdPct, setThresholdPct] = useState("");
  const [scheduleUtc, setScheduleUtc] = useState("");

  useEffect(() => {
    getAutoRefreshRulesAction().then((res) => {
      setLoading(false);
      if (res.success) {
        setRules(res.rules);
        setEnabled(res.rules.enabled);
        setThresholdPct(res.rules.thresholdPct != null ? String(res.rules.thresholdPct) : "");
        setScheduleUtc(res.rules.scheduleUtc ?? "");
      } else {
        toast.error(res.message);
      }
    });
  }, []);

  const handleSave = async () => {
    setSaving(true);
    const threshold = thresholdPct.trim() === "" ? null : parseFloat(thresholdPct);
    if (threshold != null && (Number.isNaN(threshold) || threshold < 0 || threshold > 100)) {
      toast.error("Threshold must be a number between 0 and 100.");
      setSaving(false);
      return;
    }
    const res = await updateAutoRefreshRulesAction({
      enabled,
      thresholdPct: threshold ?? null,
      scheduleUtc: scheduleUtc.trim() || null,
    });
    setSaving(false);
    if (res.success) {
      toast.success("Rules saved.");
      if (rules) setRules({ ...rules, enabled, thresholdPct: threshold ?? null, scheduleUtc: scheduleUtc.trim() || null });
    } else {
      toast.error(res.message);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 p-8">
        <div className="max-w-lg mx-auto">Loading…</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-lg mx-auto space-y-8">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-slate-900">Auto-refresh rules (dev)</h1>
          <Link href="/dev" className="text-sm text-orange-600 hover:underline">
            ← Dev index
          </Link>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-sm text-amber-900">
          <p className="font-semibold">How it works</p>
          <ul className="list-disc list-inside mt-2 space-y-1">
            <li>Only <strong>unlocked</strong> tags are refreshed (validity not started; no buyer has locked).</li>
            <li>We refresh <strong>whenever</strong> the rate has gone up—whether or not someone has viewed the link. The feature stays useful for the life of the tag.</li>
            <li>We <strong>only</strong> apply a higher rate. We never lower your price when Naira appreciates, so your profit margin is protected.</li>
            <li>Cron uses the <code className="bg-amber-100 px-1 rounded">exchange_rates</code> table (no extra paid API). Run <code className="bg-amber-100 px-1 rounded">/api/cron/auto-refresh</code> after <code className="bg-amber-100 px-1 rounded">/api/cron/update-rates</code> (e.g. every 15–60 min).</li>
          </ul>
          <p className="mt-3 pt-3 border-t border-amber-200 font-medium">Rate move vs daily time</p>
          <p className="mt-1 text-amber-800">
            The <strong>“rate moves by X%”</strong> rule is checked on <strong>every</strong> cron run. So if the rate moves after your daily refresh time (e.g. at 2 PM), the next time the cron runs (e.g. in 30 min or 1 hour) your tags will still be refreshed—you’re not left at a loss until the next day. The daily time just means “also refresh at this time”; the threshold is evaluated whenever the cron runs.
          </p>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-4 text-sm text-emerald-900">
          <p className="font-semibold">Your rules, your profit margin</p>
          <p className="mt-1">
            Auto-refresh protects you without extra work: we only apply a higher rate when the market moves against you, and we never lower your price when Naira appreciates—so your profit margin, replacement cost, and ability to restock stay protected. Only unlocked tags are refreshed; once a buyer locks, their price is fixed. Customers see on the verify page that the amount may update until they lock, so the rule is clear and transparent for everyone.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6">
          <div className="flex items-center justify-between">
            <Label htmlFor="enabled">Enable auto-refresh</Label>
            <Switch
              id="enabled"
              checked={enabled}
              onCheckedChange={setEnabled}
            />
          </div>
          <div>
            <Label htmlFor="threshold">Rate move threshold (%)</Label>
            <Input
              id="threshold"
              type="number"
              min={0}
              max={100}
              step={0.1}
              placeholder="e.g. 0.5"
              value={thresholdPct}
              onChange={(e) => setThresholdPct(e.target.value)}
              className="mt-2"
            />
            <p className="text-xs text-slate-500 mt-1">
              Refresh when the rate has gone <strong>up</strong> by at least this much. We never refresh when the rate goes down. Leave empty to disable.
            </p>
          </div>
          <div>
            <Label htmlFor="schedule">Daily refresh time (Nigerian time)</Label>
            <Input
              id="schedule"
              type="text"
              placeholder="e.g. 09:00 or 14:00"
              value={scheduleUtc}
              onChange={(e) => setScheduleUtc(e.target.value)}
              className="mt-2"
            />
            <p className="text-xs text-slate-500 mt-1">
              Time of day in Nigeria (WAT, 24-hour format): e.g. 09:00 = 9:00 AM, 14:00 = 2:00 PM. We refresh only when the current rate is higher than the tag’s rate (we never lower your price). Leave empty to disable.
            </p>
          </div>
          <Button onClick={handleSave} disabled={saving} className="w-full">
            {saving ? "Saving…" : "Save rules"}
          </Button>
        </div>

        <div className="text-sm text-slate-600">
          <p><strong>Rate limiting:</strong> The cron does not call external FX APIs; it reads from <code>exchange_rates</code>. No extra paid service. Refreshes are capped at 100 per run to avoid long-running jobs.</p>
        </div>
      </div>
    </div>
  );
}
