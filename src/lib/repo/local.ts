import type { DayActivity, MnemonicVote, Profile, WordProgress } from "../types";
import { AuthError, type AuthUser, type Repo } from "./types";
import accounts from "@/config/accounts.json";

const K = {
  session: "wordup:session",
  profile: (id: string) => `wordup:${id}:profile`,
  progress: (id: string) => `wordup:${id}:progress`,
  activity: (id: string) => `wordup:${id}:activity`,
  votes: (id: string) => `wordup:${id}:votes`,
};

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value));
}

async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

interface Account {
  username: string;
  name: string;
  salt: string;
  hash: string;
}

/**
 * Local implementation of the Repo, used until Supabase credentials are
 * configured. Accounts come from src/config/accounts.json (managed with
 * `npm run create-user`); progress lives in the browser's localStorage.
 */
export class LocalRepo implements Repo {
  readonly kind = "local" as const;

  async currentUser(): Promise<AuthUser | null> {
    const u = read<AuthUser | null>(K.session, null);
    // Log out sessions of accounts that were removed.
    if (u && !(accounts as Account[]).some((a) => `local-${a.username}` === u.id)) {
      localStorage.removeItem(K.session);
      return null;
    }
    return u;
  }

  async signIn(username: string, password: string): Promise<AuthUser> {
    const key = username.trim().toLowerCase();
    const acc = (accounts as Account[]).find((a) => a.username === key);
    if (!acc || (await sha256(acc.salt + password)) !== acc.hash) throw new AuthError("שם משתמש או סיסמה שגויים");
    const au: AuthUser = { id: `local-${acc.username}`, username: acc.username, displayName: acc.name };
    write(K.session, au);
    return au;
  }

  async signOut() {
    localStorage.removeItem(K.session);
  }

  async loadProfile(userId: string) {
    const p = read<(Profile & { email?: string }) | null>(K.profile(userId), null);
    if (!p) return null;
    // Profiles saved before the switch to usernames had an `email` field instead.
    const { email, ...rest } = p;
    return { ...rest, username: p.username || email || userId.replace(/^local-/, "") };
  }
  async saveProfile(profile: Profile) {
    write(K.profile(profile.id), profile);
  }

  async loadProgress(userId: string) {
    return Object.values(read<Record<number, WordProgress>>(K.progress(userId), {}));
  }
  async saveProgress(userId: string, items: WordProgress[]) {
    const all = read<Record<number, WordProgress>>(K.progress(userId), {});
    for (const p of items) all[p.wordId] = p;
    write(K.progress(userId), all);
  }
  async resetProgress(userId: string) {
    localStorage.removeItem(K.progress(userId));
    localStorage.removeItem(K.activity(userId));
  }

  async loadActivity(userId: string) {
    return read<DayActivity[]>(K.activity(userId), []);
  }
  async saveActivity(userId: string, day: DayActivity) {
    const all = read<DayActivity[]>(K.activity(userId), []).filter((d) => d.day !== day.day);
    all.push(day);
    all.sort((a, b) => a.day.localeCompare(b.day));
    write(K.activity(userId), all);
  }

  // Votes stay in this browser until Supabase is connected.
  async loadVotes(userId: string) {
    return Object.values(read<Record<number, MnemonicVote>>(K.votes(userId), {}));
  }
  async saveVote(userId: string, vote: MnemonicVote) {
    const all = read<Record<number, MnemonicVote>>(K.votes(userId), {});
    all[vote.wordId] = vote;
    write(K.votes(userId), all);
  }
  async deleteVote(userId: string, wordId: number) {
    const all = read<Record<number, MnemonicVote>>(K.votes(userId), {});
    delete all[wordId];
    write(K.votes(userId), all);
  }
}
