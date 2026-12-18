-- Profiles (a name and username other testers can search for) and follows.
-- Emails stay private: only the profile's name and username are visible to other signed-in testers.

-- ——— Profiles ———
create table public.profiles (
  id uuid primary key default auth.uid() references auth.users on delete cascade,
  username text unique check (username ~ '^[a-z0-9_]{3,20}$'),
  display_name text not null default '' check (char_length(display_name) <= 40),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
-- Signed-in testers can find each other; guests can't see anyone
create policy "Signed-in testers see profiles" on public.profiles for select to authenticated using (true);
create policy "Edit own profile" on public.profiles for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- Every account gets a profile when it's created...
create function public.create_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created_profile after insert on auth.users
  for each row execute function public.create_profile();

revoke execute on function public.create_profile() from public, anon, authenticated;

-- ...including the ones that already exist
insert into public.profiles (id) select id from auth.users on conflict do nothing;

-- ——— Follows ———
create table public.follows (
  follower uuid not null default auth.uid() references public.profiles on delete cascade,
  following uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower, following),
  check (follower <> following)
);

create index follows_following_idx on public.follows (following);

alter table public.follows enable row level security;
-- You can see who you follow and who follows you
create policy "See own follows" on public.follows for select to authenticated
  using ((select auth.uid()) in (follower, following));
create policy "Follow people" on public.follows for insert to authenticated
  with check ((select auth.uid()) = follower);
create policy "Unfollow people" on public.follows for delete to authenticated
  using ((select auth.uid()) = follower);
