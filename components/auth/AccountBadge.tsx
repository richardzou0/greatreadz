"use client";

import Link from "next/link";
import { useAuth } from "../AuthProvider";

/** Who's looking: the reader's email initial when signed in, otherwise Rich's demo plus a way in. */
export function AccountBadge({ variant }: { variant: "sidebar" | "header" }) {
  const { status, user, enabled } = useAuth();
  const signedIn = status === "signed-in" && user?.email;
  const initial = signedIn ? user.email!.charAt(0).toUpperCase() : "R";

  if (variant === "header") {
    // Phone header on Home: initial when signed in, otherwise a Sign up pill
    if (signedIn)
      return (
        <Link
          href="/login"
          aria-label={`Account: ${user.email}`}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-accent-soft text-[16px] font-semibold text-accent"
        >
          {initial}
        </Link>
      );
    if (!enabled || status === "loading") return null;
    return (
      <Link href="/login" className="flex h-10 shrink-0 items-center whitespace-nowrap rounded-full bg-accent px-4 text-[14px] font-semibold text-on-accent">
        Sign up
      </Link>
    );
  }

  // Sidebar footer: who's looking
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-[16px] font-semibold text-accent">
        {initial}
      </span>
      <span className="min-w-0 truncate text-[13px] font-semibold" title={signedIn ? user.email : undefined}>
        {signedIn ? user.email : "Rich"}
      </span>
    </div>
  );
}

/** Under the sidebar badge: Sign up / Sign in for guests, Sign out (and Test results for Rich) when signed in. */
export function AccountActions() {
  const { status, user, isAdmin, enabled, signOut } = useAuth();
  if (!enabled || status === "loading") return null;

  if (status === "signed-in" && user)
    return (
      <div className="mt-2.5 flex gap-4 px-2.5 text-[12px] font-semibold">
        <button onClick={() => signOut()} className="text-muted hover:text-ink">
          Sign out
        </button>
        {isAdmin && (
          <Link href="/admin/results" className="text-accent hover:underline">
            Test results
          </Link>
        )}
      </div>
    );

  return (
    <div className="mt-3 px-2.5">
      <Link
        href="/login"
        className="flex h-10 items-center justify-center rounded-full bg-accent text-[13px] font-semibold text-on-accent transition-transform active:scale-[0.98]"
      >
        Start your own shelf
      </Link>
      <Link href="/login?mode=signin" className="mt-1 flex h-9 items-center justify-center text-[12px] font-semibold text-muted hover:text-ink">
        Already testing? Sign in
      </Link>
    </div>
  );
}
