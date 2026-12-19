/**
 * Client-side session for the fake login: the signed-in user lives in localStorage.
 * There is no real authentication yet; this only brings the user into the platform.
 */

import { apiPost } from "./api";

export type User = { id: string; email: string };

const STORAGE_KEY = "prelegal_user";
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((listener) => listener());
}

/** Subscribes to session changes (for useSyncExternalStore). */
export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The raw stored session, or null when signed out. A string keeps the snapshot stable. */
export function getSessionSnapshot(): string | null {
  return localStorage.getItem(STORAGE_KEY);
}

export function parseUser(snapshot: string | null): User | null {
  return snapshot ? JSON.parse(snapshot) : null;
}

/** Signs in through the backend stub and stores the returned user. */
export async function signIn(email: string, password: string): Promise<User> {
  const user = await apiPost<User>("/api/auth/signin", { email, password });
  localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
  notify();
  return user;
}

export function signOut() {
  localStorage.removeItem(STORAGE_KEY);
  notify();
}
