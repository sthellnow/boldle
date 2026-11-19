import { useState } from "react";
import { ATTR_ORDER, type AttrResult, type GuessEntry } from "@/types/game";
import { ATTR_LABELS, valueLabel } from "@/lib/labels";

function AttributeIcon({ result }: { result: AttrResult }) {
  const [failed, setFailed] = useState(false);
  const value = result.value;
  const src = `/assets/icons/${result.key}/${value}.webp`;

  return (
    <>
      {result.matched ? (
        <>
          {!failed && (
            <img
              src={src}
              alt=""
              aria-hidden="true"
              width={40}
              height={40}
              className="h-10 w-10 object-contain"
              onError={() => setFailed(true)}
            />
          )}
        </>
      ) : (
        <span aria-hidden="true" className="text-xl leading-none">✕</span>
      )}
      <span className="sr-only">
        {result.matched
          ? `${valueLabel(value ?? "")}, 일치`
          : "불일치, 값 비공개"}
      </span>
    </>
  );
}

export default function GuessHistory({ guesses }: { guesses: GuessEntry[] }) {
  if (guesses.length === 0) {
    return <p className="rounded-2xl bg-white/60 px-4 py-6 text-center text-ink/60">캐릭터를 제출하면 일치한 속성이 여기에 쌓여요.</p>;
  }
  return (
    <div>
      <ol className="space-y-2" aria-label="추측 결과">
        {guesses.map((g) => (
          <li key={g.id} className="rounded-2xl bg-white px-4 py-3 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="truncate">{g.name}</span>
              <span className={`ml-3 shrink-0 rounded-full px-3 py-1 font-display text-lg ${g.matchCount === 5 ? "bg-mint" : "bg-sun/60"}`}>
                {g.matchCount}개 일치
              </span>
            </div>
            {g.attributes && (
              <ul className="mt-2 grid grid-cols-5 gap-1.5 text-center">
                {g.attributes.slice().sort((a, b) => ATTR_ORDER.indexOf(a.key) - ATTR_ORDER.indexOf(b.key)).map((a) => (
                  <li
                    key={a.key}
                    className={`flex min-h-[5.25rem] flex-col items-center justify-center rounded-xl px-1 py-1.5 ${a.matched ? "bg-mint/70" : "bg-ink/5 text-ink/40"}`}
                  >
                    <span className="text-[11px] leading-tight">{ATTR_LABELS[a.key] ?? a.key}</span>
                    <span className="flex flex-col items-center justify-center">
                      <AttributeIcon result={a} />
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
