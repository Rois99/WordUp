/**
 * Local (browser) implementation of the Repo, used until Supabase credentials
 * are configured. Data lives in localStorage, so it also works offline.
 */
import type { DayActivity, Profile, WordProgress } from "../types";
import { AuthError, type AuthUser, type Repo } from "./types";

interface StoredUser {
  id: string;
  email: string;
  salt: string;
  hash: string;
}

const K = {
  users: "wordup:users",
  session: "wordup:session",
  profile: (id: string) => `wordup:${id}:profile`,
  progress: (id: string) => `wordup:${id}:progress`,
  activity: (id: string) => `wordup:${id}:activity`,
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

function uuid() {
  return crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

/** Built-in test accounts for local mode (username -> password). */
const DEMO_ACCOUNTS: Record<string, string> = { shmulik: "1" };

export class LocalRepo implements Repo {
  readonly kind = "local" as const;

  async currentUser(): Promise<AuthUser | null> {
    return read<AuthUser | null>(K.session, null);
  }

  async signUp(email: string, password: string): Promise<AuthUser> {
    const users = read<Record<string, StoredUser>>(K.users, {});
    const key = email.trim().toLowerCase();
    if (users[key]) throw new AuthError("כבר קיים חשבון עם האימייל הזה");
    const salt = uuid();
    const user: StoredUser = { id: uuid(), email: key, salt, hash: await sha256(salt + password) };
    users[key] = user;
    write(K.users, users);
    const au = { id: user.id, email: key };
    write(K.session, au);
    return au;
  }

  async signIn(email: string, password: string): Promise<AuthUser> {
    const users = read<Record<string, StoredUser>>(K.users, {});
    const key = email.trim().toLowerCase();
    if (!users[key] && DEMO_ACCOUNTS[key] !== undefined && DEMO_ACCOUNTS[key] === password) {
      const au = await this.signUp(key, password);
      return au;
    }
    const u = users[key];
    if (!u || (await sha256(u.salt + password)) !== u.hash) throw new AuthError("אימייל או סיסמה שגויים");
    const au = { id: u.id, email: u.email };
    write(K.session, au);
    return au;
  }

  async signOut() {
    localStorage.removeItem(K.session);
  }

  async loadProfile(userId: string) {
    return read<Profile | null>(K.profile(userId), null);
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
}
