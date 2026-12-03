import "server-only";
import { createHash, createHmac, timingSafeEqual } from "crypto";
import dailyRaw from "@/data/daily-answers.json";
import { characters, getById, type Character } from "./characters";
import { prevDate } from "./date";
import { ATTR_ORDER, type Answer, type AttrResult, type Attributes } from "@/types/game";

function secret(): string {
  const s = process.env.DAILY_SECRET;
  if (s) return s;
  if (process.env.NODE_ENV === "production") throw new Error("DAILY_SECRET is not set");
  return "dev-only-secret";
}

function rawIndex(date: string): number {
  const hash = createHash("sha256").update(`${date}:${secret()}`).digest();
  return hash.readUInt32BE(0) % characters.length;
}

// 날짜 기반 결정적 선정. 직전 날짜와 같으면 다음 후보로 넘긴다.
function resolve(date: string, depth: number): Character {
  const n = characters.length;
  let i = rawIndex(date);
  if (depth > 0 && n > 1 && characters[i].id === resolve(prevDate(date), depth - 1).id) i = (i + 1) % n;
  return characters[i];
}
// data/daily-answers.json: { "YYYY-MM-DD": "characterId" } — 여기에 있는 날짜는 항상 이 값을 사용한다.
// 캐릭터를 추가/삭제해도 기록된 날짜의 정답은 바뀌지 않는다. 기록이 없는 날짜만 해시로 계산한다.
const pinned = dailyRaw as Record<string, string>;

export function answerFor(date: string): Character {
  if (characters.length === 0) throw new Error("No valid characters in data/characters.json");
  const id = pinned[date];
  if (id) {
    const c = getById(id);
    if (c) return c;
    console.warn(`daily-answers.json: ${date} 의 "${id}" 는 유효한 캐릭터가 아닙니다. 해시 선정으로 대체합니다.`);
  }
  return resolve(date, 2);
}

export function answerForPractice(roundId: string): Character {
  if (characters.length === 0) throw new Error("No valid characters in data/characters.json");
  const hash = createHash("sha256").update(`practice:${roundId}:${secret()}`).digest();
  return characters[hash.readUInt32BE(0) % characters.length];
}

export function answerForRoom(roomHash: string): Character {
  if (characters.length === 0) throw new Error("No valid characters in data/characters.json");
  const hash = createHash("sha256").update(`room:${roomHash}:${secret()}`).digest();
  return characters[hash.readUInt32BE(0) % characters.length];
}

// 서버가 처리한 추측 목록임을 증명하는 서명 (DB 없이 추측 횟수 위조 방지)
export function signState(date: string, ids: string[]): string {
  return createHmac("sha256", secret()).update(`state:${date}:${ids.join(",")}`).digest("hex");
}
export function verifyState(date: string, ids: string[], token: unknown): boolean {
  if (ids.length === 0) return true;
  if (typeof token !== "string") return false;
  const a = Buffer.from(token);
  const b = Buffer.from(signState(date, ids));
  return a.length === b.length && timingSafeEqual(a, b);
}

// 속성별 비교. 일치한 속성만 추측 캐릭터의 값을 함께 반환한다.
export function compareAttributes(guess: Attributes, answer: Attributes): AttrResult[] {
  return ATTR_ORDER.map((key) => {
    const g = guess[key];
    const a = answer[key];
    if (g !== a) return { key, matched: false };
    return { key, matched: true, value: g };
  });
}

export const toPublicAnswer = (c: Character): Answer => ({
  id: c.id, name: c.name, image: c.image, attributes: c.attributes,
});
