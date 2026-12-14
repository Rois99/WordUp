"use client";

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { DayActivity, MnemonicVote, Profile, Rating, WordProgress } from "./types";
import { getRepo, type AuthUser } from "./repo";
import { buildPlan, currentStreak, type StudyPlan } from "./plan";
import { markKnown, newProgress, schedule } from "./srs";
import { todayKey } from "./dates";

interface AppState {
  ready: boolean;
  user: AuthUser | null;
  profile: Profile | null;
  progress: Map<number, WordProgress>;
  activity: DayActivity[];
  votes: Map<number, MnemonicVote>;
}

interface AppApi extends AppState {
  repoKind: "local" | "supabase";
  plan: StudyPlan | null;
  today: DayActivity;
  streak: number;
  goalXp: number;
  signIn(username: string, password: string): Promise<void>;
  signOut(): Promise<void>;
  updateProfile(patch: Partial<Profile>): Promise<void>;
  /** Grade a word (updates SRS + daily activity). */
  grade(wordId: number, rating: Rating, opts?: { firstTime?: boolean }): void;
  /** Mark word as already known. */
  markAsKnown(wordId: number): void;
  /** Set many progress items at once (placement). */
  setProgressBulk(items: WordProgress[]): Promise<void>;
  updateWord(wordId: number, patch: Partial<WordProgress>): void;
  addXp(xp: number): void;
  resetProgress(): Promise<void>;
  /** 1-5 star rating of a built-in mnemonic; null removes the rating. */
  voteMnemonic(wordId: number, mnemonic: string, vote: number | null): Promise<void>;
}

const Ctx = createContext<AppApi | null>(null);

function emptyDay(day = todayKey()): DayActivity {
  return { day, xp: 0, reviews: 0, newLearned: 0, correct: 0, answers: 0, goalMet: false };
}

