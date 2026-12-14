// Adds (or updates) a user for local mode.
// Usage: npm run add-user -- <username> <password> [display name]
//        npm run remove-user -- <username>
// Then commit + push: Vercel redeploys and the user can log in.
// Only a salted SHA-256 hash of the password is stored in the repo.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const file = path.resolve(import.meta.dirname, "../src/config/accounts.json");
const accounts = JSON.parse(fs.readFileSync(file, "utf8"));
const [cmd, username, password, ...nameParts] = process.argv.slice(2);
const key = (username || "").trim().toLowerCase();

if (cmd === "remove") {
  if (!key) throw new Error("usage: npm run remove-user -- <username>");
  const next = accounts.filter((a) => a.username !== key);
  if (next.length === accounts.length) console.log(`No user "${key}".`);
  else console.log(`Removed "${key}".`);
  fs.writeFileSync(file, JSON.stringify(next, null, 2) + "\n");
} else if (cmd === "list") {
  for (const a of accounts) console.log(`${a.username}\t${a.name}\t${a.createdAt}`);
} else {
  if (!key || !password) throw new Error('usage: npm run add-user -- <username> <password> ["display name"]');
  if (!/^[a-z0-9._-]{2,32}$/.test(key)) throw new Error("username: 2-32 chars, a-z 0-9 . _ -");
  const salt = crypto.randomBytes(12).toString("hex");
  const hash = crypto.createHash("sha256").update(salt + password).digest("hex");
  const entry = { username: key, name: nameParts.join(" ") || username, salt, hash, createdAt: new Date().toISOString().slice(0, 10) };
  const next = accounts.filter((a) => a.username !== key).concat(entry).sort((a, b) => a.username.localeCompare(b.username));
  fs.writeFileSync(file, JSON.stringify(next, null, 2) + "\n");
  console.log(`Saved "${key}" (${entry.name}). Commit and push to deploy.`);
}
