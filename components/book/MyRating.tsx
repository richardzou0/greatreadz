"use client";

import { StarSmall } from "../Icons";
import { useReading } from "../ReadingProvider";

/**
 * "You rated it 4" from whoever is looking (Rich's demo or the reader's own shelves).
 * Shows `fallback` (friends' or readers' rating) when they haven't rated the book.
 */
export function MyRating({ slug, variant, fallback }: { slug: string; variant: "phone" | "desktop"; fallback?: React.ReactNode }) {
  const { logOf, shelfOf } = useReading();
  const rating = shelfOf(slug) ? logOf(slug).rating : 0;

  if (variant === "phone") {
    if (!rating) return null;
    return (
      <p className="mt-1 flex items-center gap-1 text-[13px] font-semibold">
        <StarSmall size={12} className="text-accent" /> You rated it {rating}
      </p>
    );
  }
  return (
    <p className="mt-2 flex items-center gap-2 text-[15px] text-muted">
      <StarSmall size={15} className="text-accent" />
      {rating ? (
        <>
          You rated it <span className="font-semibold text-ink">{rating}</span>
        </>
      ) : (
        fallback
      )}
    </p>
  );
}
