"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "@/lib/session";
import { useUser } from "@/lib/useUser";

/** Gate for signed-in pages: redirects to /login when signed out, otherwise renders the header and page. */
export function AppShell({ children }: { children: ReactNode }) {
  const user = useUser();
  const router = useRouter();

  useEffect(() => {
    if (user === null) router.replace("/login/");
  }, [user, router]);

  if (!user) return null;

  return (
    <>
      <header className="border-b border-zinc-200 bg-white print:hidden">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-3">
          <span className="text-lg font-bold text-navy">
            Pre<span className="text-accent">legal</span>
          </span>
          <div className="flex items-center gap-4 text-sm">
            <span className="text-muted">{user.email}</span>
            <button type="button" onClick={signOut} className="font-semibold text-primary hover:underline">
              Sign out
            </button>
          </div>
        </div>
      </header>
      {children}
    </>
  );
}
