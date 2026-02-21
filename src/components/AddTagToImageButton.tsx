"use client";

import { useRef, useState, useCallback } from "react";
import { ImagePlus, Download, Share2, Copy } from "lucide-react";
import { toast } from "sonner";
import { toPng } from "html-to-image";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { ScrollArea } from "@/components/ui/scroll-area";
import { saveImageAsFile } from "@/lib/save-image";
import { isAndroid, isTouchDevice } from "@/lib/device";

const PAD = 24;
const SCALE_MIN = 0.4;
const SCALE_MAX = 2.5;

const TRANSPARENT_PLACEHOLDER =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

/** Exclude external images so capture doesn't fail on CORS/tainted canvas. */
function withoutImages(node: HTMLElement) {
  return node.tagName !== "IMG";
}

/** Exclude elements marked for capture-only hiding (e.g. views on tag). */
function excludeCaptureHidden(node: HTMLElement) {
  return node.dataset?.captureHide !== "views";
}

function combineFilters(base?: (n: HTMLElement) => boolean) {
  return base ? (n: HTMLElement) => excludeCaptureHidden(n) && base(n) : excludeCaptureHidden;
}

/** Convert data URL to Blob when fetch(dataUrl) fails (e.g. on iOS). */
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

type PreviewState = {
  productDataUrl: string;
  tagDataUrl: string;
  productWidth: number;
  productHeight: number;
  tagImgWidth: number;
  tagImgHeight: number;
  baseTagWidth: number;
};

