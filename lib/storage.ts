import type { SavedGame } from "@/types/game";
const KEY = "boldle:v1";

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
