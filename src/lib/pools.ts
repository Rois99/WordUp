import type { WordProgress, Word } from "./types";
import { WORDS, shuffle } from "./words";

export type PoolKind = "learned" | "due" | "hard" | "starred" | "all" | `level-${number}` | `letter-${string}`;

/** Words for practice modes. "learned" falls back to upcoming words when too few were learned. */
export function wordPool(progress: Map<number, WordProgress>, kind: PoolKind, now = Date.now()): Word[] {
  const st = (w: Word) => progress.get(w.id);
  switch (true) {
    case kind === "learned": {
      const learned = WORDS.filter((w) => ["learning", "review", "known"].includes(st(w)?.state ?? ""));
      if (learned.length >= 12) return learned;
      const upcoming = WORDS.filter((w) => !learned.includes(w) && (st(w)?.state ?? "new") !== "known").sort((a, b) => a.level - b.level);
      return [...learned, ...upcoming.slice(0, 30 - learned.length)];
    }
    case kind === "due":
      return WORDS.filter((w) => {
        const p = st(w);
        return p && ["learning", "review", "known"].includes(p.state) && p.due <= now;
      });
    case kind === "hard":
      return WORDS.filter((w) => (st(w)?.lapses ?? 0) > 0 || st(w)?.state === "learning").sort((a, b) => (st(b)?.lapses ?? 0) - (st(a)?.lapses ?? 0));
    case kind === "starred":
      return WORDS.filter((w) => st(w)?.starred);
    case kind.startsWith("level-"):
      return WORDS.filter((w) => w.level === Number(kind.slice(6)));
    case kind.startsWith("letter-"):
      return WORDS.filter((w) => w.en[0].toLowerCase() === kind.slice(7));
    default:
      return WORDS;
  }
}

export function pickPractice(progress: Map<number, WordProgress>, n: number, kind: PoolKind = "learned"): Word[] {
  const pool = wordPool(progress, kind);
  return shuffle(pool).slice(0, n);
}
