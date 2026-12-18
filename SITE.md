# Greatreadz

> A calmer feed, finer ratings, one search and a true dark mode. An unsolicited Goodreads redesign concept. Not monetized and not affiliated with Goodreads or Amazon.

This is a portfolio piece, built from the design files in `public/` (5 screens × desktop/phone × light/dark) and the concept brief.

## Brand Identity
- **Personality:** modern and cozy. Keeps the warm, bookish feel and drops the clutter and the brown.
- **Colors (light):** paper background `#f7f2ea`, card white `#fffcf7`, ink `#1e1a16`, muted text `#665d52`, lines `#e4dbcd`, one forest-green accent `#2f6b50` (soft version `#e2ede5`).
- **Colors (dark):** background `#14120f`, cards `#1f1c18`, text `#f1eadf`, muted `#a79e91`, mint accent `#82c9a6`.
- **Fonts:** Newsreader (serif, for titles and numbers) + Inter (for everything else).
- **Book covers:** real covers from Open Library, saved in `public/covers/`. Any book without one falls back to a plain coloured cover with the title in serif (colours live in `lib/data.ts`).

## Real vs sample content
- **Real (Rich's own):** every book on the shelves, Rich's ratings, current page in Morning Star (82%) and Empire of the Vampire (5%), where he stopped in Between Two Kingdoms (50%), and the Want to read list (the rest of Red Rising and all of A Song of Ice and Fire).
- **Worked out from that:** books read, pages turned, average rating, reading taste, the "6 by Stephen King" tag, the Different Seasons achievement and the recommendation match %.
- **Real public data:** book years, page counts (common first editions; the four novellas are their share of *Different Seasons*) and the star breakdowns, which come from Open Library readers.
- **Placeholders to change:** the default 2026 reading goal (12, `CHALLENGE_GOAL` in `lib/data.ts`; visitors can change theirs with "Edit goal"), and the assumption that all 13 finished books were read in 2026.
- **Sample:** friends (Maya, Jonah, Priya, Sam, Lena), their ratings, reviews, Community updates, replies and book clubs, challenge numbers, and the "Verified readers" one-star burst, which is a demo of the idea.

## Test accounts (friends test)
- **Guests** still see Rich's demo shelves; nothing about the portfolio view changed. A "Start your own shelf" button in the sidebar (and "Sign up" on the phone Home screen) leads to the sign-up page.
- **Testers** sign up at the main address (`/`) with email + password and get their own empty shelves, saved to their account in Supabase (project **greatreadz**). Only an email is collected. Their greeting has no name, and stats, picks and Community notes are worked out from their own shelves.
- **Usage events** (`events` table): `signed_up`, `book_added` (with the tester's book count), `first_book_added`, `third_book_added`, `recommendation_clicked` (Home pick, Discover picks, book page "also loved") and `session_start` (once per day). Milestones are recorded by the database, so they can't fire twice. Testers can't read any events.
- **Results**: `/admin/results` (only for richard@designsbyrich.com) shows each step as "x of n", per tester and in total, plus the funnel and the biggest drop-off. Rich's own account isn't counted.
- **Database setup** lives in `supabase/migrations/0001_init.sql` (already applied to the greatreadz project).
- **Settings needed** (see `.env.example`): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` (server only), optional `NEXT_PUBLIC_ADMIN_EMAIL`. Without them the site runs as the demo only.

## Pages
- **Home** (`/home` when signed in, `/demo` for guests: Rich's demo) — greeting, Morning Star with its progress bar plus a smaller "also reading" row for Empire of the Vampire, friends' recently finished books (a sideways-scrolling shelf), one pick for your taste (The Long Walk), the reading challenge and three friend updates with a Cheer button.
- **Book page** (`/book/the-long-walk`, `/book/golden-son` and every other book, including any book found through search, e.g. `/book/ol-OL24243445W`) — big cover, a shelf button, "Rate or log it", where to get it, your rating if you've read it, real Open Library star breakdown with a **Verified readers** switch, a summary worked out from those ratings, friends' reviews (sample, only on a couple of books) and similar books you haven't read.
- **Community** (`/community`) — friends' activity feed (filter by friend, Cheer, reply), your friends, book clubs to join, and the challenge leaderboard. Sample social content; the books are real.
- **Recommend a book** (`/discover/recommend`) — a quiz, opened from the button at the top of Discover. One multiple-choice question at a time, and the genre answer decides what comes next (a branching "tree"): fantasy asks about the kind of world (high fantasy, our world, grimdark, cozy), the magic or power system (easy-going or complex), world-building and romance; sci-fi asks Earth or space and how much real science; horror, thrillers, romance, literary fiction and true stories each get their own. Then everyone gets pace (slow burn / steady / fast all the way through), easy or hard read, how dark (wholesome to dark), heartbreak, twists and length. Results show up to 5 books with a match % and "why it fits" chips, skip anything already read, being read or abandoned, and only suggest a sequel once you've read the book before it. Back and Start over work at every step.
- **Discover** (`/discover`) — a **Recommend a book** button at the top, mood buttons and a pace switch that change the picks, genres and community cards. (Search now lives in one place for the whole site; see **Search** below.)
- **Series** (`/series/red-rising`, `/series/mistborn`, and 9 more) — a whole series (or collection, like Different Seasons) in reading order: numbered books with covers, a progress bar ("You've read 3 of 6"), a **+** on each book for Want to read, and **Want the rest** to add every unshelved book at once. Reached from the "Book 2 of 6 in Red Rising ›" link on any book page in a series, including books found through search.
- **My shelf** (`/my-books`) — tabs: **All** (opens first: every shelf as its own scrolling row on a shelf ledge, with "See all"), then **Reading**, **Want to read**, **Read** (covers with your ratings) and **Didn't finish** as full shelves with an add button at the end, then **Stats** (your numbers, pages per book, reading taste, the friends challenge and the Different Seasons achievement). A **Covers / Spines** toggle switches any of the shelf tabs to a bookcase view with books shown spine-out.
- **Sign up / sign in** (`/`, the main address) — one screen with Create account and Sign in tabs; email + password, phone-first. No sidebar or tab bar here, just the Greatreadz logo above the form and a "Just browsing?" link to `/demo`. Signed-in readers skip straight to `/home`. The old `/login` address forwards here.
- **Test results** (`/admin/results`) — private results of the friends test.
- **Log and rate** — not a separate page: it pops up when you press **Update progress**, **Mark as finished**, **Rate or log it** or **Log**. On phones it slides up from the bottom; on bigger screens it's a centred card.

## Components
- **Search** (`components/search/SearchPanel.tsx`) — one search for the whole site, for any book. Open it from the **Search books** field at the top of the sidebar, the **Search** tab in the middle of the phone tab bar, or by pressing ⌘K or "/". Typos are fine: "shadow if the gods" finds *The Shadow of the Gods*, "mistbron" finds *Mistborn*, "pierce brwn" finds Pierce Brown's books, and a "Showing results for …" line says what it understood. Books already on Greatreadz show first, then **More books** from Open Library (free, non-profit). Tap **+** to add a book to Want to read, or tap the book to open its page. **Scan a barcode instead** lives here too.
  - How the typo-fixing works (`lib/search.ts`, `lib/openlibrary.ts`, `app/api/search/route.ts`): the server asks Open Library several ways at once (as typed, without filler words, by the first letters of each word, by the longest word) and then re-ranks everything by how closely the title or author matches what was typed.
- **Found books** — any book found through search can be shelved, rated and logged like the built-in ones. Its details (title, author, cover, pages) are saved with the shelf entry: in the browser for guests, and in the `book` column of `shelf_books` for testers (`supabase/migrations/0002_found_books.sql`).
- **Sidebar** (`components/Navigation.tsx`) — Greatreadz logo (no "concept" tag), the search field, Home / My shelf / Discover / Community, the "unsolicited concept" note, and the light/dark switch. Shown on laptops and desktops.
- **Bottom tab bar** (same file) — Home / My shelf / **Search** / Discover / Community on phones and tablets.
- **Book cover** (`components/BookCover.tsx`) — draws any book's cover at any size.
- **Shelf reveal** (`components/ShelfReveal.tsx`) — a row or grid of books that plays the spine-to-cover animation.
- **Scroll shelf** (`components/ScrollShelf.tsx`) — a sideways-scrolling row of books with arrows on desktop and an optional shelf ledge; used for Home's friends row and the rows on My shelf.
- **Bookcase** (`components/my-books/Bookcase.tsx`) — the spine view on My shelf: books spine-out on planks. Spine design is shared with the reveal in `components/Spine.tsx`.
- **Shelf book** (`components/ShelfBook.tsx`) — a cover with a spine attached, used in those rows. Spine colours live in `lib/spines.ts` (sampled from the covers); thickness comes from the page count.
- **Add books sheet** (`components/my-books/AddBooksSheet.tsx`) — opened from the add button on any shelf; search any book (typo-tolerant; Greatreadz books first, then Open Library), then add straight away (Want to read) or log the page or rating (the other shelves).
- **Log sheet** (`components/LogSheet.tsx`) — status, a clearly labelled **Page** box you can type into (plus ±10 buttons), a **chapter dropdown** that fills in the page, half-star taps, quarter-star slider, **More ratings** (optional emoji ratings, 0–5 in quarters: Spice 🌶️, Tears 😭, Twists 🤯, Scares 😱, Laughs 😂, Pace ⚡. Tap an emoji for a whole number, tap it again to clear, drag across the row for quarters; arrow keys work too. The list lives in `lib/vibes.ts`), a note that auto-saves as a draft.
- **Reading memory** (`components/ReadingProvider.tsx`) — keeps progress, ratings and shelves in sync: in the browser for guests, in Supabase for signed-in testers.
- **Accounts** (`components/AuthProvider.tsx`, `lib/supabase.ts`) — email + password sign-in, set up like Trainer Quest; also logs `session_start` once a day.
- **Events** (`lib/events.ts`, `components/TrackRecommendation.tsx`) — the two events the app logs itself; the rest come from the database.
- **Light/dark switch** (`components/ThemeToggle.tsx`) — follows the device by default, remembers your choice once you press it.

## Interactions worth showing in the case study
- Stars fill as you tap: tap once for a whole star, tap the same star again for a half. The slider does quarter stars.
- Progress bars ease to their new value when you log pages.
- The bar chart grows in when My books opens.
- Mood and pace selections reorder the Discover picks.
- The shelf reveal: spines first, then covers fanning out like a hand of cards (rightmost on top), once per list per visit (`components/useShelfReveal.ts`; timings are at the top of that file).
- Everything respects "reduce motion" on the device.

## Recent Changes
- 2026-12-17: Sample social content (friends Maya, Jonah, Priya, Sam and Lena, their reviews, clubs and the friends' challenge ranking) now only shows on Rich's demo. Signed-in testers don't see Friends just finished or Friends' activity on Home, friends' ratings and reviews on book pages (they see the Open Library readers' rating instead), the Your community cards on Discover, or the friends' ranking on My shelf; Community just says "No friends here yet." The switch is `components/DemoOnly.tsx`.
- 2026-12-17: Emoji ratings now go in quarters (drag across the row); the number shows beside each row. Removed "Slide for quarter stars" under the stars.
- 2026-12-17: The log sheet has **More ratings** under the stars: rate spice, tears, twists, scares, laughs and pace with emojis (1–5). Saved with the rest of the log, including for test accounts (new `vibes` column, migration `0003_vibes.sql`). The note's placeholder is now "What did you think?" and "Only you can see this." is gone.
- 2026-12-17: The main address now opens sign up / sign in. Rich's demo moved to `/demo`, and signed-in readers' Home is `/home`. The Home tab, logo and book-page Back link go to whichever fits; old `/login` links still work.
- 2026-12-17: The sign-in page (`/login`) hides the left sidebar on laptops and the tab bar on phones, so it's just the form. The Greatreadz logo above the form now shows on every screen size and links home.
- 2026-12-16: Brighter, sharper scans of the same covers for A Dance with Dragons, Mistborn and The Body (from Open Library), with spine colours resampled. The other darker covers (The Hunger Games, The Shining, Misery, Pet Sematary and others) are dark by design and had no better scan of the same edition.
- 2026-12-16: Iron Gold's cover was a dull, greyish scan; swapped for a clean one from Open Library (its spine is now white with dark lettering, like the real book). On My shelf, the title and author under each cover now open the book too.
- 2026-12-16: My shelf tabs line up exactly: every tab uses the same heading size and spacing, and the page always leaves room for the scrollbar, so switching between a long tab (All) and a short one (Reading) no longer shifts or resizes the books.
- 2026-12-16: My shelf is plainer: no note under each shelf's heading, and every book shows its title and author (no series number).
- 2026-12-16: Books on My shelf's **All** tab are now the same size as on the other tabs (3 across on phones, 4 on tablets, 6 on desktop), and the shelf ledge moves with them.
- 2026-12-16: Switching between **Covers** and **Spines** on My shelf now animates both ways. To Spines: the covers swing shut and slide left into a packed row of spines, then each spine glides into its place on the bookcase (no jump in size or position). To Covers: each bookcase spine glides onto the packed shelf, then the spine-to-cover fan-out plays (every time, not just once per visit). People who've asked their device for less motion get an instant switch.
- 2026-12-16: Trimmed copy that over-explained. "Recommend a book" on Discover is now just a button; the search panel no longer explains what search does; quiz answers are plain labels without hints; the search and chapter pickers lost their extra notes. Rule of thumb for this site: a clear button or label is enough.
- 2026-12-16: Added the **Recommend a book** quiz under Discover: a branching multiple-choice questionnaire (genre first, then genre-specific questions like magic system or Earth vs space, then pace, difficulty, darkness, heartbreak, twists and length) that picks up to 5 books you haven't read. Opening a quiz pick counts as a recommendation click on the test results page.
- 2026-12-16: Logging progress is easier. The page number is labelled **Page** and you can type straight into it. Below it, **Or jump to a chapter** fills in the page for you: it uses the book's real chapter list from Open Library when there is one from an edition of similar length (e.g. A Game of Thrones, Project Hail Mary); otherwise it asks once how many chapters the book has and spreads them evenly, marked "about p. …". The chapter count is remembered on that device.
- 2026-12-16: Added series pages. Any book in a series shows "Book 2 of 6 in Red Rising ›" on its page, which opens the whole series in order with your progress, cover for each book, and a one-tap "Want the rest". 11 series and collections are set up (Red Rising, A Song of Ice and Fire, Different Seasons, Mistborn, Dune and more); books not in the catalogue come from Open Library.
- 2026-12-16: Removed the extra green box that appeared inside the search field when typing. The rounded field still turns green to show it's selected. Buttons and links keep their green keyboard-focus ring.
- 2026-12-16: The sign-in page (`/login`) no longer shows the "Rich" badge or the sign-up buttons in the sidebar's bottom corner, since the page itself is the way in. The light/dark switch stays.
- 2026-12-15: Added smart search for any book. One search on every page (sidebar field on desktop, a Search tab on phones, ⌘K or "/"), forgiving of typos, with "Showing results for …". Books come from Open Library, get their own pages, and can be shelved, rated and logged; they're saved with your shelves. The shelf "add a book" sheets search every book too. Discover's separate search box was removed and Scan moved into the search panel.
- 2026-12-15: Added test accounts for a small friends test: email + password sign-up and sign-in (`/login`), each tester's shelves and goal saved to their account, usage events, and a private `/admin/results` page. Guests still see Rich's demo. Disclaimers now mention that test accounts store only an email, shelves and a few usage events.
- 2026-11-25: QA fixes for the portfolio version.
  - New Greatreadz favicon (three book spines on green) replaces the Vercel triangle; there's an iPhone home-screen icon too.
  - "Listen on Audible" is now "Listen on Baudible". The Get it buttons work: Borrow opens the book on Open Library (free, non-profit); Yamazon and Baudible explain they're made up and that the site isn't monetized.
  - Pop-ups keep keyboard focus inside while open and return it to the button that opened them.
  - Every clickable control shows the hand cursor, and the keyboard focus ring uses the site's green.
  - Discover: genre chips now show the books in that genre (Classics and Mystery removed, as nothing fit), search shows every match, and Scan opens a demo scanner that "finds" a book.
  - Book page Share uses the phone's share sheet or copies the link. Stats: "Share your year" shares a summary, "See all badges" lists 8 badges worked out from your shelves.
  - The reading goal can be edited ("Edit goal" on the Home and Stats challenge cards); a reached goal reads "Goal hit" instead of "108%".
  - Home no longer shows Mistborn twice (Maya's "just finished" is now Dark Age), and the log sheet only says "Draft saved" once you've actually typed.
- 2026-11-23: Fixed Community opening zoomed out on phones. The friend filter chips were stretching the page wider than the screen; they now scroll inside their own row.
- 2026-11-19: Added a **Covers / Spines** toggle on My shelf. Spines shows every shelf as a real bookcase: books stand spine-out on planks, coloured from their real covers, thicker for longer books and slightly varied in height. Hover lifts a book with its title (and rating or progress); click opens it. Books you're reading get a bookmark ribbon. The choice is remembered in the browser.
- 2026-11-19: Added **Community** (`/community`), a new section under Discover in the sidebar and phone tab bar. It has a calm friends' activity feed (Today / Yesterday / This week) with Cheer and replies and a filter by friend, a Your friends list (what each is reading, books this year, books you've both read), book clubs you can join, and a compact challenge leaderboard. Discover's community cards and Home's friends' activity now link to it. Friends, updates, replies and clubs are sample content.
- 2026-11-19: The disclosure now says "Not monetized and not affiliated with Goodreads or Amazon" everywhere.
- 2026-11-18: Removed the "Shelves" list from the sidebar. It repeated the My shelf tabs, so the sidebar is now just Home, My shelf and Discover.
- 2026-11-18: "My books" is now **My shelf**, and sits under Home and above Discover in the sidebar and phone tab bar. Its first tab, **All**, shows every shelf at once as stacked, sideways-scrolling rows standing on a shelf ledge, each with "See all" and an add tile. Tabs: All · Reading · Want to read · Read · Didn't finish · Stats.
- 2026-11-18: Stats is now its own tab on My books, first and open by default. The Read tab is a book shelf like the others (covers with your ratings, in reading order, plus a "Log a finished book" tile), and the old Finished list was removed from Stats in favour of a "See all books you've read" link.
- 2026-11-18: Reworked the shelf reveal into one smooth motion that fans out like a hand of cards: the rightmost book leaves the packed shelf first and sits on top, and each book to its left follows from underneath, so no spine ever sits on top of an open cover. The total stagger is capped, so long rows don't drag.
- 2026-11-18: The shelf reveal now plays once per list per visit. Coming back to a tab skips it, and reloading the page plays it again. Discover plays it on first view, not on every filter change.
- 2026-11-18: "Friends just finished" on Home now has 12 books (sample friends) in a sideways-scrolling shelf, with arrow buttons on desktop and a soft fade on the edge that has more books.
- 2026-11-18: The shelf reveal now shows real spines instead of squashed covers. Each book is a small 3D object: the spine uses a colour sampled from the left edge of its real cover, shows the title and author's surname, and is thicker for longer books.
- 2026-11-18: Added the "shelf reveal" animation. Books start as spines packed at the left like a bookshelf, then slide out to the right one by one, swinging open to show their covers. It plays when switching shelf tabs on My books, when changing mood or pace on Discover, and when Home or a book page loads. It's skipped for visitors who turn on "reduce motion".
- 2026-11-18: Every shelf on My books now has an add button: "Add a book" (Want to read), "Start a book" (Reading), "Log a finished book" (end of the Finished list) and "Log a book" (Didn't finish). The last three open the log sheet so you can set the page or rating, and can also move books from another shelf. The stats on My books and the Home challenge card now update as soon as a book is logged.
- 2026-11-18: Added an "Add a book" tile at the end of the Want to read shelf. It opens a search of the catalogue (best matches first) where you can add or undo books. Additions are saved in each visitor's own browser; to add a book for everyone, add it to `lib/data.ts`.
- 2026-11-18: Added Be Useful (3.75), Greenlights (3), Living with a SEAL (4.5) and Can't Hurt Me (2.5) to Read, and Between Two Kingdoms to Didn't finish at 50%, all with real covers. Read is now 13, which passes the placeholder goal of 12, so the challenge shows "Goal reached".
- 2026-11-18: Removed the "concept" tag next to the logo, lined the logo up with the page greeting, and moved the "Picked for your taste" label above its card so it lines up with "Currently reading". Site is live on Vercel at greatreadz.designsbyrich.com.
- 2026-11-18: Renamed the app to Greatreadz. "Buy on Amazon" is now "Buy on Yamazon" and Kindle is "Quindle". The real names stay only in the "not affiliated" notes.
- 2026-11-18: Added real book covers for all 32 books (English editions, checked by eye), with Open Library credited in the sidebar.
- 2026-11-18: Swapped the placeholder books for Rich's real shelves and ratings. All stats are now worked out from them. Added real Open Library ratings, per-book progress (two books on the go) and more real recommendations.
- 2026-11-18: Built all five screens from the design files, for phones and desktops, in light and dark mode. Added the working log-and-rate flow.

## How to Customize
- **To change the quiz:** questions and the tagged reading list (about 90 books) are in `lib/quiz.ts`. Each book has short tags like `fast easy light heart0 twist2`; add a line to add a book. Books not in the catalogue get their cover and page from Open Library automatically.
- **To add or change a series:** edit `lib/series.ts`. List the books in reading order; books already on Greatreadz use their short name (slug), and any other book only needs its title — it's found on Open Library automatically.
- **Change colours:** edit the values at the top of `app/globals.css` (light first, then dark).
- **Change Community content:** edit `lib/social.ts` (friends, updates, replies and clubs).
- **Change books or ratings:** edit `lib/data.ts`. Each book has a `shelf` ("reading", "want", "read" or "dnf"), a `myRating` and, for books in progress, a `page`. The stats update by themselves.
- **Add a new book:** copy one of the entries in `lib/data.ts` and give it a new short name (like `"emma"`). It gets its own page at `/book/emma` automatically. Leave out `shelf` and it becomes a possible recommendation instead.
- **Go back to coloured covers:** set `USE_REAL_COVERS` to `false` in `lib/data.ts`.
- **Add a cover for a new book:** save it as `public/covers/<short-name>.jpg` and add the short name to the `COVERS` list in `lib/data.ts`.
- **Set your reading goal:** change `CHALLENGE_GOAL` in `lib/data.ts` for everyone, or use "Edit goal" on the challenge card for your own browser.
- **Change genres:** edit `booksByGenre` in `lib/data.ts`.
- **Change the favicon:** edit `app/icon.svg` (and regenerate `app/apple-icon.png`).
- **Design files:** the original SVG designs are in `public/`. The brief and research PDFs are kept on this computer only and are not uploaded to GitHub.
