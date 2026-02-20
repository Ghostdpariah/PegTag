"use client";

import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { toPng } from "html-to-image";
import { useState } from "react";
import { saveImageAsFile } from "@/lib/save-image";
import { isAndroid, isTouchDevice } from "@/lib/device";
import type { PegTagData } from "@/lib/pegtag";
import type { SubscriptionTier } from "@/lib/tiers";

const TRANSPARENT_PLACEHOLDER =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

/** Exclude external images so capture doesn't fail on CORS/tainted canvas; receipt may omit custom logo. */
function withoutImages(node: HTMLElement) {
  return node.tagName !== "IMG";
}

const SERVER_TIMEOUT_MS = 15000;
/** Longer on mobile: slower networks and we prioritize server (no canvas/CORS issues). */
const SERVER_TIMEOUT_MOBILE_MS = 30000;

/** When generation fails, open the receipt on the verify page so user can Share or screenshot. Guaranteed path. */
function openReceiptFallback(tagId: string, err?: unknown) {
  const url = typeof window !== "undefined" ? `${window.location.origin}/verify/${tagId}` : "";
  if (url) window.open(url, "_blank", "noopener,noreferrer");
  const msg = err instanceof Error ? err.message : String(err ?? "unknown");
  console.error("RECEIPT_GEN_FALLBACK — open the new tab and use Share or screenshot. Error:", msg);
  toast.error("Opened the receipt in a new tab — use Share or screenshot there to save.", {
    duration: 8000,
  });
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

  const handleDownload = async () => {
    const isMobile = isTouchDevice();
    const node = document.getElementById(elementId);

    if (!node) {
      toast.error("Receipt not ready. Please wait and try again.");
      return;
    }

    node.scrollIntoView({ behavior: "instant", block: "center", inline: "center" });

    const padding = 60;
    const baseOptions = {
      cacheBust: true,
      backgroundColor: "#f1f5f9",
      imagePlaceholder: TRANSPARENT_PLACEHOLDER,
      style: {
        padding: `${padding / 2}px`,
        transform: "none",
        animation: "none",
        transition: "none",
        margin: "0",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      },
    } as const;

    /** Capture with explicit width/height from node so output matches exact tag (no distortion). */
    const tryPng = (opts: { pixelRatio: number; filter?: (n: HTMLElement) => boolean }) => {
      const rect = node.getBoundingClientRect();
      const w = Math.round(rect.width * opts.pixelRatio);
      const h = Math.round(rect.height * opts.pixelRatio);
      return toPng(node, {
        ...baseOptions,
        pixelRatio: opts.pixelRatio,
        filter: opts.filter,
        width: w,
        height: h,
      });
    };

    try {
      setIsGenerating(true);
      toast.info("Generating image...");

      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      await new Promise((r) => setTimeout(r, isMobile ? 400 : 150));

      let dataUrl = "";
      let usedFallback = false;

      // Try full fidelity first (with logo/images); only use withoutImages as last resort so saved image matches the exact tag
      const attempts: Array<{ pixelRatio: number; filter?: (n: HTMLElement) => boolean }> = isMobile
        ? [
            { pixelRatio: 2 },
            { pixelRatio: 1 },
            { pixelRatio: 2, filter: withoutImages },
            { pixelRatio: 1, filter: withoutImages },
          ]
        : [
            { pixelRatio: 2 },
            { pixelRatio: 3 },
            { pixelRatio: 1 },
            { pixelRatio: 2, filter: withoutImages },
            { pixelRatio: 1, filter: withoutImages },
          ];

      let lastErr: unknown;
      for (let i = 0; i < attempts.length; i++) {
        try {
          dataUrl = await tryPng(attempts[i]);
          if (attempts[i].filter) usedFallback = true;
          break;
        } catch (e) {
          lastErr = e;
          if (i < attempts.length - 1) await new Promise((r) => setTimeout(r, 350));
        }
      }

      if (dataUrl) {
        try {
          const res = await fetch(dataUrl);
          const blob = await res.blob();
          const result = await saveImageAsFile(blob, `${filename}.png`, {
            shareTitle: filename,
            shareText: "PegTag price tag",
          });
          if (result === "shared") {
            toast.success("Choose \"Save Image\" to save to Photos, or share to an app.");
          } else if (result === "downloaded") {
            toast.success(isAndroid() ? "Image saved. Check Files or Downloads." : "Image saved. Check your Downloads folder.");
          } else {
            toast.success("Image opened in a new tab. Long-press it and choose \"Save Image\" to save.");
          }
          if (usedFallback) {
            toast.info("Saved without custom logo (browser limit).");
          }
          return;
        } catch (saveErr) {
          lastErr = saveErr;
        }
      }

      // Client capture failed — try server as fallback when we have receiptPayload
      if (receiptPayload?.tag) {
        const serverTimeout = isMobile ? SERVER_TIMEOUT_MOBILE_MS : SERVER_TIMEOUT_MS;
        const payload = {
          tag: receiptPayload.tag,
          merchantTier: receiptPayload.merchantTier ?? "free",
          customLogo: receiptPayload.customLogo ?? null,
          customColor: receiptPayload.customColor ?? "#ea580c",
          businessName: receiptPayload.businessName ?? null,
          verifyBaseUrl: typeof window !== "undefined" ? window.location.origin : null,
          useBrandedTag: receiptPayload.useBrandedTag ?? receiptPayload.tag.useBrandedTag ?? true,
        };
        let blob: Blob | null = null;
        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), serverTimeout);
          const res = await fetch("/api/receipt-image", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
            signal: controller.signal,
          });
          clearTimeout(timeoutId);
          const contentType = res.headers.get("Content-Type") ?? "";
          if (res.ok && contentType.startsWith("image/")) blob = await res.blob();
        } catch {
          // ignore; blob stays null
        }
        if (blob) {
          try {
            const result = await saveImageAsFile(blob, `${filename}.png`, {
              shareTitle: filename,
              shareText: "PegTag price tag",
            });
            if (result === "shared") {
              toast.success("Choose \"Save Image\" to save to Photos, or share to an app.");
            } else if (result === "downloaded") {
              toast.success(isAndroid() ? "Image saved. Check Files or Downloads." : "Image saved. Check your Downloads folder.");
            } else {
              toast.success("Image opened in a new tab. Long-press it and choose \"Save Image\" to save.");
            }
            return;
          } catch {}
        }
      }

      const tagId = receiptPayload?.tag?.id;
      if (tagId) openReceiptFallback(tagId, lastErr);
      else toast.error("Couldn't generate image. Use Share and choose Save Image, or take a screenshot.");
    } catch (err) {
      const tagId = receiptPayload?.tag?.id;
      if (tagId) openReceiptFallback(tagId, err);
      else toast.error("Couldn't generate image. Use Share and choose Save Image, or take a screenshot.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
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
  );
}
