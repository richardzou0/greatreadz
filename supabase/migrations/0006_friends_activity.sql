-- What the people you follow have on their shelves, newest first, for the Community feed.
-- Notes stay private: only the shelf, page, rating, emoji ratings and date finished are shared.
create function public.friends_activity() returns table (
  user_id uuid,
  display_name text,
  username text,
  slug text,
  shelf text,
  page int,
  rating numeric,
  vibes jsonb,
  finished text,
  book jsonb,
  updated_at timestamptz
)
language sql stable security definer set search_path = '' as $$
  select s.user_id, p.display_name, p.username, s.slug, s.shelf, s.page, s.rating, s.vibes, s.finished, s.book, s.updated_at
  from public.follows f
  join public.shelf_books s on s.user_id = f.following
  join public.profiles p on p.id = f.following
  where f.follower = (select auth.uid())
  order by s.updated_at desc
  limit 60;
$$;

revoke execute on function public.friends_activity() from public, anon;
grant execute on function public.friends_activity() to authenticated;
