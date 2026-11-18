import "server-only";
import raw from "@/data/characters.json";
import type { Attributes } from "@/types/game";

export type Character = { id: string; name: string; aliases: string[]; image?: string; attributes: Attributes };

const KEYS: (keyof Attributes)[] = ["personality", "race", "role", "position", "attackType"];

// 5개 속성이 모두 단일 문자열 값으로 등록된 캐릭터만 사용 (검색·추측·정답 후보 공통)
function isValid(c: any): c is Character {
  return (
    c && typeof c.id === "string" && typeof c.name === "string" &&
    c.attributes && KEYS.every((k) => typeof c.attributes[k] === "string" && c.attributes[k].trim() !== "")
  );
}

// ID 기준으로 순서를 고정하고 중복 ID 제거
export const characters: Character[] = Array.from(
  new Map((raw as any[]).filter(isValid).map((c) => [c.id, { ...c, aliases: c.aliases ?? [] }])).values()
).sort((a, b) => a.id.localeCompare(b.id));

const byId = new Map(characters.map((c) => [c.id, c]));
export const getById = (id: string) => byId.get(id);

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, "");
export function search(q: string, limit = 8) {
  const n = norm(q);
  if (!n) return [];
  return characters
    .filter((c) => [c.name, ...c.aliases].some((s) => norm(s).includes(n)))
    .slice(0, limit)
    .map(({ id, name, aliases }) => ({ id, name, aliases }));
}
