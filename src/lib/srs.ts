/**
 * Spaced-repetition scheduler (SM-2 family with learning steps, similar to Anki).
 *
 * Why: the spacing effect and retrieval practice are the two most robust
 * findings in memory research. Each word is reviewed just before it would be
 * forgotten; intervals grow after each successful recall.
 */
import type { Rating, WordProgress } from "./types";

const MIN = 60 * 1000;
const DAY = 24 * 60 * MIN;
/** Learning steps for new / lapsed words (in minutes). */
export const LEARNING_STEPS = [1, 10, 60 * 8];
export const KNOWN_INTERVAL = 21;

export function newProgress(wordId: number): WordProgress {
  return {
    wordId,
    state: "new",
    ease: 2.5,
    interval: 0,
    due: 0,
    reps: 0,
    lapses: 0,
    step: 0,
    lastSeen: 0,
    streak: 0,
  };
}

function fuzz(days: number): number {
  if (days < 3) return days;
  const f = 0.05 * days;
  return days + (Math.random() * 2 - 1) * f;
}

/** Applies a rating and returns the new progress (pure). */
export function schedule(p: WordProgress, rating: Rating, now = Date.now()): WordProgress {
  const next: WordProgress = { ...p, reps: p.reps + 1, lastSeen: now };
  next.streak = rating === 1 ? 0 : p.streak + 1;

  // Words in "new" / "assumed" / "learning" go through learning steps.
  if (p.state === "new" || p.state === "learning" || p.state === "assumed") {
    if (p.state === "assumed" && rating >= 3) {
      // Verified as known by a quick check.
      next.state = "known";
      next.interval = KNOWN_INTERVAL;
      next.due = now + fuzz(KNOWN_INTERVAL) * DAY;
      return next;
    }
    if (rating === 1) {
      next.state = "learning";
      next.step = 0;
      next.due = now + LEARNING_STEPS[0] * MIN;
      if (p.state === "assumed") next.lapses = p.lapses + 1;
      return next;
    }
    if (rating === 4) {
      // Easy: graduate immediately with a longer first interval.
      next.state = "review";
      next.interval = 4;
      next.due = now + fuzz(4) * DAY;
      next.step = 0;
      return next;
    }
    const stepInc = rating === 2 ? 0 : 1;
    const step = (p.state === "learning" ? p.step : 0) + stepInc;
    if (step >= LEARNING_STEPS.length) {
      next.state = "review";
      next.interval = 1;
      next.due = now + DAY;
      next.step = 0;
    } else {
      next.state = "learning";
      next.step = step;
      next.due = now + LEARNING_STEPS[Math.max(step, rating === 2 ? Math.max(step, 0) : step)] * MIN;
    }
    return next;
  }

  // Review / known words.
  if (rating === 1) {
    next.state = "learning";
    next.step = 1;
    next.lapses = p.lapses + 1;
    next.ease = Math.max(1.3, p.ease - 0.2);
    next.interval = Math.max(1, Math.round(p.interval * 0.3));
    next.due = now + LEARNING_STEPS[1] * MIN;
    return next;
  }
  let ease = p.ease;
  let ivl: number;
  const overdueDays = Math.max(0, (now - p.due) / DAY);
  if (rating === 2) {
    ease = Math.max(1.3, ease - 0.15);
    ivl = Math.max(p.interval + 1, p.interval * 1.2);
  } else if (rating === 3) {
    ivl = Math.max(p.interval + 1, (p.interval + overdueDays / 2) * ease);
  } else {
    ease = ease + 0.15;
    ivl = Math.max(p.interval + 2, (p.interval + overdueDays) * ease * 1.3);
  }
  ivl = Math.min(365, ivl);
  next.ease = ease;
  next.interval = Math.round(ivl * 10) / 10;
  next.due = now + fuzz(ivl) * DAY;
  next.state = next.interval >= KNOWN_INTERVAL ? "known" : "review";
  return next;
}

/** Marks a word as already known (user says "I know this"). */
export function markKnown(p: WordProgress, now = Date.now()): WordProgress {
  return {
    ...p,
    state: "known",
    interval: KNOWN_INTERVAL,
    due: now + fuzz(KNOWN_INTERVAL) * DAY,
    lastSeen: now,
    reps: p.reps + 1,
  };
}

export function isDue(p: WordProgress, now = Date.now()): boolean {
  return (p.state === "learning" || p.state === "review" || p.state === "known") && p.due <= now;
}

/** 0..1 estimated memory strength, used for the progress UI. */
export function strength(p: WordProgress | undefined, now = Date.now()): number {
  if (!p || p.state === "new") return 0;
  if (p.state === "assumed") return 0.6;
  if (p.state === "learning") return 0.25 + 0.1 * p.step;
  const elapsed = Math.max(0, (now - p.lastSeen) / DAY);
  const r = Math.exp((-elapsed / Math.max(1, p.interval)) * 0.105); // ~90% at due date
  const maturity = Math.min(1, p.interval / KNOWN_INTERVAL);
  return Math.max(0.3, Math.min(1, 0.5 * r + 0.5 * maturity));
}

/** Map a quiz result into a rating. */
export function ratingFromAnswer(correct: boolean, fast: boolean): Rating {
  if (!correct) return 1;
  return fast ? 3 : 2;
}

export const TIME = { MIN, DAY };
