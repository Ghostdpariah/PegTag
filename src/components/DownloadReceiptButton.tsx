"use client";

import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { toPng } from "html-to-image";
import { useState } from "react";
import { saveImageAsFile } from "@/lib/save-image";
import { isIOS, isAndroid } from "@/lib/device";

export function DownloadReceiptButton({
  elementId,
  filename,
}: {
  elementId: string;
  filename: string;
}) {
  const [isGenerating, setIsGenerating] = useState(false);

  const handleDownload = async () => {
    if (typeof window !== "undefined" && !window.isSecureContext) {
      toast.error("Save works over HTTPS. Open this page via https:// to save the image.");
      return;
    }
    const node = document.getElementById(elementId);
    if (!node) {
      toast.error("Receipt not ready. Please wait and try again.");
      return;
    }

    try {
      setIsGenerating(true);
      toast.info("Generating image...");

      const padding = 60;
      const dataUrl = await toPng(node, {
        cacheBust: true,
        backgroundColor: "#f1f5f9",
        pixelRatio: 3,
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
      });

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
      } else if (result === "opened_in_tab") {
        toast.success("Image opened in a new tab. Long-press it and choose \"Save image\" to save.");
      } else {
        if (isIOS()) {
          toast.error("Tap again and choose Share, then \"Save Image\" to save to Photos.");
        } else if (isAndroid()) {
          toast.error("Tap again and choose Share, then \"Save to device\" or save to Photos.");
        } else {
          toast.error("Couldn't save. Try Share (and choose Save Image) or take a screenshot.");
        }
      }
    } catch (err) {
      console.error("RECEIPT_GEN_FAIL", err);
      if (isIOS()) {
        toast.error("Tap again and use Share → Save Image, or take a screenshot.");
      } else if (isAndroid()) {
        toast.error("Tap again and use Share to save, or take a screenshot.");
      } else {
        toast.error("Couldn't generate image. Try a different browser or screenshot.");
      }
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
