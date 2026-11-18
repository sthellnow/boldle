import { NextResponse } from "next/server";
import { kstDate, gameNumber } from "@/lib/date";
import { MAX_GUESSES } from "@/types/game";

export const dynamic = "force-dynamic";

export function GET() {
  const date = kstDate();
  return NextResponse.json({ date, number: gameNumber(date), maxGuesses: MAX_GUESSES }, { headers: { "Cache-Control": "no-store" } });
}
