"use client";

import { Download, Loader2, Eye } from "lucide-react";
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

const isDev = process.env.NODE_ENV === "development";

const TRANSPARENT_PLACEHOLDER =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

/** Exclude external images so capture doesn't fail on CORS/tainted canvas; receipt may omit custom logo. */
function withoutImages(node: HTMLElement) {
  return node.tagName !== "IMG";
}

/** Exclude elements marked for capture-only hiding (e.g. views on downloaded tag). */
function excludeCaptureHidden(node: HTMLElement) {
  return node.dataset?.captureHide !== "views";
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
  /** Dev only: preview the exact image that would be downloaded. */
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);

  /** Same capture logic as download. Returns dataUrl + usedFallback or null. */
  const captureToDataUrl = useCallback(async (): Promise<{ dataUrl: string; usedFallback: boolean } | null> => {
    const node = document.getElementById(elementId);
    if (!node) return null;
    const isMobile = isTouchDevice();
    node.scrollIntoView({ behavior: "instant", block: "center", inline: "center" });
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    await new Promise((r) => setTimeout(r, isMobile ? 400 : 150));

    // With overflow-hidden, scrollWidth can equal client width and hide overflow. Temporarily allow the node to expand so we measure full content size.
    const el = node as HTMLElement;
    const prevOverflow = el.style.overflow;
    const prevMaxWidth = el.style.maxWidth;
    el.style.overflow = "visible";
    el.style.maxWidth = "none";
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    await new Promise((r) => setTimeout(r, 50));

    const w = Math.max(el.scrollWidth, el.offsetWidth, 1);
    const h = Math.max(el.scrollHeight, el.offsetHeight, 1);

    el.style.overflow = prevOverflow;
    el.style.maxWidth = prevMaxWidth;
    await new Promise((r) => requestAnimationFrame(r));

    if (w <= 0 || h <= 0) return null;

    const baseOptions = {
      cacheBust: true,
      backgroundColor: "#f1f5f9",
      imagePlaceholder: TRANSPARENT_PLACEHOLDER,
      skipAutoScale: true,
      width: w,
      height: h,
      canvasWidth: w,
      canvasHeight: h,
      style: {
        transform: "none",
        animation: "none",
        transition: "none",
        overflow: "visible",
        maxWidth: "none",
      },
    } as const;

    const combineFilters = (base?: (n: HTMLElement) => boolean) =>
      base ? (n: HTMLElement) => excludeCaptureHidden(n) && base(n) : excludeCaptureHidden;

    const tryPng = (opts: { pixelRatio: number; filter?: (n: HTMLElement) => boolean }) =>
      toPng(node, {
        ...baseOptions,
        pixelRatio: opts.pixelRatio,
        filter: combineFilters(opts.filter),
      });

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
    return dataUrl ? { dataUrl, usedFallback } : null;
  }, [elementId]);

  const handlePreview = useCallback(async () => {
    if (!isDev) return;
    setIsGenerating(true);
    toast.info("Capturing preview...");
    try {
      const result = await captureToDataUrl();
      if (result) {
        setPreviewImageUrl(result.dataUrl);
        if (result.usedFallback) toast.info("Preview without custom logo (same as when CORS blocks).");
      } else {
        toast.error("Could not capture. Is the tag visible?");
      }
    } catch (err) {
      console.warn("Preview error", err);
      toast.error("Preview failed.");
    } finally {
      setIsGenerating(false);
    }
  }, [captureToDataUrl]);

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

      const result = await captureToDataUrl();
      if (!result) {
        if (receiptPayload?.tag?.id) openVerifyFallback(receiptPayload.tag.id);
        else toast.error("Receipt not ready or download failed. Try again.");
        return;
      }

      const { dataUrl, usedFallback } = result;
      let blob: Blob | null = null;
      try {
        const res = await fetch(dataUrl);
        blob = await res.blob();
      } catch {
        blob = dataUrlToBlob(dataUrl);
      }
      if (blob) {
        const status = await doSave(blob);
        if (status === "ok" && usedFallback) toast.info("Saved without custom logo (browser limit).");
        if (status === "ok") return;
        if (status === "show_modal") return;
        setSaveModalUrl(dataUrl);
        return;
      }
      setSaveModalUrl(dataUrl);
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
      <div className="flex items-center gap-1.5">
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
        {isDev && (
          <button
            type="button"
            onClick={handlePreview}
            disabled={isGenerating}
            className="flex items-center justify-center min-touch p-2.5 bg-slate-100 rounded-full border border-slate-200 text-slate-600 hover:bg-slate-200 hover:border-slate-300 transition-all duration-200 active:scale-95 disabled:opacity-50 disabled:pointer-events-none text-xs font-medium"
            title="Preview how the downloaded image will look (dev only)"
            aria-label="Preview download image"
          >
            <Eye className="h-5 w-5" />
          </button>
        )}
      </div>

      <Dialog open={!!previewImageUrl} onOpenChange={(open) => !open && setPreviewImageUrl(null)}>
        <DialogContent className="max-w-[95vw] w-full max-h-[90vh] flex flex-col items-center gap-4 bg-white">
          <DialogTitle className="text-center text-base font-semibold">
            Preview — this is what will be downloaded
          </DialogTitle>
          <p className="text-xs text-slate-500 text-center">
            Dev only. Check for distortion or missing logo before pushing.
          </p>
          {previewImageUrl && (
            <img
              src={previewImageUrl}
              alt="Preview of PegTag receipt"
              className="w-full h-auto max-h-[70vh] object-contain rounded-lg border border-slate-200"
              draggable={false}
            />
          )}
        </DialogContent>
      </Dialog>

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
