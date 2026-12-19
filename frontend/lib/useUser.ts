"use client";

import { useMemo, useSyncExternalStore } from "react";
import { getSessionSnapshot, parseUser, subscribe, type User } from "./session";

/**
 * The signed-in user, null when signed out, or undefined while prerendering/hydrating
 * (localStorage is not readable until the page runs in the browser).
 */
export function useUser(): User | null | undefined {
  const snapshot = useSyncExternalStore(subscribe, getSessionSnapshot, () => undefined);
  return useMemo(() => (snapshot === undefined ? undefined : parseUser(snapshot)), [snapshot]);
}
