// src/components/SettingsDialog.tsx
"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Download, Loader2, Save, Upload, Lock, Crown } from "lucide-react";
import { toast } from "sonner";
import { updateMerchantSettingsAction } from "@/app/actions/settings";
import { exportLockEventsAction } from "@/app/actions/audit";
import dynamic from "next/dynamic"; // For Upgrade Modal

const UpgradeModal = dynamic(
  () => import("@/components/UpgradeModal").then((mod) => mod.UpgradeModal),
  { ssr: false },
);

interface SettingsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  currentSettings: { brand_color: string; logo_url: string | null };
  tier: "free" | "starter" | "growth" | "business";
  userEmail: string;
}

export function SettingsDialog({
  isOpen,
  onClose,
  currentSettings,
  tier,
  userEmail,
}: SettingsDialogProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [showUpgrade, setShowUpgrade] = useState(false);
  const isFree = tier === "free";
  const canUploadLogo = tier !== "free"; // Starter+
  const canEditBrandColor = tier === "growth" || tier === "business"; // Logo & Brand Colors

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!canUploadLogo && !canEditBrandColor) return;

    setIsSaving(true);
    const formData = new FormData(e.currentTarget);

    const result = await updateMerchantSettingsAction(formData);
    if (result.success) {
      toast.success("Branding Updated");
      onClose();
      window.location.reload();
    } else {
      toast.error(result.message);
    }
    setIsSaving(false);
  };

  const [isExporting, setIsExporting] = useState(false);
  const handleExport = async () => {
    if (tier !== "business") {
      setShowUpgrade(true);
      return;
    }
    setIsExporting(true);
    try {
      const result = await exportLockEventsAction();
      if (result.success && result.csv) {
        const blob = new Blob([result.csv], { type: "text/csv" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `pegtag-audit-${new Date().toISOString().slice(0, 10)}.csv`;
        a.click();
        URL.revokeObjectURL(url);
        toast.success("Audit log exported");
      } else {
        toast.error(result.success ? "No data" : (result as { message: string }).message);
      }
    } catch {
      toast.error("Export failed");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <>
      <UpgradeModal
        isOpen={showUpgrade}
        onClose={() => setShowUpgrade(false)}
        userEmail={userEmail}
      />

      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="sm:max-w-md bg-white rounded-3xl border border-slate-100 p-8 shadow-2xl shadow-slate-200/50">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-2xl font-black text-slate-900 uppercase">
              Merchant Settings
            </DialogTitle>
            <span className="text-[10px] font-bold uppercase tracking-widest px-2 py-1 bg-slate-100 rounded text-slate-500">
              {tier} Plan
            </span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6 mt-4">
            {/* Logo Upload Section */}
            <div className="space-y-2 relative">
              <Label className="text-xs font-bold uppercase text-slate-500">
                Store Logo
              </Label>

              {!canUploadLogo ? (
                <div
                  onClick={() => setShowUpgrade(true)}
                  className="border-2 border-dashed border-slate-200 rounded-xl p-6 text-center bg-slate-50 cursor-pointer hover:bg-orange-50 hover:border-orange-200 group transition-all"
                >
                  <div className="flex flex-col items-center gap-2">
                    <div className="p-3 bg-white rounded-full shadow-sm group-hover:scale-110 transition-transform">
                      <Lock className="h-5 w-5 text-slate-400 group-hover:text-orange-500" />
                    </div>
                    <span className="text-sm font-bold text-slate-600 group-hover:text-orange-700">
                      Custom Store Logo
                    </span>
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 bg-white px-2 py-1 rounded border border-slate-200 group-hover:border-orange-200 group-hover:text-orange-600">
                      Starter Plan
                    </span>
                  </div>
                </div>
              ) : (
                // UNLOCKED STATE
                <div className="border-2 border-dashed border-slate-200 rounded-xl p-4 text-center hover:bg-slate-50 transition-colors">
                  <Input
                    type="file"
                    name="logo"
                    accept="image/png,image/jpeg"
                    className="hidden"
                    id="logo-upload"
                  />
                  <Label
                    htmlFor="logo-upload"
                    className="cursor-pointer flex flex-col items-center gap-2"
                  >
                    <Upload className="h-6 w-6 text-slate-400" />
                    <span className="text-sm font-bold text-slate-600">
                      Click to Upload Logo
                    </span>
                    <span className="text-xs text-slate-400">
                      PNG or JPG, max 2MB
                    </span>
                  </Label>
                </div>
              )}
            </div>

            {/* Brand Color - Growth+ only (Logo & Brand Colors) */}
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase text-slate-500">
                Brand Color {!canEditBrandColor && "(Growth+)"}
              </Label>
              {!canEditBrandColor ? (
                <div
                  onClick={() => setShowUpgrade(true)}
                  className="flex gap-2 items-center p-3 rounded-xl border border-dashed border-slate-200 bg-slate-50 cursor-pointer hover:bg-orange-50 hover:border-orange-200 group"
                >
                  <div className="w-12 h-12 rounded-lg bg-slate-200 flex items-center justify-center">
                    <Lock className="h-5 w-5 text-slate-400" />
                  </div>
                  <span className="text-sm font-medium text-slate-500 group-hover:text-orange-600">
                    Logo & Brand Colors — Upgrade to Growth
                  </span>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Input
                    type="color"
                    name="brandColor"
                    defaultValue={currentSettings.brand_color || "#ea580c"}
                    className="w-12 h-12 p-1 rounded-lg cursor-pointer"
                  />
                  <Input
                    type="text"
                    defaultValue={currentSettings.brand_color || "#ea580c"}
                    className="flex-1 font-mono"
                    readOnly
                  />
                </div>
              )}
            </div>

            {(canUploadLogo || canEditBrandColor) && (
              <Button
                type="submit"
                disabled={isSaving}
                className="w-full h-12 bg-slate-900 text-white font-bold rounded-xl"
              >
                {isSaving ? (
                  <Loader2 className="animate-spin" />
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-2" /> Save Branding
                  </>
                )}
              </Button>
            )}
          </form>

          {/* Audit Export Section */}
          <div className="border-t border-slate-100 pt-6 mt-2">
            <Label className="text-xs font-bold uppercase text-slate-500 mb-2 block">
              Data Intelligence
            </Label>
            <Button
              variant="outline"
              onClick={handleExport}
              disabled={isExporting}
              className="w-full h-12 border-slate-200 font-bold rounded-xl text-slate-600 hover:text-slate-900 justify-between group"
            >
              <span className="flex items-center gap-2">
                {isExporting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}{" "}
                Export Audit Logs
              </span>
              {tier !== "business" && (
                <Lock className="w-3 h-3 text-slate-400 group-hover:text-orange-500" />
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
