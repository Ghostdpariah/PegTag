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
    // Prefer server-side image on mobile (avoids canvas/CORS and saves reliably to phone)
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

      const tryServer = async (): Promise<Blob | null> => {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), serverTimeout);
        try {
          const res = await fetch("/api/receipt-image", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
            signal: controller.signal,
          });
          clearTimeout(timeoutId);
          const contentType = res.headers.get("Content-Type") ?? "";
          if (res.ok && contentType.startsWith("image/")) return await res.blob();
        } catch (e) {
          clearTimeout(timeoutId);
          throw e;
        }
        return null;
      };

      try {
        setIsGenerating(true);
        toast.info("Generating image...");
        let blob: Blob | null = null;
        try {
          blob = await tryServer();
        } catch (firstErr) {
          if (isMobile) {
            await new Promise((r) => setTimeout(r, 800));
            try {
              blob = await tryServer();
            } catch {
              // fall through to client; don't throw
            }
          }
          // desktop: fall through to client without retry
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
          } catch (saveErr) {
            console.warn("Save image failed, falling back to client capture", saveErr);
            // fall through to client capture below
          }
        }
      } catch (e) {
        console.warn("RECEIPT_GEN server failed, falling back to client", e);
      } finally {
        setIsGenerating(false);
      }
    }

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

    const tryPng = (opts: { pixelRatio: number; filter?: (n: HTMLElement) => boolean }) =>
      toPng(node, { ...baseOptions, pixelRatio: opts.pixelRatio, filter: opts.filter });

    try {
      setIsGenerating(true);
      toast.info("Generating image...");

      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      await new Promise((r) => setTimeout(r, isMobile ? 400 : 150));

      let dataUrl = "";
      let usedFallback = false;

      if (isMobile) {
        const attempts: Array<{ pixelRatio: number; filter?: (n: HTMLElement) => boolean }> = [
          { pixelRatio: 1, filter: withoutImages },
          { pixelRatio: 1 },
          { pixelRatio: 2 },
          { pixelRatio: 2, filter: withoutImages },
          { pixelRatio: 3 },
          { pixelRatio: 3, filter: withoutImages },
        ];
        let lastErr: unknown;
        let gotUrl = false;
        for (let i = 0; i < attempts.length; i++) {
          try {
            dataUrl = await tryPng(attempts[i]);
            if (attempts[i].filter) usedFallback = true;
            gotUrl = true;
            break;
          } catch (e) {
            lastErr = e;
            if (i < attempts.length - 1) await new Promise((r) => setTimeout(r, 350));
          }
        }
        if (!gotUrl) {
          const tagId = receiptPayload?.tag?.id;
          if (tagId) openReceiptFallback(tagId, lastErr);
          else toast.error("Couldn't generate image. Use Share and choose Save Image, or take a screenshot.");
          setIsGenerating(false);
          return;
        }
      } else {
        try {
          dataUrl = await tryPng({ pixelRatio: 3 });
        } catch (e1) {
          await new Promise((r) => setTimeout(r, 400));
          try {
            dataUrl = await tryPng({ pixelRatio: 2 });
          } catch (e2) {
            await new Promise((r) => setTimeout(r, 300));
            try {
              dataUrl = await tryPng({ pixelRatio: 1 });
            } catch (e3) {
              try {
                dataUrl = await tryPng({ pixelRatio: 1, filter: withoutImages });
                usedFallback = true;
              } catch (e4) {
                const tagId = receiptPayload?.tag?.id;
                if (tagId) openReceiptFallback(tagId, e4);
                else toast.error("Couldn't generate image. Use Share and choose Save Image, or take a screenshot.");
                setIsGenerating(false);
                return;
              }
            }
          }
        }
      }

      if (!dataUrl) {
        setIsGenerating(false);
        return;
      }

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
      } catch (saveErr) {
        const tagId = receiptPayload?.tag?.id;
        if (tagId) openReceiptFallback(tagId, saveErr);
        else toast.error("Couldn't save image. Use Share or open the receipt and take a screenshot.");
      }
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
