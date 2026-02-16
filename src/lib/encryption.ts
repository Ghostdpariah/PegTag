/**
 * Encrypt/decrypt sensitive values (e.g. merchant Paystack secret key).
 * Uses AES-256-GCM. Key derived from PEGTAG_SECRET or ENCRYPTION_KEY.
 * Server-side only. Required for merchant-key webhook verification.
 * @see PAYMENT_ARCHITECTURE.md (encryption key rotation)
 */
import crypto from "crypto";
import { ALGORITHM, IV_LENGTH, KEY_LENGTH, TAG_LENGTH, SALT } from "./encryption-shared.mjs";

function getKey(): Buffer {
  const secret =
    process.env.ENCRYPTION_KEY || process.env.PEGTAG_SECRET || "";
  if (!secret)
    throw new Error("ENCRYPTION_KEY or PEGTAG_SECRET required for encryption");
  return crypto.scryptSync(secret, SALT, KEY_LENGTH);
}

export function encryptPaystackSecret(plaintext: string): string {
  if (!plaintext) return "";
  const key = getKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv, {
    authTagLength: TAG_LENGTH,
  });
  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString("base64");
}

export function decryptPaystackSecret(ciphertext: string): string | null {
  if (!ciphertext) return null;
  try {
    const key = getKey();
    const buf = Buffer.from(ciphertext, "base64");
    if (buf.length < IV_LENGTH + TAG_LENGTH) return null;
    const iv = buf.subarray(0, IV_LENGTH);
    const tag = buf.subarray(IV_LENGTH, IV_LENGTH + TAG_LENGTH);
    const encrypted = buf.subarray(IV_LENGTH + TAG_LENGTH);
    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv, {
      authTagLength: TAG_LENGTH,
    });
    decipher.setAuthTag(tag);
    return decipher.update(encrypted) + decipher.final("utf8");
  } catch {
    return null;
  }
}
