import { NextResponse } from "next/server";
import { getChapters } from "@/lib/openlibrary";

// A book's chapter list (when Open Library has one), so the log sheet can jump to a chapter's page.
export async function GET(request: Request) {
  const p = new URL(request.url).searchParams;
  const slug = p.get("slug")?.slice(0, 80) ?? "";
  const title = p.get("title")?.slice(0, 200) ?? "";
  const author = p.get("author")?.slice(0, 120) ?? "";
  const pages = Number(p.get("pages")) || 0;
  if (!slug || !title) return NextResponse.json(null);
  const data = await getChapters(slug, title, author, pages);
  return NextResponse.json(data, { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" } });
}
