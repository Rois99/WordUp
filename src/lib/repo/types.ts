import type { DayActivity, Profile, WordProgress } from "../types";

export interface AuthUser {
  id: string;
  /** Username (local mode) or email (Supabase). */
  email: string;
  displayName?: string;
}

/**
 * Storage abstraction. The app talks only to this interface, so switching from
 * the local (offline) implementation to Supabase is a config change.
 */
export interface Repo {
  readonly kind: "local" | "supabase";
  currentUser(): Promise<AuthUser | null>;
  /** There is no self-signup: accounts are created by the admin (see README). */
  signIn(username: string, password: string): Promise<AuthUser>;
  signOut(): Promise<void>;

  loadProfile(userId: string): Promise<Profile | null>;
  saveProfile(profile: Profile): Promise<void>;

  loadProgress(userId: string): Promise<WordProgress[]>;
  saveProgress(userId: string, items: WordProgress[]): Promise<void>;
  resetProgress(userId: string): Promise<void>;

  loadActivity(userId: string): Promise<DayActivity[]>;
  saveActivity(userId: string, day: DayActivity): Promise<void>;
}

export class AuthError extends Error {}
