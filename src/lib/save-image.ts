/**
 * Save image: Share (iOS "Save Image") → download link → open in new tab.
 * On iOS, only Share is used for saving to Photos; if Share doesn't run, we return "failed" so the caller can show the image in-page for long-press save.
 */
export type SaveImageResult = "shared" | "downloaded" | "opened_in_tab" | "failed";

function isIOS(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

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
  const onIOS = isIOS();
  let url: string | null = null;
  try {
    url = URL.createObjectURL(blob);
  } catch {
    return "failed";
  }

  try {
    // 1. Share first — opens the system picker so user can choose "Save Image", "Messages", etc. (no long-press needed)
    if (typeof navigator !== "undefined" && navigator.share) {
      // Try Share even if canShare is false — some browsers show the sheet anyway
      try {
        await navigator.share({
          files: [file],
          title: options?.shareTitle ?? filename,
          text: options?.shareText ?? "PegTag",
        });
        return "shared";
      } catch (err) {
        // User cancelled (AbortError) or share not supported for files — fall through to download/open
        if (onIOS) {
          try {
            if (url) URL.revokeObjectURL(url);
          } catch {}
          return "failed";
        }
      }
    }

    // 2. Download link — desktop / Android (on iOS we already returned above if Share path didn't work)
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

    // 3. Open in new tab — only on non-iOS (iOS often shows blank tab)
    if (!onIOS && openUrlInNewTab(url, 10000)) return "opened_in_tab";
  } catch {
    if (!onIOS && url && openUrlInNewTab(url, 10000)) return "opened_in_tab";
  }
  try {
    if (url) URL.revokeObjectURL(url);
  } catch {}
  return "failed";
}
