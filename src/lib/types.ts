export type Level = 1 | 2 | 3 | 4 | 5;

export interface Word {
  id: number;
  en: string;
  he: string;
  /** 1 = very common, 5 = rare (estimated from English word frequency). */
  level: Level;
  mnemonic: string;
  /** Ids of words from the same family (shared stem). */
  family: number[];
}

/**
 * Learning state of one word for one user.
 * - new: never studied
 * - assumed: placement test suggests the user probably knows it (verified later with quick checks)
 * - learning: in short-interval learning steps
 * - review: graduated, scheduled with growing intervals
 * - known: user marked as known / mastered (interval >= 21 days)
 */
export type WordState = "new" | "assumed" | "learning" | "review" | "known";

export interface WordProgress {
  wordId: number;
  state: WordState;
  /** Ease factor (SM-2 style). */
  ease: number;
  /** Current interval in days (0 while in learning steps). */
  interval: number;
  /** Due timestamp (ms). */
  due: number;
  reps: number;
  lapses: number;
  /** Learning step index while state === "learning". */
  step: number;
  lastSeen: number;
  /** Number of correct answers in a row. */
  streak: number;
  /** User-written mnemonic (generation effect). */
  customMnemonic?: string;
  starred?: boolean;
}

export type ExamType = "psychometric" | "amirnet" | "other";

export interface Profile {
  id: string;
  username: string;
  displayName: string;
  examType: ExamType;
  /** ISO date (yyyy-mm-dd) or null when the user has no exam date. */
  examDate: string | null;
  /** Minutes per day the user is willing to study. */
  dailyMinutes: number;
  onboarded: boolean;
  placementDone: boolean;
  /** Estimated share of words known per level, from the placement test. */
  levelEstimates: Record<number, number>;
  createdAt: string;
  soundOn: boolean;
}

export interface DayActivity {
  /** yyyy-mm-dd, local date */
  day: string;
  xp: number;
  reviews: number;
  newLearned: number;
  correct: number;
  answers: number;
  goalMet: boolean;
}

/** Rating after answering: again = forgot, hard, good, easy. */
export type Rating = 1 | 2 | 3 | 4;

/** A user's 1-5 star rating of a built-in mnemonic (collected to improve them). */
export interface MnemonicVote {
  wordId: number;
  /** 1 (useless) to 5 (excellent). */
  vote: number;
  /** The mnemonic text that was rated, so votes on since-rewritten mnemonics can be told apart. */
  mnemonic: string;
  updatedAt: number;
}
