/**
 * Personal study plan: turns "exam date + what I already know" into a daily
 * target that is realistic enough to keep a streak going.
 */
import type { DayActivity, Profile, WordProgress } from "./types";
import { TOTAL_WORDS } from "./words";
import { addDays, daysBetween, todayKey } from "./dates";

export interface StudyPlan {
  /** Days until the exam (null when no exam date). */
  daysLeft: number | null;
  /** Words still to learn (new + assumed that were not verified). */
  remaining: number;
  /** New words to introduce per day. */
  newPerDay: number;
  /** Expected reviews per day (rough). */
  reviewsPerDay: number;
  /** Day on which all words will have been introduced at this pace. */
  finishDay: string;
  /** Last days before the exam are reserved for review only. */
  reviewOnlyFrom: string | null;
  /** Whether the pace fits the user's daily minutes. */
  onTrack: boolean;
  /** Estimated minutes per day for this plan. */
  minutesPerDay: number;
  /** Phase label for the UI. */
  phase: "learn" | "review" | "exam-soon" | "no-date" | "done";
}

const SECONDS_PER_NEW = 45; // intro + first steps
const SECONDS_PER_REVIEW = 8;

export function counts(progress: Map<number, WordProgress>) {
  let fresh = 0, assumed = 0, learning = 0, review = 0, known = 0;
  for (let id = 1; id <= TOTAL_WORDS; id++) {
    const p = progress.get(id);
    const s = p?.state ?? "new";
    if (s === "new") fresh++;
    else if (s === "assumed") assumed++;
    else if (s === "learning") learning++;
    else if (s === "review") review++;
    else known++;
  }
  return { fresh, assumed, learning, review, known, total: TOTAL_WORDS };
}

export function buildPlan(profile: Profile, progress: Map<number, WordProgress>, today = todayKey()): StudyPlan {
  const c = counts(progress);
  // Assumed words still need a quick verification, which is cheap: count them as 1/4 of a new word.
  const remaining = c.fresh + Math.ceil(c.assumed / 4);
  const minutesBudget = Math.max(5, profile.dailyMinutes);

  if (remaining === 0) {
    return {
      daysLeft: profile.examDate ? daysBetween(today, profile.examDate) : null,
      remaining: 0, newPerDay: 0, reviewsPerDay: estimateReviews(0, c),
      finishDay: today, reviewOnlyFrom: null, onTrack: true,
      minutesPerDay: Math.round((estimateReviews(0, c) * SECONDS_PER_REVIEW) / 60), phase: "done",
    };
  }

  if (!profile.examDate) {
    // No exam date: pace from the time budget.
    const newPerDay = clamp(Math.floor((minutesBudget * 60 * 0.55) / SECONDS_PER_NEW), 5, 60);
    const reviewsPerDay = estimateReviews(newPerDay, c);
    return {
      daysLeft: null, remaining, newPerDay, reviewsPerDay,
      finishDay: addDays(today, Math.ceil(remaining / newPerDay)), reviewOnlyFrom: null, onTrack: true,
      minutesPerDay: minutes(newPerDay, reviewsPerDay), phase: "no-date",
    };
  }

  const daysLeft = daysBetween(today, profile.examDate);
  if (daysLeft <= 0) {
    return {
      daysLeft, remaining, newPerDay: 0, reviewsPerDay: estimateReviews(0, c), finishDay: today,
      reviewOnlyFrom: today, onTrack: true, minutesPerDay: minutes(0, estimateReviews(0, c)), phase: "exam-soon",
    };
  }
  // Reserve ~10% of the time (2..10 days) for review only before the exam.
  const reserve = daysLeft <= 4 ? 0 : clamp(Math.round(daysLeft * 0.1), 2, 10);
  const learnDays = Math.max(1, daysLeft - reserve);
  const newPerDay = clamp(Math.ceil(remaining / learnDays), 3, 120);
  const reviewsPerDay = estimateReviews(newPerDay, c);
  const mins = minutes(newPerDay, reviewsPerDay);
  return {
    daysLeft, remaining, newPerDay, reviewsPerDay,
    finishDay: addDays(today, Math.ceil(remaining / newPerDay)),
    reviewOnlyFrom: reserve ? addDays(profile.examDate, -reserve) : null,
    onTrack: mins <= minutesBudget * 1.15,
    minutesPerDay: mins,
    phase: reserve && daysBetween(today, addDays(profile.examDate, -reserve)) <= 0 ? "review" : daysLeft <= 7 ? "exam-soon" : "learn",
  };
}

function estimateReviews(newPerDay: number, c: ReturnType<typeof counts>) {
  // In steady state each new word costs ~4-5 reviews over the following weeks,
  // plus a trickle from the already-learned pool.
  return Math.round(newPerDay * 4.5 + (c.review + c.learning) * 0.12 + c.known * 0.02);
}

function minutes(newPerDay: number, reviews: number) {
  return Math.max(1, Math.round((newPerDay * SECONDS_PER_NEW + reviews * SECONDS_PER_REVIEW) / 60));
}

function clamp(n: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, n));
}

/** Current streak in days (today counts if the goal was met; yesterday keeps it alive). */
export function currentStreak(activity: DayActivity[], today = todayKey()): number {
  const met = new Set(activity.filter((a) => a.goalMet).map((a) => a.day));
  let day = met.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (met.has(day)) {
    n++;
    day = addDays(day, -1);
  }
  return n;
}

export function bestStreak(activity: DayActivity[]): number {
  const days = activity.filter((a) => a.goalMet).map((a) => a.day).sort();
  let best = 0, cur = 0, prev: string | null = null;
  for (const d of days) {
    cur = prev && daysBetween(prev, d) === 1 ? cur + 1 : 1;
    best = Math.max(best, cur);
    prev = d;
  }
  return best;
}
