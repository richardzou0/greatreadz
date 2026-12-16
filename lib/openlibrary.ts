// Any book, via Open Library (openlibrary.org): free, non-profit, no key needed.
// Books found there get the slug "ol-<work id>", e.g. "ol-OL20030513W".
import type { Book } from "./data";
import { isCorrection, keyWords, matchScore, normalize } from "./search";

const UA = "Greatreadz/1.0 (portfolio concept; richard@designsbyrich.com)";
const FIELDS = [
  "key", "title", "author_name", "first_publish_year", "number_of_pages_median", "cover_i", "edition_count",
  "ratings_average", "ratings_count", "ratings_count_1", "ratings_count_2", "ratings_count_3", "ratings_count_4",
  "ratings_count_5", "subject",
].join(",");

type Doc = {
  key: string;
  title?: string;
  author_name?: string[];
  first_publish_year?: number;
  number_of_pages_median?: number;
  cover_i?: number;
  edition_count?: number;
  ratings_average?: number;
  ratings_count?: number;
  ratings_count_1?: number;
  ratings_count_2?: number;
  ratings_count_3?: number;
  ratings_count_4?: number;
  ratings_count_5?: number;
  subject?: string[];
};

/** A book from Open Library, in the small shape the app stores and passes around. */
export type ExternalBook = {
  slug: string;
  title: string;
  author: string;
  year: number | null;
  pages: number | null;
  coverId: number | null;
  ratings: { avg: number; count: number; counts: [number, number, number, number, number] } | null;
  subjects: string[];
  blurb?: string;
};

const workId = (key: string) => key.replace("/works/", "");
export const isExternal = (slug: string) => slug.startsWith("ol-");

function toExternal(d: Doc): ExternalBook {
  const counts = [d.ratings_count_1, d.ratings_count_2, d.ratings_count_3, d.ratings_count_4, d.ratings_count_5].map((n) => n ?? 0) as [
    number, number, number, number, number,
  ];
  return {
    slug: `ol-${workId(d.key)}`,
    title: d.title ?? "Untitled",
    author: d.author_name?.[0] ?? "Unknown author",
    year: d.first_publish_year ?? null,
    pages: d.number_of_pages_median ?? null,
    coverId: d.cover_i ?? null,
    ratings: d.ratings_count ? { avg: d.ratings_average ?? 0, count: d.ratings_count, counts } : null,
    subjects: (d.subject ?? []).slice(0, 25),
  };
}

async function query(params: Record<string, string>) {
  const url = `https://openlibrary.org/search.json?${new URLSearchParams({ ...params, fields: FIELDS, limit: "20" })}`;
  try {
    const res = await fetch(url, { headers: { "User-Agent": UA }, next: { revalidate: 86400 } });
    if (!res.ok) return [];
    return ((await res.json()).docs ?? []) as Doc[];
  } catch {
    return [];
  }
}

/**
 * Typo-tolerant search. Open Library can't fix spelling itself, so we ask it several ways at once:
 * as typed, without filler words ("shadow if the gods" → "shadow gods"), by the first letters
 * of each word ("shaddow" → "shad*"), and by the longest word alone. Then we re-rank everything
 * by how closely it matches what was typed.
 */
