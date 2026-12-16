// Series and collections, in reading order. Books already in the catalogue use their slug;
// the rest are looked up on Open Library when the series page opens.
import type { Book } from "./data";
import { normalize } from "./search";

export type SeriesEntry = { title: string; slug?: string };
export type Series = { slug: string; name: string; author: string; kind: "series" | "collection"; books: SeriesEntry[] };

export const SERIES: Series[] = [
  {
    slug: "red-rising", name: "Red Rising", author: "Pierce Brown", kind: "series",
    books: [
      { title: "Red Rising", slug: "red-rising" }, { title: "Golden Son", slug: "golden-son" },
      { title: "Morning Star", slug: "morning-star" }, { title: "Iron Gold", slug: "iron-gold" },
      { title: "Dark Age", slug: "dark-age" }, { title: "Light Bringer", slug: "light-bringer" },
    ],
  },
  {
    slug: "different-seasons", name: "Different Seasons", author: "Stephen King", kind: "collection",
    books: [
      { title: "Rita Hayworth and Shawshank Redemption", slug: "rita-hayworth" }, { title: "Apt Pupil", slug: "apt-pupil" },
      { title: "The Body", slug: "the-body" }, { title: "The Breathing Method", slug: "the-breathing-method" },
    ],
  },
  {
    slug: "a-song-of-ice-and-fire", name: "A Song of Ice and Fire", author: "George R. R. Martin", kind: "series",
    books: [
      { title: "A Game of Thrones", slug: "a-game-of-thrones" }, { title: "A Clash of Kings", slug: "a-clash-of-kings" },
      { title: "A Storm of Swords", slug: "a-storm-of-swords" }, { title: "A Feast for Crows", slug: "a-feast-for-crows" },
      { title: "A Dance with Dragons", slug: "a-dance-with-dragons" },
    ],
  },
  {
    slug: "empire-of-the-vampire", name: "Empire of the Vampire", author: "Jay Kristoff", kind: "series",
    books: [{ title: "Empire of the Vampire", slug: "empire-of-the-vampire" }, { title: "Empire of the Damned" }],
  },
  {
    slug: "mistborn", name: "Mistborn", author: "Brandon Sanderson", kind: "series",
    books: [{ title: "The Final Empire", slug: "mistborn" }, { title: "The Well of Ascension" }, { title: "The Hero of Ages" }],
  },
  {
    slug: "the-hunger-games", name: "The Hunger Games", author: "Suzanne Collins", kind: "series",
    books: [{ title: "The Hunger Games", slug: "the-hunger-games" }, { title: "Catching Fire" }, { title: "Mockingjay" }],
  },
  {
    slug: "the-poppy-war", name: "The Poppy War", author: "R. F. Kuang", kind: "series",
    books: [{ title: "The Poppy War", slug: "the-poppy-war" }, { title: "The Dragon Republic" }, { title: "The Burning God" }],
  },
  {
    slug: "the-empyrean", name: "The Empyrean", author: "Rebecca Yarros", kind: "series",
    books: [{ title: "Fourth Wing", slug: "fourth-wing" }, { title: "Iron Flame" }, { title: "Onyx Storm" }],
  },
  {
    slug: "the-first-law", name: "The First Law", author: "Joe Abercrombie", kind: "series",
    books: [{ title: "The Blade Itself", slug: "the-blade-itself" }, { title: "Before They Are Hanged" }, { title: "Last Argument of Kings" }],
  },
  {
    slug: "the-kingkiller-chronicle", name: "The Kingkiller Chronicle", author: "Patrick Rothfuss", kind: "series",
    books: [{ title: "The Name of the Wind", slug: "the-name-of-the-wind" }, { title: "The Wise Man's Fear" }],
  },
  {
    slug: "dune", name: "Dune", author: "Frank Herbert", kind: "series",
    books: [
      { title: "Dune", slug: "dune" }, { title: "Dune Messiah" }, { title: "Children of Dune" },
      { title: "God Emperor of Dune" }, { title: "Heretics of Dune" }, { title: "Chapterhouse: Dune" },
    ],
  },
];

export const getSeries = (slug: string) => SERIES.find((s) => s.slug === slug);

const surname = (name: string) => normalize(name).split(" ").pop();
const plainTitle = (t: string) => normalize(t).replace(/^(the|a|an) /, "");

/** Which series a book belongs to, and where. Works for found books too, by title and author. */
export function seriesOf(book: Pick<Book, "slug" | "title" | "author">) {
  for (const series of SERIES) {
    const index = series.books.findIndex(
      (e) =>
        e.slug === book.slug ||
        (surname(book.author) === surname(series.author) &&
          [plainTitle(e.title), plainTitle(`${series.name} ${e.title}`)].includes(plainTitle(book.title)))
    );
    if (index >= 0) return { series, number: index + 1 };
  }
  return null;
}
