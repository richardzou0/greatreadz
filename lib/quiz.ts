// "Recommend a book": a short branching quiz. The first answer (genre) decides which follow-up
// questions appear; every answer then nudges a score for each book in the reading list below.

export type Answers = Record<string, string>;
export type Option = { value: string; label: string; hint?: string; reason?: string };
export type Question = {
  id: string;
  prompt: string;
  options: Option[];
  /** Only asked when this returns true (that's what makes it a tree) */
  when?: (a: Answers) => boolean;
};

const genre = (...g: string[]) => (a: Answers) => g.includes(a.genre);
const ANY: Option = { value: "any", label: "No preference" };

export const QUESTIONS: Question[] = [
  {
    id: "genre",
    prompt: "What are you in the mood for?",
    options: [
      { value: "fantasy", label: "Fantasy", hint: "Magic, other worlds, quests" },
      { value: "scifi", label: "Science fiction", hint: "Space, the future, big what-ifs" },
      { value: "horror", label: "Horror", hint: "Something to keep the lights on for" },
      { value: "thriller", label: "Mystery & thriller", hint: "Who did it, and why" },
      { value: "romance", label: "Romance", hint: "Falling for someone" },
      { value: "literary", label: "Literary fiction", hint: "Character-driven stories" },
      { value: "true", label: "True stories", hint: "Memoir and nonfiction" },
      { value: "surprise", label: "Surprise me", hint: "Any genre" },
    ],
  },

  // ——— Fantasy ———
  {
    id: "world",
    prompt: "What kind of fantasy?",
    when: genre("fantasy"),
    options: [
      { value: "high", label: "High fantasy", hint: "A whole new world, kingdoms and quests", reason: "High fantasy" },
      { value: "ours", label: "Our world, with magic in it", hint: "Hidden schools, secret societies", reason: "Magic in our world" },
      { value: "grim", label: "Dark and brutal", hint: "Grimdark: morally grey, high body count", reason: "Grimdark" },
      { value: "cozy", label: "Cozy and low-stakes", hint: "Found family, good food, no world ending", reason: "Cozy fantasy" },
    ],
  },
  {
    id: "magic",
    prompt: "How should the magic or power system work?",
    when: genre("fantasy"),
    options: [
      { value: "soft", label: "Easy to follow", hint: "Wonder over rules: it just works", reason: "Easy-going magic" },
      { value: "hard", label: "Complex, with clear rules", hint: "A power system you can figure out", reason: "Complex power system" },
      { value: "low", label: "Barely any magic", hint: "Politics and swords first", reason: "Low magic" },
      ANY,
    ],
  },
  {
    id: "lore",
    prompt: "How much world-building?",
    when: (a) => a.genre === "fantasy" && a.world !== "cozy",
    options: [
      { value: "deep", label: "Deep world-building", hint: "Maps, histories, languages", reason: "Deep world-building" },
      { value: "light", label: "Just enough to follow", hint: "Straight into the story", reason: "Light on lore" },
      ANY,
    ],
  },
  {
    id: "romantasy",
    prompt: "Romance in your fantasy?",
    when: genre("fantasy"),
    options: [
      { value: "yes", label: "Front and centre", hint: "Romantasy", reason: "Romantasy" },
      { value: "no", label: "Keep it in the background", reason: "Story first" },
      ANY,
    ],
  },

  // ——— Science fiction ———
  {
    id: "setting",
    prompt: "Where should it happen?",
    when: genre("scifi"),
    options: [
      { value: "earth", label: "Contained to Earth", hint: "Near future, our planet", reason: "Set on Earth" },
      { value: "space", label: "Out in space", hint: "Ships, planets, aliens", reason: "Set in space" },
      ANY,
    ],
  },
  {
    id: "science",
    prompt: "How much real science?",
    when: genre("scifi"),
    options: [
      { value: "hard", label: "Real science, worked out", hint: "The maths checks out", reason: "Hard science" },
      { value: "soft", label: "It's about the people", hint: "Science as the backdrop", reason: "People-first sci-fi" },
      ANY,
    ],
  },

  // ——— Horror ———
  {
    id: "scare",
    prompt: "What scares you best?",
    when: genre("horror"),
    options: [
      { value: "super", label: "Ghosts and the supernatural", reason: "Supernatural" },
      { value: "human", label: "People are the real monsters", reason: "Human monsters" },
      ANY,
    ],
  },

  // ——— Mystery & thriller ———
  {
    id: "kind",
    prompt: "What kind of thriller?",
    when: genre("thriller"),
    options: [
      { value: "whodunit", label: "A puzzle to solve", hint: "Classic whodunit", reason: "Whodunit" },
      { value: "psych", label: "Psychological", hint: "Who can you trust?", reason: "Psychological" },
      { value: "action", label: "Non-stop action", hint: "Chases and countdowns", reason: "Action-packed" },
      { value: "cozy", label: "Cozy mystery", hint: "Murder, but make it charming", reason: "Cozy mystery" },
    ],
  },

  // ——— Romance ———
  {
    id: "burn",
    prompt: "How should the romance build?",
    when: genre("romance"),
    options: [
      { value: "slowburn", label: "Slow burn", hint: "Make me wait for it", reason: "Slow burn" },
      { value: "fastburn", label: "Falls fast", hint: "Sparks from page one", reason: "Falls fast" },
      ANY,
    ],
  },
  {
    id: "heat",
    prompt: "Heat level?",
    when: genre("romance"),
    options: [
      { value: "sweet", label: "Sweet", hint: "Closed door", reason: "Sweet" },
      { value: "heat", label: "Some heat", reason: "Some heat" },
      ANY,
    ],
  },

  // ——— Literary ———
  {
    id: "feel",
    prompt: "How do you want to feel at the end?",
    when: genre("literary"),
    options: [
      { value: "uplift", label: "Uplifted", reason: "Uplifting" },
      { value: "bitter", label: "Bittersweet", reason: "Bittersweet" },
      { value: "heavy", label: "Haunted for days", reason: "Haunting" },
    ],
  },

  // ——— True stories ———
  {
    id: "about",
    prompt: "What kind of true story?",
    when: genre("true"),
    options: [
      { value: "odds", label: "Beating the odds", reason: "Against the odds" },
      { value: "funny", label: "Funny and warm", reason: "Funny" },
      { value: "adventure", label: "Adventure and survival", reason: "Adventure" },
      { value: "ideas", label: "Ideas I can use", reason: "Useful ideas" },
    ],
  },

  // ——— Everyone ———
  {
    id: "pace",
    prompt: "How should it move?",
    options: [
      { value: "slow", label: "Slow burn", hint: "Takes its time, rewards patience", reason: "Slow burn" },
      { value: "steady", label: "Steady", hint: "Builds as it goes", reason: "Steady pace" },
      { value: "fast", label: "Fast all the way through", hint: "Hard to put down", reason: "Fast-paced" },
      ANY,
    ],
  },
  {
    id: "effort",
    prompt: "Easy read or hard read?",
    options: [
      { value: "easy", label: "Easy read", hint: "Turn your brain to cruise", reason: "Easy read" },
      { value: "medium", label: "Somewhere in between", reason: "Medium read" },
      { value: "hard", label: "Hard read", hint: "Dense, rewarding, a project", reason: "Challenging read" },
      ANY,
    ],
  },
  {
    id: "tone",
    prompt: "How dark can it get?",
    when: (a) => a.genre !== "horror" && a.world !== "cozy" && a.world !== "grim" && a.kind !== "cozy",
    options: [
      { value: "light", label: "Wholesome", hint: "Kind, warm, hopeful", reason: "Wholesome" },
      { value: "mixed", label: "A bit of both", reason: "Light and dark" },
      { value: "dark", label: "Dark", hint: "Violence, grief, moral rot", reason: "Dark" },
      ANY,
    ],
  },
  {
    id: "heart",
    prompt: "Heartbreak?",
    options: [
      { value: "0", label: "No heartbreak, please", reason: "No heartbreak" },
      { value: "1", label: "A little is fine", reason: "A little heartbreak" },
      { value: "2", label: "Break my heart", reason: "Heartbreaking" },
    ],
  },
  {
    id: "twists",
    prompt: "Twists?",
    options: [
      { value: "2", label: "Twists and turns", hint: "Keep me guessing", reason: "Twists and turns" },
      { value: "1", label: "A few surprises", reason: "A few surprises" },
      { value: "0", label: "Straightforward", hint: "No rug-pulls", reason: "Straightforward" },
      ANY,
    ],
  },
  {
    id: "length",
    prompt: "How long?",
    options: [
      { value: "short", label: "Under 350 pages", reason: "Under 350 pages" },
      { value: "mid", label: "350 to 600 pages", reason: "350–600 pages" },
      { value: "long", label: "A big one, 600+", reason: "A big one" },
      ANY,
    ],
  },
];

