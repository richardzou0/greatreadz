-- Greatreadz test accounts: each tester's shelves and goal, plus a small usage-events log.
-- Row level security: people can only touch their own rows. Events can be written but never read
-- from the app; the private results page reads them on the server with the secret key.

-- ——— Shelves ———
create table public.shelf_books (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  slug text not null,
  shelf text not null check (shelf in ('reading', 'want', 'read', 'dnf')),
  page int not null default 0 check (page >= 0),
  rating numeric(3, 2) not null default 0 check (rating between 0 and 5),
  note text not null default '' check (char_length(note) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, slug)
);

alter table public.shelf_books enable row level security;
create policy "Read own shelves" on public.shelf_books for select to authenticated using ((select auth.uid()) = user_id);
create policy "Add to own shelves" on public.shelf_books for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Update own shelves" on public.shelf_books for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Remove from own shelves" on public.shelf_books for delete to authenticated using ((select auth.uid()) = user_id);

-- ——— Settings (reading goal) ———
create table public.user_settings (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  goal int not null default 12 check (goal between 1 and 365),
  updated_at timestamptz not null default now()
);

alter table public.user_settings enable row level security;
create policy "Read own settings" on public.user_settings for select to authenticated using ((select auth.uid()) = user_id);
create policy "Create own settings" on public.user_settings for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Update own settings" on public.user_settings for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- ——— Events ———
create table public.events (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  event_name text not null check (
    event_name in ('signed_up', 'book_added', 'first_book_added', 'third_book_added', 'recommendation_clicked', 'session_start')
  ),
  metadata jsonb,
  -- The tester's own calendar date, for "once per day" session_start
  local_day date,
  created_at timestamptz not null default now(),
  check (event_name <> 'session_start' or local_day is not null)
);

create index events_user_idx on public.events (user_id, event_name);
-- Milestones can only ever be recorded once per person...
create unique index events_once_per_user on public.events (user_id, event_name)
  where event_name in ('signed_up', 'first_book_added', 'third_book_added');
-- ...and session_start at most once per person per calendar day.
create unique index events_session_once_per_day on public.events (user_id, local_day)
  where event_name = 'session_start';

alter table public.events enable row level security;
-- The app may only add its own session_start and recommendation_clicked events.
-- Everything else is written by the database itself (below). There is no read policy.
create policy "Log own app events" on public.events for insert to authenticated with check (
  (select auth.uid()) = user_id
  and event_name in ('session_start', 'recommendation_clicked')
  and (local_day is null or local_day between current_date - 1 and current_date + 1)
);

-- signed_up: recorded by the database when the account is created
create function public.log_signed_up() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.events (user_id, event_name) values (new.id, 'signed_up') on conflict do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.log_signed_up();

-- book_added, first_book_added, third_book_added: recorded when a book first lands on someone's shelves.
-- Moving a book between shelves is an update, so it doesn't count as adding a book.
create function public.log_book_added() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  total int;
begin
  select count(*) into total from public.shelf_books where user_id = new.user_id;
  insert into public.events (user_id, event_name, metadata)
    values (new.user_id, 'book_added', jsonb_build_object('count', total, 'book_id', new.slug, 'shelf', new.shelf));
  insert into public.events (user_id, event_name, metadata)
    values (new.user_id, 'first_book_added', jsonb_build_object('book_id', new.slug)) on conflict do nothing;
  if total >= 3 then
    insert into public.events (user_id, event_name, metadata)
      values (new.user_id, 'third_book_added', jsonb_build_object('book_id', new.slug)) on conflict do nothing;
  end if;
  return new;
end;
$$;

create trigger on_shelf_book_added after insert on public.shelf_books
  for each row execute function public.log_book_added();

revoke execute on function public.log_signed_up() from public, anon, authenticated;
revoke execute on function public.log_book_added() from public, anon, authenticated;

-- ——— Results (server only) ———
-- Raw facts per tester for /admin/results. Only the server (secret key) can call it.
create function public.admin_results(admin_email text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(row_to_json(t) order by t.signed_up_at), '[]'::jsonb)
  from (
    select
      u.id,
      u.email,
      u.created_at as signed_up_at,
      (select min(e.created_at) from public.events e where e.user_id = u.id and e.event_name = 'first_book_added') as first_book_at,
      (select min(e.created_at) from public.events e where e.user_id = u.id and e.event_name = 'third_book_added') as third_book_at,
      (select count(*) from public.events e where e.user_id = u.id and e.event_name = 'book_added') as books_added,
      (select count(*) from public.events e where e.user_id = u.id and e.event_name = 'recommendation_clicked') as recommendation_clicks,
      (select coalesce(jsonb_agg(distinct e.local_day), '[]'::jsonb) from public.events e where e.user_id = u.id and e.event_name = 'session_start') as session_days
    from auth.users u
    where lower(u.email) <> lower(admin_email)
  ) t;
$$;

revoke execute on function public.admin_results(text) from public, anon, authenticated;
grant execute on function public.admin_results(text) to service_role;
