import { supabase } from "./supabase";

// Usage events for the small friends test. The app may only log these two; everything else
// (signed_up, book_added and the milestones) is recorded by the database itself.
type AppEvent = "session_start" | "recommendation_clicked";

/** Today's date in the reader's own timezone, e.g. "2026-12-15". */
export const localDay = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export async function logEvent(name: AppEvent, metadata?: Record<string, unknown>, day?: string) {
  const sb = supabase();
  if (!sb) return;
  // Guests browsing the demo aren't tracked
  const { data } = await sb.auth.getSession();
  if (!data.session) return;
  const { error } = await sb.from("events").insert({ event_name: name, metadata: metadata ?? null, local_day: day ?? null });
  // 23505 = already logged (e.g. today's session_start). That's expected, not a problem.
  if (error && error.code !== "23505") console.warn("[events]", error.message);
}

/** Once per calendar day per reader. The database enforces it too; this just avoids pointless requests. */
export function logSessionStart(userId: string) {
  const day = localDay();
  const key = `gr-session-${userId}-${day}`;
  try {
    if (localStorage.getItem(key)) return;
    localStorage.setItem(key, "1");
  } catch {}
  void logEvent("session_start", undefined, day);
}

/** A "read next" suggestion was opened: Home's pick, a Discover pick, or "Readers with your taste also loved". */
export function trackRecommendation(bookId: string, source: "home_pick" | "discover" | "also_loved" | "quiz") {
  void logEvent("recommendation_clicked", { book_id: bookId, source });
}
