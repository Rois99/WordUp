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

// Word families: words sharing a stem (e.g. accumulate / accumulation / accumulative).
const stem = (w) => {
  const s = w.toLowerCase().split(/[ /(]/)[0];
  return s.length <= 5 ? s : s.slice(0, Math.max(5, Math.ceil(s.length * 0.6)));
};
const byStem = new Map();
for (const w of base) {
  const k = stem(w.en);
  if (!byStem.has(k)) byStem.set(k, []);
  byStem.get(k).push(w.id);
}

const missing = [];
const out = base.map((w) => {
  const a = assoc.get(w.en.toLowerCase());
  if (!a) missing.push(w.en);
  const fam = (byStem.get(stem(w.en)) || []).filter((id) => id !== w.id);
  return { ...w, mnemonic: a ?? "", family: fam };
});

fs.mkdirSync(path.join(root, "src/data"), { recursive: true });
fs.writeFileSync(path.join(root, "src/data/words.json"), JSON.stringify(out));
const unused = [...assoc.keys()].filter((k) => !base.some((w) => w.en.toLowerCase() === k));
console.log(`words: ${out.length}, with mnemonic: ${out.length - missing.length}, missing: ${missing.length}`);
if (unused.length) console.log("associations with no matching word:", unused.join(", "));
if (process.argv.includes("--missing")) console.log(missing.join("\n"));
