/**
 * Client-side device/capability checks for cross-device robustness.
 * Use only in browser (typeof window !== "undefined").
 */

export function isIOS(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

export function isAndroid(): boolean {
  if (typeof navigator === "undefined") return false;
  return /Android|webOS|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
}

export function isSecureContext(): boolean {
  if (typeof window === "undefined") return true;
  return window.isSecureContext;
}

export function isTouchDevice(): boolean {
  if (typeof navigator === "undefined") return false;
  return "maxTouchPoints" in navigator && navigator.maxTouchPoints > 0;
}

/** Narrow viewport (phone) — use for layout or copy. */
export function isNarrowScreen(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(max-width: 640px)").matches;
}

/** Prefer Share-first messaging (mobile). */
export function isMobileLike(): boolean {
  if (typeof window === "undefined") return false;
  return isTouchDevice() || window.matchMedia("(max-width: 768px)").matches;
}
