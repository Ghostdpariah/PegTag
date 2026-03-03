// Dev-only: Capture the Calculator at 2x resolution for a crisp landing preview.
// Visit /dev/calculator-screenshot, wait for calculator to load, click Capture.
"use client";

import { useRef, useState } from "react";
import { Calculator } from "@/components/Calculator";
import { toJpeg } from "html-to-image";
import { Button } from "@/components/ui/button";
import { Camera, Loader2 } from "lucide-react";
import Link from "next/link";
import { type SubscriptionTier } from "@/lib/tiers";

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(",");
  const mime = header?.match(/data:([^;]+)/)?.[1] ?? "image/jpeg";
  const binary = atob(base64 ?? "");
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function DevCalculatorScreenshotPage() {
  const calcRef = useRef<HTMLDivElement>(null);
  const [capturing, setCapturing] = useState(false);

  const handleCapture = async () => {
    if (!calcRef.current) return;
    setCapturing(true);
    try {
      // Try with fonts first for correct rate/mono rendering
      let dataUrl: string;
      try {
        dataUrl = await toJpeg(calcRef.current, {
          pixelRatio: 2,
          quality: 0.95,
          backgroundColor: "#f8fafc",
          skipFonts: false,
          cacheBust: true,
        });
      } catch (fontErr) {
        console.warn("Font embed failed, retrying without:", fontErr);
        dataUrl = await toJpeg(calcRef.current, {
          pixelRatio: 2,
          quality: 0.95,
          backgroundColor: "#f8fafc",
          skipFonts: true,
        });
      }
      const blob = dataUrlToBlob(dataUrl);
      downloadBlob(blob, "calculator-preview.jpg");
    } catch (err) {
      console.error("Capture failed:", err);
    } finally {
      setCapturing(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 p-4">
          <p className="text-sm font-bold text-amber-800">
            📸 Dev — Capture Calculator at 3× resolution for landing preview.
          </p>
          <p className="text-xs text-amber-700 mt-2">
            Wait for the calculator to load (FX rate, etc.), then click Capture.
            Save the file to <code className="bg-amber-100 px-1 rounded">public/calculator-preview.jpg</code>.
          </p>
        </div>

        <div className="mb-6 flex flex-wrap items-center gap-4">
          <Button
            onClick={handleCapture}
            disabled={capturing}
            className="bg-orange-600 hover:bg-orange-700"
          >
            {capturing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Camera className="w-4 h-4" />
            )}
            <span className="ml-2">
              {capturing ? "Capturing…" : "Capture crisp screenshot (3×)"}
            </span>
          </Button>
          <Link href="/dev" className="text-xs text-slate-500 hover:underline">
            ← Dev index
          </Link>
        </div>

        <div ref={calcRef} className="rounded-2xl border border-slate-200 bg-white p-4">
          <Calculator
            merchantTier={"starter" as SubscriptionTier}
            onUpgradeTrigger={() => {}}
            customLogo={null}
            customColor="#ea580c"
            businessName="Dev Merchant"
          />
        </div>
      </div>
    </div>
  );
}
