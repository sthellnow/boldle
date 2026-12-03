import { NextResponse } from "next/server";
import { getById } from "@/lib/characters";
import { answerFor, answerForPractice, answerForRoom, compareAttributes, signState, toPublicAnswer, verifyState } from "@/lib/game";
import { kstDate } from "@/lib/date";
import { getRoom } from "@/lib/rooms";
import { MAX_GUESSES } from "@/types/game";

const NO_STORE = { "Cache-Control": "no-store" };
const fail = (code: string, status = 400) => NextResponse.json({ error: code }, { status, headers: NO_STORE });

export async function POST(req: Request) {
  let body: any;
  try { body = await req.json(); } catch { return fail("INVALID_BODY"); }
  const { characterId, date, previousGuesses, state, mode, roundId, roomId } = body ?? {};
  if (
    typeof characterId !== "string" || typeof date !== "string" ||
    !Array.isArray(previousGuesses) || !previousGuesses.every((x) => typeof x === "string")
  ) return fail("INVALID_BODY");

  const practice = mode === "practice";
  const roomMode = mode === "room";
  if (!practice && !roomMode && date !== kstDate()) return fail("DATE_MISMATCH");
  if (practice && (typeof roundId !== "string" || !/^.{8,128}$/.test(roundId))) return fail("INVALID_BODY");
  if (roomMode && (typeof roomId !== "string" || !/^\d{6}$/.test(roomId))) return fail("INVALID_BODY");

  let roomHash = "";
  if (roomMode) {
    try {
      const room = await getRoom(roomId);
      if (!room) return fail("ROOM_NOT_FOUND", 404);
      roomHash = room.hash;
    } catch (error) {
      console.error("Failed to look up a game room for a guess:", error);
      return fail("ROOM_SERVICE_UNAVAILABLE", 503);
    }
  }

  const scope = practice ? `practice:${roundId}` : roomMode ? `room:${roomHash}` : date;
  if (!verifyState(scope, previousGuesses, state)) return fail("INVALID_STATE");
  const guess = getById(characterId);
  if (!guess) return fail("INVALID_CHARACTER");
  if (previousGuesses.includes(characterId)) return fail("DUPLICATE");
  if (previousGuesses.length >= MAX_GUESSES) return fail("NO_GUESSES_LEFT");

  const answer = practice ? answerForPractice(roundId) : roomMode ? answerForRoom(roomHash) : answerFor(date);
  const attributes = compareAttributes(guess.attributes, answer.attributes);
  const isCorrect = guess.id === answer.id;
  const gameOver = isCorrect || previousGuesses.length + 1 >= MAX_GUESSES;
  return NextResponse.json(
    {
      matchCount: attributes.filter((x) => x.matched).length,
      attributes,
      isCorrect,
      gameOver,
      state: signState(scope, [...previousGuesses, characterId]),
      ...(gameOver ? { answer: toPublicAnswer(answer) } : {}),
    },
    { headers: NO_STORE }
  );
}
