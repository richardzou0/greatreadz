// Emoji ratings beside the stars: how much of each thing a book has, 1–5. 0 (or missing) means not rated.
export const VIBES = [
  { key: "spice", label: "Spice", emoji: "🌶️" },
  { key: "tears", label: "Tears", emoji: "😭" },
  { key: "twists", label: "Twists", emoji: "🤯" },
  { key: "scares", label: "Scares", emoji: "😱" },
  { key: "laughs", label: "Laughs", emoji: "😂" },
  { key: "pace", label: "Pace", emoji: "⚡" },
] as const;

export type VibeKey = (typeof VIBES)[number]["key"];
export type Vibes = Partial<Record<VibeKey, number>>;
