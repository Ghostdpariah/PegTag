/**
 * Save or share an image so it works across browsers and devices.
 *
 * This module never returns "failed": we always try Share → open-in-tab (touch) → download
 * link, so the user gets at least one way to save (e.g. long-press on the opened image).
 *
 * Reliability across devices:
 * - Save path: High. Share (files) is supported on iOS Safari 14+, Chrome/Edge Android,
 *   desktop Chrome/Edge/Safari. Else we open the image in a new tab (touch) or trigger
 *   a download link. One of these almost always works in modern browsers.
 * - The only common failure is image generation (toPng/canvas) in the caller, e.g. when
 *   the DOM has cross-origin images without CORS or the node is off-screen; that is
 *   handled by retries and options (imagePlaceholder, scrollIntoView) in the UI.
 */
export type SaveImageResult = "shared" | "downloaded" | "opened_in_tab" | "failed";

function isLikelyMobileOrTablet(): boolean {
  if (typeof navigator === "undefined") return false;
  return "maxTouchPoints" in navigator && navigator.maxTouchPoints > 0;
}

export async function saveImageAsFile(
  blob: Blob,
  filename: string,
  options?: { shareTitle?: string; shareText?: string },
): Promise<SaveImageResult> {
  const file = new File([blob], filename, { type: blob.type || "image/png" });

  if (typeof navigator !== "undefined" && navigator.share && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({
        files: [file],
        title: options?.shareTitle ?? filename,
        text: options?.shareText ?? "PegTag",
      });
      return "shared";
    } catch {
      /* User cancelled or Share failed — fall through to open-in-tab or download so we always offer a way to save */
    }
  }

  const url = URL.createObjectURL(blob);
  const isTouch = isLikelyMobileOrTablet();

  if (isTouch) {
    try {
      const w = window.open(url, "_blank", "noopener,noreferrer");
      if (w) {
        setTimeout(() => URL.revokeObjectURL(url), 10000);
        return "opened_in_tab";
      }
    } catch {
      // popup blocked; fall through to link click
    }
  }

  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return "downloaded";
}
