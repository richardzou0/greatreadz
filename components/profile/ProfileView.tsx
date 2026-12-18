"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { friends as sampleFriends } from "@/lib/social";
import { supabase } from "@/lib/supabase";
import { friendly, useAuth } from "../AuthProvider";
import { CheckIcon, SearchIcon } from "../Icons";
import { useSummary } from "../ReadingProvider";
import { ThemeToggle } from "../ThemeToggle";
import { Eyebrow, PageTitle } from "../ui";

type Person = { id: string; username: string | null; display_name: string };

const nameOf = (p: Person) => p.display_name || (p.username ? `@${p.username}` : "Reader");

const card = "rounded-[20px] border border-line bg-surface p-4 lg:p-5";
const field =
  "h-12 w-full rounded-[14px] border border-line bg-bg px-4 text-[16px] placeholder:text-muted focus:border-accent focus:outline-none";
const button =
  "h-11 shrink-0 rounded-full bg-accent px-5 text-[14px] font-semibold text-on-accent transition-transform active:scale-[0.98] disabled:opacity-50";

/** Profile: your name and username, finding and following friends, and account settings. */
export function ProfileView() {
  const { status } = useAuth();
  return (
    <main className="mx-auto max-w-[720px] px-5 pb-12 pt-14 lg:px-12 lg:pt-10">
      <PageTitle right={<ThemeToggle className="lg:hidden" />}>Profile</PageTitle>
      {status === "signed-in" ? <AccountProfile /> : status === "signed-out" ? <DemoProfile /> : null}
    </main>
  );
}

function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-full bg-accent-soft font-semibold text-accent"
      style={{ width: size, height: size, fontSize: size * 0.42 }}
      aria-hidden
    >
      {name.replace(/^@/, "").charAt(0).toUpperCase()}
    </span>
  );
}

/** Guests see Rich's demo profile and a way in. */
function DemoProfile() {
  const { stats } = useSummary();
  return (
    <div className="mt-6 space-y-6">
      <div className="flex items-center gap-4">
        <Avatar name="Rich" size={64} />
        <div>
          <p className="font-serif text-[26px] font-medium leading-tight">Rich</p>
          <p className="text-[14px] text-muted">
            {stats.booksRead} books read · {sampleFriends.length} following · {sampleFriends.length} followers
          </p>
        </div>
      </div>
      <section aria-labelledby="following">
        <Eyebrow>
          <span id="following">Following</span>
        </Eyebrow>
        <ul className={`${card} mt-3 space-y-3`}>
          {sampleFriends.map((f) => (
            <li key={f.name} className="flex items-center gap-3 text-[15px] font-semibold">
              <span
                className="flex h-9 w-9 items-center justify-center rounded-full text-[15px] text-white"
                style={{ background: f.tint }}
                aria-hidden
              >
                {f.initial}
              </span>
              {f.name}
            </li>
          ))}
        </ul>
      </section>
      <Link href="/" className={`${button} flex w-fit items-center`}>
        Start your own shelf
      </Link>
    </div>
  );
}

