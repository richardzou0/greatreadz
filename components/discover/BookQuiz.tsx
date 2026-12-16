"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { books, catalogue, getBook, registerBook, type Book } from "@/lib/data";
import { toBook, type ExternalBook } from "@/lib/openlibrary";
import { pathFor, recommendFromQuiz, type Answers, type QuizBook } from "@/lib/quiz";
import { normalize } from "@/lib/search";
import { BookCover } from "../BookCover";
import { BackIcon, CheckIcon, PlusIcon } from "../Icons";
import { useReading } from "../ReadingProvider";
import { TrackRecommendation } from "../TrackRecommendation";
import { Eyebrow } from "../ui";

const plain = (t: string) => normalize(t).replace(/^(the|a|an) /, "");

/** "Recommend a book": one multiple-choice question at a time; the genre answer decides what's asked next. */
export function BookQuiz() {
  const [answers, setAnswers] = useState<Answers>({});
  const [step, setStep] = useState(0);
  const path = pathFor(answers);
  const done = step >= path.length;
  const question = path[step];

  const choose = (value: string) => {
    // Changing the genre resets the questions that depend on it
    const next = question.id === "genre" ? { genre: value } : { ...answers, [question.id]: value };
    setAnswers(next);
    setStep((s) => s + 1);
  };

  return (
    <main className="mx-auto max-w-[720px] px-5 pb-12 pt-12 lg:px-12 lg:pt-9">
      <div className="flex items-center justify-between gap-3">
        {step > 0 ? (
          <button onClick={() => setStep((s) => s - 1)} className="-ml-2 flex h-11 items-center gap-2 px-2 text-[14px] font-semibold">
            <BackIcon size={20} />
            Back
          </button>
        ) : (
          <Link href="/discover" className="-ml-2 flex h-11 items-center gap-2 px-2 text-[14px] font-semibold">
            <BackIcon size={20} />
            Discover
          </Link>
        )}
        {step > 0 && (
          <button
            onClick={() => {
              setAnswers({});
              setStep(0);
            }}
            className="h-11 px-2 text-[14px] font-semibold text-accent"
          >
            Start over
          </button>
        )}
      </div>

      {done ? (
        <Results answers={answers} />
      ) : (
        <section key={question.id} className="animate-fade-in mt-4" aria-labelledby="quiz-question">
          <Eyebrow as="p">
            Recommend a book · {step + 1} of {path.length}
          </Eyebrow>
          {/* Progress: the total changes as the tree branches */}
          <div className="mt-3 flex gap-1" aria-hidden>
            {path.map((q, i) => (
              <span key={q.id} className={`h-1.5 flex-1 rounded-full transition-colors ${i <= step ? "bg-accent" : "bg-line"}`} />
            ))}
          </div>
          <h1 id="quiz-question" className="mt-6 font-serif text-[30px] font-medium leading-tight tracking-[-0.01em] lg:text-[40px]">
            {question.prompt}
          </h1>
          <div role="radiogroup" aria-labelledby="quiz-question" className="mt-6 grid gap-2.5 sm:grid-cols-2">
            {question.options.map((o) => {
              const picked = answers[question.id] === o.value;
              return (
                <button
                  key={o.value}
                  role="radio"
                  aria-checked={picked}
                  onClick={() => choose(o.value)}
                  className={`flex min-h-[64px] flex-col justify-center rounded-[18px] border px-4 py-3 text-left transition-all active:scale-[0.98] ${
                    picked ? "border-accent bg-accent-soft" : "border-line bg-surface hover:border-accent/50"
                  } ${o.value === "any" || o.value === "surprise" ? "sm:col-span-2" : ""}`}
                >
                  <span className="text-[16px] font-semibold">{o.label}</span>
                  {o.hint && <span className="mt-0.5 text-[13px] text-muted">{o.hint}</span>}
                </button>
              );
            })}
          </div>
        </section>
      )}
    </main>
  );
}

