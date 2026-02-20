#!/usr/bin/env node
/**
 * Fetches the PegTag logo from the running Next app and saves PNG and JPG to public/logo/.
 * Run with dev server up: npm run dev (in one terminal), then node scripts/export-logo.mjs
 */
import { writeFileSync, mkdirSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
const base = "http://127.0.0.1:3000";

async function fetchLogo(path, name) {
  const res = await fetch(`${base}${path}`);
  if (!res.ok) throw new Error(`${path} ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

async function main() {
  const outDir = join(root, "public", "logo");
  mkdirSync(outDir, { recursive: true });
  try {
    const [png, jpg] = await Promise.all([
      fetchLogo("/logo", "pegtag-logo.png"),
      fetchLogo("/logo/jpg", "pegtag-logo.jpg"),
    ]);
    writeFileSync(join(outDir, "pegtag-logo.png"), png);
    writeFileSync(join(outDir, "pegtag-logo.jpg"), jpg);
    console.log("Wrote public/logo/pegtag-logo.png and public/logo/pegtag-logo.jpg");
  } catch (err) {
    console.error(err.message || err);
    console.error("\nStart the dev server first: npm run dev");
    process.exit(1);
  }
}
main();
