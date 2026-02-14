#!/usr/bin/env node
/**
 * Resets PegTag Supabase schema: drops all tables, recreates full schema.
 * Requires DATABASE_URL in .env.local (from Supabase Dashboard > Connect > URI)
 *
 * Usage: node scripts/reset-supabase.mjs
 *    or: npm run db:reset
 */
import pg from "pg";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));

// Expect DATABASE_URL from env (use: node --env-file=.env.local scripts/reset-supabase.mjs)
const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error(`
❌ DATABASE_URL is not set.

Add it to .env.local:
  1. Open Supabase Dashboard → your project → Connect
  2. Copy the "Connection string" (URI format)
  3. Add: DATABASE_URL="postgresql://postgres.[ref]:[PASSWORD]@aws-0-[region].pooler.supabase.com:6543/postgres"

Then run: npm run db:reset
`);
  process.exit(1);
}

async function main() {
  const client = new pg.Client({
    connectionString: DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });

  try {
    await client.connect();
    const sql = readFileSync(
      join(__dirname, "..", "supabase", "scripts", "full_reset_and_schema.sql"),
      "utf8"
    );
    await client.query(sql);
    console.log("✅ Supabase reset complete. Schema applied.");
  } catch (err) {
    console.error("❌ Reset failed:", err.message);
    process.exit(1);
  } finally {
    await client.end();
  }
}

main();
