"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { Results } from "@/lib/results";
import { supabase } from "@/lib/supabase";
import { useAuth } from "../AuthProvider";
import { CheckIcon } from "../Icons";
import { Eyebrow } from "../ui";

type State = { kind: "loading" } | { kind: "error"; message: string } | { kind: "ready"; data: Results; at: Date };

const ofTotal = (n: number, total: number) => `${n} of ${total}`;

// Private test results for the admin account. Phone first: one column of cards.
export function ResultsView() {
  const { status, isAdmin } = useAuth();
  const [state, setState] = useState<State>({ kind: "loading" });

  const load = useCallback(async () => {
    setState({ kind: "loading" });
    const { data } = (await supabase()?.auth.getSession()) ?? { data: { session: null } };
    const token = data.session?.access_token;
    if (!token) return setState({ kind: "error", message: "Not signed in." });
    const res = await fetch("/api/admin/results", { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
    const body = await res.json().catch(() => ({ error: "Couldn't read the results." }));
    if (!res.ok) return setState({ kind: "error", message: body.error ?? "Couldn't load the results." });
    setState({ kind: "ready", data: body as Results, at: new Date() });
  }, []);

  useEffect(() => {
    // Fetching on open is the point of this page; the state update happens after the request
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (status === "signed-in" && isAdmin) void load();
  }, [status, isAdmin, load]);

  if (status === "loading") return <Page><p className="text-muted">Loading…</p></Page>;

  if (status !== "signed-in") {
    return (
      <Page>
        <p className="text-[15px] text-muted">This page is private.</p>
        <Link href="/login?mode=signin" className="mt-4 inline-flex h-11 items-center rounded-full bg-accent px-5 text-[14px] font-semibold text-on-accent">
          Sign in
        </Link>
      </Page>
    );
  }
  if (!isAdmin) return <Page><p className="text-[15px] text-muted">This page is private.</p></Page>;

  return (
    <Page
      action={
        <button onClick={load} className="h-10 rounded-full border border-line px-4 text-[13px] font-semibold transition-colors hover:bg-surface">
          Refresh
        </button>
      }
    >
      {state.kind === "loading" && <p className="text-muted">Loading results…</p>}
      {state.kind === "error" && (
        <p role="alert" className="rounded-2xl bg-accent-soft p-4 text-[14px]">
          {state.message}
        </p>
      )}
      {state.kind === "ready" && <Report data={state.data} at={state.at} />}
    </Page>
  );
}

function Page({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <main className="mx-auto max-w-[880px] px-5 pb-12 pt-14 lg:px-12 lg:pt-10">
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-serif text-[32px] font-medium tracking-[-0.01em] lg:text-[44px]">Test results</h1>
        {action}
      </div>
      <div className="mt-6">{children}</div>
    </main>
  );
}

function Report({ data, at }: { data: Results; at: Date }) {
  const { total, totals, funnel, biggestDrop, testers } = data;

  if (total === 0) {
    return (
      <div className="rounded-[20px] border border-dashed border-line p-6 text-[15px] text-muted">
        No testers yet. Send your friends to{" "}
        <span className="font-semibold text-ink">greatreadz.designsbyrich.com/login</span>. Your own account isn&apos;t counted.
      </div>
    );
  }

  const cards = [
    { label: "Signed up", value: `${totals.signedUp}`, note: total === 1 ? "tester" : "testers" },
    {
      label: "Reached a first book",
      value: ofTotal(totals.firstBook, total),
      note:
        totals.medianMinutesToFirstBook === null
          ? "No first books yet"
          : `Typically ${totals.medianMinutesToFirstBook} min after signing up`,
    },
    { label: "Reached 3 books on day one", value: ofTotal(totals.threeBooksDayOne, total), note: "Within 24 hours of signing up" },
    { label: "Clicked a recommendation", value: ofTotal(totals.clickedRecommendation, total), note: "Home pick, Discover, the quiz or “also loved”" },
    { label: "Came back on a later day", value: ofTotal(totals.returnedWithin7Days, total), note: "Within 7 days" },
  ];

  return (
    <>
      <p className="text-[12px] text-muted">
        Updated {at.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}. Your own account isn&apos;t counted.
      </p>

      <dl className="mt-4 grid gap-3 sm:grid-cols-2">
        {cards.map((c) => (
          <div key={c.label} className="rounded-[20px] border border-line bg-surface p-4">
            <dt className="text-[13px] font-semibold text-muted">{c.label}</dt>
            <dd className="mt-1 font-serif text-[32px] font-medium leading-tight">{c.value}</dd>
            <dd className="text-[12px] text-muted">{c.note}</dd>
          </div>
        ))}
      </dl>

      <section className="mt-9" aria-labelledby="funnel">
        <Eyebrow>
          <span id="funnel">Funnel</span>
        </Eyebrow>
        <p className="mt-1 text-[13px] text-muted">Each step counts people who also made every step before it.</p>
        <ol className="mt-4 space-y-3 rounded-[20px] border border-line bg-surface p-4">
          {funnel.map((step, i) => {
            const isDrop = biggestDrop?.step === step.label;
            const lost = i > 0 ? funnel[i - 1].count - step.count : 0;
            return (
              <li key={step.label}>
                <div className="flex items-baseline justify-between gap-3 text-[14px]">
                  <span className={isDrop ? "font-semibold" : ""}>
                    {i + 1}. {step.label}
                  </span>
                  <span className="shrink-0 tabular-nums text-muted">{ofTotal(step.count, total)}</span>
                </div>
                <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-line">
                  <div
                    className="h-full rounded-full transition-[width] duration-500"
                    style={{ width: `${(step.count / total) * 100}%`, background: isDrop ? "var(--accent)" : "var(--taste-2)" }}
                  />
                </div>
                {lost > 0 && (
                  <p className={`mt-1 text-[12px] ${isDrop ? "font-semibold text-accent" : "text-muted"}`}>
                    {lost} dropped off here{isDrop ? " (biggest drop-off)" : ""}
                  </p>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      <section className="mt-9" aria-labelledby="testers">
        <Eyebrow>
          <span id="testers">Per tester</span>
        </Eyebrow>
        <ul className="mt-3 space-y-3">
          {testers.map((t) => (
            <li key={t.email} className="rounded-[20px] border border-line bg-surface p-4">
              <p className="break-all text-[15px] font-semibold">{t.email}</p>
              <p className="text-[12px] text-muted">
                Signed up {new Date(t.signedUpAt).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })} ·{" "}
                {t.booksAdded} {t.booksAdded === 1 ? "book" : "books"} added
              </p>
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-[13px]">
                <Fact label="First book">
                  {t.minutesToFirstBook === null ? "Not yet" : `${t.minutesToFirstBook} min after sign-up`}
                </Fact>
                <Fact label="3 books on day one">
                  <YesNo yes={t.threeBooksDayOne} />
                </Fact>
                <Fact label="Recommendations clicked">{t.recommendationClicks}</Fact>
                <Fact label="Came back within 7 days">
                  <YesNo yes={t.returnedWithin7Days} />
                </Fact>
              </dl>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-[12px] text-muted">{label}</dt>
      <dd className="font-semibold">{children}</dd>
    </div>
  );
}

function YesNo({ yes }: { yes: boolean }) {
  return yes ? (
    <span className="inline-flex items-center gap-1 text-accent">
      <CheckIcon size={14} /> Yes
    </span>
  ) : (
    <span className="text-muted">No</span>
  );
}
