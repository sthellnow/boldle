const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 86_400_000;
// 게임 #001의 시작 날짜 (KST). 실제 출시일에 맞게 수정하세요.
const START = { y: 2026, m: 11, d: 19 };

export function kstDate(now: Date = new Date()): string {
  return new Date(now.getTime() + KST_OFFSET_MS).toISOString().slice(0, 10);
}
function toUTC(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}
export function gameNumber(date: string): number {
  return Math.round((toUTC(date) - Date.UTC(START.y, START.m - 1, START.d)) / DAY_MS) + 1;
}
export function prevDate(date: string): string {
  return new Date(toUTC(date) - DAY_MS).toISOString().slice(0, 10);
}
