// src/components/SettingsDialog.tsx
"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Download, Loader2, Save, Upload } from "lucide-react";
import { toast } from "sonner";
import { updateMerchantSettingsAction } from "@/app/actions/settings";

interface SettingsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  currentSettings: { brand_color: string; logo_url: string | null };
}

export function SettingsDialog({
  isOpen,
  onClose,
  currentSettings,
}: SettingsDialogProps) {
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSaving(true);
    const formData = new FormData(e.currentTarget);

    const result = await updateMerchantSettingsAction(formData);
    if (result.success) {
      toast.success("Branding Updated");
      onClose();
      window.location.reload(); // Refresh to show new logo
    } else {
      toast.error(result.message);
    }
    setIsSaving(false);
  };

  const handleExport = () => {
    // CSV Export Logic (Manifesto Requirement)
    const headers = ["Date", "Item", "Price", "Status", "Views"];
    const csvContent =
      "data:text/csv;charset=utf-8," +
      headers.join(",") +
      "\n" +
      "2026-02-12,Sample Item,50000,PAID,12"; // Placeholder for demo
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "pegtag_audit_log.csv");
    document.body.appendChild(link);
    link.click();
    toast.success("Audit Log Downloaded");
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md bg-white rounded-3xl border-0 p-8 shadow-2xl">
        <DialogTitle className="text-2xl font-black text-slate-900 uppercase">
          Merchant Settings
        </DialogTitle>

        <form onSubmit={handleSubmit} className="space-y-6 mt-4">
          {/* Brand Color */}
          <div className="space-y-2">
            <Label className="text-xs font-bold uppercase text-slate-500">
              Brand Color
            </Label>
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
          </div>

          {/* Logo Upload */}
          <div className="space-y-2">
            <Label className="text-xs font-bold uppercase text-slate-500">
              Store Logo
            </Label>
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
          </div>

          <Button
            type="submit"
            disabled={isSaving}
            className="w-full h-12 bg-slate-900 text-white font-bold rounded-xl"
          >
            {isSaving ? (
              <Loader2 className="animate-spin" />
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" /> Save Changes
              </>
            )}
          </Button>
        </form>

        <div className="border-t border-slate-100 pt-6 mt-2">
          <Label className="text-xs font-bold uppercase text-slate-500 mb-2 block">
            Data Audit
          </Label>
          <Button
            variant="outline"
            onClick={handleExport}
            className="w-full h-12 border-slate-200 font-bold rounded-xl text-slate-600 hover:text-slate-900"
          >
            <Download className="w-4 h-4 mr-2" /> Export Audit Logs (CSV)
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
