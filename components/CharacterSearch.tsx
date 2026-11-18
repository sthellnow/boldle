"use client";
import { useEffect, useRef, useState } from "react";
import type { SearchResult } from "@/types/game";

type Props = {
  guessedIds: string[];
  disabled: boolean;
  busy: boolean;
  onSubmit: (c: SearchResult) => void;
};

export default function CharacterSearch({
  guessedIds,
  disabled,
  busy,
  onSubmit,
}: Props) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [selected, setSelected] = useState<SearchResult | null>(null);
  const [active, setActive] = useState(0);
  const guessed = useRef(guessedIds);
  guessed.current = guessedIds;

  useEffect(() => {
    if (selected || !query.trim()) {
      setResults([]);
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/characters/search?q=${encodeURIComponent(query)}`,
          { signal: ctrl.signal },
        );
        const data = await res.json();
        setResults(
          (data.results as SearchResult[]).filter(
            (r) => !guessed.current.includes(r.id),
          ),
        );
        setActive(0);
      } catch {}
    }, 150);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [query, selected]);

  const pick = (c: SearchResult) => {
    setSelected(c);
    setQuery(c.name);
    setResults([]);
  };
  const submit = () => {
    if (!selected || disabled || busy) return;
    onSubmit(selected);
    setSelected(null);
    setQuery("");
    setResults([]);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return; // 한글 조합 확정용 Enter 무시
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.max(0, Math.min(a + 1, results.length - 1)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      selected ? submit() : results[active] && pick(results[active]);
    }
  };

  return (
    <div className='relative'>
      <div className='flex gap-2'>
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setSelected(null);
          }}
          onKeyDown={onKey}
          disabled={disabled}
          placeholder={
            disabled ? "게임이 종료되었어요" : "사도 이름이나 별칭을 검색하세요"
          }
          aria-label='사도 검색'
          className='min-w-0 flex-1 rounded-2xl border-2 border-ink/20 bg-white px-4 py-3 text-base outline-none focus:border-pink focus-visible:ring-2 focus-visible:ring-pink/40 disabled:opacity-50'
        />
        <button
          onClick={submit}
          disabled={!selected || disabled || busy}
          className='rounded-2xl bg-pink px-5 py-3 font-display text-lg text-white transition enabled:active:translate-y-0.5 disabled:bg-ink/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink'
        >
          제출
        </button>
      </div>
      {results.length > 0 && (
        <ul
          role='listbox'
          className='absolute z-10 mt-2 w-full overflow-hidden rounded-2xl border-2 border-ink/10 bg-white shadow-lg'
        >
          {results.map((r, i) => (
            <li key={r.id} role='option' aria-selected={i === active}>
              <button
                onClick={() => pick(r)}
                onMouseEnter={() => setActive(i)}
                className={`block w-full px-4 py-3 text-left ${i === active ? "bg-sun/40" : ""}`}
              >
                {r.name}
              </button>
            </li>
          ))}
        </ul>
      )}
      {query.trim() && !selected && results.length === 0 && (
        <p className='mt-2 px-1 text-sm text-ink/60'>
          검색 결과가 없어요. 이미 제출한 사도는 목록에 나오지 않아요.
        </p>
      )}
    </div>
  );
}
