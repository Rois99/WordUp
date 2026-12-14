// Shows how users rated the associations, worst first.
//   npm run ratings            → table in the terminal + ratings.csv
//   npm run ratings -- 50      → show only the 50 worst
// Needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local
// (the same as scripts/create-user.mjs). Before Supabase is connected, votes
// stay in each user's browser and cannot be collected.
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const limit = Number(process.argv[2]) || 40;

const env = { ...process.env };
for (const name of [".env.local", ".env"]) {
  const file = path.join(root, name);
  if (!fs.existsSync(file)) continue;
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && env[m[1]] === undefined) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}
if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
  console.error("\n✗ Put NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local first.\n  Ratings are collected only after Supabase is connected.\n");
  process.exit(1);
}

const { createClient } = await import("@supabase/supabase-js");
const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

const rows = [];
for (let from = 0; ; from += 1000) {
  const { data, error } = await db.from("mnemonic_votes").select("user_id, word_id, vote, comment, mnemonic, updated_at").range(from, from + 999);
  if (error) {
    console.error(`\n✗ Supabase: ${error.message}\n  Did you run supabase/migrations/0002_mnemonic_votes.sql?\n`);
    process.exit(1);
  }
  rows.push(...data);
  if (data.length < 1000) break;
}

const { data: profiles } = await db.from("profiles").select("id, username");
const nameOf = new Map((profiles ?? []).map((p) => [p.id, p.username]));
const words = JSON.parse(fs.readFileSync(path.join(root, "src/data/words.json"), "utf8"));
const byId = new Map(words.map((w) => [w.id, w]));

// Only votes on the current text count; votes on a mnemonic that was since rewritten are reported apart.
const stats = new Map();
let outdated = 0;
for (const r of rows) {
  const w = byId.get(r.word_id);
  if (!w) continue;
  if (r.mnemonic && r.mnemonic !== w.mnemonic) { outdated++; continue; }
  const s = stats.get(w.id) ?? { word: w, up: 0, down: 0, comments: [] };
  if (r.vote > 0) s.up++; else s.down++;
  if (r.comment) s.comments.push(`${nameOf.get(r.user_id) ?? "?"}: ${r.comment}`);
  stats.set(w.id, s);
}

const list = [...stats.values()]
  .map((s) => ({ ...s, score: (s.up - s.down) / (s.up + s.down + 1) }))
  .sort((a, b) => a.score - b.score || b.down - a.down);

const voters = new Set(rows.map((r) => r.user_id)).size;
console.log(`\n${rows.length} votes from ${voters} users on ${stats.size} words` + (outdated ? ` (${outdated} on old versions, ignored)` : "") + "\n");
console.log("👍  👎  word               association");
for (const s of list.slice(0, limit)) {
  console.log(`${String(s.up).padStart(2)}  ${String(s.down).padStart(2)}  ${s.word.en.padEnd(18)} ${s.word.mnemonic.replace(/\*\*/g, "").slice(0, 90)}`);
  for (const c of s.comments) console.log(`        💬 ${c}`);
}

const csv = (v) => `"${String(v).replace(/"/g, '""')}"`;
const lines = [["word", "hebrew", "up", "down", "association", "comments"].join(",")];
for (const s of list) lines.push([s.word.en, s.word.he, s.up, s.down, s.word.mnemonic, s.comments.join(" | ")].map(csv).join(","));
fs.writeFileSync(path.join(root, "ratings.csv"), "﻿" + lines.join("\n") + "\n");
console.log(`\nFull list (opens in Excel): ratings.csv\n`);
