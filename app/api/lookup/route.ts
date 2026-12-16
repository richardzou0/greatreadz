import { NextResponse } from "next/server";
import { findOpenLibraryBook } from "@/lib/openlibrary";

// One book by exact title and author, for quiz picks that aren't in the catalogue yet.
export async function GET(request: Request) {
  const p = new URL(request.url).searchParams;
  const title = p.get("title")?.slice(0, 200) ?? "";
  const author = p.get("author")?.slice(0, 120) ?? "";
  if (!title) return NextResponse.json(null);
  const book = await findOpenLibraryBook(title, author);
  return NextResponse.json(book, { headers: { "Cache-Control": "public, s-maxage=604800, stale-while-revalidate=604800" } });
}
