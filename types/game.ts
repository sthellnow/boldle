export type Attributes = { personality: string; race: string; role: string; position: string; attackType: string };
export type AttrKey = keyof Attributes;
export const ATTR_ORDER = ["race", "personality", "role", "attackType", "position"] as const satisfies readonly AttrKey[];
export type AttrResult = { key: AttrKey; matched: boolean; value?: string };
export type Answer = { id: string; name: string; image?: string; attributes: Attributes };
export type GuessEntry = { id: string; name: string; matchCount: number; attributes?: AttrResult[] };
export type GuessResponse = { matchCount: number; attributes: AttrResult[]; isCorrect: boolean; gameOver: boolean; state: string; answer?: Answer };
export type SearchResult = { id: string; name: string; aliases: string[] };
export type TodayInfo = { date: string; number: number; maxGuesses: number };
export type GameMode = "daily" | "practice";
export type SavedGame = {
  date: string;
  guesses: GuessEntry[];
  status: "playing" | "won" | "lost";
  answer?: Answer;
  state?: string;
  roundId?: string;
};
export const MAX_GUESSES = 8;