/** The questions still to ask, in order, given the answers so far. */
export const pathFor = (a: Answers) => QUESTIONS.filter((q) => !q.when || q.when(a));

// ——— The reading list ———
// Tags: pace (slow/steady/fast), effort (easy/medium/hard), tone (light/mixed/dark),
// heart0–2 (heartbreak), twist0–2, plus genre-specific tags matching the answers above.

export type QuizBook = { title: string; author: string; pages: number; genre: string; tags: Set<string>; slug?: string; after?: string };

function b(title: string, author: string, pages: number, genre: string, tags: string, slug?: string, after?: string): QuizBook {
  return { title, author, pages, genre, tags: new Set(tags.split(" ")), slug, after };
}

export const READING_LIST: QuizBook[] = [
  // Fantasy
  b("Mistborn: The Final Empire", "Brandon Sanderson", 541, "fantasy", "steady medium mixed heart1 twist2 high hard deep", "mistborn"),
  b("The Way of Kings", "Brandon Sanderson", 1007, "fantasy", "slow hard mixed heart1 twist2 high hard deep"),
  b("The Name of the Wind", "Patrick Rothfuss", 662, "fantasy", "slow medium mixed heart1 twist0 high hard deep", "the-name-of-the-wind"),
  b("A Game of Thrones", "George R. R. Martin", 694, "fantasy", "slow hard dark heart2 twist2 high low deep", "a-game-of-thrones"),
  b("The Blade Itself", "Joe Abercrombie", 515, "fantasy", "steady medium dark heart1 twist1 grim soft light", "the-blade-itself"),
  b("The Poppy War", "R. F. Kuang", 530, "fantasy", "steady medium dark heart2 twist1 grim soft deep", "the-poppy-war"),
  b("Empire of the Vampire", "Jay Kristoff", 736, "fantasy", "slow medium dark heart2 twist1 grim soft deep", "empire-of-the-vampire"),
  b("The Shadow of the Gods", "John Gwynne", 512, "fantasy", "steady medium dark heart1 twist1 grim soft deep"),
  b("Fourth Wing", "Rebecca Yarros", 498, "fantasy", "fast easy mixed heart1 twist2 high soft light rom", "fourth-wing"),
  b("A Court of Thorns and Roses", "Sarah J. Maas", 419, "fantasy", "steady easy mixed heart1 twist1 high soft light rom"),
  b("The Hobbit", "J. R. R. Tolkien", 310, "fantasy", "steady easy light heart0 twist0 high soft deep"),
  b("Legends & Lattes", "Travis Baldree", 296, "fantasy", "slow easy light heart0 twist0 cozy low light"),
  b("The House in the Cerulean Sea", "T. J. Klune", 394, "fantasy", "steady easy light heart0 twist0 cozy ours soft light rom"),
  b("Harry Potter and the Sorcerer's Stone", "J. K. Rowling", 309, "fantasy", "steady easy light heart0 twist1 ours soft light"),
  b("Jonathan Strange & Mr Norrell", "Susanna Clarke", 782, "fantasy", "slow hard mixed heart1 twist1 ours hard deep"),
  b("The Night Circus", "Erin Morgenstern", 387, "fantasy", "slow medium light heart1 twist1 ours soft light rom"),
  b("Six of Crows", "Leigh Bardugo", 465, "fantasy", "fast medium mixed heart1 twist2 high soft light"),
  b("The Lies of Locke Lamora", "Scott Lynch", 499, "fantasy", "steady medium dark heart2 twist2 high low deep"),
  b("Piranesi", "Susanna Clarke", 272, "fantasy", "slow medium light heart1 twist2 ours soft light"),
  b("Assassin's Apprentice", "Robin Hobb", 435, "fantasy", "slow medium mixed heart2 twist1 high soft deep"),
  b("The Fifth Season", "N. K. Jemisin", 468, "fantasy", "steady hard dark heart2 twist2 high hard deep"),
  b("The Priory of the Orange Tree", "Samantha Shannon", 827, "fantasy", "slow medium mixed heart1 twist1 high soft deep rom"),
  b("Circe", "Madeline Miller", 393, "fantasy", "slow medium mixed heart2 twist0 ours soft light"),
  b("Uprooted", "Naomi Novik", 435, "fantasy", "steady medium mixed heart1 twist1 high soft light rom"),

  // Science fiction
  b("Project Hail Mary", "Andy Weir", 476, "scifi", "fast easy light heart1 twist2 space hard", "project-hail-mary"),
  b("The Martian", "Andy Weir", 369, "scifi", "fast easy light heart0 twist0 space hard"),
  b("Dune", "Frank Herbert", 412, "scifi", "slow hard dark heart1 twist1 space soft", "dune"),
  b("Ender's Game", "Orson Scott Card", 324, "scifi", "fast medium dark heart1 twist2 space soft", "enders-game"),
  b("Red Rising", "Pierce Brown", 382, "scifi", "fast medium dark heart2 twist2 space soft", "red-rising"),
  b("Iron Gold", "Pierce Brown", 600, "scifi", "steady medium dark heart2 twist2 space soft", "iron-gold", "morning-star"),
  b("Dark Matter", "Blake Crouch", 342, "scifi", "fast easy mixed heart1 twist2 earth soft"),
  b("Recursion", "Blake Crouch", 326, "scifi", "fast easy mixed heart2 twist2 earth soft"),
  b("The Three-Body Problem", "Liu Cixin", 400, "scifi", "slow hard dark heart1 twist2 earth hard"),
  b("Children of Time", "Adrian Tchaikovsky", 600, "scifi", "slow medium mixed heart1 twist1 space hard"),
  b("The Long Way to a Small, Angry Planet", "Becky Chambers", 404, "scifi", "slow easy light heart0 twist0 space soft"),
  b("Leviathan Wakes", "James S. A. Corey", 561, "scifi", "fast medium dark heart1 twist2 space hard"),
  b("Hyperion", "Dan Simmons", 482, "scifi", "slow hard dark heart2 twist2 space soft"),
  b("Klara and the Sun", "Kazuo Ishiguro", 303, "scifi", "slow medium mixed heart2 twist0 earth soft"),
  b("Never Let Me Go", "Kazuo Ishiguro", 288, "scifi", "slow medium dark heart2 twist1 earth soft"),
  b("Station Eleven", "Emily St. John Mandel", 333, "scifi", "slow medium mixed heart1 twist1 earth soft"),
  b("Ready Player One", "Ernest Cline", 374, "scifi", "fast easy light heart0 twist1 earth soft"),
  b("The Hunger Games", "Suzanne Collins", 374, "scifi", "fast easy dark heart2 twist1 earth soft", "the-hunger-games"),
  b("All Systems Red", "Martha Wells", 144, "scifi", "fast easy light heart0 twist1 space soft"),

  // Horror
  b("The Shining", "Stephen King", 447, "horror", "slow medium dark heart1 twist1 super", "the-shining"),
  b("Misery", "Stephen King", 310, "horror", "steady easy dark heart1 twist1 human", "misery"),
  b("The Stand", "Stephen King", 823, "horror", "slow medium dark heart2 twist1 super", "the-stand"),
  b("The Long Walk", "Stephen King", 370, "horror", "steady easy dark heart2 twist0 human", "the-long-walk"),
  b("Mexican Gothic", "Silvia Moreno-Garcia", 301, "horror", "slow medium dark heart1 twist2 super"),
  b("The Haunting of Hill House", "Shirley Jackson", 182, "horror", "slow medium dark heart1 twist1 super"),
  b("Bird Box", "Josh Malerman", 262, "horror", "fast easy dark heart1 twist1 super"),
  b("Dracula", "Bram Stoker", 418, "horror", "slow hard dark heart1 twist1 super"),
  b("The Only Good Indians", "Stephen Graham Jones", 305, "horror", "steady medium dark heart2 twist1 super"),
  b("The Silence of the Lambs", "Thomas Harris", 367, "horror", "fast medium dark heart1 twist2 human"),

  // Mystery & thriller
  b("Gone Girl", "Gillian Flynn", 415, "thriller", "steady medium dark heart1 twist2 psych"),
  b("The Silent Patient", "Alex Michaelides", 325, "thriller", "fast easy dark heart1 twist2 psych"),
  b("And Then There Were None", "Agatha Christie", 264, "thriller", "fast easy dark heart0 twist2 whodunit"),
  b("The Girl with the Dragon Tattoo", "Stieg Larsson", 465, "thriller", "slow medium dark heart1 twist2 whodunit"),
  b("The Thursday Murder Club", "Richard Osman", 382, "thriller", "steady easy light heart1 twist2 cozy whodunit"),
  b("The Da Vinci Code", "Dan Brown", 489, "thriller", "fast easy mixed heart0 twist2 action"),
  b("The Secret History", "Donna Tartt", 559, "thriller", "slow hard dark heart2 twist1 psych"),
  b("Rebecca", "Daphne du Maurier", 410, "thriller", "slow medium mixed heart1 twist2 psych"),
  b("Shutter Island", "Dennis Lehane", 369, "thriller", "fast easy dark heart2 twist2 psych"),
  b("The Bourne Identity", "Robert Ludlum", 523, "thriller", "fast medium mixed heart1 twist2 action"),
  b("Billy Summers", "Stephen King", 515, "thriller", "steady easy dark heart2 twist1 action", "billy-summers"),
  b("The Westing Game", "Ellen Raskin", 182, "thriller", "steady easy light heart0 twist2 whodunit cozy"),

  // Romance
  b("The Hating Game", "Sally Thorne", 384, "romance", "steady easy light heart0 twist0 fastburn heat"),
  b("Beach Read", "Emily Henry", 361, "romance", "slow easy mixed heart1 twist0 slowburn heat"),
  b("People We Meet on Vacation", "Emily Henry", 364, "romance", "slow easy light heart1 twist0 slowburn heat"),
  b("Book Lovers", "Emily Henry", 377, "romance", "steady easy light heart1 twist0 slowburn heat"),
  b("Red, White & Royal Blue", "Casey McQuiston", 421, "romance", "steady easy light heart1 twist0 fastburn heat"),
  b("Pride and Prejudice", "Jane Austen", 279, "romance", "slow hard light heart0 twist1 slowburn sweet"),
  b("The Love Hypothesis", "Ali Hazelwood", 384, "romance", "fast easy light heart0 twist0 fastburn heat"),
  b("Archer's Voice", "Mia Sheridan", 384, "romance", "steady easy mixed heart1 twist0 slowburn heat", "archers-voice"),
  b("It Ends with Us", "Colleen Hoover", 376, "romance", "fast easy dark heart2 twist1 fastburn heat"),
  b("Outlander", "Diana Gabaldon", 850, "romance", "slow medium mixed heart1 twist1 fastburn heat"),
  b("Anne of Green Gables", "L. M. Montgomery", 320, "romance", "slow medium light heart1 twist0 slowburn sweet"),
  b("Eleanor & Park", "Rainbow Rowell", 328, "romance", "steady easy mixed heart2 twist0 slowburn sweet"),

  // Literary fiction
  b("The Midnight Library", "Matt Haig", 304, "literary", "steady easy light heart1 twist1 uplift"),
  b("A Man Called Ove", "Fredrik Backman", 337, "literary", "steady easy light heart2 twist0 bitter"),
  b("Where the Crawdads Sing", "Delia Owens", 368, "literary", "slow easy mixed heart2 twist2 bitter"),
  b("The Kite Runner", "Khaled Hosseini", 371, "literary", "steady medium dark heart2 twist1 heavy"),
  b("Tomorrow, and Tomorrow, and Tomorrow", "Gabrielle Zevin", 416, "literary", "steady medium mixed heart2 twist0 bitter"),
  b("Lessons in Chemistry", "Bonnie Garmus", 386, "literary", "steady easy mixed heart1 twist0 uplift"),
  b("Remarkably Bright Creatures", "Shelby Van Pelt", 360, "literary", "slow easy light heart1 twist1 uplift"),
  b("A Little Life", "Hanya Yanagihara", 720, "literary", "slow hard dark heart2 twist0 heavy"),
  b("The Seven Husbands of Evelyn Hugo", "Taylor Jenkins Reid", 389, "literary", "fast easy mixed heart2 twist2 bitter"),
  b("The Road", "Cormac McCarthy", 287, "literary", "slow medium dark heart2 twist0 heavy"),
  b("Of Mice and Men", "John Steinbeck", 107, "literary", "steady easy dark heart2 twist1 heavy"),
  b("The Alchemist", "Paulo Coelho", 197, "literary", "steady easy light heart0 twist0 uplift"),

  // True stories
  b("Educated", "Tara Westover", 334, "true", "steady medium dark heart2 twist0 odds"),
  b("Born a Crime", "Trevor Noah", 288, "true", "steady easy mixed heart1 twist0 funny odds"),
  b("Shoe Dog", "Phil Knight", 386, "true", "steady easy light heart1 twist0 odds"),
  b("Into Thin Air", "Jon Krakauer", 333, "true", "fast medium dark heart2 twist0 adventure"),
  b("The Boys in the Boat", "Daniel James Brown", 404, "true", "slow medium light heart1 twist0 odds"),
  b("Atomic Habits", "James Clear", 320, "true", "steady easy light heart0 twist0 ideas"),
  b("Unbroken", "Laura Hillenbrand", 473, "true", "steady medium dark heart1 twist0 adventure odds"),
  b("When Breath Becomes Air", "Paul Kalanithi", 228, "true", "slow medium mixed heart2 twist0 odds"),
  b("Open", "Andre Agassi", 386, "true", "steady easy mixed heart1 twist0 odds"),
  b("Into the Wild", "Jon Krakauer", 207, "true", "steady easy dark heart2 twist0 adventure"),
  b("Can't Hurt Me", "David Goggins", 364, "true", "fast easy dark heart1 twist0 odds ideas", "cant-hurt-me"),
  b("Greenlights", "Matthew McConaughey", 304, "true", "steady easy light heart0 twist0 funny", "greenlights"),
  b("Be Useful", "Arnold Schwarzenegger", 288, "true", "steady easy light heart0 twist0 ideas", "be-useful"),
  b("Yes Please", "Amy Poehler", 329, "true", "steady easy light heart0 twist0 funny"),
];