export async function searchOpenLibrary(q: string) {
  const words = keyWords(q);
  const relaxed = words.join(" ");
  // Short beginnings survive most typos: "shaddow" → "shad*", "marry" → "mar*", "gods" → "god*"
  const stems = words.map((w) => w.slice(0, w.length <= 5 ? 3 : 4) + "*").join(" ");
  // Longer beginnings for long words, when the typo is near the end: "mistbron" → "mistb*"
  const longStems = words.map((w) => w.slice(0, Math.max(3, Math.ceil(w.length * 0.6))) + "*").join(" ");
  const longest = [...words].sort((a, b) => b.length - a.length)[0];
  type Params = Record<string, string>;
  const variants = ([
    { q },
    relaxed !== normalize(q) ? { q: relaxed } : null,
    stems ? { q: `title:(${stems})` } : null,
    stems ? { q: stems } : null, // any field, for misspelled authors ("john gwyne")
    longStems && longStems !== stems ? { q: longStems, sort: "readinglog" } : null,
    // The longest word on its own, most-read first: "pierce brwn" still finds Pierce Brown
    words.length > 1 ? { q: longest, sort: "readinglog" } : null,
  ] as (Params | null)[]).filter((v): v is Params => !!v);
  const batches = await Promise.all(variants.map((v) => query(v)));

  const seen = new Map<string, Doc>();
  for (const doc of batches.flat()) {
    // Skip placeholder records like "Untitled John Gwynne 1"
    if (doc.key && doc.title && !/^untitled\b/i.test(doc.title) && !seen.has(doc.key)) seen.set(doc.key, doc);
  }

  const ranked = [...seen.values()]
    .map((d) => {
      const text = matchScore(q, d.title!, d.author_name?.[0]);
      // A little weight for popular books breaks ties (e.g. two books called "The Shadow of the Gods")
      const popularity = Math.min(1, Math.log10(1 + (d.edition_count ?? 0)) / 2 + Math.log10(1 + (d.ratings_count ?? 0)) / 4);
      return { d, text, score: text * 0.85 + popularity * 0.15 };
    })
    .filter((r) => r.text >= 0.45)
    .sort((a, b) => b.score - a.score)
    .slice(0, 12);

  // Say what we searched for when it differs from what was typed: a corrected title, or "books by" a corrected author
  const top = ranked[0];
  let showingResultsFor: string | null = null;
  if (top) {
    const author = top.d.author_name?.[0] ?? "";
    const byTitle = matchScore(q, top.d.title!);
    const byAuthor = matchScore(q, "", author);
    if (byTitle >= byAuthor && byTitle >= 0.75 && isCorrection(q, top.d.title!)) showingResultsFor = top.d.title!;
    else if (byAuthor > byTitle && byAuthor >= 0.6 && isCorrection(q, author)) showingResultsFor = `books by ${author}`;
  }
  return { results: ranked.map((r) => toExternal(r.d)), showingResultsFor };
}

/** Everything a book page needs about one Open Library book (cached for a day). */
export async function getOpenLibraryBook(slug: string): Promise<ExternalBook | null> {
  if (!isExternal(slug)) return null;
  const id = slug.slice(3);
  if (!/^OL\d+W$/.test(id)) return null;
  const [docs, work] = await Promise.all([
    query({ q: `key:/works/${id}` }),
    fetch(`https://openlibrary.org/works/${id}.json`, { headers: { "User-Agent": UA }, next: { revalidate: 86400 } })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),
  ]);
  const doc = docs[0];
  if (!doc) return null;
  const book = toExternal(doc);
  const raw = typeof work?.description === "string" ? work.description : work?.description?.value;
  if (raw) book.blurb = cleanDescription(raw);
  return book;
}

/** Open Library descriptions often carry markdown links, source notes and very long text. */
function cleanDescription(text: string) {
  const plain = text
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\r/g, "")
    .split(/\n-{3,}|\n\s*\(?Source:|\n\s*Contains:/i)[0]
    .replace(/\s+/g, " ")
    .trim();
  if (plain.length <= 420) return plain;
  const cut = plain.slice(0, 420);
  return cut.slice(0, cut.lastIndexOf(". ") + 1 || cut.lastIndexOf(" ")) + (cut.lastIndexOf(". ") > 0 ? "" : "…");
}

// ——— Turning an Open Library book into a Greatreadz book ———

// Stand-in cover colours (used for spines, and when a book has no cover image)
const PALETTE: [string, string][] = [
  ["#3e5c76", "#f4efe6"], ["#8c3b3b", "#f6ede3"], ["#5e7f6e", "#f4f1e8"], ["#4b3a5c", "#f0e8f5"], ["#6b4f2e", "#f3e9d8"],
  ["#24435a", "#eaf0f2"], ["#c9a66b", "#2a2118"], ["#4a4f45", "#ece6d8"], ["#7b2d2d", "#f5e6e2"], ["#2f4a45", "#e6efec"],
];
const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

