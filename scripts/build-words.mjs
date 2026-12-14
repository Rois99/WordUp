// Merges the base word list (English words + level) with our own Hebrew
// translations in data/translations/*.tsv, the hand-written mnemonic
// associations in data/associations/*.tsv, and computes word families.
// Output: src/data/words.json (imported by the app).
// Run: npm run build:words
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const base = JSON.parse(fs.readFileSync(path.join(root, "data/words-base.json"), "utf8"));

/** Reads every data/<folder>/*.tsv file into a Map of word -> text. */
function readTsvDir(folder) {
  const map = new Map();
  const dir = path.join(root, "data", folder);
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".tsv")).sort()) {
    for (const line of fs.readFileSync(path.join(dir, f), "utf8").split("\n")) {
      if (!line.trim() || line.startsWith("#")) continue;
      const [en, text] = line.split("\t");
      if (!en || !text) continue;
      map.set(en.trim().toLowerCase(), text.trim());
    }
  }
  return map;
}
const assoc = readTsvDir("associations");
const translations = readTsvDir("translations");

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
const noTranslation = [];
const out = base.map((w) => {
  const key = w.en.toLowerCase();
  const a = assoc.get(key);
  if (!a) missing.push(w.en);
  const he = translations.get(key);
  if (!he) noTranslation.push(w.en);
  return { id: w.id, en: w.en, he: he ?? "", level: w.level, mnemonic: a ?? "", family: families.get(w.id) };
});
if (noTranslation.length) {
  console.error(`Missing Hebrew translation for ${noTranslation.length} words:`, noTranslation.join(", "));
  process.exit(1);
}

fs.mkdirSync(path.join(root, "src/data"), { recursive: true });
fs.writeFileSync(path.join(root, "src/data/words.json"), JSON.stringify(out));
const known = new Set(base.map((w) => w.en.toLowerCase()));
const unused = [...assoc.keys()].filter((k) => !known.has(k));
const unusedTr = [...translations.keys()].filter((k) => !known.has(k));
console.log(`words: ${out.length}, with mnemonic: ${out.length - missing.length}, missing: ${missing.length}`);
if (unused.length) console.log("associations with no matching word:", unused.join(", "));
if (unusedTr.length) console.log("translations with no matching word:", unusedTr.join(", "));
if (process.argv.includes("--missing")) console.log(missing.join("\n"));