// ——— Scoring ———

const ORDER: Record<string, string[]> = {
  pace: ["slow", "steady", "fast"],
  effort: ["easy", "medium", "hard"],
  tone: ["light", "mixed", "dark"],
};
const lengthOf = (pages: number) => (pages < 350 ? "short" : pages <= 600 ? "mid" : "long");
const level = (tags: Set<string>, prefix: string) => Number([...tags].find((t) => t.startsWith(prefix))?.slice(prefix.length) ?? 0);

/** How well one book fits one answer: 1 = spot on, 0 = not at all, null = rules it out. */
function fit(q: string, value: string, book: QuizBook): number | null {
  const t = book.tags;
  switch (q) {
    case "genre":
      return value === "surprise" || book.genre === value ? 1 : null;
    case "pace":
    case "effort":
    case "tone": {
      const order = ORDER[q];
      const have = order.findIndex((o) => t.has(o));
      const gap = Math.abs(have - order.indexOf(value));
      if (q === "tone" && value === "light" && have === 2) return null; // wholesome means not dark
      return gap === 0 ? 1 : gap === 1 ? 0.4 : 0;
    }
    case "heart": {
      const h = level(t, "heart");
      const want = Number(value);
      if (want === 0 && h === 2) return null; // "no heartbreak" really means none
      return h === want ? 1 : Math.abs(h - want) === 1 ? 0.4 : 0;
    }
    case "twists": {
      const gap = Math.abs(level(t, "twist") - Number(value));
      return gap === 0 ? 1 : gap === 1 ? 0.4 : 0;
    }
    case "length":
      return lengthOf(book.pages) === value ? 1 : 0.2;
    case "romantasy":
      return value === "yes" ? (t.has("rom") ? 1 : 0) : t.has("rom") ? 0.2 : 1;
    case "magic":
      return t.has(value) ? 1 : value === "soft" && t.has("low") ? 0.4 : 0;
    case "lore":
    case "feel":
      return t.has(value) ? 1 : 0.2;
    default:
      return t.has(value) ? 1 : 0;
  }
}

