export type Attributes = { personality: string; race: string; role: string; position: string; attackType: string };
export type Answer = { id: string; name: string; image?: string; attributes: Attributes };
export type GuessEntry = { id: string; name: string; matchCount: number };
export type GuessResponse = { matchCount: number; isCorrect: boolean; gameOver: boolean; state: string; answer?: Answer };
export type SearchResult = { id: string; name: string; aliases: string[] };
export type TodayInfo = { date: string; number: number; maxGuesses: number };
export type SavedGame = { date: string; guesses: GuessEntry[]; status: "playing" | "won" | "lost"; answer?: Answer; state?: string };
export const MAX_GUESSES = 6;
