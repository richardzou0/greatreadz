"use client";

import { useEffect, useMemo, useState } from "react";
import { books, catalogue, registerBook, type Book } from "@/lib/data";
import { toBook, type ExternalBook } from "@/lib/openlibrary";
import { matchScore, normalize } from "@/lib/search";
import { useReading } from "../ReadingProvider";

type Remote = { books: Book[]; showingResultsFor: string | null };

const sameBook = (a: Book, b: Book) =>
  normalize(a.title).replace(/^the /, "") === normalize(b.title).replace(/^the /, "") &&
  normalize(a.author).split(" ").pop() === normalize(b.author).split(" ").pop();

/**
 * Search everything: books already on Greatreadz match instantly (typo-tolerant),
 * and every other book comes from Open Library a moment after typing stops.
 */
export function useBookSearch(query: string) {
  const q = query.trim();
  const { shelfOf } = useReading();
  const [remote, setRemote] = useState<Remote & { for: string }>({ books: [], showingResultsFor: null, for: "" });
  const [failedFor, setFailedFor] = useState<string | null>(null);

  // Books Greatreadz already knows about: the catalogue, plus found books on the reader's shelves
  const local = useMemo(() => {
    if (q.length < 2) return [];
    const shelvedFound = Object.values(books).filter((b) => b.external && shelfOf(b.slug));
    return [...catalogue, ...shelvedFound]
      .map((b) => ({ b, s: matchScore(q, b.title, b.author) }))
      .filter((r) => r.s >= 0.55)
      .sort((a, b) => b.s - a.s)
      .slice(0, 5)
      .map((r) => r.b);
  }, [q, shelfOf]);

  useEffect(() => {
    if (q.length < 3) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: controller.signal });
        const data = (await res.json()) as { results: ExternalBook[]; showingResultsFor: string | null };
        const found = data.results.map(toBook);
        found.forEach(registerBook);
        setRemote({ books: found, showingResultsFor: data.showingResultsFor, for: q });
        setFailedFor(null);
      } catch (e) {
        if ((e as Error).name !== "AbortError") setFailedFor(q);
      }
    }, 280);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [q]);

  const current = remote.for === q;
  // Skip Open Library copies of books already listed above
  const fromOpenLibrary = current ? remote.books.filter((r) => !local.some((l) => l.slug === r.slug || sameBook(l, r))) : [];

  return {
    local,
    remote: fromOpenLibrary,
    showingResultsFor: current ? remote.showingResultsFor : null,
    loading: q.length >= 3 && !current && failedFor !== q,
    failed: failedFor === q,
  };
}
