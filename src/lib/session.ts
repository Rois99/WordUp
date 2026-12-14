/**
 * Builds a daily study session: a mix of due reviews, a batch of new words and
 * quick checks of "assumed" words. Exercise types are varied on purpose
 * (recognition -> recall -> spelling), which strengthens retrieval.
 */
import type { WordProgress } from "./types";
import { WORDS, WORD_BY_ID, shuffle } from "./words";
import { isDue } from "./srs";

export type TaskKind =
  | "intro" // learn: word + meaning + association
  | "mc-en-he" // choose Hebrew meaning
  | "mc-he-en" // choose English word
  | "type" // type the English word from the Hebrew meaning
  | "flash" // classic flashcard, self rating
  | "check"; // quick verification of an assumed word

export interface Task {
  kind: TaskKind;
  wordId: number;
  /** Graded tasks update the scheduler. */
  graded: boolean;
}

export interface SessionPlanInput {
  progress: Map<number, WordProgress>;
  newQuota: number;
  reviewCap?: number;
  checkCap?: number;
  now?: number;
}

export function dueWords(progress: Map<number, WordProgress>, now = Date.now()): WordProgress[] {
  return [...progress.values()].filter((p) => isDue(p, now)).sort((a, b) => {
    // learning first, then most overdue relative to interval
    if (a.state === "learning" && b.state !== "learning") return -1;
    if (b.state === "learning" && a.state !== "learning") return 1;
    return a.due - b.due;
  });
}

/** Order for introducing new words: common words first, families together. */
export function nextNewWords(progress: Map<number, WordProgress>, n: number): number[] {
  if (n <= 0) return [];
  const fresh = WORDS.filter((w) => (progress.get(w.id)?.state ?? "new") === "new");
  fresh.sort((a, b) => a.level - b.level || hash(a.id) - hash(b.id));
  const out: number[] = [];
  const seen = new Set<number>();
  for (const w of fresh) {
    if (out.length >= n) break;
    if (seen.has(w.id)) continue;
    out.push(w.id);
    seen.add(w.id);
    for (const f of w.family) {
      if (out.length >= n) break;
      if (!seen.has(f) && (progress.get(f)?.state ?? "new") === "new") {
        out.push(f);
        seen.add(f);
      }
    }
  }
  return out;
}

function hash(n: number) {
  // deterministic shuffle so the order is stable between visits
  let x = (n * 2654435761) % 4294967296;
  x ^= x >>> 13;
  return x;
}

export function exerciseFor(p: WordProgress | undefined): TaskKind {
  if (!p || p.state === "new") return "mc-en-he";
  if (p.state === "assumed") return "check";
  if (p.state === "learning") return p.step === 0 ? "mc-en-he" : "mc-he-en";
  const r = Math.random();
  if (p.interval < 4) return r < 0.5 ? "mc-he-en" : "type";
  if (p.interval < 15) return r < 0.4 ? "type" : r < 0.7 ? "flash" : "mc-he-en";
  return r < 0.5 ? "flash" : "type";
}

function canType(wordId: number) {
  const w = WORD_BY_ID.get(wordId);
  return !!w && w.en.length <= 16 && !/[()/]/.test(w.en);
}

export function buildSession({ progress, newQuota, reviewCap = 80, checkCap = 10, now = Date.now() }: SessionPlanInput): Task[] {
  const due = dueWords(progress, now).slice(0, reviewCap);
  const newIds = nextNewWords(progress, newQuota);
  const assumed = shuffle([...progress.values()].filter((p) => p.state === "assumed")).slice(0, checkCap);

  const reviewTasks: Task[] = due.map((p) => {
    let kind = exerciseFor(p);
    if (kind === "type" && !canType(p.wordId)) kind = "flash";
    return { kind, wordId: p.wordId, graded: true };
  });
  const checkTasks: Task[] = assumed.map((p) => ({ kind: "check", wordId: p.wordId, graded: true }));

  // New words in groups of 4: intro all -> recognition quiz -> (later) recall.
  const newBlocks: Task[][] = [];
  for (let i = 0; i < newIds.length; i += 4) {
    const group = newIds.slice(i, i + 4);
    const block: Task[] = [
      ...group.map((id) => ({ kind: "intro" as const, wordId: id, graded: false })),
      ...shuffle(group).map((id) => ({ kind: "mc-en-he" as const, wordId: id, graded: true })),
    ];
    newBlocks.push(block);
  }
  // A second, harder pass for the new words at the end of the session (spacing within the session).
  const recallPass: Task[] = shuffle(newIds).map((id) => ({
    kind: canType(id) && Math.random() < 0.5 ? ("type" as const) : ("mc-he-en" as const),
    wordId: id,
    graded: true,
  }));

  // Interleave: a few reviews, a new block, a check, ...
  const out: Task[] = [];
  const reviews = [...reviewTasks];
  const checks = [...checkTasks];
  const blocks = [...newBlocks];
  out.push(...reviews.splice(0, 6));
  while (reviews.length || blocks.length || checks.length) {
    if (blocks.length) out.push(...blocks.shift()!);
    if (checks.length) out.push(...checks.splice(0, 2));
    out.push(...reviews.splice(0, 5));
  }
  out.push(...recallPass);
  return out;
}