// Rough moods from Open Library subjects, so found books join in on recommendations and taste stats
const MOOD_HINTS: [string, RegExp][] = [
  ["Dark", /horror|dark|grim|death|murder|war|dystop|crime|gothic|vampire|thriller/],
  ["Tense", /thriller|suspense|mystery|crime|detective|espionage|spy|horror/],
  ["Adventurous", /adventure|fantasy|quest|epic|science fiction|space|action|sword|dragon/],
  ["Funny", /humou?r|comic|satire|funny|comedy/],
  ["Hopeful", /inspir|self-help|hope|uplift|personal growth|success|motivat|romance/],
  ["Emotional", /romance|love|grief|family|friendship|coming of age|loss/],
  ["Reflective", /philosoph|memoir|biograph|literary|psycholog|history|essays|spiritual/],
];

export function toBook(e: ExternalBook): Book {
  const [cover, coverInk] = PALETTE[hash(e.slug) % PALETTE.length];
  const subjects = e.subjects.join(" ").toLowerCase();
  const moods = MOOD_HINTS.filter(([, re]) => re.test(subjects)).map(([m]) => m).slice(0, 3);
  const surname = e.author.split(" ").pop() ?? e.author;
  const initials = e.author.split(" ").slice(0, -1).map((p) => p[0] + ".").join(" ");
  return {
    slug: e.slug,
    title: e.title,
    author: e.author,
    shortAuthor: initials ? `${initials} ${surname}` : surname,
    year: e.year ?? 0,
    pages: e.pages ?? 320,
    cover,
    coverInk,
    moods: moods.length ? moods : ["Reflective"],
    blurb: e.blurb ?? "",
    coverUrl: e.coverId ? `https://covers.openlibrary.org/b/id/${e.coverId}-L.jpg` : undefined,
    community: e.ratings && e.ratings.count
      ? {
          avg: e.ratings.avg,
          count: e.ratings.count,
          bars: [...e.ratings.counts].reverse().map((c) => Math.round((c / e.ratings!.count) * 100)) as [number, number, number, number, number],
        }
      : undefined,
    external: true,
  };
}

/** One specific book, by its exact title and author (used to fill in series). Cached for a day. */
export async function findOpenLibraryBook(title: string, author: string): Promise<ExternalBook | null> {
  const docs = await query({ title, author });
  const best = docs
    .filter((d) => d.title && !/^untitled\b/i.test(d.title))
    .map((d) => ({ d, s: matchScore(title, d.title!) + (d.edition_count ?? 0) / 10000 }))
    .sort((a, b) => b.s - a.s)[0];
  return best && best.s >= 0.75 ? toExternal(best.d) : null;
}

export type Chapters = { chapters: { label: string; page: number }[]; editionPages: number } | null;

/**
 * A book's chapters with page numbers, from whichever Open Library edition lists them.
 * Few editions do, so this is often null. Page numbers belong to that edition; callers scale them.
 */
export async function getChapters(slug: string, title: string, author: string, pages: number): Promise<Chapters> {
  const init = { headers: { "User-Agent": UA }, next: { revalidate: 604800 } };
  let work = isExternal(slug) ? `/works/${slug.slice(3)}` : null;
  if (!work) work = (await query({ title, author }))[0]?.key ?? null;
  if (!work || !/^\/works\/OL\d+W$/.test(work)) return null;

  type Toc = { title?: string; label?: string; pagenum?: string; level?: number };
  type Edition = { table_of_contents?: Toc[]; number_of_pages?: number };
  const res = await fetch(`https://openlibrary.org${work}/editions.json?limit=200`, init).catch(() => null);
  if (!res?.ok) return null;
  const editions = ((await res.json()).entries ?? []) as Edition[];

  let best: Chapters = null;
  for (const ed of editions) {
    const rows = (ed.table_of_contents ?? [])
      .map((t) => ({ label: (t.title || t.label || "").trim(), page: Number(t.pagenum) }))
      .filter((t) => t.label && Number.isInteger(t.page) && t.page > 0)
      .filter((t, i, all) => i === 0 || t.page >= all[i - 1].page);
    if (rows.length < 4 || rows.length <= (best?.chapters.length ?? 0)) continue;
    const editionPages = Math.max(ed.number_of_pages ?? 0, rows[rows.length - 1].page);
    // Skip omnibus and large-print editions: their page numbers wouldn't map onto a normal copy
    if (pages && (editionPages < pages * 0.7 || editionPages > pages * 1.4)) continue;
    best = { chapters: rows.slice(0, 150), editionPages };
  }
  return best;
}
