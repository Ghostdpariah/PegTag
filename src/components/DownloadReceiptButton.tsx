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

      // 1. Calculate dimensions including extra padding for the "Presentation Look"
      // We add 60px padding so the shadow and border are fully visible and not cut off.
      const padding = 60;
      const width = node.scrollWidth + padding;
      const height = node.scrollHeight + padding;

      // 2. Capture Configuration
      const dataUrl = await toPng(node, {
        cacheBust: true,
        // ✅ BACKGROUND FIX: Use Slate-100 instead of White.
        // This ensures the white receipt contrasts clearly against the image background.
        backgroundColor: "#f1f5f9",
        pixelRatio: 3,
        width: width,
        height: height,
        style: {
          // ✅ VISUAL FIX: Add padding inside the image to center the receipt
          padding: `${padding / 2}px`,

          // ✅ BOUNDARY FIX: Restore the shadow!
          // We previously set boxShadow: 'none', which made it invisible.
          // Now we let the natural 'shadow-2xl' of the card shine through.
          transform: "none",
          animation: "none",
          transition: "none",
          margin: "0",

          // Ensure the wrapper is flex-centered so the capture looks neat
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        },
      });

      // 3. Trigger Download
      const link = document.createElement("a");
      link.download = `${filename}.png`;
      link.href = dataUrl;
      link.click();

      toast.success("Receipt saved to Gallery");
    } catch (err) {
      console.error("RECEIPT_GEN_FAIL", err);
      toast.error("Couldn't save. Try a screenshot or different browser.");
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
