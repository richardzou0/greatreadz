// Emoji ratings beside the stars: how much of each thing a book has, 1–5. 0 (or missing) means not rated.
export const VIBES = [
  { key: "spice", label: "Spice", question: "How spicy was it?", emoji: "🌶️" },
  { key: "tears", label: "Tears", question: "Did it make you cry?", emoji: "😭" },
  { key: "twists", label: "Twists", question: "How twisty was it?", emoji: "🤯" },
  { key: "scares", label: "Scares", question: "How scary was it?", emoji: "😱" },
  { key: "laughs", label: "Laughs", question: "How funny was it?", emoji: "😂" },
  { key: "pace", label: "Pace", question: "How fast was it?", emoji: "⚡" },
] as const;

export type VibeKey = (typeof VIBES)[number]["key"];
export type Vibes = Partial<Record<VibeKey, number>>;
