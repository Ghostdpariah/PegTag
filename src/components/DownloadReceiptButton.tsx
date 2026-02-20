"use client";

import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { toPng } from "html-to-image";
import { useState } from "react";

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

    try {
      setIsGenerating(true);
      toast.info("Generating high-res receipt...");

      // Padding so shadow/border aren't cut off. No forced width/height to avoid distortion.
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

      // On mobile: prefer Share so user can "Save Image" to Photos. Else download.
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const file = new File([blob], `${filename}.png`, { type: "image/png" });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: filename, text: "PegTag price tag" });
        toast.success("Choose \"Save Image\" to add to Photos, or share to an app.");
      } else {
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.download = `${filename}.png`;
        link.href = url;
        link.rel = "noopener";
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 200);
        toast.success("Image saved. Check your Downloads folder.");
      }
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      console.error("RECEIPT_GEN_FAIL", err);
      toast.error("Couldn't save image. Try Share and choose Save Image, or take a screenshot.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <button
      onClick={handleDownload}
      disabled={isGenerating}
      className="flex items-center justify-center p-2.5 bg-white rounded-full border border-slate-100 shadow-sm hover:text-blue-600 hover:border-blue-200 hover:bg-blue-50 transition-all duration-200 active:scale-95 disabled:opacity-50 disabled:pointer-events-none"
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
