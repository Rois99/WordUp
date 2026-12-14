import type { DayActivity, MnemonicVote, Profile, WordProgress } from "../types";

export interface AuthUser {
  id: string;
  username: string;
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

  loadVotes(userId: string): Promise<MnemonicVote[]>;
  saveVote(userId: string, vote: MnemonicVote): Promise<void>;
  deleteVote(userId: string, wordId: number): Promise<void>;
}

export class AuthError extends Error {}
