/**
 * Supabase implementation of the Repo. Enabled automatically when
 * NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are set.
 * Schema: supabase/migrations/0001_init.sql
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { DayActivity, MnemonicVote, Profile, WordProgress } from "../types";
import { AuthError, type AuthUser, type Repo } from "./types";
import { WORD_BY_ID } from "../words";

type ProgressRow = {
  user_id: string;
  word_id: number;
  state: WordProgress["state"];
  ease: number;
  interval_days: number;
  due_at: string;
  reps: number;
  lapses: number;
  step: number;
  last_seen_at: string | null;
  streak: number;
  custom_mnemonic: string | null;
  starred: boolean;
};

const toRow = (userId: string, p: WordProgress): ProgressRow => ({
  user_id: userId,
  word_id: p.wordId,
  state: p.state,
  ease: p.ease,
  interval_days: p.interval,
  due_at: new Date(p.due || 0).toISOString(),
  reps: p.reps,
  lapses: p.lapses,
  step: p.step,
  last_seen_at: p.lastSeen ? new Date(p.lastSeen).toISOString() : null,
  streak: p.streak,
  custom_mnemonic: p.customMnemonic ?? null,
  starred: !!p.starred,
});

const fromRow = (r: ProgressRow): WordProgress => ({
  wordId: r.word_id,
  state: r.state,
  ease: r.ease,
  interval: r.interval_days,
  due: new Date(r.due_at).getTime(),
  reps: r.reps,
  lapses: r.lapses,
  step: r.step,
  lastSeen: r.last_seen_at ? new Date(r.last_seen_at).getTime() : 0,
  streak: r.streak,
  customMnemonic: r.custom_mnemonic ?? undefined,
  starred: r.starred,
});

export const LOGIN_EMAIL_DOMAIN = process.env.NEXT_PUBLIC_LOGIN_EMAIL_DOMAIN || "wordup.local";

export class SupabaseRepo implements Repo {
  readonly kind = "supabase" as const;
  private db: SupabaseClient;

  constructor(url: string, anonKey: string) {
    this.db = createClient(url, anonKey, {
      auth: { persistSession: true, autoRefreshToken: true },
      // Never hang forever on a stuck request: fail after 15s so the UI can show an error.
      global: { fetch: fetchWithTimeout },
    });
  }

  async currentUser(): Promise<AuthUser | null> {
    const { data } = await this.db.auth.getSession();
    const u = data.session?.user;
    return u ? { id: u.id, username: usernameOf(u) } : null;
  }

  async signIn(username: string, password: string): Promise<AuthUser> {
    // Supabase Auth needs an internal identifier; scripts/create-user.mjs creates
    // <username>@<LOGIN_EMAIL_DOMAIN>. It is never a real address and nothing is ever sent to it.
    const key = username.trim().toLowerCase();
    const { data, error } = await this.db.auth.signInWithPassword({ email: `${key}@${LOGIN_EMAIL_DOMAIN}`, password });
    if (error || !data.user) throw new AuthError(translate(error?.message));
    const meta = data.user.user_metadata as { display_name?: string } | undefined;
    return { id: data.user.id, username: usernameOf(data.user), displayName: meta?.display_name || key };
  }

  async signOut() {
    await this.db.auth.signOut();
  }

  async loadProfile(userId: string): Promise<Profile | null> {
    const { data, error } = await this.db.from("profiles").select("*").eq("id", userId).maybeSingle();
    if (error) throw error;
    if (!data || !data.onboarded) return data ? mapProfile(data) : null;
    return mapProfile(data);
  }

  async saveProfile(p: Profile) {
    const { error } = await this.db.from("profiles").upsert({
      id: p.id,
      username: p.username,
      display_name: p.displayName,
      exam_type: p.examType,
      exam_date: p.examDate,
      daily_minutes: p.dailyMinutes,
      onboarded: p.onboarded,
      placement_done: p.placementDone,
      level_estimates: p.levelEstimates,
      sound_on: p.soundOn,
    });
    if (error) throw error;
  }

  async loadProgress(userId: string) {
    const rows: ProgressRow[] = [];
    // page through (max 1000 rows per request)
    for (let from = 0; ; from += 1000) {
      const { data, error } = await this.db.from("word_progress").select("*").eq("user_id", userId).range(from, from + 999);
      if (error) throw error;
      rows.push(...(data as ProgressRow[]));
      if (!data || data.length < 1000) break;
    }
    return rows.map(fromRow);
  }

  async saveProgress(userId: string, items: WordProgress[]) {
    for (let i = 0; i < items.length; i += 500) {
      const { error } = await this.db.from("word_progress").upsert(items.slice(i, i + 500).map((p) => toRow(userId, p)));
      if (error) throw error;
    }
  }

  async resetProgress(userId: string) {
    await this.db.from("word_progress").delete().eq("user_id", userId);
    await this.db.from("daily_activity").delete().eq("user_id", userId);
  }

  async loadActivity(userId: string): Promise<DayActivity[]> {
    const { data, error } = await this.db.from("daily_activity").select("*").eq("user_id", userId).order("day");
    if (error) throw error;
    return (data ?? []).map((r) => ({
      day: r.day,
      xp: r.xp,
      reviews: r.reviews,
      newLearned: r.new_learned,
      correct: r.correct,
      answers: r.answers,
      goalMet: r.goal_met,
    }));
  }

  async saveActivity(userId: string, d: DayActivity) {
    const { error } = await this.db.from("daily_activity").upsert({
      user_id: userId,
      day: d.day,
      xp: d.xp,
      reviews: d.reviews,
      new_learned: d.newLearned,
      correct: d.correct,
      answers: d.answers,
      goal_met: d.goalMet,
    });
    if (error) throw error;
  }

  async loadVotes(userId: string): Promise<MnemonicVote[]> {
    const { data, error } = await this.db.from("mnemonic_votes").select("*").eq("user_id", userId);
    if (error) throw error;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (data ?? []).map((r: any) => ({
      wordId: r.word_id,
      vote: r.vote,
      mnemonic: r.mnemonic ?? "",
      updatedAt: new Date(r.updated_at).getTime(),
    }));
  }

  async saveVote(userId: string, v: MnemonicVote) {
    const { error } = await this.db.from("mnemonic_votes").upsert({
      user_id: userId,
      word_id: v.wordId,
      word: WORD_BY_ID.get(v.wordId)?.en ?? "",
      vote: v.vote,
      mnemonic: v.mnemonic,
    });
    if (error) throw error;
  }

  async deleteVote(userId: string, wordId: number) {
    const { error } = await this.db.from("mnemonic_votes").delete().eq("user_id", userId).eq("word_id", wordId);
    if (error) throw error;
  }
}

const REQUEST_TIMEOUT_MS = 15000;
function fetchWithTimeout(input: RequestInfo | URL, init?: RequestInit) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), REQUEST_TIMEOUT_MS);
  const outer = init?.signal;
  if (outer) {
    if (outer.aborted) ctrl.abort();
    else outer.addEventListener("abort", () => ctrl.abort(), { once: true });
  }
  return fetch(input, { ...init, signal: ctrl.signal }).finally(() => clearTimeout(timer));
}

function usernameOf(u: { email?: string; user_metadata?: { username?: string } }): string {
  return u.user_metadata?.username || (u.email ?? "").split("@")[0];
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapProfile(r: any): Profile {
  return {
    id: r.id,
    username: r.username ?? "",
    displayName: r.display_name ?? "",
    examType: r.exam_type ?? "psychometric",
    examDate: r.exam_date,
    dailyMinutes: r.daily_minutes ?? 20,
    onboarded: !!r.onboarded,
    placementDone: !!r.placement_done,
    levelEstimates: r.level_estimates ?? {},
    createdAt: r.created_at,
    soundOn: r.sound_on ?? true,
  };
}

function translate(msg?: string): string {
  if (!msg) return "משהו השתבש, נסו שוב";
  if (/invalid login/i.test(msg)) return "שם משתמש או סיסמה שגויים";
  if (/abort|timeout|timed out|failed to fetch|network/i.test(msg)) return "אין חיבור לשרת. בדקו את החיבור לאינטרנט ונסו שוב";
  return msg;
}