function AccountProfile() {
  const { user, isAdmin, signOut } = useAuth();
  const sb = supabase();
  const me = user!.id;
  const [profile, setProfile] = useState<Person | null>(null);
  const [following, setFollowing] = useState<Person[]>([]);
  const [followers, setFollowers] = useState<Person[]>([]);

  const load = useCallback(async () => {
    if (!sb) return;
    const [{ data: mine }, { data: links }] = await Promise.all([
      sb.from("profiles").select("id, username, display_name").eq("id", me).maybeSingle(),
      sb.from("follows").select("follower, following"),
    ]);
    setProfile(mine ?? { id: me, username: null, display_name: "" });
    const rows = (links ?? []) as { follower: string; following: string }[];
    const ids = [...new Set(rows.flatMap((r) => [r.follower, r.following]).filter((id) => id !== me))];
    const { data: people } = ids.length
      ? await sb.from("profiles").select("id, username, display_name").in("id", ids)
      : { data: [] as Person[] };
    const byId = Object.fromEntries((people ?? []).map((p) => [p.id, p as Person]));
    setFollowing(rows.filter((r) => r.follower === me && byId[r.following]).map((r) => byId[r.following]));
    setFollowers(rows.filter((r) => r.following === me && byId[r.follower]).map((r) => byId[r.follower]));
  }, [sb, me]);

  useEffect(() => {
    // Fetching from Supabase, then storing the result
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const followingIds = new Set(following.map((p) => p.id));
  const toggleFollow = async (p: Person) => {
    if (!sb) return;
    if (followingIds.has(p.id)) {
      setFollowing((f) => f.filter((x) => x.id !== p.id));
      await sb.from("follows").delete().eq("follower", me).eq("following", p.id);
    } else {
      setFollowing((f) => [...f, p]);
      await sb.from("follows").insert({ following: p.id });
    }
  };
  const followButton = (p: Person) => (
    <FollowButton key={`f-${p.id}`} on={followingIds.has(p.id)} name={nameOf(p)} onClick={() => toggleFollow(p)} />
  );

  if (!profile) return null;
  const shownName = profile.display_name || user!.email!.split("@")[0];

  return (
    <div className="mt-6 space-y-8">
      <div className="flex items-center gap-4">
        <Avatar name={shownName} size={64} />
        <div className="min-w-0">
          <p className="truncate font-serif text-[26px] font-medium leading-tight">{shownName}</p>
          <p className="text-[14px] text-muted">
            {profile.username ? `@${profile.username} · ` : ""}
            {following.length} following · {followers.length} follower{followers.length === 1 ? "" : "s"}
          </p>
        </div>
      </div>

      <ProfileForm profile={profile} onSaved={setProfile} />
      <FindFriends me={me} renderAction={followButton} />
      <PeopleList id="following" title="Following" people={following} renderAction={followButton} empty="Nobody yet." />
      <PeopleList id="followers" title="Followers" people={followers} renderAction={followButton} empty="Nobody yet." />
      <AccountSettings email={user!.email ?? ""} pendingEmail={user!.new_email} />

      <div className="flex flex-wrap items-center gap-3">
        <button onClick={() => signOut()} className="h-11 rounded-full border border-line px-5 text-[14px] font-semibold">
          Sign out
        </button>
        {isAdmin && (
          <Link href="/admin/results" className="flex h-11 items-center px-2 text-[14px] font-semibold text-accent">
            Test results
          </Link>
        )}
      </div>
    </div>
  );
}

function FollowButton({ on, name, onClick }: { on: boolean; name: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={on}
      aria-label={on ? `Unfollow ${name}` : `Follow ${name}`}
      className={`h-9 shrink-0 rounded-full border px-4 text-[13px] font-semibold transition-all active:scale-95 ${
        on ? "border-line bg-bg text-muted" : "border-accent bg-accent text-on-accent"
      }`}
    >
      {on ? "Following" : "Follow"}
    </button>
  );
}

function PersonRow({ person, action }: { person: Person; action: React.ReactNode }) {
  return (
    <li className="flex items-center gap-3">
      <Avatar name={nameOf(person)} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-semibold">{nameOf(person)}</span>
        {person.username && person.display_name && <span className="block text-[13px] text-muted">@{person.username}</span>}
      </span>
      {action}
    </li>
  );
}

function PeopleList({
  id,
  title,
  people,
  empty,
  renderAction,
}: {
  id: string;
  title: string;
  people: Person[];
  empty: string;
  renderAction: (p: Person) => React.ReactNode;
}) {
  return (
    <section aria-labelledby={id}>
      <Eyebrow>
        <span id={id}>
          {title} · {people.length}
        </span>
      </Eyebrow>
      {people.length ? (
        <ul className={`${card} mt-3 space-y-3`}>
          {people.map((p) => (
            <PersonRow key={p.id} person={p} action={renderAction(p)} />
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-[14px] text-muted">{empty}</p>
      )}
    </section>
  );
}

function ProfileForm({ profile, onSaved }: { profile: Person; onSaved: (p: Person) => void }) {
  const [name, setName] = useState(profile.display_name);
  const [username, setUsername] = useState(profile.username ?? "");
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState<string | null>(null);
  const changed = name !== profile.display_name || username !== (profile.username ?? "");

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const sb = supabase();
    if (!sb) return;
    const handle = username.trim().toLowerCase();
    if (handle && !/^[a-z0-9_]{3,20}$/.test(handle)) {
      setError("Usernames are 3–20 letters, numbers or underscores.");
      return;
    }
    setError(null);
    setState("saving");
    const next = { display_name: name.trim().slice(0, 40), username: handle || null };
    const { error } = await sb.from("profiles").update(next).eq("id", profile.id);
    if (error) {
      setState("idle");
      setError(error.code === "23505" ? "That username is taken." : "Couldn't save. Please try again.");
      return;
    }
    onSaved({ ...profile, ...next });
    setUsername(handle);
    setState("saved");
  };

  return (
    <form onSubmit={save} className="space-y-3" aria-labelledby="you">
      <Eyebrow>
        <span id="you">You</span>
      </Eyebrow>
      <label className="block">
        <span className="text-[13px] font-semibold">Name</span>
        <input value={name} onChange={(e) => (setName(e.target.value), setState("idle"))} maxLength={40} className={`${field} mt-1.5`} />
      </label>
      <label className="block">
        <span className="text-[13px] font-semibold">Username</span>
        <span className="relative mt-1.5 block">
          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[16px] text-muted">@</span>
          <input
            value={username}
            onChange={(e) => (setUsername(e.target.value.toLowerCase()), setState("idle"))}
            maxLength={20}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            className={`${field} pl-9`}
          />
        </span>
      </label>
      {error && <p className="text-[14px] text-[#b4443a]">{error}</p>}
      <div className="flex items-center gap-3">
        <button type="submit" disabled={!changed || state === "saving"} className={button}>
          Save
        </button>
        {state === "saved" && !changed && (
          <span className="flex items-center gap-1.5 text-[13px] text-muted">
            <CheckIcon size={14} className="text-accent" /> Saved
          </span>
        )}
      </div>
    </form>
  );
}

function FindFriends({ me, renderAction }: { me: string; renderAction: (p: Person) => React.ReactNode }) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Person[] | null>(null);

  useEffect(() => {
    // Only letters, numbers, spaces and underscores reach the query
    const term = q.replace(/[^\p{L}\p{N}_ ]/gu, "").trim();
    if (term.length < 2) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setResults(null);
      return;
    }
    let live = true;
    const t = setTimeout(async () => {
      const sb = supabase();
      if (!sb) return;
      const { data } = await sb
        .from("profiles")
        .select("id, username, display_name")
        .or(`username.ilike.%${term}%,display_name.ilike.%${term}%`)
        .neq("id", me)
        .limit(10);
      if (live) setResults((data ?? []) as Person[]);
    }, 250);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [q, me]);

  return (
    <section aria-labelledby="find">
      <Eyebrow>
        <span id="find">Find friends</span>
      </Eyebrow>
      <span className="relative mt-3 block">
        <SearchIcon size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Name or username"
          aria-label="Find friends"
          className={`${field} pl-11`}
        />
      </span>
      {results &&
        (results.length ? (
          <ul className={`${card} mt-3 space-y-3`}>
            {results.map((p) => (
              <PersonRow key={p.id} person={p} action={renderAction(p)} />
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-[14px] text-muted">No one found.</p>
        ))}
    </section>
  );
}

function AccountSettings({ email, pendingEmail }: { email: string; pendingEmail?: string }) {
  const [newEmail, setNewEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailMsg, setEmailMsg] = useState<string | null>(null);
  const [passwordMsg, setPasswordMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState<"email" | "password" | null>(null);

  const changeEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    const sb = supabase();
    if (!sb) return;
    setBusy("email");
    const { data, error } = await sb.auth.updateUser({ email: newEmail.trim() });
    setBusy(null);
    if (error) return setEmailMsg(friendly(error.message));
    setNewEmail("");
    setEmailMsg(data.user?.new_email ? `Check ${data.user.new_email} to confirm.` : "Email updated.");
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) return setPasswordMsg("Use a password with at least 8 characters.");
    const sb = supabase();
    if (!sb) return;
    setBusy("password");
    const { error } = await sb.auth.updateUser({ password });
    setBusy(null);
    if (error) return setPasswordMsg(friendly(error.message));
    setPassword("");
    setPasswordMsg("Password updated.");
  };

  return (
    <section aria-labelledby="account" className="space-y-5">
      <Eyebrow>
        <span id="account">Account</span>
      </Eyebrow>
      <form onSubmit={changeEmail}>
        <label className="block">
          <span className="text-[13px] font-semibold">Email</span>
          <span className="mt-0.5 block break-all text-[14px] text-muted">
            {email}
            {pendingEmail && ` · changing to ${pendingEmail}`}
          </span>
          <span className="mt-2 flex gap-2">
            <input
              type="email"
              value={newEmail}
              onChange={(e) => (setNewEmail(e.target.value), setEmailMsg(null))}
              placeholder="New email"
              autoComplete="email"
              className={field}
            />
            <button type="submit" disabled={!newEmail.includes("@") || busy === "email"} className={button}>
              Change
            </button>
          </span>
        </label>
        {emailMsg && <p className="mt-2 text-[14px] text-muted">{emailMsg}</p>}
      </form>
      <form onSubmit={changePassword}>
        <label className="block">
          <span className="text-[13px] font-semibold">Password</span>
          <span className="mt-2 flex gap-2">
            <input
              type="password"
              value={password}
              onChange={(e) => (setPassword(e.target.value), setPasswordMsg(null))}
              placeholder="New password"
              autoComplete="new-password"
              className={field}
            />
            <button type="submit" disabled={!password || busy === "password"} className={button}>
              Change
            </button>
          </span>
        </label>
        {passwordMsg && <p className="mt-2 text-[14px] text-muted">{passwordMsg}</p>}
      </form>
    </section>
  );
}
