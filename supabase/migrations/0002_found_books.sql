-- Books found through search (Open Library) aren't in the built-in catalogue,
-- so the shelf row keeps a small snapshot of their details: title, author, year, pages, cover, moods.
alter table public.shelf_books
  add column book jsonb check (book is null or pg_column_size(book) < 8192);

comment on column public.shelf_books.book is
  'Snapshot of a book found on Open Library (slug starts with "ol-"). Null for built-in catalogue books.';
