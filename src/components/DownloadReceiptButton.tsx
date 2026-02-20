"use client";

import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { toPng } from "html-to-image";
import { useState, useCallback } from "react";
import { saveImageAsFile } from "@/lib/save-image";
import { isAndroid, isIOS, isTouchDevice } from "@/lib/device";
import type { PegTagData } from "@/lib/pegtag";
import type { SubscriptionTier } from "@/lib/tiers";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";

const TRANSPARENT_PLACEHOLDER =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

/** Exclude external images so capture doesn't fail on CORS/tainted canvas; receipt may omit custom logo. */
function withoutImages(node: HTMLElement) {
  return node.tagName !== "IMG";
}

const SERVER_TIMEOUT_MS = 15000;
/** Longer on mobile: slower networks and we prioritize server (no canvas/CORS issues). */
const SERVER_TIMEOUT_MOBILE_MS = 30000;

/** When we have no image blob at all, open verify page so user can at least see the tag. */
function openVerifyFallback(tagId: string) {
  const url = typeof window !== "undefined" ? `${window.location.origin}/verify/${tagId}` : "";
  if (url) window.open(url, "_blank", "noopener,noreferrer");
  toast.error("Download failed. Opened tag in a new tab — try screenshot or Share there.");
}

export type ReceiptPayload = {
  tag: PegTagData;
  merchantTier?: SubscriptionTier;
  customLogo?: string | null;
  customColor?: string;
  businessName?: string | null;
  verifyBaseUrl?: string | null;
  useBrandedTag?: boolean;
};

