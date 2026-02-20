/**
 * Save image: use Share so the user can choose "Save Image" / "Add to Photos" (saves to gallery on iOS).
 * Flow: Share first (when supported) → download link → open in new tab.
 */
export type SaveImageResult = "shared" | "downloaded" | "opened_in_tab" | "failed";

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
    // 1. Share first — opens system share sheet; user taps "Save Image" or "Add to Photos" → saves to gallery (iOS, Android)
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
        } catch (err) {
          // User cancelled (AbortError) or share failed — fall through to download
        }
      }
    }

    url = URL.createObjectURL(blob);

    // 2. Download link — file to Downloads (desktop / when Share not used)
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
      // fall through
    }

    // 3. Fallback: open image in new tab — long-press → Save Image
    if (url && openUrlInNewTab(url, 10000)) return "opened_in_tab";
  } catch {
    if (url) {
      if (openUrlInNewTab(url, 10000)) return "opened_in_tab";
      try {
        URL.revokeObjectURL(url);
      } catch {}
    }
  }
  return "opened_in_tab";
}
