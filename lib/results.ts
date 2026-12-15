// Turns the raw per-tester facts from the database into the numbers on /admin/results.

export type RawTester = {
  id: string;
  email: string;
  signed_up_at: string;
  first_book_at: string | null;
  third_book_at: string | null;
  books_added: number;
  recommendation_clicks: number;
  session_days: string[]; // tester's local dates, "YYYY-MM-DD"
};

export type Tester = {
  email: string;
  signedUpAt: string;
  minutesToFirstBook: number | null;
  threeBooksDayOne: boolean;
  recommendationClicks: number;
  returnedWithin7Days: boolean;
  booksAdded: number;
};

const DAY = 864e5;
const dayNumber = (d: string) => Date.parse(`${d}T00:00:00Z`) / DAY;

export function summariseTesters(raw: RawTester[]) {
  const testers: Tester[] = raw.map((t) => {
    const signedUp = Date.parse(t.signed_up_at);
    const firstBook = t.first_book_at ? Date.parse(t.first_book_at) : null;
    const thirdBook = t.third_book_at ? Date.parse(t.third_book_at) : null;
    // "Day one" = the first 24 hours after signing up
    const threeBooksDayOne = thirdBook !== null && thirdBook - signedUp <= DAY;
    // "Returned": opened the app on a later calendar day (their own timezone), within 7 days of the first one
    const days = [...t.session_days].sort();
    const first = days.length ? dayNumber(days[0]) : Math.floor(signedUp / DAY);
    const returnedWithin7Days = days.some((d) => dayNumber(d) > first && dayNumber(d) <= first + 7);
    return {
      email: t.email,
      signedUpAt: t.signed_up_at,
      minutesToFirstBook: firstBook === null ? null : Math.max(0, Math.round((firstBook - signedUp) / 6e4)),
      threeBooksDayOne,
      recommendationClicks: Number(t.recommendation_clicks),
      returnedWithin7Days,
      booksAdded: Number(t.books_added),
    };
  });

  const total = testers.length;
  const firstBook = testers.filter((t) => t.minutesToFirstBook !== null);
  const minutes = firstBook.map((t) => t.minutesToFirstBook!).sort((a, b) => a - b);
  const median = minutes.length ? minutes[Math.floor((minutes.length - 1) / 2)] : null;

  // Funnel: each step only counts people who also made every step before it
  const steps = [
    { label: "Signed up", test: () => true },
    { label: "Added a first book", test: (t: Tester) => t.minutesToFirstBook !== null },
    { label: "Reached 3 books on day one", test: (t: Tester) => t.threeBooksDayOne },
    { label: "Clicked a recommendation", test: (t: Tester) => t.recommendationClicks > 0 },
    { label: "Came back within 7 days", test: (t: Tester) => t.returnedWithin7Days },
  ];
  let remaining = testers;
  const funnel = steps.map((s) => {
    remaining = remaining.filter(s.test);
    return { label: s.label, count: remaining.length };
  });
  const drops = funnel.slice(1).map((s, i) => ({ step: s.label, lost: funnel[i].count - s.count }));
  const biggestDrop = drops.reduce<(typeof drops)[number] | null>((max, d) => (d.lost > 0 && (!max || d.lost > max.lost) ? d : max), null);

  return {
    total,
    totals: {
      signedUp: total,
      firstBook: firstBook.length,
      medianMinutesToFirstBook: median,
      threeBooksDayOne: testers.filter((t) => t.threeBooksDayOne).length,
      clickedRecommendation: testers.filter((t) => t.recommendationClicks > 0).length,
      returnedWithin7Days: testers.filter((t) => t.returnedWithin7Days).length,
    },
    funnel,
    biggestDrop,
    testers,
  };
}

export type Results = ReturnType<typeof summariseTesters>;
