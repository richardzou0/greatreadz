"use client";

import { useEffect, useRef, useState } from "react";
import { getBook, type Book } from "@/lib/data";
import type { Chapters } from "@/lib/openlibrary";
import { BookCover } from "./BookCover";
import { CheckIcon, ChevronDownIcon, CloseIcon, StarFill } from "./Icons";
import { ProgressBar } from "./ProgressBar";
import { useDialogFocus } from "./useDialogFocus";
import type { Log, Status } from "./ReadingProvider";
import { VIBES, type Vibes } from "@/lib/vibes";

const STATUSES: { key: Status; label: string }[] = [
  { key: "reading", label: "Reading" },
  { key: "finished", label: "Finished" },
  { key: "dnf", label: "Didn’t finish" },
];

const draftKey = (slug: string) => `gr-concept-draft-${slug}`;

function readDraft(slug: string) {
  try {
    return localStorage.getItem(draftKey(slug)) ?? "";
  } catch {
    return "";
  }
}

// The two-tap log: pick a status, nudge the page, tap a star. Everything else is optional.
// Phone: slides up from the bottom. Desktop: a centred card.
export function LogSheet({
  slug,
  initial,
  onClose,
  onSave,
}: {
  slug: string;
  initial: Log;
  onClose: () => void;
  onSave: (log: Log) => void;
}) {
  const book = getBook(slug);
  const [status, setStatus] = useState<Status>(initial.status);
  const [page, setPage] = useState(initial.page);
  const [rating, setRating] = useState(initial.rating);
  const [note, setNote] = useState(() => initial.note || readDraft(slug));
  const [vibes, setVibes] = useState<Vibes>(initial.vibes ?? {});
  // When it was finished: "2026-03-14", "2026-03", "2026" or "unknown"
  const [finished, setFinished] = useState<string | null>(initial.finished ?? null);
  const pickStatus = (next: Status) => {
    setStatus(next);
    if (next === "finished" && !finished) setFinished(todayISO());
  };
  const [draftSaved, setDraftSaved] = useState(false);
  const [popped, setPopped] = useState<number | null>(null);
  // What's in the page box while typing (it can be empty mid-edit)
  const [pageDraft, setPageDraft] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  const pages = book?.pages ?? 1;
  const shownPage = status === "finished" ? pages : page;
  const pct = Math.round((shownPage / pages) * 100);

  // Close on Escape, and stop the page behind from scrolling.
  useDialogFocus(dialogRef);

  // Latest close handler, so the setup below runs once per open (not on every re-render).
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, []);

  // Autosave the note as you type.
  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => {
      try {
        localStorage.setItem(draftKey(slug), note);
        setDraftSaved(true);
      } catch {}
    }, 400);
    return () => clearTimeout(t);
  }, [note, slug]);

  if (!book) return null;

  const tapStar = (i: number) => {
    // Tap once for a whole star; tap the same star again for a half.
    const next = rating === i ? i - 0.5 : i;
    setRating(next);
    setPopped(i);
  };

  const save = () => {
    try {
      localStorage.removeItem(draftKey(slug));
    } catch {}
    onSave({ slug, page: shownPage, status, rating, note, vibes, finished: status === "finished" ? finished : null });
  };

  const nudge = (d: number) => {
    if (status === "finished") setStatus("reading");
    setPageDraft(null);
    setPage((p) => Math.max(0, Math.min(pages, (status === "finished" ? pages : p) + d)));
  };

  // Typing a page, or picking a chapter, moves a finished book back to Reading
  const goTo = (p: number) => {
    if (status === "finished" && p < pages) setStatus("reading");
    setPage(Math.max(0, Math.min(pages, p)));
  };

  return (
    <div
      className="animate-fade-in fixed inset-0 z-50 flex items-end justify-center bg-backdrop lg:items-center lg:p-8"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={`Log and rate ${book.title}`}
        tabIndex={-1}
        className="animate-sheet lg:animate-modal relative flex max-h-[94dvh] w-full flex-col overflow-y-auto rounded-t-[28px] bg-bg px-5 pb-6 pt-3 shadow-modal outline-none lg:max-w-[880px] lg:rounded-[24px] lg:p-8"
      >
        {/* drag handle (phone) */}
        <div className="mx-auto mb-4 h-1 w-10 shrink-0 rounded-full bg-line lg:hidden" />

        {/* Header */}
        <div className="flex items-start gap-3.5 lg:gap-[18px]">
          <BookCover slug={slug} href={null} size="sm" className="w-11 shrink-0 lg:w-[60px]" />
          <div className="min-w-0 flex-1 pt-1.5 lg:pt-3">
            <h2 className="font-serif text-[21px] font-medium leading-tight lg:text-[30px]">{book.title}</h2>
            <p className="mt-1 text-[12px] text-muted lg:text-[14px]">
              {book.author} · {book.pages} pages<span className="hidden lg:inline">{book.series && ` · ${book.series}`}</span>
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface transition-colors hover:bg-accent-soft lg:mt-6"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <div className="mt-5 grid gap-x-9 lg:mt-7 lg:grid-cols-2">
          {/* Left: status + progress */}
          <div>
            <div role="radiogroup" aria-label="Status" className="relative grid grid-cols-3 rounded-[24px] border border-line bg-surface p-1">
              <span
                aria-hidden
                className="absolute bottom-1 top-1 rounded-[20px] bg-accent transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{
                  width: "calc((100% - 8px) / 3)",
                  left: 4,
                  transform: `translateX(${STATUSES.findIndex((s) => s.key === status) * 100}%)`,
                }}
              />
              {STATUSES.map((s) => (
                <button
                  key={s.key}
                  role="radio"
                  aria-checked={status === s.key}
                  onClick={() => pickStatus(s.key)}
                  className={`relative z-10 h-11 rounded-[20px] text-[14px] font-semibold transition-colors ${
                    status === s.key ? "text-on-accent" : "text-muted hover:text-ink"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            {status === "finished" ? (
              <FinishedDate value={finished} onChange={setFinished} />
            ) : (
              <>
                <p className="mt-6 text-[12px] font-semibold uppercase tracking-[0.08em] text-muted lg:mt-9">
                  {status === "dnf" ? "Where did you stop?" : "Where are you?"}
                </p>
                <div className="mt-2 flex items-center justify-between">
                  <StepButton label="−10" onClick={() => nudge(-10)} />
                  <label className="flex flex-col items-center text-center">
                    <span className="text-[12px] font-semibold uppercase tracking-[0.08em] text-muted">Page</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={pages}
                      value={pageDraft ?? String(shownPage)}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => {
                        setPageDraft(e.target.value);
                        if (e.target.value !== "") goTo(Math.round(Number(e.target.value)));
                      }}
                      onBlur={() => setPageDraft(null)}
                      aria-label={`Page you're on, out of ${pages}`}
                      className="mt-1 w-[136px] rounded-[14px] border border-dashed border-line bg-transparent py-1 text-center font-serif text-[44px] font-medium leading-none tabular-nums transition-colors hover:border-accent/60 focus:border-solid focus:border-accent focus:outline-none lg:text-[52px] [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                    />
                    <span className="mt-1.5 text-[13px] text-muted">
                      of {pages} pages · {pct}%
                    </span>
                  </label>
                  <StepButton label="+10" onClick={() => nudge(10)} />
                </div>
                <ProgressBar value={pct} className="mt-3" />
                <ChapterPicker
                  book={book}
                  page={shownPage}
                  onPick={(p) => {
                    setPageDraft(null);
                    goTo(p);
                  }}
                />
              </>
            )}
          </div>

          {/* Right: rating + note */}
          <div className="mt-6 lg:mt-0">
            <div className="flex items-baseline justify-between">
              <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-muted">
                Rate it <span className="font-medium normal-case tracking-normal">(optional)</span>
              </p>
              <p className="font-serif text-[22px] font-medium tabular-nums" aria-live="polite">
                {rating ? `${rating} / 5` : "—"}
              </p>
            </div>
            <div className="mt-2 flex gap-2" role="group" aria-label="Star rating">
              {[1, 2, 3, 4, 5].map((i) => (
                <button
                  key={i}
                  onClick={() => tapStar(i)}
                  onAnimationEnd={() => setPopped(null)}
                  aria-label={`${i} star${i > 1 ? "s" : ""}`}
                  className={`-m-1 p-1 ${popped === i ? "animate-pop" : ""}`}
                >
                  <span className="block lg:hidden">
                    <StarFill id={`m-star-${i}`} size={44} fill={rating - (i - 1)} />
                  </span>
                  <span className="hidden lg:block">
                    <StarFill id={`d-star-${i}`} size={52} fill={rating - (i - 1)} />
                  </span>
                </button>
              ))}
            </div>
            <input
              type="range"
              min={0}
              max={5}
              step={0.25}
              value={rating}
              onChange={(e) => setRating(Number(e.target.value))}
              aria-label="Rating in quarter stars"
              className="rating-slider mt-4 w-[252px] lg:w-[292px]"
              style={{ ["--fill" as string]: `${(rating / 5) * 100}%` }}
            />

            <VibeRatings vibes={vibes} onChange={setVibes} />

            <label htmlFor="quick-thoughts" className="mt-6 block text-[15px] font-semibold">
              What did you think?
            </label>
            <textarea
              id="quick-thoughts"
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
                setDraftSaved(false);
              }}
              className="mt-2 h-[84px] w-full resize-none rounded-[14px] border border-line bg-surface px-4 py-3 text-[15px] placeholder:text-muted focus:border-accent focus:outline-none lg:h-[120px]"
            />
            <p className="mt-2 flex min-h-5 items-center gap-2 text-[12px] text-muted" aria-live="polite">
              {draftSaved && (
                <>
                  <CheckIcon size={13} className="text-accent" />
                  <span className="lg:hidden">Draft saved on this phone.</span>
                  <span className="hidden lg:inline">Draft saved on this device.</span>
                </>
              )}
            </p>

            <div className="mt-8 hidden justify-end gap-2.5 lg:flex">
              <button onClick={onClose} className="h-12 rounded-full border border-line px-[22px] text-[15px] font-semibold transition-colors hover:bg-surface">
                Cancel
              </button>
              <button onClick={save} className="h-12 rounded-full bg-accent px-7 text-[15px] font-semibold text-on-accent transition-transform hover:scale-[1.03] active:scale-[0.98]">
                Save
              </button>
            </div>
          </div>
        </div>

        <button
          onClick={save}
          className="mt-10 h-[52px] w-full shrink-0 rounded-full bg-accent text-[16px] font-semibold text-on-accent transition-transform active:scale-[0.98] lg:hidden"
        >
          Save
        </button>
      </div>
    </div>
  );
}

function StepButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex h-[52px] w-[52px] items-center justify-center rounded-full border border-line bg-surface text-[15px] font-semibold transition-all hover:border-accent active:scale-90"
    >
      {label}
    </button>
  );
}

const chapterKey = (slug: string) => `gr-chapters-${slug}`;

function readChapterCount(slug: string) {
  try {
    return Number(localStorage.getItem(chapterKey(slug))) || 0;
  } catch {
    return 0;
  }
}

/**
 * "Jump to a chapter": picks fill in the page. Uses the book's real chapter list when Open Library
 * has one (page numbers scaled to this edition). Otherwise asks once how many chapters the book has
 * and spreads them evenly, marked "about".
 */
function ChapterPicker({ book, page, onPick }: { book: Book; page: number; onPick: (page: number) => void }) {
  const [listed, setListed] = useState<Chapters | "loading">("loading");
  const [count, setCount] = useState(() => readChapterCount(book.slug));
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    // Ignore a reply that lands after the sheet closed (aborting trips the dev error overlay)
    let live = true;
    const q = new URLSearchParams({ slug: book.slug, title: book.title, author: book.author, pages: String(book.pages) });
    fetch(`/api/chapters?${q}`)
      .then((r) => r.json())
      .then((data: Chapters) => live && setListed(data))
      .catch(() => live && setListed(null));
    return () => {
      live = false;
    };
  }, [book.slug, book.title, book.author, book.pages]);

  const saveCount = (n: number) => {
    const clean = Math.max(0, Math.min(300, Math.round(n)));
    setCount(clean);
    try {
      if (clean) localStorage.setItem(chapterKey(book.slug), String(clean));
      else localStorage.removeItem(chapterKey(book.slug));
    } catch {}
  };

  if (listed === "loading") return <div className="mt-4 h-11" />;

  const options =
    listed && !editing
      ? listed.chapters.map((c) => {
          const p = Math.max(1, Math.round((c.page / listed.editionPages) * book.pages));
          return { label: c.label, page: p, approx: listed.editionPages !== book.pages };
        })
      : count && !editing
        ? Array.from({ length: count }, (_, i) => ({
            label: `Chapter ${i + 1}`,
            page: Math.max(1, Math.round((i / count) * book.pages) + 1),
            approx: true,
          }))
        : null;

  if (!options) {
    return (
      <div className="mt-4 rounded-[16px] border border-line bg-surface p-3.5">
        <label className="flex items-center justify-between gap-3 text-[13px]">
          <span className="font-semibold">Chapters in this book</span>
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={300}
            placeholder="e.g. 40"
            defaultValue={count || ""}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                saveCount(Number(e.currentTarget.value));
                setEditing(false);
              }
            }}
            onBlur={(e) => {
              if (e.target.value) {
                saveCount(Number(e.target.value));
                setEditing(false);
              }
            }}
            className="h-11 w-24 shrink-0 rounded-xl border border-line bg-bg px-3 text-center text-[15px] placeholder:text-muted focus:border-accent focus:outline-none"
          />
        </label>
      </div>
    );
  }

  // The chapter you're in: the last one starting at or before your page
  const current = options.reduce((at, o, i) => (o.page <= Math.max(page, 1) ? i : at), -1);

  return (
    <div className="mt-4">
      <label htmlFor="chapter-pick" className="text-[12px] font-semibold uppercase tracking-[0.08em] text-muted">
        Or jump to a chapter
      </label>
      <div className="relative mt-2">
        <select
          id="chapter-pick"
          value={current}
          onChange={(e) => onPick(options[Number(e.target.value)].page)}
          className="h-12 w-full appearance-none truncate rounded-full border border-line bg-surface pl-4 pr-11 text-[15px] hover:border-accent/60 focus:border-accent focus:outline-none"
        >
          {current === -1 && <option value={-1}>Choose a chapter</option>}
          {options.map((o, i) => (
            <option key={i} value={i}>
              {o.label} · {o.approx ? "about " : ""}p. {o.page}
            </option>
          ))}
        </select>
        <ChevronDownIcon size={18} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-muted" />
      </div>
      {!listed && (
        <button onClick={() => setEditing(true)} className="mt-1.5 text-[12px] font-semibold text-accent hover:underline">
          Change number of chapters
        </button>
      )}
    </div>
  );
}

