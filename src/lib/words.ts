import raw from "@/data/words.json";
import type { Word } from "./types";

export const WORDS: Word[] = raw as Word[];
export const WORD_BY_ID = new Map<number, Word>(WORDS.map((w) => [w.id, w]));
export const TOTAL_WORDS = WORDS.length;

export function getWord(id: number): Word {
  const w = WORD_BY_ID.get(id);
  if (!w) throw new Error(`Unknown word ${id}`);
  return w;
}

/** First Hebrew meaning, for short answer options. */
export function shortHe(w: Word): string {
  const first = w.he.split(/[,;]/)[0].trim();
  return first.length >= 2 ? first : w.he;
}

export function shuffle<T>(arr: T[], rnd: () => number = Math.random): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function sample<T>(arr: T[], n: number): T[] {
  return shuffle(arr).slice(0, n);
}

/**
 * Pick plausible wrong answers: prefer words of a similar level and similar
 * spelling/length, so multiple-choice questions are not trivially easy.
 */
export function distractors(word: Word, n = 3): Word[] {
  const target = shortHe(word);
  const pool = WORDS.filter(
    (w) => w.id !== word.id && shortHe(w) !== target && !word.family.includes(w.id),
  );
  const scored = pool.map((w) => {
    let s = Math.random() * 3;
    if (Math.abs(w.level - word.level) <= 1) s += 2;
    if (w.en[0] === word.en[0]) s += 1.5;
    if (Math.abs(w.en.length - word.en.length) <= 2) s += 1;
    // same part-of-speech hint: Hebrew infinitives start with ל
    if ((target.startsWith("ל") && shortHe(w).startsWith("ל")) || (!target.startsWith("ל") && !shortHe(w).startsWith("ל"))) s += 1.5;
    return { w, s };
  });
  scored.sort((a, b) => b.s - a.s);
  return shuffle(scored.slice(0, n * 4).map((x) => x.w)).slice(0, n);
}
