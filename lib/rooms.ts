import "server-only";
import { randomBytes, randomInt } from "crypto";
import { ROOM_EXPIRY_OPTIONS, type RoomInfo } from "@/types/game";

type RoomRecord = RoomInfo & { hash: string };

export const MIN_ROOM_EXPIRY_MINUTES = 30;
export const MAX_ROOM_EXPIRY_MINUTES = 24 * 60;

export function isValidRoomExpiryMinutes(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= MIN_ROOM_EXPIRY_MINUTES &&
    value <= MAX_ROOM_EXPIRY_MINUTES &&
    ROOM_EXPIRY_OPTIONS.some(({ minutes }) => minutes === value)
  );
}

function credentials() {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw new Error("UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are required");
  return { url, token };
}

async function command(args: string[]): Promise<unknown> {
  const { url, token } = credentials();
  const response = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(args),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Upstash Redis returned HTTP ${response.status}`);
  const payload: unknown = await response.json();
  if (!payload || typeof payload !== "object") throw new Error("Invalid response from Upstash Redis");
  if ("error" in payload && typeof payload.error === "string" && payload.error) {
    throw new Error(`Upstash Redis command failed: ${payload.error}`);
  }
  if (!("result" in payload)) throw new Error("Invalid response from Upstash Redis");
  return payload.result;
}

const keyFor = (roomId: string) => `boldle:room:${roomId}`;

export async function createRoom(expiresInMinutes: number): Promise<RoomInfo> {
  if (!isValidRoomExpiryMinutes(expiresInMinutes)) {
    throw new RangeError("Room expiry must use an allowed duration between 30 and 1440 minutes");
  }
  const ttl = expiresInMinutes * 60;
  const expiresAt = Date.now() + ttl * 1000;
  for (let attempt = 0; attempt < 5; attempt++) {
    const roomId = String(randomInt(100_000, 1_000_000));
    const record: RoomRecord = { roomId, hash: randomBytes(32).toString("hex"), expiresAt };
    const result = await command([
      "SET", keyFor(roomId), JSON.stringify(record), "EX", String(ttl), "NX",
    ]);
    if (result === "OK") return { roomId, expiresAt };
  }
  throw new Error("Unable to allocate a unique room number");
}

export async function getRoom(roomId: string): Promise<RoomRecord | null> {
  const value = await command(["GET", keyFor(roomId)]);
  if (value === null || value === undefined) return null;
  if (typeof value !== "string") throw new Error("Invalid room record stored in Redis");
  let record: unknown;
  try {
    record = JSON.parse(value);
  } catch {
    throw new Error("Invalid room record stored in Redis");
  }
  if (
    !record || typeof record !== "object" ||
    !("roomId" in record) || !("hash" in record) || !("expiresAt" in record) ||
    typeof record.roomId !== "string" ||
    record.roomId !== roomId ||
    typeof record.hash !== "string" ||
    typeof record.expiresAt !== "number"
  ) return null;
  return {
    roomId: record.roomId,
    hash: record.hash,
    expiresAt: record.expiresAt,
  };
}
