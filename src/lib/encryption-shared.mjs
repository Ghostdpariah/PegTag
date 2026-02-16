/**
 * Shared encryption parameters. Single source of truth for:
 * - src/lib/encryption.ts
 * - scripts/rotate-encryption-key.mjs
 *
 * If you change these, rotation script and app must stay in sync.
 * @see PAYMENT_ARCHITECTURE.md (encryption key rotation)
 */
export const SALT = "pegtag-paystack";
export const ALGORITHM = "aes-256-gcm";
export const IV_LENGTH = 12;
export const KEY_LENGTH = 32;
export const TAG_LENGTH = 16;
