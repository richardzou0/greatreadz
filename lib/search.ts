// Typo-tolerant matching, shared by the search panel (books already on Greatreadz)
// and the server search route (re-ranking Open Library results).

const STOPWORDS = new Set(["a", "an", "the", "of", "if", "and", "in", "on", "to", "for", "by", "at", "is", "or", "with", "from"]);

/** Lowercase, no accents or punctuation, single spaces. */
export function normalize(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const tokens = (text: string) => normalize(text).split(" ").filter(Boolean);
/** Words that carry meaning: drops filler words and 1–2 letter typos like "if" for "of". */
export const keyWords = (text: string) => tokens(text).filter((t) => !STOPWORDS.has(t) && t.length > 2);

function editDistance(a: string, b: string) {
  if (a === b) return 0;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = tmp;
    }
  }
  return prev[b.length];
}

/** How alike two words are, 0–1. Prefixes count ("mist" ≈ "mistborn") so results show while typing. */
function wordSimilarity(q: string, w: string) {
  if (q === w) return 1;
  if (w.startsWith(q) && q.length >= 3) return 0.9;
  const d = editDistance(q, w);
  const allowed = q.length <= 4 ? 1 : q.length <= 7 ? 2 : 3;
  return d <= allowed ? 1 - d / Math.max(q.length, w.length) : 0;
}

/**
 * How well a book's title (and author) matches what was typed, 0–1.
 * Mostly "did every word I typed turn up?", with a little credit for not having lots of extra words.
 */
export function matchScore(query: string, title: string, author = "") {
  const q = keyWords(query);
  if (!q.length) return 0;
  const titleWords = keyWords(title);
  const authorWords = keyWords(author);
  const words = [...titleWords, ...authorWords];
  if (!words.length) return 0;

  let found = 0;
  let total = 0;
  for (const t of q) {
    const best = Math.max(0, ...words.map((w) => wordSimilarity(t, w)));
    found += best * t.length;
    total += t.length;
  }
  const recall = found / total;
  // Precision against the title only, so "Shadow of the Gods" beats "American Gods and Shadows of Everything"
  const titleHits = titleWords.filter((w) => q.some((t) => wordSimilarity(t, w) >= 0.6)).length;
  const precision = titleWords.length ? titleHits / titleWords.length : 0;
  return 0.78 * recall + 0.22 * precision;
}

/** True when the top result reads differently from what was typed (so we say "Showing results for …"). */
export function isCorrection(query: string, title: string) {
  const strip = (s: string) => normalize(s).replace(/^(the|a|an) /, "");
  return strip(query) !== strip(title) && !strip(title).startsWith(strip(query));
}
