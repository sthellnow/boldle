"use client";
import { useCallback, useEffect, useState } from "react";
import CharacterSearch from "@/components/CharacterSearch";
import GuessHistory from "@/components/GuessHistory";
import GameResult from "@/components/GameResult";
import RoomLobby from "@/components/RoomLobby";
import { formatKorean } from "@/lib/date-format";
import { createPracticeRoundId, loadGame, loadPracticeGame, loadRoomGame, saveGame, savePracticeGame, saveRoomGame } from "@/lib/storage";
import type { GameMode, GuessResponse, RoomInfo, SavedGame, SearchResult, TodayInfo } from "@/types/game";

const ERRORS: Record<string, string> = {
  DUPLICATE: "이미 제출한 캐릭터예요.",
  INVALID_CHARACTER: "존재하지 않는 캐릭터예요.",
  NO_GUESSES_LEFT: "남은 추측 횟수가 없어요.",
  INVALID_STATE: "저장된 진행 상황을 확인할 수 없어 이 라운드를 처음부터 다시 시작해요.",
  ROOM_NOT_FOUND: "방이 만료되었거나 존재하지 않아요.",
  ROOM_SERVICE_UNAVAILABLE: "방 서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.",
};

export default function Home() {
  const [today, setToday] = useState<TodayInfo | null>(null);
  const [game, setGame] = useState<SavedGame | null>(null);
  const [mode, setMode] = useState<GameMode>("daily");
  const [roomId, setRoomId] = useState<string | null>(null);
  const [roomInfo, setRoomInfo] = useState<RoomInfo | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [linkCopied, setLinkCopied] = useState(false);

  const init = useCallback(async (nextMode: GameMode = mode) => {
    try {
      const todayResponse = await fetch("/api/game/today", { cache: "no-store" });
      if (!todayResponse.ok) throw new Error("Unable to load today's game");
      const t: TodayInfo = await todayResponse.json();
      setToday(t);
      const requestedRoom = new URLSearchParams(window.location.search).get("room");
      if (requestedRoom) {
        setMode("room");
        setRoomId(requestedRoom);
        if (!/^\d{6}$/.test(requestedRoom)) {
          setRoomInfo(null);
          setGame(null);
          setMessage("올바른 방 번호가 아니에요.");
          return;
        }
        const response = await fetch(`/api/game/rooms/${requestedRoom}`, { cache: "no-store" });
        const data = await response.json();
        if (!response.ok) {
          setRoomInfo(null);
          setGame(null);
          setMessage(ERRORS[data.error] ?? ERRORS.ROOM_NOT_FOUND);
          return;
        }
        const info = data as RoomInfo;
        setRoomInfo(info);
        setGame(loadRoomGame(info.roomId, t.date));
        setMessage("");
        return;
      }
      setRoomId(null);
      setRoomInfo(null);
      setGame(nextMode === "practice" ? loadPracticeGame(t.date) : nextMode === "room" ? null : loadGame(t.date));
      setMode(nextMode);
    } catch {
      setMessage("서버에 연결하지 못했어요. 새로고침해 주세요.");
    }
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
    setGame(nextMode === "practice" ? loadPracticeGame(today.date) : nextMode === "room" ? null : loadGame(today.date));
  };

  const activateRoom = (info: RoomInfo) => {
    if (!today) return;
    window.history.replaceState(null, "", `${window.location.pathname}?room=${info.roomId}`);
    setMode("room");
    setRoomId(info.roomId);
    setRoomInfo(info);
    setGame(loadRoomGame(info.roomId, today.date));
    setMessage("");
    setLinkCopied(false);
  };

  const createRoom = async (expiresInMinutes: number) => {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/game/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expiresInMinutes }),
      });
      const data = await response.json();
      if (!response.ok) {
        setMessage(ERRORS[data.error] ?? "방을 만들지 못했어요. 입력한 유효기간을 확인해 주세요.");
        return;
      }
      activateRoom(data as RoomInfo);
    } catch {
      setMessage("방을 만들지 못했어요. 네트워크를 확인해 주세요.");
    } finally {
      setBusy(false);
    }
  };

  const joinRoom = async (nextRoomId: string) => {
    if (!/^\d{6}$/.test(nextRoomId)) {
      setMessage("방 번호는 숫자 6자리로 입력해 주세요.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`/api/game/rooms/${nextRoomId}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) {
        setMessage(ERRORS[data.error] ?? ERRORS.ROOM_NOT_FOUND);
        return;
      }
      activateRoom(data as RoomInfo);
    } catch {
      setMessage("방에 참가하지 못했어요. 네트워크를 확인해 주세요.");
    } finally {
      setBusy(false);
    }
  };

  const leaveRoom = () => {
    if (!today) return;
    window.history.replaceState(null, "", window.location.pathname);
    setRoomId(null);
    setRoomInfo(null);
    setMode("daily");
    setGame(loadGame(today.date));
    setMessage("");
  };

  const copyRoomLink = async () => {
    if (!roomId) return;
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/?room=${roomId}`);
      setLinkCopied(true);
    } catch {
      setMessage("링크를 복사하지 못했어요. 주소창의 링크를 직접 공유해 주세요.");
    }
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
          roomId: mode === "room" ? roomId : undefined,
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
              ...(mode === "room" && roomId ? { roomId } : {}),
            };
            setGame(fresh);
            if (mode === "practice") savePracticeGame(fresh);
            else if (mode === "room") saveRoomGame(fresh);
            else saveGame(fresh);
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
        ...(mode === "room" && roomId ? { roomId } : {}),
      };
      setGame(next);
      if (mode === "practice") savePracticeGame(next);
      else if (mode === "room") saveRoomGame(next);
      else saveGame(next);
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
              : mode === "practice" ? "연습 모드" : roomId ? `vs. Boldle #${roomId}` : "대결 모드"
          ) : "\u00A0"}
        </p>
        <p className="mt-2 text-xs text-ink/60">
          {mode === "daily"
            ? "문제는 한국 시간 매일 자정에 초기화돼요."
            : mode === "practice"
              ? "원하는 만큼 새 문제를 풀 수 있어요."
              : roomId && roomInfo
                ? `같은 방의 플레이어와 정답이 같아요. ${new Date(roomInfo.expiresAt).toLocaleString("ko-KR")} 만료`
                : "방을 만들거나 방 번호를 입력해 함께 풀어보세요."}
        </p>
        {today && !roomId && (
          <div className="mx-auto mt-4 grid w-full max-w-sm grid-cols-3 rounded-2xl bg-white p-1 shadow-sm">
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
            <button
              onClick={() => switchMode("room")}
              className={`rounded-xl px-3 py-2 text-sm ${mode === "room" ? "bg-pink/20 font-bold" : "text-ink/60"}`}
            >
              대결 모드
            </button>
          </div>
        )}
        {roomId && roomInfo && (
          <div className="mx-auto mt-3 flex max-w-sm items-center justify-center gap-3 text-sm">
            <button onClick={copyRoomLink} className="font-bold text-pink underline">
              {linkCopied ? "링크 복사 완료" : "방 링크 공유"}
            </button>
            <button onClick={leaveRoom} className="text-ink/60 underline">나가기</button>
          </div>
        )}
      </header>

      {today && mode === "room" && !roomId ? (
        <RoomLobby busy={busy} message={message} onCreate={createRoom} onJoin={joinRoom} />
      ) : today && mode === "room" && roomId && !roomInfo ? (
        <section className="rounded-3xl bg-white p-5 text-center shadow-md">
          <p className="text-pink" role="alert">{message || "방 정보를 불러오지 못했어요."}</p>
          <button onClick={leaveRoom} className="mt-4 rounded-xl bg-sky px-4 py-2 font-bold">모드 선택으로</button>
        </section>
      ) : game && today ? (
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
              roomId={mode === "room" ? roomId ?? undefined : undefined}
              onNewPracticeRound={startPracticeRound}
            />
          )}
        </div>
      ) : (
        <p className="text-center text-ink/60" role="status">{message || "불러오는 중이에요…"}</p>
      )}
      <footer className="mt-8 border-t border-ink/10 pt-4 text-center text-sm text-ink/60">
        <details className="rounded-2xl bg-white/60 px-4 py-3 text-xs">
          <summary className="cursor-pointer font-medium text-ink/70">
            Q. 왜 5개 속성을 다 맞췄는데 정답이 아니라고 뜨나요?
          </summary>
          <p className="mt-2">A. 소녀의 잘못이 아닌 데스와 에피드를 탓하는 데스와</p>
        </details>
        <div className="mt-4">
          <a
            href="https://github.com/sthellnow/boldle"
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-pink"
          >
            GitHub
          </a>
        </div>
      </footer>
    </main>
  );
}
