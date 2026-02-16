#!/usr/bin/env node
/**
 * Rotate encryption key for merchant Paystack secrets.
 * Decrypts with OLD key, re-encrypts with NEW key.
 *
 * Requires:
 *   OLD_ENCRYPTION_KEY or OLD_PEGTAG_SECRET — current key
 *   ENCRYPTION_KEY or PEGTAG_SECRET — new key
 *   DATABASE_URL — Postgres connection (Supabase URI)
 *
 * Usage:
 *   OLD_ENCRYPTION_KEY=old_secret ENCRYPTION_KEY=new_secret node --env-file=.env.local scripts/rotate-encryption-key.mjs
 *
 * Run during low-traffic window. Webhooks will fail briefly if secrets are mid-rotation.
 * @see PAYMENT_ARCHITECTURE.md
 */
import pg from "pg";
import crypto from "crypto";
import { ALGORITHM, IV_LENGTH, KEY_LENGTH, TAG_LENGTH, SALT } from "../src/lib/encryption-shared.mjs";

function deriveKey(secret) {
  if (!secret || secret.length < 8) {
    throw new Error("Key must be at least 8 characters");
  }
  return crypto.scryptSync(secret, SALT, KEY_LENGTH);
}

function decrypt(ciphertext, key) {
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
}

function encrypt(plaintext, key) {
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

async function main() {
  const oldSecret =
    process.env.OLD_ENCRYPTION_KEY || process.env.OLD_PEGTAG_SECRET;
  const newSecret =
    process.env.ENCRYPTION_KEY || process.env.PEGTAG_SECRET;

  if (!oldSecret) {
    console.error("❌ OLD_ENCRYPTION_KEY or OLD_PEGTAG_SECRET required");
    process.exit(1);
  }
  if (!newSecret) {
    console.error("❌ ENCRYPTION_KEY or PEGTAG_SECRET (new key) required");
    process.exit(1);
  }
  if (oldSecret === newSecret) {
    console.error("❌ Old and new keys must be different");
    process.exit(1);
  }

  const DATABASE_URL = process.env.DATABASE_URL;
  if (!DATABASE_URL) {
    console.error("❌ DATABASE_URL required (Supabase connection string)");
    process.exit(1);
  }

  const oldKey = deriveKey(oldSecret);
  const newKey = deriveKey(newSecret);

  const client = new pg.Client({
    connectionString: DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });

  try {
    await client.connect();

    const { rows } = await client.query(
      "SELECT id, paystack_secret_key_encrypted FROM merchants WHERE paystack_secret_key_encrypted IS NOT NULL"
    );

    if (rows.length === 0) {
      console.log("✅ No merchant secrets to rotate.");
      return;
    }

    console.log(`Rotating ${rows.length} merchant secret(s)...`);

    for (const row of rows) {
      const plaintext = decrypt(row.paystack_secret_key_encrypted, oldKey);
      if (!plaintext) {
        console.error(`⚠️ Failed to decrypt for merchant ${row.id} — skipping`);
        continue;
      }
      const reEncrypted = encrypt(plaintext, newKey);
      await client.query(
        "UPDATE merchants SET paystack_secret_key_encrypted = $1 WHERE id = $2",
        [reEncrypted, row.id]
      );
      console.log(`  ✓ Rotated merchant ${row.id}`);
    }

    console.log("✅ Encryption key rotation complete.");
    console.log("   Update .env with new key and restart the app.");
  } catch (err) {
    console.error("❌ Rotation failed:", err.message);
    process.exit(1);
  } finally {
    await client.end();
  }
}

main();
