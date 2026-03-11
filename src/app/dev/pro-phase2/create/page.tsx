// Dev: Phase 2 create flow preview — optional product image upload. Mock only (no real submit).
"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import { Upload, ImagePlus, X } from "lucide-react";

const MAX_SIZE_MB = 10;
const MAX_SIZE_BYTES = MAX_SIZE_MB * 1024 * 1024;
const ACCEPT = "image/jpeg,image/png,image/webp";

export default function DevProPhase2CreatePage() {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) {
      setPreviewUrl(null);
      setFileName(null);
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      setError(`Image must be under ${MAX_SIZE_MB}MB`);
      setPreviewUrl(null);
      setFileName(null);
      return;
    }
    if (!ACCEPT.split(",").some((t) => file.type === t.trim())) {
      setError("Use JPEG, PNG or WebP");
      setPreviewUrl(null);
      setFileName(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    setFileName(file.name);
  };

  const clearImage = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setFileName(null);
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="sticky top-0 z-50 border-b border-amber-200 bg-amber-50 px-4 py-2 flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-amber-800">Phase 2 · Create flow with product image (dev)</span>
        <Link href="/dev/pro-phase2" className="text-xs text-amber-700 hover:underline">← Phase 2</Link>
      </div>

      <div className="max-w-xl mx-auto px-4 py-8 space-y-8">
        <div>
          <h1 className="text-xl font-black text-slate-900 uppercase tracking-tight">
            Create Price Tag
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            In production, the full calculator appears above. This block is the <strong>optional product image</strong> section only.
          </p>
        </div>

        {/* Mock: product name (read-only demo) */}
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-bold uppercase text-slate-500 mb-2">Product name (existing)</p>
          <p className="text-slate-400 italic">e.g. iPhone 15 Pro Max 256GB</p>
        </div>

        {/* Phase 2: Optional product image */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center gap-2">
            <ImagePlus className="w-5 h-5 text-slate-600 shrink-0" aria-hidden />
            <div>
              <p className="text-sm font-bold text-slate-800">Product image (optional)</p>
              <p className="text-xs text-slate-500">
                Shown on your store page. Add now or add later in tag settings.
              </p>
            </div>
          </div>

          {!previewUrl ? (
            <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/80 p-8 cursor-pointer hover:border-orange-300 hover:bg-orange-50/50 transition-colors">
              <input
                ref={inputRef}
                type="file"
                accept={ACCEPT}
                onChange={handleFileChange}
                className="sr-only"
              />
              <Upload className="w-10 h-10 text-slate-400 mb-3" aria-hidden />
              <span className="text-sm font-medium text-slate-600">Choose image (JPEG, PNG, WebP)</span>
              <span className="text-xs text-slate-400 mt-1">Max {MAX_SIZE_MB}MB</span>
            </label>
          ) : (
            <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100 aspect-video max-h-48">
              <img
                src={previewUrl}
                alt="Preview"
                className="w-full h-full object-contain"
              />
              <div className="absolute top-2 right-2 flex items-center gap-2">
                <span className="text-[10px] font-mono text-slate-600 bg-white/90 px-2 py-1 rounded truncate max-w-[140px]">
                  {fileName}
                </span>
                <button
                  type="button"
                  onClick={clearImage}
                  className="p-1.5 rounded-lg bg-white/90 text-slate-600 hover:bg-slate-200 transition-colors"
                  title="Remove image"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {error && (
            <p className="text-sm text-amber-700 font-medium">{error}</p>
          )}

          <p className="text-[11px] text-slate-500">
            In production: up to {MAX_SIZE_MB}MB upload; we resize to 1200px and save as WebP. <code className="bg-slate-100 px-1 rounded">tags.product_image_url</code> is set. Store page shows it on the product card; no image = current card style.
          </p>
        </div>

        {/* Mock CTA */}
        <div className="rounded-xl border border-slate-200 bg-slate-100 p-4 text-center">
          <p className="text-sm text-slate-600">
            Rest of create flow: currency, cost, margin, validity, Paystack/Manual, etc. → Create tag. When Phase 2 is in codebase, product image upload will be part of this flow and saved to the tag.
          </p>
        </div>
      </div>
    </div>
  );
}
