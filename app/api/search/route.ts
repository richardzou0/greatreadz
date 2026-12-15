import { NextResponse } from "next/server";
import { searchOpenLibrary } from "@/lib/openlibrary";

// Search any book on Open Library, typo-tolerant. Cached at the edge, since book data barely changes.
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams.get("q")?.trim().slice(0, 120) ?? "";
  if (q.length < 2) return NextResponse.json({ results: [], showingResultsFor: null });
  const data = await searchOpenLibrary(q);
  return NextResponse.json(data, { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } });
}
