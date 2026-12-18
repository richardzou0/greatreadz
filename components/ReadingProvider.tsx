"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  books,
  CHALLENGE_GOAL,
  fromSnapshot,
  getBook,
  recommend,
  registerBook,
  snapshotOf,
  summarise,
  type BookSnapshot,
  type ShelfKey,
} from "@/lib/data";
import type { Vibes } from "@/lib/vibes";
import { isExternal } from "@/lib/openlibrary";
import { supabase } from "@/lib/supabase";
import { useAuth } from "./AuthProvider";
import { LogSheet, todayISO } from "./LogSheet";

export type Status = "reading" | "finished" | "dnf";
export type Shelf = ShelfKey | null;
export type Log = { slug: string; page: number; status: Status; rating: number; note: string; vibes?: Vibes; finished?: string | null };

type Ctx = {
  /** "demo": a guest looking at Rich's shelves. "account": a signed-in reader's own shelves. */
  mode: "demo" | "account";
  /** True while a signed-in reader's shelves are loading */
  loading: boolean;
  logOf: (slug: string) => Log;
  saveLog: (next: Log) => void;
  openLog: (slug: string, status?: Status) => void;
  shelfOf: (slug: string) => Shelf;
  setShelf: (slug: string, shelf: Shelf) => void;
  /** Books on a shelf, in catalogue order */
  onShelf: (shelf: ShelfKey) => string[];
  /** Yearly reading goal */
  goal: number;
  setGoal: (goal: number) => void;
};

const ReadingContext = createContext<Ctx | null>(null);
const KEY = "gr-concept-reading-v2";
// Guests: details of books they shelved from search, keyed by slug
const FOUND_KEY = "gr-concept-found-books";
const GOAL_KEY = "gr-concept-goal";

// Guests start from Rich's real shelves in lib/data.ts.
const demoShelves: Record<string, Shelf> = Object.fromEntries(
  Object.values(books).map((b) => [b.slug, b.shelf ?? null])
);
const demoLogs: Record<string, Log> = Object.fromEntries(
  Object.values(books)
    .filter((b) => b.shelf)
    .map((b) => [
      b.slug,
      {
        slug: b.slug,
        page: b.shelf === "read" ? b.pages : b.page ?? 0,
        status: b.shelf === "read" ? "finished" : b.shelf === "dnf" ? "dnf" : "reading",
        rating: b.myRating ?? 0,
        note: "",
      } satisfies Log,
    ])
);
// Signed-in readers start with empty shelves.
const emptyShelves: Record<string, Shelf> = Object.fromEntries(Object.keys(books).map((slug) => [slug, null]));

const blankLog = (slug: string): Log => ({ slug, page: 0, status: "reading", rating: 0, note: "" });
const statusFor = (shelf: ShelfKey): Status => (shelf === "read" ? "finished" : shelf === "dnf" ? "dnf" : "reading");

type Row = { slug: string; shelf: ShelfKey; page: number; rating: number; note: string; vibes: Vibes | null; finished: string | null; book: BookSnapshot | null };

