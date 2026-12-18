"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { fromSnapshot, getBook, registerBook, type BookSnapshot, type ShelfKey } from "@/lib/data";
import { supabase } from "@/lib/supabase";
import { VIBES, type Vibes } from "@/lib/vibes";
import { BookCover } from "../BookCover";
import { StarSmall } from "../Icons";

type Row = {
  user_id: string;
  display_name: string;
  username: string | null;
  slug: string;
  shelf: ShelfKey;
  page: number;
  rating: number;
  vibes: Vibes;
  finished: string | null;
  book: BookSnapshot | null;
  updated_at: string;
};

const VERB: Record<ShelfKey, string> = {
  reading: "is reading",
  read: "finished",
  want: "wants to read",
  dnf: "put down",
};

const GROUPS = ["Today", "Yesterday", "This week", "Earlier"] as const;

function groupOf(iso: string) {
  const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((day(new Date()) - day(new Date(iso))) / 864e5);
  return days <= 0 ? "Today" : days === 1 ? "Yesterday" : days < 7 ? "This week" : "Earlier";
}

function ago(iso: string) {
  const mins = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 6e4));
  if (mins < 60) return `${mins}m`;
  if (mins < 60 * 24) return `${Math.round(mins / 60)}h`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

/** Signed-in testers: what the people they follow have been shelving, newest first. */
export function FriendsFeed() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [followsAnyone, setFollowsAnyone] = useState(false);

  useEffect(() => {
    const sb = supabase();
    if (!sb) return;
    let live = true;
    (async () => {
      const [{ data: feed }, { data: { user } }] = await Promise.all([sb.rpc("friends_activity"), sb.auth.getUser()]);
      const { count } = await sb.from("follows").select("following", { count: "exact", head: true }).eq("follower", user?.id ?? "");
      if (!live) return;
      // Books friends found through search arrive with a snapshot; register them so covers and pages work
      const known = ((feed ?? []) as Row[]).filter((r) => {
        if (r.book && !getBook(r.slug)) registerBook(fromSnapshot(r.slug, r.book));
        return !!getBook(r.slug);
      });
      setFollowsAnyone((count ?? 0) > 0);
      setRows(known);
    })();
    return () => {
      live = false;
    };
  }, []);

  if (!rows) return null;

  if (!rows.length)
    return (
      <div className="mt-6">
        <p className="text-[15px] text-muted">{followsAnyone ? "Nothing from your friends yet." : "No friends here yet."}</p>
        <Link
          href="/profile#find"
          className="mt-4 inline-flex h-11 items-center rounded-full bg-accent px-5 text-[14px] font-semibold text-on-accent"
        >
          Find friends
        </Link>
      </div>
    );

  return (
    <div className="mt-6 max-w-[720px] lg:mt-9">
      {GROUPS.map((group) => {
        const items = rows.filter((r) => groupOf(r.updated_at) === group);
        if (!items.length) return null;
        return (
          <section key={group} className="mt-6 first:mt-0" aria-label={group}>
            <p className="text-[13px] font-semibold text-muted">{group}</p>
            <ul className="mt-2 space-y-3">
              {items.map((r) => (
                <FeedItem key={`${r.user_id}-${r.slug}`} row={r} />
              ))}
            </ul>
          </section>
        );
      })}
      <Link href="/profile#find" className="mt-8 inline-flex h-11 items-center text-[14px] font-semibold text-accent">
        Find more friends
      </Link>
    </div>
  );
}

function FeedItem({ row }: { row: Row }) {
  const book = getBook(row.slug)!;
  const name = row.display_name || (row.username ? `@${row.username}` : "A friend");
  const rating = Number(row.rating);
  const vibes = VIBES.filter((v) => (row.vibes?.[v.key] ?? 0) > 0);

  return (
    <li className="flex gap-3.5 rounded-[20px] border border-line bg-surface p-4 lg:p-5">
      <span
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-[16px] font-semibold text-accent"
        aria-hidden
      >
        {name.replace(/^@/, "").charAt(0).toUpperCase()}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[14px] leading-snug lg:text-[15px]">
          <span className="font-semibold">{name}</span> {VERB[row.shelf]}{" "}
          <Link href={`/book/${book.slug}`} className="font-serif text-[16px] font-medium hover:underline lg:text-[17px]">
            {book.title}
          </Link>
          <span className="whitespace-nowrap text-[12px] text-muted"> · {ago(row.updated_at)}</span>
        </p>
        {row.shelf === "reading" && row.page > 0 && (
          <p className="mt-1 text-[13px] text-muted">
            Page {row.page} of {book.pages}
          </p>
        )}
        {(rating > 0 || vibes.length > 0) && (
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {rating > 0 && (
              <li className="flex items-center gap-1 rounded-full bg-bg px-2.5 py-1 text-[12px] font-semibold">
                <StarSmall size={12} className="text-accent" />
                {rating}
              </li>
            )}
            {vibes.map((v) => (
              <li key={v.key} className="rounded-full bg-bg px-2.5 py-1 text-[12px] font-semibold" title={v.question}>
                {v.emoji} {row.vibes[v.key]}
              </li>
            ))}
          </ul>
        )}
      </div>
      <BookCover slug={book.slug} href={`/book/${book.slug}`} size="sm" className="w-12 shrink-0" />
    </li>
  );
}