function Results({ answers }: { answers: Answers }) {
  const { shelfOf } = useReading();

  // Titles the reader has read, is reading or gave up on, including books found through search
  const done = useMemo(() => {
    const titles = new Set(
      Object.values(books)
        .filter((b) => ["read", "reading", "dnf"].includes(shelfOf(b.slug) ?? ""))
        .map((b) => plain(b.title))
    );
    return (q: QuizBook) => titles.has(plain(q.title)) || (!!q.slug && ["read", "reading", "dnf"].includes(shelfOf(q.slug) ?? ""));
  }, [shelfOf]);

  // A sequel only makes sense once you've read the book before it
  const picks = useMemo(
    () => recommendFromQuiz(answers, (q) => done(q) || (!!q.after && shelfOf(q.after) !== "read")),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [answers]
  );

  return (
    <section className="animate-fade-in mt-4" aria-labelledby="quiz-results">
      <Eyebrow as="p">Recommend a book</Eyebrow>
      <h1 id="quiz-results" className="mt-2 font-serif text-[30px] font-medium leading-tight tracking-[-0.01em] lg:text-[40px]">
        {picks.length ? "Your next read" : "Nothing fits all of that"}
      </h1>
      <p className="mt-1.5 text-[14px] text-muted">
        {picks.length
          ? "Best matches first. Books you've already read are left out."
          : "Try going back and choosing “No preference” on a question or two."}
      </p>
      <ol className="mt-6 space-y-3">
        {picks.map((p, i) => (
          <Pick key={p.book.title} pick={p.book} match={p.match} reasons={p.reasons} top={i === 0} />
        ))}
      </ol>
    </section>
  );
}

/** One result. Books not in the catalogue are fetched from Open Library for their cover and page. */
function Pick({ pick, match, reasons, top }: { pick: QuizBook; match: number; reasons: string[]; top: boolean }) {
  const { shelfOf, setShelf } = useReading();
  const local = pick.slug ? getBook(pick.slug) : catalogue.find((b) => plain(b.title) === plain(pick.title));
  const [found, setFound] = useState<Book | null | "loading">(local ?? "loading");

  useEffect(() => {
    if (local) return;
    const controller = new AbortController();
    fetch(`/api/lookup?${new URLSearchParams({ title: pick.title, author: pick.author })}`, { signal: controller.signal })
      .then((r) => r.json())
      .then((data: ExternalBook | null) => {
        const book = data ? toBook(data) : null;
        if (book) registerBook(book);
        setFound(book);
      })
      .catch((e) => e.name !== "AbortError" && setFound(null));
    return () => controller.abort();
  }, [local, pick.title, pick.author]);

  const book = found === "loading" ? null : found;
  const shelf = book ? shelfOf(book.slug) : null;
  const want = shelf === "want";

  return (
    <TrackRecommendation
      slug={book?.slug ?? pick.title}
      source="quiz"
      className={`flex gap-4 rounded-[20px] border p-3.5 ${top ? "border-accent bg-accent-soft/50" : "border-line bg-surface"}`}
    >
      <div className="w-[72px] shrink-0 lg:w-[84px]">
        {book ? (
          <BookCover slug={book.slug} href={`/book/${book.slug}`} size="sm" />
        ) : (
          <div className={`aspect-[2/3] rounded-[6px] bg-line ${found === "loading" ? "animate-pulse" : ""}`} />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[12px] font-semibold text-accent">{match}% match</p>
        {book ? (
          <Link href={`/book/${book.slug}`} className="mt-0.5 block font-serif text-[19px] font-medium leading-snug hover:underline">
            {pick.title}
          </Link>
        ) : (
          <p className="mt-0.5 font-serif text-[19px] font-medium leading-snug">{pick.title}</p>
        )}
        <p className="text-[13px] text-muted">
          {pick.author} · {pick.pages} pages
        </p>
        {reasons.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Why it fits">
            {reasons.map((r) => (
              <li key={r} className="rounded-full bg-bg px-2.5 py-1 text-[12px] font-medium">
                {r}
              </li>
            ))}
          </ul>
        )}
      </div>
      {book && (!shelf || want) && (
        <button
          onClick={() => setShelf(book.slug, want ? null : "want")}
          aria-pressed={want}
          aria-label={want ? `Remove ${pick.title} from Want to read` : `Add ${pick.title} to Want to read`}
          title={want ? "On your Want to read" : "Add to Want to read"}
          className={`flex h-10 w-10 shrink-0 items-center justify-center self-center rounded-full transition-all active:scale-90 ${
            want ? "bg-accent text-on-accent" : "border border-line bg-bg text-accent hover:bg-accent-soft"
          }`}
        >
          {want ? <CheckIcon size={16} /> : <PlusIcon size={16} />}
        </button>
      )}
    </TrackRecommendation>
  );
}
