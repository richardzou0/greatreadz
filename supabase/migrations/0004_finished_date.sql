-- When a book was finished, as precise as the reader remembers: "2026", "2026-03", "2026-03-14", or "unknown".
alter table public.shelf_books
  add column finished text check (
    finished is null or finished ~ '^(unknown|[0-9]{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12][0-9]|3[01]))?)?)$'
  );
