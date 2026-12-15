"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { Book } from "@/lib/data";
import { shelves } from "@/lib/data";
import { BookCover } from "../BookCover";
import { ScanSheet } from "../discover/ScanSheet";
import { CheckIcon, CloseIcon, PlusIcon, ScanIcon, SearchIcon } from "../Icons";
import { useReading } from "../ReadingProvider";
import { useDialogFocus } from "../useDialogFocus";
import { useBookSearch } from "./useBookSearch";

// ——— Opening the panel from anywhere ———

const SearchContext = createContext<{ open: () => void } | null>(null);

/** The one search for the whole site. Open it with the sidebar field, the phone Search tab, ⌘K or "/". */
export function SearchProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setOpen] = useState(false);
  const [scanning, setScanning] = useState(false);
  const open = useCallback(() => setOpen(true), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const value = useMemo(() => ({ open }), [open]);
  return (
    <SearchContext.Provider value={value}>
      {children}
      {isOpen && (
        <SearchPanel
          onClose={() => setOpen(false)}
          onScan={() => {
            setOpen(false);
            setScanning(true);
          }}
        />
      )}
      {scanning && <ScanSheet onClose={() => setScanning(false)} />}
    </SearchContext.Provider>
  );
}

export function useSearch() {
  const ctx = useContext(SearchContext);
  if (!ctx) throw new Error("useSearch must be used inside SearchProvider");
  return ctx;
}

/** Looks like a search field; opens the search panel. Used at the top of the sidebar. */
export function SearchField() {
  const { open } = useSearch();
  return (
    <button
      onClick={open}
      className="flex h-11 w-full items-center gap-2.5 rounded-xl border border-line bg-bg px-3 text-left text-[14px] text-muted transition-colors hover:border-accent/50"
    >
      <SearchIcon size={18} />
      <span className="flex-1">Search books</span>
      <kbd className="rounded-md border border-line px-1.5 text-[11px] font-semibold">⌘K</kbd>
    </button>
  );
}

// ——— The panel ———

const shelfLabel = Object.fromEntries(shelves.map((s) => [s.key, s.label]));

function SearchPanel({ onClose, onScan }: { onClose: () => void; onScan: () => void }) {
  const router = useRouter();
  const { shelfOf, setShelf } = useReading();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { local, remote, showingResultsFor, loading, failed } = useBookSearch(query);
  const all = [...local, ...remote];
  useDialogFocus(ref);

  // Latest close handler, so the setup below runs once per open
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, []);

  const openBook = (book: Book) => {
    onClose();
    router.push(`/book/${book.slug}`);
  };

  // Arrow keys move through results; Enter opens the highlighted one
  const onInputKey = (e: React.KeyboardEvent) => {
    if (!all.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(all.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      openBook(all[Math.min(active, all.length - 1)]);
    }
  };

  const row = (book: Book, index: number) => {
    const shelf = shelfOf(book.slug);
    const want = shelf === "want";
    return (
      <li key={book.slug}>
        <div
          className={`flex items-center gap-3 rounded-2xl p-2 transition-colors ${index === active ? "bg-accent-soft" : "hover:bg-surface"}`}
          onMouseEnter={() => setActive(index)}
        >
          <button onClick={() => openBook(book)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
            <BookCover slug={book.slug} href={null} size="sm" className="w-11 shrink-0" />
            <span className="min-w-0">
              <span className="block truncate font-serif text-[17px] font-medium">{book.title}</span>
              <span className="block truncate text-[13px] text-muted">
                {book.author}
                {book.year ? ` · ${book.year}` : ""}
                {shelf && <span className="font-semibold text-accent"> · {shelfLabel[shelf]}</span>}
              </span>
            </span>
          </button>
          {(!shelf || want) && (
            <button
              onClick={() => setShelf(book.slug, want ? null : "want")}
              aria-pressed={want}
              aria-label={want ? `Remove ${book.title} from Want to read` : `Add ${book.title} to Want to read`}
              title={want ? "On your Want to read" : "Add to Want to read"}
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-all active:scale-90 ${
                want ? "bg-accent text-on-accent" : "border border-line text-accent hover:bg-accent-soft"
              }`}
            >
              {want ? <CheckIcon size={16} /> : <PlusIcon size={16} />}
            </button>
          )}
        </div>
      </li>
    );
  };

  return (
    <div
      className="animate-fade-in fixed inset-0 z-50 flex justify-center bg-backdrop lg:items-start lg:p-8 lg:pt-[10vh]"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label="Search books"
        className="lg:animate-modal flex h-dvh w-full flex-col bg-bg shadow-modal lg:h-auto lg:max-h-[78vh] lg:max-w-[620px] lg:rounded-[24px]"
      >
        <div className="flex items-center gap-2 border-b border-line px-4 pb-3 pt-[max(12px,env(safe-area-inset-top))] lg:px-5 lg:pt-4">
          <div className="flex h-12 flex-1 items-center gap-2.5 rounded-full border border-line bg-surface px-4 focus-within:border-accent">
            <SearchIcon size={18} className="shrink-0 text-muted" />
            <input
              ref={inputRef}
              type="search"
              enterKeyHint="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              onKeyDown={onInputKey}
              placeholder="Title, author or series"
              aria-label="Search books by title, author or series"
              className="h-full min-w-0 flex-1 bg-transparent text-[16px] placeholder:text-muted focus:outline-none"
            />
          </div>
          <button
            onClick={onClose}
            aria-label="Close search"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface hover:bg-accent-soft"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 pb-6 pt-3 lg:px-4">
          {query.trim().length < 2 ? (
            <div className="px-2 py-3">
              <p className="text-[14px] text-muted">Search millions of books by title, author or series. Typos are fine.</p>
              <button
                onClick={onScan}
                className="mt-4 flex h-11 items-center gap-2 rounded-full bg-accent-soft px-4 text-[14px] font-semibold text-accent"
              >
                <ScanIcon size={18} />
                Scan a barcode instead
              </button>
            </div>
          ) : (
            <>
              {showingResultsFor && (
                <p className="px-2 pb-2 text-[13px] text-muted" aria-live="polite">
                  Showing results for <span className="font-semibold text-ink">{showingResultsFor}</span>
                </p>
              )}
              {local.length > 0 && (
                <section aria-label="On Greatreadz">
                  <p className="px-2 pb-1 text-[12px] font-semibold uppercase tracking-[0.08em] text-muted">On Greatreadz</p>
                  <ul>{local.map((b, i) => row(b, i))}</ul>
                </section>
              )}
              {(remote.length > 0 || loading || failed) && (
                <section aria-label="More books" className={local.length ? "mt-4" : ""}>
                  <p className="px-2 pb-1 text-[12px] font-semibold uppercase tracking-[0.08em] text-muted">More books</p>
                  {loading && <p className="px-2 py-2 text-[14px] text-muted">Searching Open Library…</p>}
                  {failed && <p className="px-2 py-2 text-[14px] text-muted">Couldn&apos;t reach Open Library. Try again in a moment.</p>}
                  <ul>{remote.map((b, i) => row(b, local.length + i))}</ul>
                </section>
              )}
              {!loading && !failed && local.length === 0 && remote.length === 0 && query.trim().length >= 3 && (
                <p className="px-2 py-3 text-[14px] text-muted">No books found for “{query.trim()}”. Try the author&apos;s name.</p>
              )}
              {(remote.length > 0 || local.length > 0) && (
                <p className="px-2 pt-4 text-[11px] text-muted">More books come from Open Library.</p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
