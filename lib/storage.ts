import type { SavedGame } from "@/types/game";
const KEY = "boldle:v1";
const PRACTICE_KEY = "boldle:practice:v1";
const ROOM_KEY = "boldle:room:v1:";

export function loadGame(date: string): SavedGame {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (s && s.date === date && Array.isArray(s.guesses)) return s;
  } catch {}
  return { date, guesses: [], status: "playing" };
}
export function saveGame(g: SavedGame) {
  try { localStorage.setItem(KEY, JSON.stringify(g)); } catch {}
}

export function createPracticeRoundId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

export function loadPracticeGame(date: string): SavedGame {
  try {
    const s = JSON.parse(localStorage.getItem(PRACTICE_KEY) ?? "null");
    if (s && typeof s.roundId === "string" && Array.isArray(s.guesses)) {
      return { ...s, date };
    }
  } catch {}
  const fresh: SavedGame = { date, guesses: [], status: "playing", roundId: createPracticeRoundId() };
  savePracticeGame(fresh);
  return fresh;
}

export function savePracticeGame(g: SavedGame) {
  try { localStorage.setItem(PRACTICE_KEY, JSON.stringify(g)); } catch {}
}

export function loadRoomGame(roomId: string, date: string): SavedGame {
  try {
    const s = JSON.parse(localStorage.getItem(`${ROOM_KEY}${roomId}`) ?? "null");
    if (s && s.roomId === roomId && Array.isArray(s.guesses)) return { ...s, date };
  } catch {}
  return { date, guesses: [], status: "playing", roomId };
}

export function saveRoomGame(g: SavedGame) {
  if (!g.roomId) return;
  try { localStorage.setItem(`${ROOM_KEY}${g.roomId}`, JSON.stringify(g)); } catch {}
}
