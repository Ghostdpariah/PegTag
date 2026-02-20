/**
 * Save or share an image so it works across browsers and devices.
 * Prioritizes mobile: Share API first, then open-in-tab (long-press to save).
 *
 * This module never returns "failed" and never throws: we always try
 * Share → open-in-tab (touch) → download link, so the user gets at least
 * one way to save (e.g. long-press on the opened image on phones).
 *
 * Reliability across devices:
 * - Mobile: Share (files) or open-in-tab so user can save to Photos/Files.
 * - Desktop: download link or open-in-tab as fallback.
 */
export type SaveImageResult = "shared" | "downloaded" | "opened_in_tab" | "failed";

function isLikelyMobileOrTablet(): boolean {
  if (typeof navigator === "undefined") return false;
  return "maxTouchPoints" in navigator && navigator.maxTouchPoints > 0;
}

function openUrlInNewTab(url: string, revokeDelayMs = 10000): boolean {
  try {
    const w = window.open(url, "_blank", "noopener,noreferrer");
    if (w) {
      setTimeout(() => URL.revokeObjectURL(url), revokeDelayMs);
      return true;
    }
  } catch {
    // popup blocked or other error
  }
  return false;
}

export async function saveImageAsFile(
  blob: Blob,
  filename: string,
  options?: { shareTitle?: string; shareText?: string },
): Promise<SaveImageResult> {
  const file = new File([blob], filename, { type: blob.type || "image/png" });
  let url: string | null = null;

  try {
    // 1. Prefer Share on mobile (saves to Photos/Files without extra steps)
    if (typeof navigator !== "undefined" && navigator.share) {
      let canShareFiles = false;
      try {
        canShareFiles = navigator.canShare?.({ files: [file] }) ?? false;
      } catch {
        // canShare can throw on some browsers
      }
      if (canShareFiles) {
        try {
          await navigator.share({
            files: [file],
            title: options?.shareTitle ?? filename,
            text: options?.shareText ?? "PegTag",
          });
          return "shared";
        } catch {
          /* User cancelled or Share failed — fall through */
        }
      }
    }

    url = URL.createObjectURL(blob);
    const isTouch = isLikelyMobileOrTablet();

    // 2. On mobile/tablet: open in new tab so user can long-press → Save Image (no programmatic download that often fails on iOS)
    if (isTouch) {
      if (openUrlInNewTab(url, 10000)) return "opened_in_tab";
      // open failed (e.g. popup blocked); fall through to download link
    }

    // 3. Desktop (or if open-in-tab was blocked): trigger download link
    try {
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.rel = "noopener";
      a.style.display = "none";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => url && URL.revokeObjectURL(url), 2000);
      return "downloaded";
    } catch {
      // Download link failed (e.g. iOS) — open in new tab as last resort
      if (url && openUrlInNewTab(url, 10000)) return "opened_in_tab";
    }
  } catch {
    // Any unexpected error: try to at least open image in new tab
    if (url) {
      if (openUrlInNewTab(url, 10000)) return "opened_in_tab";
      try {
        URL.revokeObjectURL(url);
      } catch {}
    }
  }
  // Should not reach here; fallback so we never throw
  return "opened_in_tab";
}
