import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getSessionSnapshot, parseUser, signIn, signOut, subscribe } from "./session";

const user = { id: "u-1", email: "ada@example.com" };

function memoryStorage(): Storage {
  const items = new Map<string, string>();
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => void items.set(key, value),
    removeItem: (key) => void items.delete(key),
    clear: () => items.clear(),
    key: (i) => [...items.keys()][i] ?? null,
    get length() {
      return items.size;
    },
  };
}

function mockFetch(status: number, body: unknown) {
  const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

beforeEach(() => vi.stubGlobal("localStorage", memoryStorage()));
afterEach(() => vi.unstubAllGlobals());

describe("session", () => {
  it("starts signed out", () => {
    expect(parseUser(getSessionSnapshot())).toBeNull();
  });

  it("signIn posts credentials to the backend and stores the returned user", async () => {
    const fetchMock = mockFetch(200, user);

    await expect(signIn("ada@example.com", "pw")).resolves.toEqual(user);

    const [path, init] = fetchMock.mock.calls[0];
    expect(path).toBe("/api/auth/signin");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toEqual({ email: "ada@example.com", password: "pw" });
    expect(parseUser(getSessionSnapshot())).toEqual(user);
  });

  it("signIn rejects and stays signed out when the backend fails", async () => {
    mockFetch(500, { detail: "boom" });

    await expect(signIn("ada@example.com", "pw")).rejects.toThrow("Request failed (500)");
    expect(getSessionSnapshot()).toBeNull();
  });

  it("signOut clears the stored user", async () => {
    mockFetch(200, user);
    await signIn("ada@example.com", "pw");

    signOut();

    expect(getSessionSnapshot()).toBeNull();
  });

  it("notifies subscribers on sign in and sign out until unsubscribed", async () => {
    mockFetch(200, user);
    const listener = vi.fn();
    const unsubscribe = subscribe(listener);

    await signIn("ada@example.com", "pw");
    signOut();
    unsubscribe();
    signOut();

    expect(listener).toHaveBeenCalledTimes(2);
  });
});
