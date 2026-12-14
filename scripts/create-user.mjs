// ─────────────────────────────────────────────────────────────
//  WordUp: create a user (or change their password)
//
//  1. Change the three lines below.
//  2. Run:  npm run create-user
//
//  Only a username and password. No email is asked for or stored.
// ─────────────────────────────────────────────────────────────

const USERNAME = "dana"; // English letters/digits, e.g. dana or yossi.k
const PASSWORD = "dana1234"; // at least 6 characters
const DISPLAY_NAME = "דנה"; // the name shown in the app; may be empty

// To delete a user instead, set this to true and run again.
const DELETE = false;

// ─────────────────────────────────────────────────────────────
//  You do not need to change anything below this line.
//
//  Before Supabase is connected: the user is saved in src/config/accounts.json
//  (only a salted hash of the password). Then commit and push, and Vercel
//  redeploys within a minute.
//
//  After Supabase is connected: put NEXT_PUBLIC_SUPABASE_URL and
//  SUPABASE_SERVICE_ROLE_KEY in .env.local (never commit that file). The user
//  is created directly in Supabase and can log in at once, no deploy needed.
//  Supabase Auth requires an internal login identifier, so the script uses
//  "<username>@wordup.local". It is not a real address and nothing is ever sent
//  to it.
// ─────────────────────────────────────────────────────────────

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const root = path.resolve(import.meta.dirname, "..");

// Command-line arguments override the constants: npm run create-user -- dana pass123 "דנה"
const [argUser, argPass, ...argName] = process.argv.slice(2);
const username = (argUser || USERNAME).trim().toLowerCase();
const password = argPass ?? PASSWORD;
const displayName = (argName.length ? argName.join(" ") : DISPLAY_NAME).trim() || username;

function fail(msg) {
  console.error(`\n✗ ${msg}\n`);
  process.exit(1);
}

function readEnv() {
  const env = { ...process.env };
  for (const name of [".env.local", ".env"]) {
    const file = path.join(root, name);
    if (!fs.existsSync(file)) continue;
    for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
      if (m && env[m[1]] === undefined) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  }
  return env;
}

if (!/^[a-z0-9._-]{2,32}$/.test(username)) fail("Username: 2 to 32 characters, English letters, digits, . _ - only.");
if (!DELETE && password.length < 6) fail("Password must be at least 6 characters.");

const env = readEnv();
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;
const domain = env.NEXT_PUBLIC_LOGIN_EMAIL_DOMAIN || "wordup.local";

if (url && serviceKey) await supabaseMode();
else localMode();

// ── Local mode (before Supabase) ─────────────────────────────
function localMode() {
  const file = path.join(root, "src/config/accounts.json");
  const accounts = JSON.parse(fs.readFileSync(file, "utf8"));
  const others = accounts.filter((a) => a.username !== username);

  if (DELETE) {
    if (others.length === accounts.length) fail(`No user named "${username}".`);
    fs.writeFileSync(file, JSON.stringify(others, null, 2) + "\n");
    console.log(`\n✓ Deleted "${username}" (local mode).\n  Now: git commit -am "users" && git push\n`);
    return;
  }

  const existed = others.length !== accounts.length;
  const salt = crypto.randomBytes(12).toString("hex");
  const hash = crypto.createHash("sha256").update(salt + password).digest("hex");
  const entry = { username, name: displayName, salt, hash, createdAt: new Date().toISOString().slice(0, 10) };
  const next = [...others, entry].sort((a, b) => a.username.localeCompare(b.username));
  fs.writeFileSync(file, JSON.stringify(next, null, 2) + "\n");
  console.log(`\n✓ ${existed ? "Updated" : "Created"} "${username}" (local mode).`);
  console.log(`  Now: git commit -am "users" && git push   (Vercel redeploys within a minute)`);
  console.log(`  Users: ${next.map((a) => a.username).join(", ")}\n`);
}

// ── Supabase mode ────────────────────────────────────────────
async function supabaseMode() {
  const { createClient } = await import("@supabase/supabase-js");
  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const loginId = `${username}@${domain}`;

  // Find an existing user with this username.
  let existing = null;
  for (let page = 1; !existing; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) fail(`Supabase: ${error.message}`);
    existing = data.users.find((u) => u.email === loginId || u.user_metadata?.username === username) ?? null;
    if (data.users.length < 1000) break;
  }

  if (DELETE) {
    if (!existing) fail(`No user named "${username}".`);
    const { error } = await admin.auth.admin.deleteUser(existing.id);
    if (error) fail(`Supabase: ${error.message}`);
    console.log(`\n✓ Deleted "${username}" from Supabase.\n`);
    return;
  }

  const user_metadata = { username, display_name: displayName };
  if (existing) {
    const { error } = await admin.auth.admin.updateUserById(existing.id, { password, user_metadata });
    if (error) fail(`Supabase: ${error.message}`);
    await admin.from("profiles").update({ username, display_name: displayName }).eq("id", existing.id);
    console.log(`\n✓ Updated "${username}" in Supabase (new password). They can log in now.\n`);
  } else {
    const { error } = await admin.auth.admin.createUser({ email: loginId, password, email_confirm: true, user_metadata });
    if (error) fail(`Supabase: ${error.message}`);
    console.log(`\n✓ Created "${username}" in Supabase. They can log in now.\n`);
  }
}