/** Emoji ratings asked as questions (spice, tears, twists…), 0–5 in quarters. */
function VibeRatings({ vibes, onChange }: { vibes: Vibes; onChange: (v: Vibes) => void }) {
  return (
    <ul className="mt-6 space-y-1">
      {VIBES.map(({ key, question, emoji }) => (
        <VibeRow
          key={key}
          label={question}
          emoji={emoji}
          level={vibes[key] ?? 0}
          onChange={(level) => onChange({ ...vibes, [key]: level })}
        />
      ))}
    </ul>
  );
}

const quarter = (n: number) => Math.max(0, Math.min(5, Math.round(n * 4) / 4));

/** Tap an emoji for a whole number (tap it again to clear); drag across the row for quarters. */
function VibeRow({ label, emoji, level, onChange }: { label: string; emoji: string; level: number; onChange: (level: number) => void }) {
  const rowRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; moved: boolean } | null>(null);

  // 0–5 across the row
  const position = (clientX: number) => {
    const r = rowRef.current!.getBoundingClientRect();
    return Math.max(0, Math.min(5, ((clientX - r.left) / r.width) * 5));
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const step = { ArrowRight: 0.25, ArrowUp: 0.25, ArrowLeft: -0.25, ArrowDown: -0.25 }[e.key];
    if (step) onChange(quarter(level + step));
    else if (e.key === "Home") onChange(0);
    else if (e.key === "End") onChange(5);
    else return;
    e.preventDefault();
  };

  return (
    <li className="flex items-center justify-between gap-3">
      <span className="text-[14px] font-semibold leading-snug">{label}</span>
      <span className="flex shrink-0 items-center gap-1">
        <span className="w-9 text-right text-[13px] font-semibold tabular-nums text-muted">{level > 0 && level}</span>
        <div
          ref={rowRef}
          role="slider"
          tabIndex={0}
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={5}
          aria-valuenow={level}
          aria-valuetext={level ? `${level} of 5` : "Not rated"}
          onKeyDown={onKeyDown}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { x: e.clientX, moved: false };
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d) return;
            if (!d.moved && Math.abs(e.clientX - d.x) < 6) return;
            d.moved = true;
            // Ceil to the quarter, so dragging to an emoji's right edge fills it
            onChange(Math.ceil(position(e.clientX) * 4) / 4);
          }}
          onPointerUp={(e) => {
            const d = drag.current;
            drag.current = null;
            if (!d || d.moved) return;
            const i = Math.max(1, Math.ceil(position(e.clientX)));
            onChange(level === i ? 0 : i);
          }}
          onPointerCancel={() => (drag.current = null)}
          className="flex cursor-pointer touch-pan-y select-none rounded-lg"
        >
          {[1, 2, 3, 4, 5].map((i) => {
            const fill = Math.max(0, Math.min(1, level - (i - 1)));
            return (
              <span key={i} className="flex h-10 w-10 items-center justify-center text-[22px]" aria-hidden>
                <span className="relative inline-block leading-none">
                  <span className="opacity-25 grayscale">{emoji}</span>
                  <span className="absolute inset-0" style={{ clipPath: `inset(0 ${(1 - fill) * 100}% 0 0)` }}>
                    {emoji}
                  </span>
                </span>
              </span>
            );
          })}
        </div>
      </span>
    </li>
  );
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const pad = (n: number) => String(n).padStart(2, "0");