/**
 * Lets Starter/Growth users overlay the PegTag onto a product image.
 * User can resize the tag with pinch or slider before Download/Share.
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
  compact?: boolean;
  lockId?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const [preview, setPreview] = useState<PreviewState | null>(null);
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0.5, y: 0.5 });
  const [showModal, setShowModal] = useState(false);
  const [saveModalUrl, setSaveModalUrl] = useState<string | null>(null);
  const [isCopying, setIsCopying] = useState(false);
  const pinchRef = useRef<{ initialDistance: number; initialScale: number } | null>(null);
  const dragRef = useRef<{ startX: number; startY: number; startPointerX: number; startPointerY: number } | null>(null);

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

  const compositeAtScale = useCallback(
    async (s: number, pos: { x: number; y: number }): Promise<string> => {
      if (!preview) throw new Error("No preview");
      const { productDataUrl, tagDataUrl, productWidth, productHeight, tagImgWidth, tagImgHeight, baseTagWidth } = preview;
      const tagWidth = Math.min(baseTagWidth * s, productWidth - PAD * 2);
      const tagHeight = (tagImgHeight / tagImgWidth) * tagWidth;
      const tagX = Math.max(0, Math.min(pos.x * productWidth, productWidth - tagWidth - PAD));
      const tagY = Math.max(0, Math.min(pos.y * productHeight, productHeight - tagHeight - PAD));
      const productImg = new Image();
      const tagImg = new Image();
      await new Promise<void>((resolve, reject) => {
        productImg.onload = () => resolve();
        productImg.onerror = reject;
        productImg.src = productDataUrl;
      });
      await new Promise<void>((resolve, reject) => {
        tagImg.onload = () => resolve();
        tagImg.onerror = reject;
        tagImg.src = tagDataUrl;
      });
      const canvas = document.createElement("canvas");
      canvas.width = productWidth;
      canvas.height = productHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("No canvas context");
      ctx.drawImage(productImg, 0, 0);
      ctx.drawImage(tagImg, tagX, tagY, tagWidth, tagHeight);
      return canvas.toDataURL("image/png");
    },
    [preview],
  );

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
    if (!preview) return;
    try {
      if (isTouchDevice()) await new Promise((r) => setTimeout(r, 200));
      const dataUrl = await compositeAtScale(scale, position);
      let blob: Blob | null = null;
      try {
        const res = await fetch(dataUrl);
        blob = await res.blob();
      } catch {
        blob = dataUrlToBlob(dataUrl);
      }
      if (!blob) {
        toast.error("Couldn't prepare image. Try again.");
        return;
      }
      const result = await saveImageAsFile(blob, `${filename}-on-product.png`, {
        shareTitle: filename,
        shareText: "Price tag on product",
      });
      if (result === "shared") {
        toast.success("Tap “Save Image” or “Add to Photos” to save to your gallery.");
      } else if (result === "downloaded") {
        toast.success(isAndroid() ? "Image saved. Check Files or Downloads." : "Image saved. Check your Downloads folder.");
      } else if (result === "opened_in_tab") {
        toast.success("Image opened in a new tab. Long-press it and choose \"Save Image\" to save.");
      } else {
        setSaveModalUrl(URL.createObjectURL(blob));
        toast.info("Long-press the image below and choose \"Save Image\" or \"Add to Photos\" to save.");
      }
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      try {
        const dataUrl = await compositeAtScale(scale, position);
        setSaveModalUrl(dataUrl);
        toast.error("Save didn't complete. Long-press the image below to save it.");
      } catch {
        if (lockId) {
          window.open(`${window.location.origin}/verify/${lockId}`, "_blank", "noopener,noreferrer");
          toast.error("Opened tag in a new tab — use Share or screenshot there to save.");
        } else {
          toast.error("Couldn't generate image. Try again or take a screenshot.");
        }
      }
    }
  };

  const handleShare = async () => {
    if (!preview) return;
    try {
      if (isTouchDevice()) await new Promise((r) => setTimeout(r, 200));
      const dataUrl = await compositeAtScale(scale, position);
      let blob: Blob | null = null;
      try {
        const res = await fetch(dataUrl);
        blob = await res.blob();
      } catch {
        blob = dataUrlToBlob(dataUrl);
      }
      if (!blob) {
        toast.error("Couldn't prepare image. Try again.");
        return;
      }
      const result = await saveImageAsFile(blob, `${filename}-on-product.png`, {
        shareTitle: filename,
        shareText: "Check out this price tag",
      });
      if (result === "shared") toast.success("Tap “Save Image” or “Add to Photos” to save to your gallery.");
      else if (result === "downloaded") toast.info("Image saved. Share it from your Downloads or gallery.");
      else if (result === "opened_in_tab") toast.success("Image opened in a new tab. Long-press and choose Save Image to save.");
      else if (result === "failed") {
        setSaveModalUrl(URL.createObjectURL(blob));
        toast.info("Long-press the image below and choose \"Save Image\" or \"Add to Photos\" to save.");
      } else toast.info("Tap \"Save Image\" or \"Add to Photos\" to save.");
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      try {
        const dataUrl = await compositeAtScale(scale, position);
        setSaveModalUrl(dataUrl);
        toast.error("Share didn't complete. Long-press the image below to save it.");
      } catch {
        if (lockId) {
          window.open(`${window.location.origin}/verify/${lockId}`, "_blank", "noopener,noreferrer");
          toast.error("Opened tag in a new tab — use Share or screenshot there to save.");
        } else {
          toast.error("Couldn't share. Try Download instead.");
        }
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

      const node = tagNode as HTMLElement;
      node.scrollIntoView({ behavior: "instant", block: "center", inline: "center" });
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      await new Promise((r) => setTimeout(r, 200));

      // Allow node to expand so we measure full content (same fix as download receipt).
      const prevOverflow = node.style.overflow;
      const prevMaxWidth = node.style.maxWidth;
      node.style.overflow = "visible";
      node.style.maxWidth = "none";
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      await new Promise((r) => setTimeout(r, 50));

      const w = Math.max(node.scrollWidth, node.offsetWidth, 1);
      const h = Math.max(node.scrollHeight, node.offsetHeight, 1);

      node.style.overflow = prevOverflow;
      node.style.maxWidth = prevMaxWidth;
      await new Promise((r) => requestAnimationFrame(r));

      const baseOptions = {
        cacheBust: true,
        backgroundColor: "#ffffff",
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

      const tryPng = (opts: { pixelRatio: number; filter?: (n: HTMLElement) => boolean }) =>
        toPng(node, {
          ...baseOptions,
          pixelRatio: opts.pixelRatio,
          filter: opts.filter ? combineFilters(opts.filter) : excludeCaptureHidden,
        });

      const attempts: Array<{ pixelRatio: number; filter?: (n: HTMLElement) => boolean }> = [
        { pixelRatio: 2, filter: withoutImages },
        { pixelRatio: 1, filter: withoutImages },
        { pixelRatio: 2 },
        { pixelRatio: 1 },
      ];
      let tagDataUrl = "";
      for (const opts of attempts) {
        try {
          tagDataUrl = await tryPng(opts);
          break;
        } catch {
          await new Promise((r) => setTimeout(r, 200));
        }
      }
      if (!tagDataUrl) throw new Error("Could not capture tag");

      const productDataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const productImg = new Image();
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

      const baseTagWidth = Math.min(
        Math.min(productImg.width * 0.55, 480) * 4,
        productImg.width - PAD * 2,
      );
      const baseTagHeight = (tagImg.height / tagImg.width) * baseTagWidth;
      const tagW = baseTagWidth / productImg.width;
      const tagH = baseTagHeight / productImg.height;
      setPreview({
        productDataUrl,
        tagDataUrl,
        productWidth: productImg.width,
        productHeight: productImg.height,
        tagImgWidth: tagImg.width,
        tagImgHeight: tagImg.height,
        baseTagWidth,
      });
      setScale(1);
      setPosition({
        x: Math.max(0, 1 - tagW - PAD / productImg.width),
        y: Math.max(0, 1 - tagH - PAD / productImg.height),
      });
      setShowModal(true);
    } catch (err) {
      console.error("AddTagToImage failed:", err);
      toast.error("Failed. Try a smaller image or different format.");
    }
  };

  const getPinchDistance = (e: TouchEvent) => {
    if (e.touches.length < 2) return 0;
    const a = e.touches[0];
    const b = e.touches[1];
    return Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      pinchRef.current = { initialDistance: getPinchDistance(e.nativeEvent), initialScale: scale };
      dragRef.current = null;
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const rect = previewRef.current?.getBoundingClientRect();
    if (e.touches.length === 1 && dragRef.current && rect && preview) {
      e.preventDefault();
      const tw = (preview.baseTagWidth * scale) / preview.productWidth;
      const th = ((preview.tagImgHeight / preview.tagImgWidth) * preview.baseTagWidth * scale) / preview.productHeight;
      const deltaX = (e.touches[0].clientX - dragRef.current.startPointerX) / rect.width;
      const deltaY = (e.touches[0].clientY - dragRef.current.startPointerY) / rect.height;
      setPosition({
        x: Math.max(0, Math.min(1 - tw, dragRef.current.startX + deltaX)),
        y: Math.max(0, Math.min(1 - th, dragRef.current.startY + deltaY)),
      });
      return;
    }
    const pin = pinchRef.current;
    if (!pin || e.touches.length !== 2) return;
    e.preventDefault();
    const dist = getPinchDistance(e.nativeEvent);
    const ratio = dist / pin.initialDistance;
    const next = Math.max(SCALE_MIN, Math.min(SCALE_MAX, pin.initialScale * ratio));
    setScale(next);
  };

  const handleTouchEnd = () => {
    pinchRef.current = null;
    dragRef.current = null;
  };

  const handleTagPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    if (!preview) return;
    const rect = previewRef.current?.getBoundingClientRect();
    if (!rect) return;
    dragRef.current = {
      startX: position.x,
      startY: position.y,
      startPointerX: e.clientX,
      startPointerY: e.clientY,
    };
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  const handlePreviewPointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current || !previewRef.current || !preview) return;
    const rect = previewRef.current.getBoundingClientRect();
    const tw = (preview.baseTagWidth * scale) / preview.productWidth;
    const th = ((preview.tagImgHeight / preview.tagImgWidth) * preview.baseTagWidth * scale) / preview.productHeight;
    const deltaX = (e.clientX - dragRef.current.startPointerX) / rect.width;
    const deltaY = (e.clientY - dragRef.current.startPointerY) / rect.height;
    setPosition({
      x: Math.max(0, Math.min(1 - tw, dragRef.current.startX + deltaX)),
      y: Math.max(0, Math.min(1 - th, dragRef.current.startY + deltaY)),
    });
  };

  const handlePreviewPointerUp = () => {
    dragRef.current = null;
  };

  const handleTagTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      const rect = previewRef.current?.getBoundingClientRect();
      if (rect) {
        dragRef.current = {
          startX: position.x,
          startY: position.y,
          startPointerX: e.touches[0].clientX,
          startPointerY: e.touches[0].clientY,
        };
      }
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
        <DialogContent className="sm:max-w-md max-h-[90vh] flex flex-col p-0 gap-0 overflow-hidden">
          <div className="flex-shrink-0 px-5 pt-5 pb-2">
            <DialogTitle className="text-lg font-bold">Tag on image</DialogTitle>
            <p className="text-sm text-slate-500 mt-0.5">
              Resize and move the tag, then download or share below
            </p>
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-y-auto scroll-smooth px-5 py-2 space-y-4 pb-4 [-webkit-overflow-scrolling:touch]">
            {preview && (
              <>
                <p className="text-xs text-slate-600 bg-slate-100 rounded-lg px-3 py-2.5 border border-slate-200 shrink-0">
                  <span className="font-semibold text-slate-700">Pinch to resize, drag to move.</span> Two fingers to resize, one to drag. Use the slider for precise size.
                </p>
                <div
                  ref={previewRef}
                  className="relative w-full rounded-xl border-2 border-slate-200 overflow-hidden bg-slate-100 touch-none shrink-0 shadow-inner"
                  style={{ aspectRatio: `${preview.productWidth} / ${preview.productHeight}` }}
                  onTouchStart={handleTouchStart}
                  onTouchMove={handleTouchMove}
                  onTouchEnd={handleTouchEnd}
                  onTouchCancel={handleTouchEnd}
                  onPointerMove={handlePreviewPointerMove}
                  onPointerUp={handlePreviewPointerUp}
                  onPointerLeave={handlePreviewPointerUp}
                >
                  <img
                    src={preview.productDataUrl}
                    alt="Product"
                    className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                  />
                  <div
                    className="absolute cursor-grab active:cursor-grabbing select-none"
                    style={{
                      left: `${position.x * 100}%`,
                      top: `${position.y * 100}%`,
                      width: `${(preview.baseTagWidth * scale / preview.productWidth) * 100}%`,
                      aspectRatio: `${preview.tagImgWidth} / ${preview.tagImgHeight}`,
                    }}
                    onPointerDown={handleTagPointerDown}
                    onTouchStart={handleTagTouchStart}
                  >
                    <img
                      src={preview.tagDataUrl}
                      alt="Price tag"
                      className="w-full h-full pointer-events-none"
                      draggable={false}
                    />
                  </div>
                </div>
                <div className="space-y-2 shrink-0">
                  <label className="text-xs font-semibold text-slate-600">Tag size</label>
                  <Slider
                    value={[scale]}
                    onValueChange={([v]) => setScale(v ?? scale)}
                    min={SCALE_MIN}
                    max={SCALE_MAX}
                    step={0.05}
                    className="w-full"
                  />
                </div>
              </>
            )}
          </div>
          <div className="flex-shrink-0 border-t border-slate-200 bg-slate-50/80 px-5 py-4 space-y-3">
            <p className="text-sm font-medium text-slate-700 text-center">
              I&apos;m done — download or share
            </p>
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
              On phones: use Share and choose &quot;Save image&quot; to save. Or share to WhatsApp, Instagram, etc.
            </p>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!saveModalUrl} onOpenChange={handleSaveModalOpenChange}>
        <DialogContent className="max-w-[95vw] w-full max-h-[90vh] flex flex-col items-center gap-4 bg-white">
          <DialogTitle className="text-center text-base font-semibold">
            Save image
          </DialogTitle>
          <p className="text-sm text-slate-600 text-center">
            If the share menu didn&apos;t appear, long-press the image below and choose &quot;Save Image&quot; or &quot;Add to Photos&quot;.
          </p>
          {saveModalUrl && (
            <ScrollArea className="max-h-[70vh] w-full rounded-lg border border-slate-200">
              <img
                src={saveModalUrl}
                alt="Tag on product"
                className="w-full h-auto min-w-0 object-contain rounded-lg"
                draggable={false}
              />
            </ScrollArea>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
