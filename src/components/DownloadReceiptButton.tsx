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

/** Convert a data URL to a Blob so we can pass it to the Share sheet when fetch(dataUrl) fails (e.g. on iOS). */
function dataUrlToBlob(dataUrl: string): Blob | null {
  try {
    const [header, base64] = dataUrl.split(",");
    const mime = header?.match(/data:([^;]+)/)?.[1] ?? "image/png";
    const binary = atob(base64 ?? "");
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new Blob([bytes], { type: mime });
  } catch {
    return null;
  }
}

/** When we have no image at all, open verify page so user can at least see the tag. */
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

      // Only client capture — always the exact, undistorted tag as on screen. No server fallback (server image is a different layout).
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

          // Don't pass width/height — they resize the node and cause distortion. Use pixelRatio only so we capture the exact on-screen tag.
          const tryPng = (opts: { pixelRatio: number; filter?: (n: HTMLElement) => boolean }) =>
            toPng(node, {
              ...baseOptions,
              pixelRatio: opts.pixelRatio,
              filter: opts.filter,
            });

          // Try withoutImages first so capture almost always succeeds (exact layout; logo omitted if CORS blocks it). Then try with images for full fidelity.
          const attempts: Array<{ pixelRatio: number; filter?: (n: HTMLElement) => boolean }> = [
            { pixelRatio: 2, filter: withoutImages },
            { pixelRatio: 1, filter: withoutImages },
            { pixelRatio: 2 },
            { pixelRatio: 1 },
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
            let blob: Blob | null = null;
            try {
              const res = await fetch(dataUrl);
              blob = await res.blob();
            } catch {
              // fetch(dataUrl) can fail on iOS — convert data URL to blob so we can still open the Share sheet
              blob = dataUrlToBlob(dataUrl);
            }
            if (blob) {
              const status = await doSave(blob);
              if (status === "ok" && usedFallback) toast.info("Saved without custom logo (browser limit).");
              if (status === "ok") return;
              if (status === "show_modal") return; // modal already shown
              setSaveModalUrl(dataUrl);
              return;
            }
            setSaveModalUrl(dataUrl);
            return;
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
            Save image
          </DialogTitle>
          <p className="text-sm text-slate-600 text-center">
            If the share menu didn’t appear, long-press the image below and choose &quot;Save Image&quot; or &quot;Add to Photos&quot;.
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
