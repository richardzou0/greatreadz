-- Emoji ratings beside the stars (spice, tears, twists…): {"spice": 3, "tears": 5}, each 1–5.
alter table public.shelf_books
  add column vibes jsonb not null default '{}'::jsonb check (jsonb_typeof(vibes) = 'object' and pg_column_size(vibes) < 1024);
