"use client";

import { useRef, useState } from "react";
import { ImagePlus, Download, Share2, Copy } from "lucide-react";
import { toast } from "sonner";
import { toPng } from "html-to-image";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

/**
 * Lets Starter/Growth users overlay the PegTag onto a product image.
 * After compositing: Download + Share (WhatsApp, Instagram via native share).
 */
export function AddTagToImageButton({
  elementId,
  filename,
  disabled,
  compact = false,
  lockId,
}: {
  elementId: string;
  filename: string;
  disabled?: boolean;
  /** Compact style for inline use next to Download (Calculator flow) */
  compact?: boolean;
  /** Lock ID for Copy link in modal; if provided, Copy link builds full verify URL */
  lockId?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [compositeDataUrl, setCompositeDataUrl] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [isCopying, setIsCopying] = useState(false);

  const handleCopyLink = async () => {
    if (!lockId || isCopying) return;
    const verifyUrl = `${window.location.origin}/verify/${lockId}`;
    setIsCopying(true);
    try {
      await navigator.clipboard.writeText(verifyUrl);
      toast.success("Link copied");
    } catch {
      toast.error("Failed to copy");
    } finally {
      setIsCopying(false);
    }
  };

  const handleAddToImage = () => {
    inputRef.current?.click();
  };

  const handleDownload = () => {
    if (!compositeDataUrl) return;
    const link = document.createElement("a");
    link.download = `${filename}-on-product.png`;
    link.href = compositeDataUrl;
    link.click();
    toast.success("Image saved");
  };

  const handleShare = async () => {
    if (!compositeDataUrl) return;
    try {
      const res = await fetch(compositeDataUrl);
      const blob = await res.blob();
      const file = new File([blob], `${filename}-on-product.png`, { type: "image/png" });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: filename,
          text: "Check out this price tag",
        });
        toast.success("Shared");
      } else {
        handleDownload();
        toast.info("Share not available — image downloaded. Share it from your gallery.");
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        handleDownload();
        toast.info("Image downloaded — share from your gallery to WhatsApp or Instagram");
      }
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !file.type.startsWith("image/")) {
      toast.error("Please select an image file (JPEG, PNG, etc.)");
      return;
    }

    const tagNode = document.getElementById(elementId);
    if (!tagNode) {
      toast.error("Tag not found");
      return;
    }

    try {
      toast.info("Adding tag to image...");

      const tagDataUrl = await toPng(tagNode, {
        cacheBust: true,
        backgroundColor: "#ffffff",
        pixelRatio: 2,
      });

      const productImg = new Image();
      const productDataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      await new Promise<void>((resolve, reject) => {
        productImg.onload = () => resolve();
        productImg.onerror = reject;
        productImg.src = productDataUrl;
      });

      const tagImg = new Image();
      await new Promise<void>((resolve, reject) => {
        tagImg.onload = () => resolve();
        tagImg.onerror = reject;
        tagImg.src = tagDataUrl;
      });

      const pad = 20;
      const tagWidth = Math.min(productImg.width * 0.45, 320);
      const tagHeight = (tagImg.height / tagImg.width) * tagWidth;

      const canvas = document.createElement("canvas");
      canvas.width = productImg.width;
      canvas.height = productImg.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        toast.error("Could not create image");
        return;
      }

      ctx.drawImage(productImg, 0, 0);
      ctx.drawImage(
        tagImg,
        productImg.width - tagWidth - pad,
        productImg.height - tagHeight - pad,
        tagWidth,
        tagHeight,
      );

      const dataUrl = canvas.toDataURL("image/png");
      setCompositeDataUrl(dataUrl);
      setShowModal(true);
    } catch (err) {
      console.error("AddTagToImage failed:", err);
      toast.error("Failed. Try a smaller image or different format.");
    }
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />
      <button
        onClick={handleAddToImage}
        disabled={disabled}
        className={compact
          ? "flex items-center justify-center gap-2 px-3 py-2.5 h-12 rounded-xl border border-slate-200 bg-white shadow-sm hover:border-slate-300 hover:bg-slate-50 text-slate-600 hover:text-slate-700 font-medium text-xs transition-all duration-200 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap"
          : "flex items-center justify-center gap-2 px-4 h-12 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/80 hover:bg-slate-100 hover:border-slate-300 text-slate-700 font-semibold text-sm transition-all duration-200 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none"
        }
        title="Add tag to product image"
        aria-label="Add tag to product image"
      >
        <ImagePlus className="h-5 w-5 shrink-0" />
        {compact ? <span>Add to image</span> : <span>Add tag to product image</span>}
      </button>

      <Dialog open={showModal} onOpenChange={(open) => !open && setShowModal(false)}>
        <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogTitle className="text-lg font-bold">Tag added to image</DialogTitle>
          <p className="text-sm text-slate-500">
            Download or share to WhatsApp and Instagram stories
          </p>
          {compositeDataUrl && (
            <div className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50">
              <img
                src={compositeDataUrl}
                alt="Product with price tag"
                className="w-full h-auto max-h-[50vh] object-contain"
              />
            </div>
          )}
          <div className="flex flex-wrap gap-3">
            <Button
              onClick={handleDownload}
              variant="outline"
              className="flex-1 min-w-[100px] gap-2"
            >
              <Download className="h-4 w-4" />
              Download
            </Button>
            <Button
              onClick={handleShare}
              className="flex-1 min-w-[100px] gap-2 bg-[#25D366] hover:bg-[#128C7E]"
            >
              <Share2 className="h-4 w-4" />
              Share
            </Button>
            {lockId && (
              <Button
                onClick={handleCopyLink}
                variant="outline"
                disabled={isCopying}
                className="flex-1 min-w-[100px] gap-2"
              >
                <Copy className="h-4 w-4" />
                Copy link
              </Button>
            )}
          </div>
          <p className="text-[10px] text-slate-400 text-center">
            Share opens your device menu — choose WhatsApp, Instagram, or others
          </p>
        </DialogContent>
      </Dialog>
    </>
  );
}
