"use client";
import { useState } from "react";
import { ATTR_ORDER, type SavedGame } from "@/types/game";
import { ATTR_LABELS, valueLabel } from "@/lib/labels";

// 캐릭터 이미지를 준비하면 true로 바꾸세요. (data/characters.json의 image 경로와 public/assets 필요)
const SHOW_IMAGE = false;

// 속성 아이콘: public/assets/icons/{속성}/{값 코드}.webp  (예: public/assets/icons/race/fairy.webp)
// 파일이 없으면 아이콘만 숨기고 텍스트 라벨은 그대로 표시한다.
const ICON_EXT = "webp";
const iconSrc = (attr: string, value: string) => `/assets/icons/${attr}/${value}.${ICON_EXT}`;

function AttrIcon({ attr, value }: { attr: string; value: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <img
      src={iconSrc(attr, value)} alt="" width={40} height={40}
      className="mb-1 h-10 w-10 object-contain"
      onError={() => setFailed(true)}
    />
  );
}

type Props = {
  game: SavedGame;
  number: number;
  maxGuesses: number;
  practice?: boolean;
  roomId?: string;
  onNewPracticeRound?: () => void;
};

export function buildShareText(game: SavedGame, number: number, max: number, roomId: string | undefined, siteUrl: string) {
  const lines = game.guesses.map((g) => {
    const indicators = g.attributes
      ?.slice()
      .sort((a, b) => ATTR_ORDER.indexOf(a.key) - ATTR_ORDER.indexOf(b.key))
      .map((a) => a.matched ? "✅" : "❌")
      .join("");
    return indicators || "";
  }).filter(Boolean).join("\n");
  const score = game.status === "won" ? `${game.guesses.length}/${max}` : `X/${max}`;
  const label = roomId ? `vs. Boldle #${roomId}` : `Boldle #${String(number).padStart(3, "0")}`;
  const url = new URL(siteUrl);
  const normalizedSiteUrl = `${url.origin}${url.pathname.replace(/\/+$/, "")}${url.search}${url.hash}`;
  return `${label}${lines ? `\n\n${lines}` : ""}\n\n${score}\n\n${normalizedSiteUrl}`;
}

async function copy(text: string) {
  try { await navigator.clipboard.writeText(text); return true; } catch {}
  const ta = document.createElement("textarea");
  ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
  document.body.appendChild(ta); ta.select();
  const ok = document.execCommand("copy");
  document.body.removeChild(ta);
  return ok;
}

export default function GameResult({ game, number, maxGuesses, practice = false, roomId, onNewPracticeRound }: Props) {
  const [copied, setCopied] = useState<null | boolean>(null);
  const a = game.answer;
  const won = game.status === "won";
  return (
    <section className="rounded-3xl bg-white p-5 shadow-md">
      <h2 className="font-display text-2xl">{won ? `정답이에요! ${game.guesses.length}번 만에 맞혔어요` : "아쉬워요, 다음 기회에!"}</h2>
      {a && (
        <div className="mt-4">
          <div className="flex items-center gap-4">
            {SHOW_IMAGE && a.image && (
              <img
                src={a.image} alt={a.name} width={96} height={96}
                className="h-24 w-24 shrink-0 rounded-2xl bg-sky object-cover"
                onError={(e) => { (e.currentTarget as HTMLImageElement).style.visibility = "hidden"; }}
              />
            )}
            <p className="font-display text-xl">{a.name}</p>
          </div>
          <ul className="mt-4 grid grid-cols-5 gap-2 text-center">
            {ATTR_ORDER.map((k) => (
              <li key={k} className="flex flex-col items-center rounded-2xl bg-sky px-1 py-2">
                <AttrIcon attr={k} value={a.attributes[k]} />
                <span className="text-xs text-ink/60">{ATTR_LABELS[k] ?? k}</span>
                <span className="break-keep text-sm">{valueLabel(a.attributes[k])}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {practice ? (
        <button
          onClick={onNewPracticeRound}
          className="mt-5 w-full rounded-2xl bg-mint px-4 py-3 font-display text-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink"
        >
          새 연습 문제
        </button>
      ) : (
        <>
          <button
            onClick={async () => setCopied(await copy(buildShareText(game, number, maxGuesses, roomId, window.location.origin)))}
            className="mt-5 w-full rounded-2xl bg-mint px-4 py-3 font-display text-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink"
          >
            결과 복사
          </button>
          <p className="mt-2 h-5 text-center text-sm" role="status">
            {copied === true && "복사했어요. 원하는 곳에 붙여넣으세요."}
            {copied === false && "복사하지 못했어요. 브라우저 권한을 확인해 주세요."}
          </p>
          <p className="mb-2 text-center text-xs text-ink/60">주의: 결과 복사 버튼이 아닌 캡처 등으로 공유된 정답 및 풀이 과정의 경우 스포일러가 있을 수 있습니다.</p>
        </>
      )}
    </section>
  );
}
