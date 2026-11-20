import { NextResponse } from "next/server";
import { getById } from "@/lib/characters";
import { answerFor, answerForPractice, compareAttributes, signState, toPublicAnswer, verifyState } from "@/lib/game";
import { kstDate } from "@/lib/date";
import { MAX_GUESSES } from "@/types/game";

const NO_STORE = { "Cache-Control": "no-store" };
const fail = (code: string, status = 400) => NextResponse.json({ error: code }, { status, headers: NO_STORE });

export async function POST(req: Request) {
  let body: any;
  try { body = await req.json(); } catch { return fail("INVALID_BODY"); }
  const { characterId, date, previousGuesses, state, mode, roundId } = body ?? {};
  if (
    typeof characterId !== "string" || typeof date !== "string" ||
    !Array.isArray(previousGuesses) || !previousGuesses.every((x) => typeof x === "string")
  ) return fail("INVALID_BODY");

  const practice = mode === "practice";
  if (!practice && date !== kstDate()) return fail("DATE_MISMATCH");
  if (practice && (typeof roundId !== "string" || !/^.{8,128}$/.test(roundId))) return fail("INVALID_BODY");

  const scope = practice ? `practice:${roundId}` : date;
  if (!verifyState(scope, previousGuesses, state)) return fail("INVALID_STATE");
  const guess = getById(characterId);
  if (!guess) return fail("INVALID_CHARACTER");
  if (previousGuesses.includes(characterId)) return fail("DUPLICATE");
  if (previousGuesses.length >= MAX_GUESSES) return fail("NO_GUESSES_LEFT");

  const answer = practice ? answerForPractice(roundId) : answerFor(date);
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
