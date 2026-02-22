// src/components/SettingsDialog.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Save, Upload, Lock, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { updateMerchantSettingsAction } from "@/app/actions/settings";
import dynamic from "next/dynamic"; // For Upgrade Modal

const UpgradeModal = dynamic(
  () => import("@/components/UpgradeModal").then((mod) => mod.UpgradeModal),
  { ssr: false },
);

const LOGO_MAX_SIZE_BYTES = 3 * 1024 * 1024; // 3MB
const LOGO_MAX_SIZE_LABEL = "3MB";

interface SettingsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  currentSettings: {
    brand_color: string;
    logo_url: string | null;
    business_name: string | null;
    paystack_public_key: string | null;
    profile_slug: string | null;
    contact_whatsapp: string | null;
  };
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
  const [removeLogo, setRemoveLogo] = useState(false);
  const [logoPreview, setLogoPreview] = useState<string | null>(null); // preview of newly selected file
  const canUploadLogo = tier !== "free"; // Starter+
  const canEditBrandColor = tier === "growth" || tier === "business"; // Logo & Brand Colors
  const canEditBusinessName = true; // All tiers can configure store name
  const canEditPaystackKey = tier === "starter" || tier === "growth" || tier === "business";
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const canEditSomething =
      canUploadLogo || canEditBrandColor || canEditBusinessName || canEditPaystackKey || true; // profile_slug is editable by all
    if (!canEditSomething) return;

    setIsSaving(true);
    try {
      const formData = new FormData(e.currentTarget);
      if (removeLogo) formData.set("removeLogo", "1");

      const result = await updateMerchantSettingsAction(formData);
      if (!result || typeof result !== "object") {
        toast.error("Save failed. Try again or save without changing the logo.");
        return;
      }
      if (result.success) {
        toast.success("Branding Updated");
        onClose();
        router.refresh();
      } else {
        toast.error(String(result.message ?? "Save failed"));
      }
    } catch (err) {
      console.error("Settings save error:", err);
      const msg = err instanceof Error ? err.message : "Something went wrong. Try again.";
      if (/unexpected|server|failed/i.test(msg))
        toast.error("Save failed. Try saving without the logo first, or use a smaller image (under 1MB).");
      else
        toast.error(msg);
    } finally {
      setIsSaving(false);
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
        <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto bg-white rounded-3xl border border-slate-100 p-8 shadow-2xl shadow-slate-200/50">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-2xl font-black text-slate-900 uppercase">
              Brand Settings
            </DialogTitle>
            <span className="text-[10px] font-bold uppercase tracking-widest px-2 py-1 bg-slate-100 rounded text-slate-500">
              {tier} Plan
            </span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6 mt-4" encType="multipart/form-data">
            {/* Link-in-bio (Instagram / one link for many tags) */}
            <div className="space-y-2 p-4 rounded-xl border border-slate-100 bg-slate-50/50">
              <Label className="text-xs font-bold uppercase text-slate-500">
                Your link name
              </Label>
              <Input
                type="text"
                name="profileSlug"
                defaultValue={currentSettings.profile_slug ?? ""}
                placeholder="e.g. janeshop or my-store"
                className="rounded-xl font-mono"
                maxLength={30}
              />
              <p className="text-[10px] text-slate-400">
                One link for Instagram bio: <strong className="text-slate-600">pegtag.io/s/{currentSettings.profile_slug || "your-name"}</strong>. Buyers tap it and see all your active tags, then pick one to pay. Use letters, numbers or hyphens (3–30 characters).
              </p>
            </div>

            {/* Contact after payment (WhatsApp) — buyers who paid can message for delivery */}
            <div className="space-y-2 p-4 rounded-xl border border-slate-100 bg-slate-50/50">
              <Label className="text-xs font-bold uppercase text-slate-500">
                Contact link (WhatsApp)
              </Label>
              <Input
                type="text"
                name="contactWhatsapp"
                defaultValue={currentSettings.contact_whatsapp ?? ""}
                placeholder="e.g. 2348012345678"
                className="rounded-xl font-mono"
                maxLength={200}
              />
              <p className="text-[10px] text-slate-400">
                Buyers who have paid will see a &quot;Contact merchant&quot; button to message you on WhatsApp (e.g. to arrange delivery). Enter your number with country code (no +) or a full WhatsApp link. Leave blank to hide.
              </p>
            </div>

            {/* Business / Brand Name - Starter+ */}
            {canEditBusinessName && (
              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase text-slate-500">
                  Business or Brand Name
                </Label>
                <Input
                  type="text"
                  name="businessName"
                  defaultValue={currentSettings.business_name ?? ""}
                  placeholder="e.g. My Store, Brand Co."
                  className="rounded-xl"
                  maxLength={80}
                />
                <p className="text-[10px] text-slate-400">
                  Shown on your tags and verify pages.
                </p>
              </div>
            )}

            {/* Logo Upload Section */}
            <div className="space-y-2 relative">
              <Label className="text-xs font-bold uppercase text-slate-500">
                Store Logo
              </Label>
              <input type="hidden" name="removeLogo" value={removeLogo ? "1" : ""} />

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
                // UNLOCKED: one file input; show current logo + Change/Remove or upload prompt
                <div className="border-2 border-dashed border-slate-200 rounded-xl p-4">
                  <Input
                    type="file"
                    name="logo"
                    accept="image/png,image/jpeg,image/jpg"
                    className="hidden"
                    id="logo-upload"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        if (file.size > LOGO_MAX_SIZE_BYTES) {
                          toast.error(`Logo must be under ${LOGO_MAX_SIZE_LABEL}. Choose a smaller image.`);
                          e.target.value = "";
                          return;
                        }
                        setRemoveLogo(false);
                        if (logoPreview) URL.revokeObjectURL(logoPreview);
                        setLogoPreview(URL.createObjectURL(file));
                      }
                    }}
                  />
                  {(currentSettings.logo_url && !removeLogo && !logoPreview) || logoPreview ? (
                    <div className="flex flex-col items-center gap-3">
                      <div className="relative w-full max-w-[160px] aspect-video rounded-lg bg-slate-100 overflow-hidden flex items-center justify-center border border-slate-200">
                        {logoPreview ? (
                          <img src={logoPreview} alt="New logo preview" className="w-full h-full object-contain" />
                        ) : (
                          <img
                            src={
                              typeof window !== "undefined" && process.env.NEXT_PUBLIC_SUPABASE_URL && currentSettings.logo_url
                                ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/logos/${currentSettings.logo_url}`
                                : ""
                            }
                            alt="Current logo"
                            className="w-full h-full object-contain"
                          />
                        )}
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        <Label
                          htmlFor="logo-upload"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg border border-slate-200 bg-white hover:bg-slate-50 cursor-pointer"
                        >
                          <Upload className="h-3.5 w-3.5" /> Change
                        </Label>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="rounded-lg gap-1.5 text-red-600 border-red-200 hover:bg-red-50 hover:border-red-300"
                          onClick={() => {
                            setRemoveLogo(true);
                            if (logoPreview) URL.revokeObjectURL(logoPreview);
                            setLogoPreview(null);
                            const el = document.getElementById("logo-upload") as HTMLInputElement;
                            if (el) el.value = "";
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Remove
                        </Button>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1">
                        PNG or JPG, under {LOGO_MAX_SIZE_LABEL}
                      </p>
                    </div>
                  ) : (
                    <Label htmlFor="logo-upload" className="cursor-pointer flex flex-col items-center gap-2 block py-2">
                      <Upload className="h-6 w-6 text-slate-400" />
                      <span className="text-sm font-bold text-slate-600">
                        Click to upload logo
                      </span>
                      <span className="text-xs text-slate-400">
                        PNG or JPG, under {LOGO_MAX_SIZE_LABEL}
                      </span>
                    </Label>
                  )}
                </div>
              )}
            </div>

            {/* Paystack Keys - Starter+ (optional; enables FX Protected / Paystack tags) */}
            {canEditPaystackKey && (
              <div className="space-y-3 p-4 rounded-xl border border-slate-100 bg-slate-50/50">
                <div>
                  <Label className="text-xs font-bold uppercase text-slate-500">
                    Connect Paystack (Optional)
                  </Label>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    Enable instant Paystack verification for FX Protected tags. Leave blank to use manual bank transfer only — add bank details in the dashboard.
                  </p>
                </div>
                <div className="space-y-2">
                  <Input
                    type="text"
                    name="paystackPublicKey"
                    defaultValue={currentSettings.paystack_public_key ?? ""}
                    placeholder="pk_live_... or pk_test_..."
                    className="rounded-xl font-mono text-sm"
                    maxLength={120}
                  />
                  <Input
                    type="password"
                    name="paystackSecretKey"
                    placeholder="sk_live_... or sk_test_..."
                    autoComplete="off"
                    className="rounded-xl font-mono text-sm"
                    maxLength={120}
                  />
                  <p className="text-[10px] text-slate-400 space-y-1">
                    <span className="block">Get your keys from Paystack: Settings → API Keys. In Paystack, set webhook URL to:</span>
                    <a
                      href="https://dashboard.paystack.com/#/settings/developers"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-orange-600 hover:text-orange-700 font-semibold mt-1"
                    >
                      Get API keys →
                    </a>
                    <span className="font-mono bg-slate-200 px-1 rounded text-[9px] block mt-0.5">https://pegtag.io/api/webhooks/paystack</span>
                    <span className="block mt-1.5 text-amber-700/90">Test keys (pk_test_/sk_test_) are for testing only. Use live keys (pk_live_/sk_live_) for actual payments.</span>
                  </p>
                </div>
              </div>
            )}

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

            {(canUploadLogo || canEditBrandColor || canEditBusinessName || canEditPaystackKey || true) && (
              <Button
                type="submit"
                disabled={isSaving}
                className="w-full h-12 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl transition-colors"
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
        </DialogContent>
      </Dialog>
    </>
  );
}
