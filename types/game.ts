export type Attributes = { personality: string; race: string; role: string; position: string; attackType: string };
export type AttrKey = keyof Attributes;
export const ATTR_ORDER = ["race", "personality", "role", "attackType", "position"] as const satisfies readonly AttrKey[];
export type AttrResult = { key: AttrKey; matched: boolean; value?: string };
export type Answer = { id: string; name: string; image?: string; attributes: Attributes };
export type GuessEntry = { id: string; name: string; matchCount: number; attributes?: AttrResult[] };
export type GuessResponse = { matchCount: number; attributes: AttrResult[]; isCorrect: boolean; gameOver: boolean; state: string; answer?: Answer };
export type SearchResult = { id: string; name: string; aliases: string[] };
export type TodayInfo = { date: string; number: number; maxGuesses: number };
export type GameMode = "daily" | "practice" | "room";
export type SavedGame = {
  date: string;
  guesses: GuessEntry[];
  status: "playing" | "won" | "lost";
  answer?: Answer;
  state?: string;
  roundId?: string;
  roomId?: string;
};
export type RoomInfo = { roomId: string; expiresAt: number };
export const ROOM_EXPIRY_OPTIONS = [
  { minutes: 30, label: "30분" },
  { minutes: 60, label: "1시간" },
  { minutes: 180, label: "3시간" },
  { minutes: 360, label: "6시간" },
  { minutes: 720, label: "12시간" },
  { minutes: 1440, label: "24시간" },
] as const;
export const MAX_GUESSES = 8;
