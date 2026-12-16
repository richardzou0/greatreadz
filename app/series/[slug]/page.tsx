import { notFound } from "next/navigation";
import { SeriesView } from "@/components/series/SeriesView";
import { getBook } from "@/lib/data";
import { findOpenLibraryBook, toBook } from "@/lib/openlibrary";
import { getSeries, SERIES } from "@/lib/series";

// Built ahead of time and refreshed daily; books missing from the catalogue come from Open Library.
export const revalidate = 86400;

export function generateStaticParams() {
  return SERIES.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const series = getSeries((await params).slug);
  return { title: series ? `${series.name} · Greatreadz` : "Series not found" };
}

export default async function SeriesPage({ params }: { params: Promise<{ slug: string }> }) {
  const series = getSeries((await params).slug);
  if (!series) notFound();

  const books = await Promise.all(
    series.books.map(async (entry) => {
      if (entry.slug) return getBook(entry.slug) ?? null;
      const found = await findOpenLibraryBook(entry.title, series.author);
      return found ? toBook(found) : null;
    })
  );

  return <SeriesView series={series} books={books} />;
}
