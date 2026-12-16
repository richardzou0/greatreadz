"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BooksIcon, CompassIcon, HomeIcon, PeopleIcon, SearchIcon } from "./Icons";
import { SearchField, useSearch } from "./search/SearchPanel";
import { AccountActions, AccountBadge } from "./auth/AccountBadge";
import { ThemeToggle } from "./ThemeToggle";

const NAV = [
  { href: "/", label: "Home", Icon: HomeIcon },
  { href: "/my-books", label: "My shelf", Icon: BooksIcon },
  { href: "/discover", label: "Discover", Icon: CompassIcon },
  { href: "/community", label: "Community", Icon: PeopleIcon },
];

// Book pages count as part of Home, like in the phone designs.
function useActive() {
  const path = usePathname();
  return (href: string) => (href === "/" ? path === "/" || path.startsWith("/book") : path.startsWith(href));
}

/** Left column on laptops and desktops. */
export function Sidebar() {
  const isActive = useActive();
  const onLogin = usePathname() === "/login";
  return (
    <aside className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col border-r border-line bg-surface px-[18px] pb-7 pt-11 lg:flex">
      <Link href="/" className="px-2.5 font-serif text-[24px] font-semibold leading-none tracking-tight">
        Greatreadz
      </Link>

      <div className="mt-6">
        <SearchField />
      </div>

      <nav aria-label="Main" className="mt-4 flex flex-col gap-1">
        {NAV.map(({ href, label, Icon }) => {
          const active = isActive(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex h-11 items-center gap-3 rounded-xl px-3 text-[15px] transition-colors ${
                active ? "bg-accent-soft font-semibold text-accent" : "font-medium hover:bg-accent-soft/60"
              }`}
            >
              <Icon size={20} />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto">
        <p className="mb-5 px-2.5 text-[11px] leading-relaxed text-muted">
          Unsolicited Goodreads redesign concept. Not monetized and not affiliated with Goodreads or Amazon. Test accounts
          store only an email, shelves and a few usage events. Covers and ratings from{" "}
          <a href="https://openlibrary.org" className="underline underline-offset-2 hover:text-ink">
            Open Library
          </a>
          .
        </p>
        {/* On the sign-in page the screen itself is the way in, so no "Rich" badge or sign-up buttons */}
        <div className={`flex items-center gap-2 px-2.5 ${onLogin ? "justify-end" : "justify-between"}`}>
          {!onLogin && <AccountBadge variant="sidebar" />}
          <ThemeToggle className="shrink-0" />
        </div>
        {!onLogin && <AccountActions />}
      </div>
    </aside>
  );
}

/** Tab bar along the bottom on phones and tablets. */
export function BottomNav() {
  const isActive = useActive();
  const { open } = useSearch();
  const tab = (active: boolean) =>
    `flex flex-col items-center gap-1.5 pt-3 text-[11px] transition-colors ${active ? "font-semibold text-accent" : "font-medium text-muted"}`;
  const links = NAV.map(({ href, label, Icon }) => {
    const active = isActive(href);
    return (
      <Link key={href} href={href} aria-current={active ? "page" : undefined} className={tab(active)}>
        <Icon size={22} className={active ? "" : "text-ink"} />
        {label}
      </Link>
    );
  });
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 grid h-[84px] grid-cols-5 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
    >
      {links.slice(0, 2)}
      {/* Search sits in the middle, where it's easiest to reach */}
      <button onClick={open} className={tab(false)}>
        <SearchIcon size={22} className="text-ink" />
        Search
      </button>
      {links.slice(2)}
    </nav>
  );
}
