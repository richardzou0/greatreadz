"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "../AuthProvider";

type Mode = "signup" | "signin";

// Sign up / sign in with email and password. Phone first: one column, big fields, big buttons.
export function AuthForm() {
  const params = useSearchParams();
  const router = useRouter();
  const { status, user, enabled, signIn, signUp, signOut } = useAuth();
  const [mode, setMode] = useState<Mode>(params.get("mode") === "signin" ? "signin" : "signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const submitted = useRef(false);

  // Already signed in when arriving: skip the form
  useEffect(() => {
    if (status === "signed-in" && !submitted.current) router.replace("/home");
  }, [status, router]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (mode === "signup" && password.length < 8) {
      setError("Use a password with at least 8 characters.");
      return;
    }
    setBusy(true);
    submitted.current = true;
    const result = mode === "signup" ? await signUp(email, password) : await signIn(email, password);
    setBusy(false);
    if (result.error) return setError(result.error);
    if ("needsConfirmation" in result && result.needsConfirmation) {
      return setNotice("Your account was created, but it needs confirming before you can sign in. Ask Rich to confirm it.");
    }
    router.push(mode === "signup" ? "/my-books" : "/home");
  };

  if (status === "signed-in" && user) {
    return (
      <Shell>
        <h1 className="font-serif text-[30px] font-medium leading-tight">You&apos;re signed in</h1>
        <p className="mt-2 break-all text-[15px] text-muted">{user.email}</p>
        <Link
          href="/my-books"
          className="mt-8 flex h-[52px] items-center justify-center rounded-full bg-accent text-[16px] font-semibold text-on-accent"
        >
          Go to my shelf
        </Link>
        <button onClick={() => signOut()} className="mt-3 h-[52px] w-full rounded-full border border-line text-[16px] font-semibold">
          Sign out
        </button>
      </Shell>
    );
  }

  return (
    <Shell>
      <h1 className="font-serif text-[30px] font-medium leading-tight lg:text-[34px]">
        {mode === "signup" ? "Start your own shelf" : "Welcome back"}
      </h1>
      <p className="mt-2 text-[15px] leading-snug text-muted">
        {mode === "signup"
          ? "Track what you're reading, rate books in half stars and get picks matched to your taste."
          : "Sign in to pick up where you left off."}
      </p>

      <div role="tablist" aria-label="Sign up or sign in" className="relative mt-7 grid grid-cols-2 rounded-full border border-line bg-surface p-1">
        <span
          aria-hidden
          className="absolute bottom-1 left-1 top-1 rounded-full bg-accent transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{ width: "calc((100% - 8px) / 2)", transform: `translateX(${mode === "signup" ? 0 : 100}%)` }}
        />
        {(["signup", "signin"] as const).map((m) => (
          <button
            key={m}
            role="tab"
            aria-selected={mode === m}
            onClick={() => {
              setMode(m);
              setError(null);
              setNotice(null);
            }}
            className={`relative z-10 h-11 rounded-full text-[15px] font-semibold transition-colors ${
              mode === m ? "text-on-accent" : "text-muted hover:text-ink"
            }`}
          >
            {m === "signup" ? "Create account" : "Sign in"}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
        <label className="block">
          <span className="text-[13px] font-semibold">Email</span>
          <input
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1.5 h-[52px] w-full rounded-2xl border border-line bg-surface px-4 text-[16px] placeholder:text-muted focus:border-accent focus:outline-none"
            placeholder="you@example.com"
          />
        </label>
        <label className="block">
          <span className="flex items-baseline justify-between">
            <span className="text-[13px] font-semibold">Password</span>
            {mode === "signup" && <span className="text-[12px] text-muted">At least 8 characters</span>}
          </span>
          <span className="relative mt-1.5 block">
            <input
              type={showPassword ? "text" : "password"}
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              required
              minLength={mode === "signup" ? 8 : undefined}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-[52px] w-full rounded-2xl border border-line bg-surface pl-4 pr-20 text-[16px] focus:border-accent focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              className="absolute right-1.5 top-1/2 h-10 -translate-y-1/2 rounded-xl px-3 text-[13px] font-semibold text-accent"
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </span>
        </label>

        {error && (
          <p role="alert" className="rounded-xl bg-accent-soft px-3.5 py-2.5 text-[14px] font-medium text-ink">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="rounded-xl bg-accent-soft px-3.5 py-2.5 text-[14px] text-accent">
            {notice}
          </p>
        )}

        <button
          type="submit"
          disabled={busy || !enabled || !email || !password}
          className="h-[52px] w-full rounded-full bg-accent text-[16px] font-semibold text-on-accent transition-all active:scale-[0.98] disabled:opacity-50"
        >
          {busy ? "One moment…" : mode === "signup" ? "Create account" : "Sign in"}
        </button>
        {!enabled && <p className="text-center text-[13px] text-muted">Accounts aren&apos;t switched on for this site yet.</p>}
      </form>

      {mode === "signin" && (
        <p className="mt-4 text-center text-[13px] text-muted">Forgot your password? Message Rich and he&apos;ll reset it.</p>
      )}

      <p className="mt-8 border-t border-line pt-5 text-[12px] leading-relaxed text-muted">
        This is a small private test of an unsolicited Goodreads redesign concept. It&apos;s not monetized and not
        affiliated with Goodreads or Amazon. Your account stores only your email, your shelves and a few usage events
        (like adding a book or opening a suggestion) so Rich can see how the app gets used. Nothing is shared or sold.
      </p>
      <Link href="/demo" className="mt-5 flex h-11 items-center justify-center text-[14px] font-semibold text-accent">
        Just browsing? See Rich&apos;s demo shelves
      </Link>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  // -mb cancels the space the layout keeps for the phone tab bar, which this page hides
  return (
    <main className="mx-auto -mb-[84px] flex min-h-dvh w-full max-w-[440px] flex-col justify-center px-5 pb-10 pt-14 lg:mb-0 lg:pt-10">
      <p className="mb-8 font-serif text-[24px] font-semibold tracking-tight">Greatreadz</p>
      {children}
    </main>
  );
}