export function DownloadReceiptButton({
  elementId,
  filename,
  receiptPayload,
}: {
  elementId: string;
  filename: string;
  /** When provided, try server-side image first for reliable result across devices. */
  receiptPayload?: ReceiptPayload | null;
}) {
  const [isGenerating, setIsGenerating] = useState(false);
  /** When Share doesn't run (e.g. iOS), show image in a modal so user can long-press → Save Image. */
  const [saveModalUrl, setSaveModalUrl] = useState<string | null>(null);

  const handleSaveModalOpenChange = useCallback((open: boolean) => {
    if (!open && saveModalUrl) {
      if (saveModalUrl.startsWith("blob:")) {
        try {
          URL.revokeObjectURL(saveModalUrl);
        } catch {}
      }
      setSaveModalUrl(null);
    }
  }, [saveModalUrl]);

  const handleDownload = async () => {
    const isMobile = isTouchDevice();

    const doSave = async (blob: Blob): Promise<"ok" | "show_modal"> => {
      const result = await saveImageAsFile(blob, `${filename}.png`, {
        shareTitle: filename,
        shareText: "PegTag price tag",
      });
      if (result === "shared") {
        toast.success("Tap “Save Image” or “Add to Photos” to save to your gallery.");
        return "ok";
      }
      if (result === "downloaded") {
        toast.success(isAndroid() ? "Saved. Check Files or Downloads." : "Saved. Check your Downloads folder.");
        return "ok";
      }
      if (result === "opened_in_tab") {
        toast.success("Image opened in a new tab — long-press and choose Save Image.");
        return "ok";
      }
      // failed: on iOS Share didn't run or was cancelled. Show image in-page so user can long-press → Save Image.
      if (isIOS() || isTouchDevice()) {
        setSaveModalUrl(URL.createObjectURL(blob));
        return "show_modal";
      }
      if (receiptPayload?.tag?.id) openVerifyFallback(receiptPayload.tag.id);
      else toast.error("Couldn’t save. Open the tag and take a screenshot.");
      return "ok";
    };

    try {
      setIsGenerating(true);
      toast.info("Preparing image...");

      const payload = receiptPayload
        ? {
            tag: receiptPayload.tag,
            merchantTier: receiptPayload.merchantTier ?? "free",
            customLogo: receiptPayload.customLogo ?? null,
            customColor: receiptPayload.customColor ?? "#ea580c",
            businessName: receiptPayload.businessName ?? null,
            verifyBaseUrl: typeof window !== "undefined" ? window.location.origin : null,
            useBrandedTag: receiptPayload.useBrandedTag ?? receiptPayload.tag.useBrandedTag ?? true,
          }
        : null;

      // 1. Server first when we have tag data — reliable on all devices (no canvas/CORS). Then Share opens → "Save Image".
      if (payload) {
        const serverTimeout = isMobile ? SERVER_TIMEOUT_MOBILE_MS : SERVER_TIMEOUT_MS;
        const fetchServer = async (): Promise<Blob | null> => {
          let body: string;
          try {
            body = JSON.stringify(payload);
          } catch {
            return null;
          }
          const controller = new AbortController();
          const t = setTimeout(() => controller.abort(), serverTimeout);
          try {
            const res = await fetch("/api/receipt-image", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body,
              signal: controller.signal,
            });
            clearTimeout(t);
            if (res.ok && (res.headers.get("Content-Type") ?? "").startsWith("image/")) return await res.blob();
          } catch {
            clearTimeout(t);
          }
          return null;
        };
        let blob = await fetchServer();
        for (let retry = 0; !blob && retry < 2; retry++) {
          await new Promise((r) => setTimeout(r, 600));
          blob = await fetchServer();
        }
        if (blob) {
          await doSave(blob);
          return;
        }
      }

      // 2. Client capture when no payload or server failed — exact tag on screen
      const node = document.getElementById(elementId);
      if (node) {
        node.scrollIntoView({ behavior: "instant", block: "center", inline: "center" });
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        await new Promise((r) => setTimeout(r, isMobile ? 400 : 150));

        const rect = node.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          const baseOptions = {
            cacheBust: true,
            backgroundColor: "#f1f5f9",
            imagePlaceholder: TRANSPARENT_PLACEHOLDER,
            style: {
              padding: "30px",
              transform: "none",
              animation: "none",
              transition: "none",
              margin: "0",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            },
          } as const;

          const tryPng = (opts: { pixelRatio: number; filter?: (n: HTMLElement) => boolean }) =>
            toPng(node, {
              ...baseOptions,
              pixelRatio: opts.pixelRatio,
              filter: opts.filter,
              width: Math.round(rect.width * opts.pixelRatio),
              height: Math.round(rect.height * opts.pixelRatio),
            });

          const attempts: Array<{ pixelRatio: number; filter?: (n: HTMLElement) => boolean }> = [
            { pixelRatio: 2 },
            { pixelRatio: 1 },
            { pixelRatio: 2, filter: withoutImages },
            { pixelRatio: 1, filter: withoutImages },
          ];
          let dataUrl = "";
          let usedFallback = false;
          for (const opts of attempts) {
            try {
              dataUrl = await tryPng(opts);
              if (opts.filter) usedFallback = true;
              break;
            } catch {
              await new Promise((r) => setTimeout(r, 200));
            }
          }

          if (dataUrl) {
            try {
              const res = await fetch(dataUrl);
              const blob = await res.blob();
              const status = await doSave(blob);
              if (status === "ok" && usedFallback) toast.info("Saved without custom logo (browser limit).");
              if (status) return;
            } catch {
              // fetch(dataUrl) or blob can fail on iOS — show image in modal so user can long-press save
              setSaveModalUrl(dataUrl);
              return;
            }
          }
        }
      }

      if (receiptPayload?.tag?.id) openVerifyFallback(receiptPayload.tag.id);
      else toast.error("Receipt not ready or download failed. Try again.");
    } catch (err) {
      console.warn("Download error", err);
      if (receiptPayload?.tag?.id) openVerifyFallback(receiptPayload.tag.id);
      else toast.error("Download failed. Try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <>
      <button
        onClick={handleDownload}
        disabled={isGenerating}
        className="flex items-center justify-center min-touch p-2.5 bg-white rounded-full border border-slate-100 shadow-sm hover:text-blue-600 hover:border-blue-200 hover:bg-blue-50 transition-all duration-200 active:scale-95 disabled:opacity-50 disabled:pointer-events-none"
        title="Save Receipt Image"
        aria-label="Download Receipt"
      >
        {isGenerating ? (
          <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
        ) : (
          <Download className="h-5 w-5" />
        )}
      </button>

      <Dialog open={!!saveModalUrl} onOpenChange={handleSaveModalOpenChange}>
        <DialogContent className="max-w-[95vw] w-full max-h-[90vh] flex flex-col items-center gap-4 bg-white">
          <DialogTitle className="text-center text-base font-semibold">
            Save to Photos
          </DialogTitle>
          <p className="text-sm text-slate-600 text-center">
            Long-press the image below and choose &quot;Save Image&quot; or &quot;Add to Photos&quot;.
          </p>
          {saveModalUrl && (
            <img
              src={saveModalUrl}
              alt="PegTag receipt"
              className="w-full h-auto max-h-[70vh] object-contain rounded-lg border border-slate-200"
              draggable={false}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
