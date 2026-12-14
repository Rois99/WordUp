/**
 * Adaptive placement test.
 *
 * Words are grouped into 5 frequency levels. We ask multiple-choice questions
 * (so the user cannot just claim to know a word), moving up a level after
 * correct answers and down after mistakes, then estimate the share of known
 * words per level. Levels with a high estimate are marked "assumed" — they
 * will be verified with quick checks during regular study instead of being
 * taught from scratch.
 */
import type { Level, Word, WordProgress } from "./types";
import { WORDS, shuffle } from "./words";
import { newProgress } from "./srs";

export const PLACEMENT_QUESTIONS = 30;

export interface PlacementAnswer {
  wordId: number;
  level: Level;
  correct: boolean;
  /** "I don't know" pressed. */
  skipped: boolean;
}

export interface PlacementState {
  level: Level;
  answers: PlacementAnswer[];
  used: Set<number>;
}

export function startPlacement(): PlacementState {
  return { level: 2, answers: [], used: new Set() };
}

export function nextPlacementWord(s: PlacementState): Word {
  const pool = WORDS.filter((w) => w.level === s.level && !s.used.has(w.id) && !w.en.includes(" "));
  const w = shuffle(pool.length ? pool : WORDS.filter((x) => !s.used.has(x.id)))[0];
  return w;
}

export function answerPlacement(s: PlacementState, w: Word, correct: boolean, skipped: boolean): PlacementState {
  const answers = [...s.answers, { wordId: w.id, level: w.level, correct, skipped }];
  const used = new Set(s.used).add(w.id);
  // Staircase: two correct in a row at a level -> go up, one wrong -> go down.
  const last = answers.slice(-2);
  let level = s.level;
  if (!correct) level = Math.max(1, level - 1) as Level;
  else if (last.length === 2 && last.every((a) => a.correct && a.level === s.level)) level = Math.min(5, level + 1) as Level;
  // Make sure we sample every level at least twice.
  const perLevel = countPerLevel(answers);
  if (answers.length >= 20) {
    const missing = ([1, 2, 3, 4, 5] as Level[]).find((l) => perLevel[l] < 2);
    if (missing) level = missing;
  }
  return { level, answers, used };
}

function countPerLevel(answers: PlacementAnswer[]) {
  const c: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const a of answers) c[a.level]++;
  return c;
}

/** Estimated share of known words per level (Bayesian smoothing + monotonic). */
export function estimateLevels(answers: PlacementAnswer[]): Record<number, number> {
  const prior: Record<number, number> = { 1: 0.85, 2: 0.65, 3: 0.45, 4: 0.25, 5: 0.12 };
  const est: Record<number, number> = {};
  for (const l of [1, 2, 3, 4, 5]) {
    const a = answers.filter((x) => x.level === l);
    const k = a.filter((x) => x.correct).length;
    // Guessing correction: 4-option MC -> 25% chance by luck
    const strength = 2;
    const raw = (k + prior[l] * strength) / (a.length + strength);
    est[l] = Math.max(0, Math.min(1, (raw - 0.1) / 0.9));
  }
  // Enforce non-increasing with level
  for (let l = 2; l <= 5; l++) est[l] = Math.min(est[l], est[l - 1] + 0.05);
  for (const l of [1, 2, 3, 4, 5]) est[l] = Math.round(est[l] * 100) / 100;
  return est;
}

export function estimatedKnownWords(est: Record<number, number>): number {
  let n = 0;
  for (const w of WORDS) n += est[w.level] ?? 0;
  return Math.round(n);
}

/**
 * Builds initial progress from the placement test:
 * - words answered correctly -> assumed (verified soon in quick checks)
 * - words wrong -> stay new, but get priority
 * - in levels estimated >= 80% known -> all assumed
 */
export function applyPlacement(answers: PlacementAnswer[], est: Record<number, number>): WordProgress[] {
  const out: WordProgress[] = [];
  const answered = new Map(answers.map((a) => [a.wordId, a]));
  for (const w of WORDS) {
    const a = answered.get(w.id);
    if (a) {
      const p = newProgress(w.id);
      if (a.correct) p.state = "assumed";
      out.push(p);
    } else if ((est[w.level] ?? 0) >= 0.8) {
      const p = newProgress(w.id);
      p.state = "assumed";
      out.push(p);
    }
  }
  return out;
}
