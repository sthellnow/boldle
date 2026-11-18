import type { GuessEntry } from "@/types/game";

export default function GuessHistory({ guesses }: { guesses: GuessEntry[] }) {
  if (guesses.length === 0) {
    return (
      <p className='rounded-2xl bg-white/60 px-4 py-6 text-center text-ink/60'>
        사도명을 제출하면 일치하는 속성 개수가 여기에 쌓여요.
      </p>
    );
  }
  return (
    <ol className='space-y-2' aria-label='추측 결과'>
      {guesses.map((g) => (
        <li
          key={g.id}
          className='flex items-center justify-between rounded-2xl bg-white px-4 py-3 shadow-sm'
        >
          <span className='truncate'>{g.name}</span>
          <span
            className={`ml-3 shrink-0 rounded-full px-3 py-1 font-display text-lg ${g.matchCount === 5 ? "bg-mint" : "bg-sun/60"}`}
          >
            {g.matchCount}개 일치
          </span>
        </li>
      ))}
    </ol>
  );
}