export function goalXpFor(plan: StudyPlan | null, dailyMinutes: number): number {
  const mins = plan ? Math.min(plan.minutesPerDay, dailyMinutes * 1.2) : dailyMinutes;
  return Math.round(Math.max(100, Math.min(1500, mins * 25)) / 10) * 10;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const repo = useMemo(() => getRepo(), []);
  const [state, setState] = useState<AppState>({ ready: false, user: null, profile: null, progress: new Map(), activity: [], votes: new Map() });
  const dirty = useRef<Set<number>>(new Set());
  // Mirror of `state` for event handlers; setters below update it synchronously too.
  const stateRef = useRef(state);
  useLayoutEffect(() => {
    stateRef.current = state;
  }, [state]);

  const loadUser = useCallback(
    async (user: AuthUser | null) => {
      if (!user) {
        setState({ ready: true, user: null, profile: null, progress: new Map(), activity: [], votes: new Map() });
        return;
      }
      const [profile, prog, activity, votes] = await Promise.all([
        repo.loadProfile(user.id),
        repo.loadProgress(user.id),
        repo.loadActivity(user.id),
        repo.loadVotes(user.id).catch(() => [] as MnemonicVote[]),
      ]);
      const next = {
        ready: true,
        user,
        profile,
        progress: new Map(prog.map((p) => [p.wordId, p])),
        activity,
        votes: new Map(votes.map((v) => [v.wordId, v])),
      };
      stateRef.current = next;
      setState(next);
    },
    [repo],
  );

  useEffect(() => {
    // Never leave the app on the loading spinner: give up after 12s and show the login screen.
    let done = false;
    const giveUp = setTimeout(() => {
      if (!done) setState((s) => (s.ready ? s : { ...s, ready: true }));
    }, 12000);
    repo
      .currentUser()
      .then(loadUser)
      .catch(() => setState((s) => ({ ...s, ready: true })))
      .finally(() => {
        done = true;
        clearTimeout(giveUp);
      });
  }, [repo, loadUser]);

  // Persist changed words (debounced) and on tab hide.
  const flush = useCallback(async () => {
    const s = stateRef.current;
    if (!s.user || dirty.current.size === 0) return;
    const ids = [...dirty.current];
    dirty.current.clear();
    const items = ids.map((id) => s.progress.get(id)).filter(Boolean) as WordProgress[];
    try {
      await repo.saveProgress(s.user.id, items);
    } catch {
      ids.forEach((id) => dirty.current.add(id));
    }
  }, [repo]);

  useEffect(() => {
    const t = setInterval(flush, 2000);
    const onHide = () => document.visibilityState === "hidden" && flush();
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("beforeunload", flush);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("beforeunload", flush);
    };
  }, [flush]);

  const plan = useMemo(
    () => (state.profile ? buildPlan(state.profile, state.progress) : null),
    [state.profile, state.progress],
  );
  const goalXp = goalXpFor(plan, state.profile?.dailyMinutes ?? 20);
  const tKey = todayKey();
  const today = state.activity.find((a) => a.day === tKey) ?? emptyDay(tKey);
  const streak = currentStreak(state.activity);

  const bumpDay = useCallback(
    (fn: (d: DayActivity) => DayActivity) => {
      const s = stateRef.current;
      if (!s.user) return;
      const key = todayKey();
      const cur = s.activity.find((a) => a.day === key) ?? emptyDay(key);
      const next = fn({ ...cur });
      const goal = goalXpFor(s.profile ? buildPlan(s.profile, s.progress) : null, s.profile?.dailyMinutes ?? 20);
      next.goalMet = next.goalMet || next.xp >= goal;
      const activity = [...s.activity.filter((a) => a.day !== key), next].sort((a, b) => a.day.localeCompare(b.day));
      stateRef.current = { ...stateRef.current, activity };
      setState((st) => ({ ...st, activity }));
      repo.saveActivity(s.user.id, next).catch(() => {});
    },
    [repo],
  );

  const setWord = useCallback((p: WordProgress) => {
    const progress = new Map(stateRef.current.progress);
    progress.set(p.wordId, p);
    stateRef.current = { ...stateRef.current, progress };
    dirty.current.add(p.wordId);
    setState((st) => ({ ...st, progress }));
  }, []);

  const api: AppApi = {
    ...state,
    repoKind: repo.kind,
    plan,
    today,
    streak,
    goalXp,
    async signIn(username, password) {
      const user = await repo.signIn(username, password);
      if (!(await repo.loadProfile(user.id))) {
        // First login of this account (on this device, in local mode)
        await repo.saveProfile({
          id: user.id,
          username: user.username,
          displayName: user.displayName || user.username,
          examType: "psychometric",
          examDate: null,
          dailyMinutes: 20,
          onboarded: false,
          placementDone: false,
          levelEstimates: {},
          createdAt: new Date().toISOString(),
          soundOn: true,
        });
      }
      await loadUser(user);
    },
    async signOut() {
      await flush();
      await repo.signOut();
      await loadUser(null);
    },
    async updateProfile(patch) {
      const s = stateRef.current;
      if (!s.profile) return;
      const profile = { ...s.profile, ...patch };
      stateRef.current = { ...s, profile };
      setState((st) => ({ ...st, profile }));
      await repo.saveProfile(profile);
    },
    grade(wordId, rating, opts) {
      const s = stateRef.current;
      const cur = s.progress.get(wordId) ?? newProgress(wordId);
      const wasNew = cur.state === "new";
      setWord(schedule(cur, rating));
      bumpDay((d) => ({
        ...d,
        xp: d.xp + (rating >= 3 ? 10 : rating === 2 ? 7 : 3),
        answers: d.answers + 1,
        correct: d.correct + (rating >= 2 ? 1 : 0),
        reviews: d.reviews + (wasNew ? 0 : 1),
        newLearned: d.newLearned + (wasNew || opts?.firstTime ? 1 : 0),
      }));
    },
    markAsKnown(wordId) {
      const s = stateRef.current;
      const cur = s.progress.get(wordId) ?? newProgress(wordId);
      setWord(markKnown(cur));
      bumpDay((d) => ({ ...d, xp: d.xp + 5 }));
    },
    async setProgressBulk(items) {
      const s = stateRef.current;
      if (!s.user) return;
      const progress = new Map(s.progress);
      for (const p of items) progress.set(p.wordId, p);
      stateRef.current = { ...s, progress };
      setState((st) => ({ ...st, progress }));
      await repo.saveProgress(s.user.id, items);
    },
    updateWord(wordId, patch) {
      const cur = stateRef.current.progress.get(wordId) ?? newProgress(wordId);
      setWord({ ...cur, ...patch });
    },
    addXp(xp) {
      bumpDay((d) => ({ ...d, xp: d.xp + xp }));
    },
    async resetProgress() {
      const s = stateRef.current;
      if (!s.user) return;
      await repo.resetProgress(s.user.id);
      dirty.current.clear();
      setState((st) => ({ ...st, progress: new Map(), activity: [] }));
    },
    async voteMnemonic(wordId, mnemonic, vote) {
      const s = stateRef.current;
      if (!s.user) return;
      const votes = new Map(s.votes);
      let saved: MnemonicVote | null = null;
      if (vote === null) votes.delete(wordId);
      else {
        saved = { wordId, vote: Math.max(1, Math.min(5, Math.round(vote))), mnemonic, updatedAt: Date.now() };
        votes.set(wordId, saved);
      }
      stateRef.current = { ...s, votes };
      setState((st) => ({ ...st, votes }));
      if (saved) await repo.saveVote(s.user.id, saved);
      else await repo.deleteVote(s.user.id, wordId);
    },
  };

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useApp(): AppApi {
  const c = useContext(Ctx);
  if (!c) throw new Error("useApp outside AppProvider");
  return c;
}
