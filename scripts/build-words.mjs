// Merges the base word list (extracted from the PDF) with the hand-written
// mnemonic associations in data/associations/*.tsv and computes word families.
// Output: src/data/words.json (imported by the app).
// Run: npm run build:words
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const base = JSON.parse(fs.readFileSync(path.join(root, "data/words-base.json"), "utf8"));

const assoc = new Map();
const dir = path.join(root, "data/associations");
for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".tsv")).sort()) {
  for (const line of fs.readFileSync(path.join(dir, f), "utf8").split("\n")) {
    if (!line.trim() || line.startsWith("#")) continue;
    const [en, text] = line.split("\t");
    if (!en || !text) continue;
    assoc.set(en.trim().toLowerCase(), text.trim());
  }
}

// Word families: words sharing a long common prefix (accumulate / accumulation / accumulative).
const head = (w) => w.toLowerCase().split(/[ /(]/)[0];
const commonPrefix = (a, b) => {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return i;
};
// Pairs that look related but are not.
const NOT_FAMILY = new Set(["complain|complaisance", "completely|complex", "detail|detain", "deter|determine", "deter|determination", "deter|deteriorate", "deter|deterioration", "forge|forget", "seek|seen", "car|care"]);
const families = new Map(base.map((w) => [w.id, []]));
for (let i = 0; i < base.length; i++) {
  for (let j = i + 1; j < base.length; j++) {
    const a = head(base[i].en), b = head(base[j].en);
    if (a.slice(0, 4) !== b.slice(0, 4)) continue;
    const shorter = Math.min(a.length, b.length);
    if (commonPrefix(a, b) >= Math.max(5, shorter - 1) && !NOT_FAMILY.has([a, b].sort().join("|"))) {
      families.get(base[i].id).push(base[j].id);
      families.get(base[j].id).push(base[i].id);
    }
  }
}

const missing = [];
const out = base.map((w) => {
  const a = assoc.get(w.en.toLowerCase());
  if (!a) missing.push(w.en);
  const fam = families.get(w.id);
  return { ...w, mnemonic: a ?? "", family: fam };
});

fs.mkdirSync(path.join(root, "src/data"), { recursive: true });
fs.writeFileSync(path.join(root, "src/data/words.json"), JSON.stringify(out));
const unused = [...assoc.keys()].filter((k) => !base.some((w) => w.en.toLowerCase() === k));
console.log(`words: ${out.length}, with mnemonic: ${out.length - missing.length}, missing: ${missing.length}`);
if (unused.length) console.log("associations with no matching word:", unused.join(", "));
if (process.argv.includes("--missing")) console.log(missing.join("\n"));