// Keeps progress, ratings and shelves for every book in one place,
// so the log sheet, home page, book pages and My shelf all stay in step.
// Guests' changes are saved in their browser; signed-in readers' changes are saved to their account.
export function ReadingProvider({ children }: { children: React.ReactNode }) {
  const { status: authStatus, user } = useAuth();
  const mode = user ? "account" : "demo";
  const [logs, setLogs] = useState(demoLogs);
  const [shelves, setShelves] = useState(demoShelves);
  const [goal, setGoalState] = useState(CHALLENGE_GOAL);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState<{ slug: string; status?: Status } | null>(null);

  // Load the right shelves whenever someone signs in or out.
  useEffect(() => {
    if (authStatus === "loading") return;
    const sb = supabase();
    /* eslint-disable react-hooks/set-state-in-effect */
    if (user && sb) {
      // Clear Rich's demo shelves straight away, then fill in the reader's own.
      setShelves(emptyShelves);
      setLogs({});
      setGoalState(CHALLENGE_GOAL);
      setLoading(true);
      let cancelled = false;
      Promise.all([
        sb.from("shelf_books").select("slug, shelf, page, rating, note, vibes, finished, book"),
        sb.from("user_settings").select("goal").maybeSingle(),
      ]).then(([shelfRes, settingsRes]) => {
        if (cancelled) return;
        const rows = ((shelfRes.data ?? []) as Row[]).filter((r) => {
          // Found books come with their own details; register them before anything renders them
          if (r.book) registerBook(fromSnapshot(r.slug, r.book));
          return !!getBook(r.slug);
        });
        setShelves({ ...emptyShelves, ...Object.fromEntries(rows.map((r) => [r.slug, r.shelf])) });
        setLogs(
          Object.fromEntries(
            rows.map((r) => [
              r.slug,
              { slug: r.slug, page: r.page, status: statusFor(r.shelf), rating: Number(r.rating), note: r.note, vibes: r.vibes ?? {}, finished: r.finished },
            ])
          )
        );
        if (settingsRes.data?.goal) setGoalState(settingsRes.data.goal);
        setLoading(false);
      });
      return () => {
        cancelled = true;
      };
    }

    // Guest: Rich's demo shelves, plus anything this browser changed last time.
    let nextLogs = demoLogs;
    let nextShelves = demoShelves;
    let nextGoal = CHALLENGE_GOAL;
    try {
      const found = JSON.parse(localStorage.getItem(FOUND_KEY) ?? "{}") as Record<string, BookSnapshot>;
      for (const [slug, snap] of Object.entries(found)) registerBook(fromSnapshot(slug, snap));
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
      if (saved?.logs) nextLogs = { ...demoLogs, ...saved.logs };
      if (saved?.shelves) nextShelves = { ...demoShelves, ...saved.shelves };
      const savedGoal = Number(localStorage.getItem(GOAL_KEY));
      if (savedGoal > 0) nextGoal = savedGoal;
    } catch {}
    setLogs(nextLogs);
    setShelves(nextShelves);
    setGoalState(nextGoal);
    setLoading(false);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [authStatus, user]);

  const persistLocal = (nextLogs: Record<string, Log>, nextShelves: Record<string, Shelf>) => {
    try {
      localStorage.setItem(KEY, JSON.stringify({ logs: nextLogs, shelves: nextShelves }));
      // Keep the details of any found books on the shelves, so they show up next visit
      const found = Object.fromEntries(
        Object.keys(nextShelves)
          .filter((slug) => nextShelves[slug] && isExternal(slug) && getBook(slug))
          .map((slug) => [slug, snapshotOf(getBook(slug))])
      );
      localStorage.setItem(FOUND_KEY, JSON.stringify(found));
    } catch {}
  };

  /** Save one book to the reader's account (or remove it when shelf is null). */
  const userId = user?.id;
  const saveRemote = useCallback(async (slug: string, shelf: Shelf, log: Log | undefined) => {
    const sb = supabase();
    if (!sb || !userId) return;
    const { error } = shelf
      ? await sb.from("shelf_books").upsert(
          {
            user_id: userId,
            slug,
            shelf,
            page: log?.page ?? 0,
            rating: log?.rating ?? 0,
            note: log?.note ?? "",
            vibes: log?.vibes ?? {},
            finished: shelf === "read" ? (log?.finished ?? null) : null,
            book: isExternal(slug) && getBook(slug) ? snapshotOf(getBook(slug)) : null,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id,slug" }
        )
      : await sb.from("shelf_books").delete().eq("slug", slug);
    if (error) console.warn("[shelves]", error.message);
  }, [userId]);

  const saveLog = useCallback(
    (next: Log) => {
      const shelf: Shelf = next.status === "finished" ? "read" : next.status === "dnf" ? "dnf" : "reading";
      const nextLogs = { ...logs, [next.slug]: next };
      const nextShelves = { ...shelves, [next.slug]: shelf };
      setLogs(nextLogs);
      setShelves(nextShelves);
      if (mode === "account") void saveRemote(next.slug, shelf, next);
      else persistLocal(nextLogs, nextShelves);
    },
    [logs, shelves, mode, saveRemote]
  );

  const setShelf = useCallback(
    (slug: string, shelf: Shelf) => {
      const nextShelves = { ...shelves, [slug]: shelf };
      setShelves(nextShelves);
      if (mode === "account") void saveRemote(slug, shelf, logs[slug]);
      else persistLocal(logs, nextShelves);
    },
    [shelves, logs, mode, saveRemote]
  );

  const setGoal = useCallback(
    (next: number) => {
      setGoalState(next);
      if (mode === "account") {
        void supabase()
          ?.from("user_settings")
          .upsert({ user_id: userId, goal: next, updated_at: new Date().toISOString() }, { onConflict: "user_id" })
          .then(({ error }) => error && console.warn("[settings]", error.message));
      } else {
        try {
          localStorage.setItem(GOAL_KEY, String(next));
        } catch {}
      }
    },
    [mode, userId]
  );

  const value = useMemo<Ctx>(
    () => ({
      mode,
      loading,
      logOf: (slug) => logs[slug] ?? blankLog(slug),
      saveLog,
      openLog: (slug, status) => setOpen({ slug, status }),
      shelfOf: (slug) => shelves[slug] ?? null,
      setShelf,
      onShelf: (shelf) => Object.keys(shelves).filter((s) => shelves[s] === shelf),
      goal,
      setGoal,
    }),
    [mode, loading, logs, shelves, saveLog, setShelf, goal, setGoal]
  );

  return (
    <ReadingContext.Provider value={value}>
      {children}
      {open && (
        <LogSheet
          key={open.slug}
          slug={open.slug}
          initial={{
            ...(logs[open.slug] ?? blankLog(open.slug)),
            ...(open.status && { status: open.status }),
            // Marking a book finished starts its date at today
            ...(open.status === "finished" && logs[open.slug]?.status !== "finished" && { finished: todayISO() }),
          }}
          onClose={() => setOpen(null)}
          onSave={(next) => {
            saveLog(next);
            setOpen(null);
          }}
        />
      )}
    </ReadingContext.Provider>
  );
}

export function useReading() {
  const ctx = useContext(ReadingContext);
  if (!ctx) throw new Error("useReading must be used inside ReadingProvider");
  return ctx;
}

/** Live stats for the Read shelf. Updates as soon as a book is logged. */
export function useSummary() {
  const { onShelf, logOf, goal } = useReading();
  return useMemo(() => summarise(onShelf("read"), (slug) => logOf(slug).rating, goal), [onShelf, logOf, goal]);
}

/** Live recommendations for whoever is looking: Rich's demo shelves or the reader's own. */
export function useRecommendations() {
  const { onShelf, logOf, shelfOf } = useReading();
  return useMemo(
    () => recommend(onShelf("read"), (slug) => logOf(slug).rating, (slug) => shelfOf(slug) !== null),
    [onShelf, logOf, shelfOf]
  );
}
