"use client";

import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { toPng } from "html-to-image";
import { useState } from "react";
import { saveImageAsFile } from "@/lib/save-image";
import { isAndroid } from "@/lib/device";

export function DownloadReceiptButton({
  elementId,
  filename,
}: {
  elementId: string;
  filename: string;
}) {
  const [isGenerating, setIsGenerating] = useState(false);

  const handleDownload = async () => {
    const node = document.getElementById(elementId);
    if (!node) {
      toast.error("Receipt not ready. Please wait and try again.");
      return;
    }

    node.scrollIntoView({ behavior: "instant", block: "center", inline: "center" });

    const padding = 60;
    const toPngOptions = {
      cacheBust: true,
      backgroundColor: "#f1f5f9",
      pixelRatio: 3,
      imagePlaceholder: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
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

    const tryGenerate = (ratio: number) =>
      toPng(node, { ...toPngOptions, pixelRatio: ratio });

    try {
      setIsGenerating(true);
      toast.info("Generating image...");

      let dataUrl: string;
      try {
        dataUrl = await tryGenerate(3);
      } catch {
        await new Promise((r) => setTimeout(r, 400));
        try {
          dataUrl = await tryGenerate(2);
        } catch {
          await new Promise((r) => setTimeout(r, 300));
          dataUrl = await tryGenerate(1);
        }
      }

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
    } catch (err) {
      console.error("RECEIPT_GEN_FAIL", err);
      toast.error("Couldn't generate image. Use Share and choose Save Image, or take a screenshot.");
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
