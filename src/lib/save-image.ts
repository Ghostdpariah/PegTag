/**
 * Save image across all devices: Share (iOS "Save Image") → download link → open in new tab.
 * Never throws. Creates blob URL once and reuses for all fallbacks.
 */
export type SaveImageResult = "shared" | "downloaded" | "opened_in_tab" | "failed";

function openUrlInNewTab(url: string, revokeDelayMs = 10000): boolean {
  try {
    const w = window.open(url, "_blank", "noopener,noreferrer");
    if (w) {
      setTimeout(() => {
        try {
          URL.revokeObjectURL(url);
        } catch {}
      }, revokeDelayMs);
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
    url = URL.createObjectURL(blob);
  } catch {
    return "failed";
  }

  try {
    // 1. Share first — system sheet; user taps "Save Image" / "Add to Photos" (iOS, Android)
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
          // User cancelled or share failed — fall through
        }
      }
    }

    // 2. Download link — desktop / when Share not used
    try {
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.rel = "noopener";
      a.style.display = "none";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => {
        try {
          if (url) URL.revokeObjectURL(url);
        } catch {}
      }, 2000);
      return "downloaded";
    } catch {
      // fall through
    }

    // 3. Open image in new tab — long-press → Save Image
    if (openUrlInNewTab(url, 10000)) return "opened_in_tab";
  } catch {
    if (url && openUrlInNewTab(url, 10000)) return "opened_in_tab";
  }
  try {
    if (url) URL.revokeObjectURL(url);
  } catch {}
  return "failed";
}
