"use client";

import Link from "next/link";
import { registerBook, shelves, type Book } from "@/lib/data";
import type { Series } from "@/lib/series";
import { BookCover } from "../BookCover";
import { BackIcon, CheckIcon, PlusIcon } from "../Icons";
import { useReading } from "../ReadingProvider";
import { Eyebrow } from "../ui";

const shelfLabel = Object.fromEntries(shelves.map((s) => [s.key, s.label]));

/** A whole series in reading order: where you are in it, and one tap to want the rest. */
export function SeriesView({ series, books }: { series: Series; books: (Book | null)[] }) {
  // Books found on Open Library need to be known in the browser before covers and shelves look them up
  books.forEach((b) => b?.external && registerBook(b));
  const { shelfOf, setShelf } = useReading();

  const found = books.filter((b): b is Book => !!b);
  const read = found.filter((b) => shelfOf(b.slug) === "read").length;
  const rest = found.filter((b) => !shelfOf(b.slug));
  const noun = series.kind === "collection" ? "stories" : "books";

  return (
    <main className="mx-auto max-w-[880px] px-5 pb-12 pt-12 lg:px-12 lg:pt-9">
      <Link href="/my-books" className="-ml-2 flex h-11 w-fit items-center gap-2 px-2 text-[14px] font-semibold">
        <BackIcon size={20} />
        My shelf
      </Link>

      <Eyebrow as="p" className="mt-4">
        {series.kind === "collection" ? "Collection" : "Series"}
      </Eyebrow>
      <h1 className="mt-1 font-serif text-[32px] font-medium leading-tight tracking-[-0.01em] lg:text-[44px]">{series.name}</h1>
      <p className="mt-1 text-[15px] text-muted">
        {series.author} · {series.books.length} {noun}
      </p>

      {/* Progress through the series */}
      <div className="mt-6 rounded-[20px] border border-line bg-surface p-4 lg:p-5">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-[15px] font-semibold">
            {read === series.books.length ? `You've read all ${read}` : `You've read ${read} of ${series.books.length}`}
          </p>
          {rest.length > 0 && (
            <button
              onClick={() => rest.forEach((b) => setShelf(b.slug, "want"))}
              className="shrink-0 text-[13px] font-semibold text-accent hover:underline"
            >
              Want the rest ({rest.length})
            </button>
          )}
        </div>
        <div className="mt-3 flex gap-1" aria-hidden>
          {series.books.map((e, i) => {
            const s = books[i] ? shelfOf(books[i]!.slug) : null;
            return (
              <span
                key={e.title}
                className={`h-2 flex-1 rounded-full ${s === "read" ? "bg-accent" : s === "reading" ? "bg-taste-2" : "bg-line"}`}
              />
            );
          })}
        </div>
      </div>

      <ol className="mt-6 space-y-2">
        {series.books.map((entry, i) => {
          const book = books[i];
          const shelf = book ? shelfOf(book.slug) : null;
          const want = shelf === "want";
          return (
            <li key={entry.title} className="flex items-center gap-4 rounded-2xl p-2 transition-colors hover:bg-surface">
              <span className="w-6 shrink-0 text-center font-serif text-[20px] text-muted tabular-nums">{i + 1}</span>
              {book ? (
                <Link href={`/book/${book.slug}`} className="flex min-w-0 flex-1 items-center gap-4">
                  <BookCover slug={book.slug} href={null} size="sm" className="w-14 shrink-0" />
                  <span className="min-w-0">
                    <span className="block font-serif text-[18px] font-medium leading-snug">{entry.title}</span>
                    <span className="block text-[13px] text-muted">
                      {book.year ? book.year : ""}
                      {book.year && book.pages ? " · " : ""}
                      {book.pages ? `${book.pages} pages` : ""}
                      {shelf && <span className="font-semibold text-accent"> · {shelfLabel[shelf]}</span>}
                    </span>
                  </span>
                </Link>
              ) : (
                <span className="min-w-0 flex-1">
                  <span className="block font-serif text-[18px] font-medium leading-snug">{entry.title}</span>
                  <span className="block text-[13px] text-muted">Not on Open Library yet</span>
                </span>
              )}
              {book && (!shelf || want) && (
                <button
                  onClick={() => setShelf(book.slug, want ? null : "want")}
                  aria-pressed={want}
                  aria-label={want ? `Remove ${entry.title} from Want to read` : `Add ${entry.title} to Want to read`}
                  title={want ? "On your Want to read" : "Add to Want to read"}
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-all active:scale-90 ${
                    want ? "bg-accent text-on-accent" : "border border-line text-accent hover:bg-accent-soft"
                  }`}
                >
                  {want ? <CheckIcon size={16} /> : <PlusIcon size={16} />}
                </button>
              )}
            </li>
          );
        })}
      </ol>
    </main>
  );
}
