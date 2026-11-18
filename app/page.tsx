"use client";
import { useCallback, useEffect, useState } from "react";
import CharacterSearch from "@/components/CharacterSearch";
import GuessHistory from "@/components/GuessHistory";
import GameResult from "@/components/GameResult";
import { formatKorean } from "@/lib/date-format";
import { loadGame, saveGame } from "@/lib/storage";
import type {
  GuessResponse,
  SavedGame,
  SearchResult,
  TodayInfo,
} from "@/types/game";

const ERRORS: Record<string, string> = {
  DUPLICATE: "이미 제출한 사도예요.",
  INVALID_CHARACTER: "존재하지 않는 사도예요.",
  NO_GUESSES_LEFT: "남은 추측 횟수가 없어요.",
  INVALID_STATE:
    "저장된 진행 상황을 확인할 수 없어 오늘 게임을 처음부터 다시 시작해요.",
};

export default function Home() {
  const [today, setToday] = useState<TodayInfo | null>(null);
  const [game, setGame] = useState<SavedGame | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const init = useCallback(async () => {
    try {
      const t: TodayInfo = await (
        await fetch("/api/game/today", { cache: "no-store" })
      ).json();
      setToday(t);
      setGame(loadGame(t.date));
    } catch {
      setMessage("서버에 연결하지 못했어요. 새로고침해 주세요.");
    }
  }, []);

  useEffect(() => {
    init();
    const onVisible = () => document.visibilityState === "visible" && init(); // 자정 이후 복귀 시 새 게임
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [init]);

  const submit = async (c: SearchResult) => {
    if (!today || !game || game.status !== "playing" || busy) return;
    if (game.guesses.some((g) => g.id === c.id)) {
      setMessage(ERRORS.DUPLICATE);
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const res = await fetch("/api/game/guess", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          characterId: c.id,
          date: today.date,
          previousGuesses: game.guesses.map((g) => g.id),
          state: game.state,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.error === "DATE_MISMATCH") {
          setMessage("날짜가 바뀌어 새 게임을 시작했어요.");
          await init();
        } else {
          setMessage(
            ERRORS[data.error] ?? "제출하지 못했어요. 다시 시도해 주세요.",
          );
          if (data.error === "INVALID_STATE") {
            const fresh: SavedGame = {
              date: game.date,
              guesses: [],
              status: "playing",
            };
            setGame(fresh);
            saveGame(fresh);
          }
        }
        return;
      }
      const r = data as GuessResponse;
      const guesses = [
        ...game.guesses,
        { id: c.id, name: c.name, matchCount: r.matchCount },
      ];
      const next: SavedGame = {
        date: game.date,
        guesses,
        status: r.isCorrect ? "won" : r.gameOver ? "lost" : "playing",
        answer: r.answer,
        state: r.state,
      };
      setGame(next);
      saveGame(next);
    } catch {
      setMessage("제출하지 못했어요. 네트워크를 확인해 주세요.");
    } finally {
      setBusy(false);
    }
  };

  const left = today && game ? today.maxGuesses - game.guesses.length : null;
  const over = game ? game.status !== "playing" : false;

  return (
    <main className='mx-auto max-w-md px-4 pb-16 pt-8'>
      <header className='mb-6 text-center'>
        <h1 className='font-display text-5xl text-pink'>Boldle</h1>
        <p className='mt-1 text-sm text-ink/70'>
          {today
            ? `#${String(today.number).padStart(3, "0")} · ${formatKorean(today.date)}`
            : "\u00A0"}
        </p>
      </header>

      {game && today ? (
        <div className='space-y-5'>
          <p className='text-center'>
            남은 추측 <b className='font-display text-2xl'>{left}</b> /{" "}
            {today.maxGuesses}
          </p>
          <CharacterSearch
            guessedIds={game.guesses.map((g) => g.id)}
            disabled={over}
            busy={busy}
            onSubmit={submit}
          />
          <p className='h-5 text-center text-sm text-pink' role='alert'>
            {message}
          </p>
          <GuessHistory guesses={game.guesses} />
          {over && (
            <GameResult
              game={game}
              number={today.number}
              maxGuesses={today.maxGuesses}
            />
          )}
        </div>
      ) : (
        <p className='text-center text-ink/60' role='status'>
          {message || "불러오는 중이에요…"}
        </p>
      )}
    </main>
  );
}
