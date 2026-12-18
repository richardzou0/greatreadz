"use client";

import type { User } from "@supabase/supabase-js";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { logSessionStart } from "@/lib/events";
import { ADMIN_EMAIL, supabase } from "@/lib/supabase";

type AuthStatus = "loading" | "signed-in" | "signed-out";

type AuthCtx = {
  status: AuthStatus;
  user: User | null;
  isAdmin: boolean;
  /** Whether sign-in is set up at all (environment variables present) */
  enabled: boolean;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signUp: (email: string, password: string) => Promise<{ error?: string; needsConfirmation?: boolean }>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthCtx | null>(null);

// Plain-English versions of Supabase's error messages
export function friendly(message: string) {
  const m = message.toLowerCase();
  if (m.includes("invalid login")) return "That email and password don't match.";
  if (m.includes("already registered") || m.includes("already been registered")) return "There's already an account with that email. Try signing in.";
  if (m.includes("password") && (m.includes("at least") || m.includes("weak") || m.includes("short"))) return "Use a password with at least 8 characters.";
  if (m.includes("email") && m.includes("invalid")) return "That doesn't look like an email address.";
  if (m.includes("not confirmed")) return "This account hasn't been confirmed yet. Ask Rich to confirm it.";
  if (m.includes("rate limit") || m.includes("too many")) return "Too many tries. Wait a minute and try again.";
  return "Something went wrong. Please try again.";
}

/** Email + password accounts for the friends test. Guests carry on with the demo. */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const sb = supabase();
  const [status, setStatus] = useState<AuthStatus>(sb ? "loading" : "signed-out");
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    if (!sb) return;
    sb.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setStatus(data.session ? "signed-in" : "signed-out");
    });
    const { data } = sb.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setStatus(session ? "signed-in" : "signed-out");
    });
    return () => data.subscription.unsubscribe();
  }, [sb]);

  // session_start: once per calendar day when a signed-in reader opens the app
  useEffect(() => {
    if (user) logSessionStart(user.id);
  }, [user]);

  const value = useMemo<AuthCtx>(
    () => ({
      status,
      user,
      isAdmin: !!user?.email && user.email.toLowerCase() === ADMIN_EMAIL,
      enabled: !!sb,
      signIn: async (email, password) => {
        if (!sb) return { error: "Sign-in isn't set up yet." };
        const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
        return error ? { error: friendly(error.message) } : {};
      },
      signUp: async (email, password) => {
        if (!sb) return { error: "Sign-up isn't set up yet." };
        const { data, error } = await sb.auth.signUp({ email: email.trim(), password });
        if (error) return { error: friendly(error.message) };
        // With "Confirm email" switched off in Supabase, the account is signed in straight away.
        return data.session ? {} : { needsConfirmation: true };
      },
      signOut: async () => {
        await sb?.auth.signOut();
      },
    }),
    [status, user, sb]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
