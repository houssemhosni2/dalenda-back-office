// One-shot: hard-delete every tutorial in the backend (published + soft-deleted).
// Reads TUTORIALS_API_URL + TUTORIALS_DEV_TOKEN from .env.local at the repo root.
//
// Usage: node scripts/wipe-tutorials.mjs
//
// Safety: this is irreversible. Verify the env points at the right backend
// before running.

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const envPath = resolve(__dirname, "..", ".env.local");
const env = Object.fromEntries(
  readFileSync(envPath, "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
    }),
);

const BASE = env.TUTORIALS_API_URL || "http://51.210.11.219:8011/api/v1";
const TOKEN = env.TUTORIALS_DEV_TOKEN;

if (!TOKEN) {
  console.error("TUTORIALS_DEV_TOKEN missing from .env.local");
  process.exit(1);
}

const headers = { Authorization: `Bearer ${TOKEN}`, Accept: "application/json" };

async function unwrap(res) {
  const text = await res.text();
  if (!res.ok) throw new Error(`${res.status} ${text.slice(0, 300)}`);
  if (!text) return null;
  const j = JSON.parse(text);
  return j && typeof j === "object" && "data" in j && "code" in j ? j.data : j;
}

console.log(`→ ${BASE}`);

// Backend caps page size at 100 — loop until we've pulled every page.
async function listAllPublished() {
  const ids = [];
  for (let page = 1; ; page++) {
    const res = await unwrap(await fetch(`${BASE}/tutorials?size=100&page=${page}`, { headers }));
    const items = res?.items ?? [];
    ids.push(...items.map((t) => t.id));
    if (page >= (res?.pages ?? 1) || items.length === 0) break;
  }
  return ids;
}

async function listAllDeleted() {
  const ids = [];
  for (let page = 1; ; page++) {
    const res = await unwrap(await fetch(`${BASE}/tutorials/deleted?size=100&page=${page}`, { headers }));
    // /deleted returns a bare array, not a paginated envelope — so once we
    // get less than a full page, we're done.
    const items = Array.isArray(res) ? res : [];
    ids.push(...items.map((t) => t.id));
    if (items.length < 100) break;
  }
  return ids;
}

const liveIds = await listAllPublished();
const trashedIds = await listAllDeleted();
const all = [...liveIds, ...trashedIds];

console.log(`Found ${liveIds.length} published + ${trashedIds.length} archived = ${all.length} total`);

let ok = 0;
let fail = 0;
for (const id of all) {
  const r = await fetch(`${BASE}/tutorials/${id}/permanent`, { method: "DELETE", headers });
  if (r.ok) {
    ok++;
    process.stdout.write(".");
  } else {
    fail++;
    const body = await r.text();
    console.log(`\n  ✗ ${id} → ${r.status} ${body.slice(0, 200)}`);
  }
}

console.log(`\nDone — ${ok} deleted, ${fail} failed.`);