/** Today in the reader's own time zone, as "2026-12-17". */
export function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

type Precision = "day" | "month" | "year" | "unknown";
const PRECISIONS: { key: Precision; label: string }[] = [
  { key: "day", label: "Full date" },
  { key: "month", label: "Month" },
  { key: "year", label: "Year" },
  { key: "unknown", label: "Don’t remember" },
];

/** Date finished, as exact as the reader remembers. */
function FinishedDate({ value, onChange }: { value: string | null; onChange: (v: string | null) => void }) {
  const precision: Precision | null =
    value === null ? null : value === "unknown" ? "unknown" : value.length === 4 ? "year" : value.length === 7 ? "month" : "day";
  // Keep the last picked parts, so switching Full date → Year → Full date doesn't lose the day
  const [parts, setParts] = useState(() => {
    const [y, m, d] = (value && value !== "unknown" ? value : todayISO()).split("-").map(Number);
    const [ty, tm, td] = todayISO().split("-").map(Number);
    return { y, m: m ?? tm, d: d ?? td, ty };
  });
  const { y, m, d } = parts;
  const daysInMonth = new Date(y, m, 0).getDate();

  const emit = (p: Precision, next = parts) => {
    const day = Math.min(next.d, new Date(next.y, next.m, 0).getDate());
    onChange(p === "unknown" ? "unknown" : p === "year" ? `${next.y}` : p === "month" ? `${next.y}-${pad(next.m)}` : `${next.y}-${pad(next.m)}-${pad(day)}`);
  };
  const update = (change: Partial<typeof parts>) => {
    const next = { ...parts, ...change };
    setParts(next);
    emit(precision && precision !== "unknown" ? precision : "day", next);
  };

  const select =
    "h-11 rounded-[14px] border border-line bg-surface px-3 text-[15px] font-medium focus:border-accent focus:outline-none";
  const years = Array.from({ length: parts.ty - 1939 }, (_, i) => parts.ty - i);

  return (
    <div className="mt-6 lg:mt-9">
      <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-muted">Date finished</p>
      <div role="radiogroup" aria-label="How exact" className="mt-2 flex flex-wrap gap-2">
        {PRECISIONS.map((p) => (
          <button
            key={p.key}
            role="radio"
            aria-checked={precision === p.key}
            onClick={() => emit(p.key)}
            className={`h-9 rounded-full border px-3.5 text-[13px] font-semibold transition-colors ${
              precision === p.key ? "border-accent bg-accent text-on-accent" : "border-line bg-surface text-muted hover:text-ink"
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>
      {precision && precision !== "unknown" && (
        <div className="mt-3 flex flex-wrap gap-2">
          {precision !== "year" && (
            <select aria-label="Month" value={m} onChange={(e) => update({ m: Number(e.target.value) })} className={select}>
              {MONTHS.map((name, i) => (
                <option key={name} value={i + 1}>
                  {name}
                </option>
              ))}
            </select>
          )}
          {precision === "day" && (
            <select aria-label="Day" value={Math.min(d, daysInMonth)} onChange={(e) => update({ d: Number(e.target.value) })} className={select}>
              {Array.from({ length: daysInMonth }, (_, i) => (
                <option key={i} value={i + 1}>
                  {i + 1}
                </option>
              ))}
            </select>
          )}
          <select aria-label="Year" value={y} onChange={(e) => update({ y: Number(e.target.value) })} className={select}>
            {years.map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
}
