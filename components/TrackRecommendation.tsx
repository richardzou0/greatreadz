"use client";

import { trackRecommendation } from "@/lib/events";

/** Wraps a suggested book so opening it logs recommendation_clicked (signed-in readers only). */
export function TrackRecommendation({
  slug,
  source,
  className,
  children,
  ...rest
}: {
  slug: string;
  source: Parameters<typeof trackRecommendation>[1];
  className?: string;
  children: React.ReactNode;
} & Omit<React.HTMLAttributes<HTMLLIElement>, "onClickCapture">) {
  return (
    <li
      {...rest}
      className={className}
      // Any link inside (cover or title) counts as opening the suggestion
      onClickCapture={(e) => {
        if ((e.target as HTMLElement).closest("a[href^='/book/']")) trackRecommendation(slug, source);
      }}
    >
      {children}
    </li>
  );
}
