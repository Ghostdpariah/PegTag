/**
 * Save or share an image so it works across browsers and devices.
 *
 * Browser behavior:
 * - Requires secure context (HTTPS) for Web Share and reliable download.
 * - Web Share (files): iOS Safari 14+, Chrome/Edge Android, desktop Chrome/Edge/Safari.
 *   Firefox does NOT support sharing files; we fall back to download.
 * - Programmatic download (a.download + click): Works on most desktop browsers. On iOS
 *   Safari the download attribute is often ignored and the image may open in a new tab.
 * - Fallback (open in new tab): On touch devices when not using Share, we open the image
 *   in a new tab so the user can long-press → "Save Image" / "Add to Photos".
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
  if (typeof window !== "undefined" && !window.isSecureContext) {
    return "failed";
  }

  const file = new File([blob], filename, { type: blob.type || "image/png" });

  if (typeof navigator !== "undefined" && navigator.share && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({
        files: [file],
        title: options?.shareTitle ?? filename,
        text: options?.shareText ?? "PegTag",
      });
      return "shared";
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return "failed";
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
