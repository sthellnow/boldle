"use client";
import { useState } from "react";

type Props = {
  busy: boolean;
  message: string;
  onCreate: (expiresInMinutes: number) => void;
  onJoin: (roomId: string) => void;
};

export default function RoomLobby({ busy, message, onCreate, onJoin }: Props) {
  const [expiresInMinutes, setExpiresInMinutes] = useState(1440);
  const [roomId, setRoomId] = useState("");

  return (
    <section className="space-y-4 rounded-3xl bg-white p-5 shadow-md">
      <div>
        <h2 className="font-display text-2xl">대결 방 만들기</h2>
        <p className="mt-1 text-sm text-ink/60">방 링크를 공유하면 같은 정답으로 함께 플레이해요.</p>
        <label className="mt-4 block text-sm font-bold" htmlFor="room-expiry">방 유지 시간 (30분~24시간)</label>
        <div className="mt-2 flex items-center gap-2">
          <input
            id="room-expiry"
            type="number"
            min={30}
            max={1440}
            step={1}
            value={expiresInMinutes}
            onChange={(event) => setExpiresInMinutes(Number(event.target.value))}
            className="w-28 rounded-xl border-2 border-ink/20 bg-white px-3 py-2 outline-none focus:border-pink"
          />
          <span className="text-sm text-ink/60">분 후 만료</span>
          <button
            onClick={() => onCreate(expiresInMinutes)}
            disabled={
              busy ||
              !Number.isInteger(expiresInMinutes) ||
              expiresInMinutes < 30 ||
              expiresInMinutes > 1440
            }
            className="ml-auto rounded-xl bg-pink px-4 py-2 font-bold text-white disabled:opacity-50"
          >
            방 만들기
          </button>
        </div>
      </div>

      <div className="border-t border-ink/10 pt-4">
        <h2 className="font-display text-xl">방 번호로 참가</h2>
        <form
          className="mt-2 flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            onJoin(roomId);
          }}
        >
          <input
            value={roomId}
            onChange={(event) => setRoomId(event.target.value.replace(/\D/g, "").slice(0, 6))}
            inputMode="numeric"
            autoComplete="off"
            placeholder="6자리 방 번호"
            aria-label="방 번호"
            className="min-w-0 flex-1 rounded-xl border-2 border-ink/20 bg-white px-3 py-2 outline-none focus:border-pink"
          />
          <button
            type="submit"
            disabled={busy || roomId.length !== 6}
            className="rounded-xl bg-sky px-4 py-2 font-bold disabled:opacity-50"
          >
            참가
          </button>
        </form>
      </div>
      <p className="min-h-5 text-center text-sm text-pink" role="alert">{message}</p>
    </section>
  );
}