/** Questions that shape the result most: the ones that only appear for a genre. */
const WEIGHT: Record<string, number> = { pace: 1.5, effort: 1.5, tone: 1.5, heart: 1.5, twists: 1, length: 1 };

export type QuizPick = { book: QuizBook; match: number; reasons: string[] };

/**
 * Best matches for the answers, skipping books the reader has already read (`isDone`).
 */
export function recommendFromQuiz(answers: Answers, isDone: (book: QuizBook) => boolean, n = 5): QuizPick[] {
  const asked = pathFor(answers).filter((q) => answers[q.id] && answers[q.id] !== "any");

  const score = (book: QuizBook, strict: boolean) => {
    let got = 0;
    let max = 0;
    const reasons: string[] = [];
    for (const q of asked) {
      if (q.id === "genre") {
        if (fit("genre", answers.genre, book) === null) return null;
        continue;
      }
      const w = WEIGHT[q.id] ?? 3;
      const f = fit(q.id, answers[q.id], book);
      if (f === null) {
        if (strict) return null;
        max += w;
        continue;
      }
      got += f * w;
      max += w;
      if (f === 1) {
        const reason = q.options.find((o) => o.value === answers[q.id])?.reason;
        if (reason) reasons.push(reason);
      }
    }
    return { match: max ? got / max : 1, reasons };
  };

  const eligible = READING_LIST.filter((b) => !isDone(b));
  const rank = (strict: boolean) =>
    eligible
      .map((book) => ({ book, s: score(book, strict) }))
      .filter((r): r is { book: QuizBook; s: { match: number; reasons: string[] } } => !!r.s)
      .map(({ book, s }) => ({ book, match: Math.round(s.match * 100), reasons: s.reasons.slice(0, 4) }))
      .sort((a, b) => b.match - a.match);

  // Hard limits ("no heartbreak", "wholesome") first; relax them only if too little is left
  const strict = rank(true);
  return (strict.length >= 3 ? strict : rank(false)).slice(0, n);
}
