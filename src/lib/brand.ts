// PegTag brand color — used for pegTag-branded tags (when merchant opts for PegTag branding)
export const PEGTAG_BRAND_COLOR = "#ea580c";

/** Tag state accent colors for the vertical bar — active=green, expired=red, etc. */
export const STATE_ACCENT_COLORS = {
  not_started: "#f59e0b", // amber — awaiting buyer
  active: "#10b981", // green — active, buyer can pay
  expired: "#ef4444", // red — time ran out
  ACTIVE: "#10b981", // green — active
  PAID: "#059669", // emerald — payment verified
  PENDING_VERIFICATION: "#f59e0b", // amber — proof submitted
  EXPIRED: "#ef4444", // red
  DISPUTED: "#ef4444", // red
  CANCELLED: "#64748b", // slate
} as const;

export type ValidityVariant = "not_started" | "active" | "expired";
export type LockStatusForAccent =
  | "ACTIVE"
  | "PAID"
  | "PENDING_VERIFICATION"
  | "EXPIRED"
  | "DISPUTED"
  | "CANCELLED";

/** Display variant from getLockStatusDisplay — use this so bar and label stay in sync. */
export type DisplayVariant = LockStatusForAccent | ValidityVariant;

/** Resolve vertical accent color from lock status (DB) or validity variant. Prefer displayVariant (from getLockStatusDisplay) so the bar matches the label. */
export function getStateAccentColor(
  statusOrDisplayVariant?: DisplayVariant | LockStatusForAccent | null,
  validityVariant?: ValidityVariant | null
): string {
  if (statusOrDisplayVariant && statusOrDisplayVariant in STATE_ACCENT_COLORS) {
    return STATE_ACCENT_COLORS[statusOrDisplayVariant as keyof typeof STATE_ACCENT_COLORS];
  }
  if (validityVariant === "not_started") return STATE_ACCENT_COLORS.not_started;
  if (validityVariant === "active") return STATE_ACCENT_COLORS.active;
  if (validityVariant === "expired") return STATE_ACCENT_COLORS.expired;
  return STATE_ACCENT_COLORS.active; // default green
}
