"use client";
import { useCallback, useEffect, useState } from "react";
import CharacterSearch from "@/components/CharacterSearch";
import GuessHistory from "@/components/GuessHistory";
import GameResult from "@/components/GameResult";
import { formatKorean } from "@/lib/date-format";
import { createPracticeRoundId, loadGame, loadPracticeGame, saveGame, savePracticeGame } from "@/lib/storage";
import type { GameMode, GuessResponse, SavedGame, SearchResult, TodayInfo } from "@/types/game";

const ERRORS: Record<string, string> = {
  DUPLICATE: "이미 제출한 캐릭터예요.",
  INVALID_CHARACTER: "존재하지 않는 캐릭터예요.",
  NO_GUESSES_LEFT: "남은 추측 횟수가 없어요.",
  INVALID_STATE: "저장된 진행 상황을 확인할 수 없어 이 라운드를 처음부터 다시 시작해요.",
};

export default function Home() {
  const [today, setToday] = useState<TodayInfo | null>(null);
  const [game, setGame] = useState<SavedGame | null>(null);
  const [mode, setMode] = useState<GameMode>("daily");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const init = useCallback(async (nextMode: GameMode = mode) => {
    try {
      const t: TodayInfo = await (await fetch("/api/game/today", { cache: "no-store" })).json();
      setToday(t);
      setGame(nextMode === "practice" ? loadPracticeGame(t.date) : loadGame(t.date));
      setMode(nextMode);
    } catch { setMessage("서버에 연결하지 못했어요. 새로고침해 주세요."); }
  }, [mode]);

  useEffect(() => {
    init();
    const onVisible = () => document.visibilityState === "visible" && init(mode); // 자정 이후 복귀 시 새 게임
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [init, mode]);

  const switchMode = (nextMode: GameMode) => {
    if (!today || nextMode === mode) return;
    setMessage("");
    setMode(nextMode);
    setGame(nextMode === "practice" ? loadPracticeGame(today.date) : loadGame(today.date));
  };

  const startPracticeRound = () => {
    if (!today) return;
    const fresh: SavedGame = { date: today.date, guesses: [], status: "playing", roundId: createPracticeRoundId() };
    setGame(fresh);
    savePracticeGame(fresh);
    setMessage("");
  };

  const submit = async (c: SearchResult) => {
    if (!today || !game || game.status !== "playing" || busy) return;
    if (game.guesses.some((g) => g.id === c.id)) { setMessage(ERRORS.DUPLICATE); return; }
    setBusy(true); setMessage("");
    try {
      const res = await fetch("/api/game/guess", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          characterId: c.id,
          date: today.date,
          previousGuesses: game.guesses.map((g) => g.id),
          state: game.state,
          mode,
          roundId: mode === "practice" ? game.roundId : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.error === "DATE_MISMATCH") { setMessage("날짜가 바뀌어 새 게임을 시작했어요."); await init(); }
        else {
          setMessage(ERRORS[data.error] ?? "제출하지 못했어요. 다시 시도해 주세요.");
          if (data.error === "INVALID_STATE") {
            const fresh: SavedGame = {
              date: game.date,
              guesses: [],
              status: "playing",
              ...(mode === "practice" ? { roundId: game.roundId } : {}),
            };
            setGame(fresh);
            if (mode === "practice") savePracticeGame(fresh); else saveGame(fresh);
          }
        }
        return;
      }
      const r = data as GuessResponse;
      const guesses = [...game.guesses, { id: c.id, name: c.name, matchCount: r.matchCount, attributes: r.attributes }];
      const next: SavedGame = {
        date: game.date, guesses,
        status: r.isCorrect ? "won" : r.gameOver ? "lost" : "playing",
        answer: r.answer,
        state: r.state,
        ...(mode === "practice" ? { roundId: game.roundId } : {}),
      };
      setGame(next);
      if (mode === "practice") savePracticeGame(next); else saveGame(next);
    } catch { setMessage("제출하지 못했어요. 네트워크를 확인해 주세요."); }
    finally { setBusy(false); }
  };

  const left = today && game ? today.maxGuesses - game.guesses.length : null;
  const over = game ? game.status !== "playing" : false;

  return (
    <main className="mx-auto max-w-md px-4 pb-16 pt-8">
      <header className="mb-6 text-center">
        <h1 className="font-display text-5xl text-pink">Boldle</h1>
        <p className="mt-1 text-sm text-ink/70">
          {today ? (
            mode === "daily"
              ? `#${String(today.number).padStart(3, "0")} · ${formatKorean(today.date)}`
              : "연습 모드"
          ) : "\u00A0"}
        </p>
        <p className="mt-2 text-xs text-ink/60">
          {mode === "daily" ? "문제는 한국 시간 매일 자정에 초기화돼요." : "원하는 만큼 새 문제를 풀 수 있어요."}
        </p>
        {today && (
          <div className="mx-auto mt-4 grid w-full max-w-xs grid-cols-2 rounded-2xl bg-white p-1 shadow-sm">
            <button
              onClick={() => switchMode("daily")}
              className={`rounded-xl px-3 py-2 text-sm ${mode === "daily" ? "bg-sky font-bold" : "text-ink/60"}`}
            >
              오늘의 문제
            </button>
            <button
              onClick={() => switchMode("practice")}
              className={`rounded-xl px-3 py-2 text-sm ${mode === "practice" ? "bg-mint font-bold" : "text-ink/60"}`}
            >
              연습 모드
            </button>
          </div>
        )}
      </header>

      {game && today ? (
        <div className="space-y-5">
          <p className="text-center">
            남은 추측 <b className="font-display text-2xl">{left}</b> / {today.maxGuesses}
          </p>
          <CharacterSearch guessedIds={game.guesses.map((g) => g.id)} disabled={over} busy={busy} onSubmit={submit} />
          <p className="h-5 text-center text-sm text-pink" role="alert">{message}</p>
          <GuessHistory guesses={game.guesses} />
          {over && (
            <GameResult
              game={game}
              number={today.number}
              maxGuesses={today.maxGuesses}
              practice={mode === "practice"}
              onNewPracticeRound={startPracticeRound}
            />
          )}
        </div>
      ) : (
        <p className="text-center text-ink/60" role="status">{message || "불러오는 중이에요…"}</p>
      )}
    </main>
  );
}
