// 날짜별 정답 생성 (append-only)
// 사용법: node scripts/generate-answers.mjs [오늘부터 몇 일 치까지 채울지, 기본 90]
// - 이미 기록된 날짜는 절대 수정하지 않고, 마지막 날짜 이후만 추가한다.
// - 한 바퀴(모든 캐릭터)를 다 쓰기 전에는 같은 캐릭터가 반복되지 않고, 연속 정답도 나오지 않는다.
// - 새 캐릭터를 추가한 뒤 다시 실행하면, 이미 기록된 날짜는 그대로 두고 이후 날짜부터 새 캐릭터가 섞인다.
import fs from "node:fs";
import { randomInt } from "node:crypto";

const DAYS = Number(process.argv[2] ?? 90);
const KEYS = ["personality", "race", "role", "position", "attackType"];
const FILE = "data/daily-answers.json";
const DAY = 86_400_000;

const chars = JSON.parse(fs.readFileSync("data/characters.json", "utf8")).filter(
  (c) => c && typeof c.id === "string" && c.attributes && KEYS.every((k) => typeof c.attributes[k] === "string" && c.attributes[k].trim() !== "")
);
const ids = [...new Set(chars.map((c) => c.id))].sort();
if (ids.length === 0) throw new Error("유효한 캐릭터가 없습니다.");

const answers = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, "utf8")) : {};
const dates = Object.keys(answers).sort();
for (const d of dates) if (!ids.includes(answers[d])) console.warn(`경고: ${d} → "${answers[d]}" 는 유효한 캐릭터가 아닙니다.`);

const toMs = (d) => Date.parse(`${d}T00:00:00Z`);
const toDate = (ms) => new Date(ms).toISOString().slice(0, 10);
const todayKST = toDate(Date.now() + 9 * 3600_000);

let cur = dates.length ? toMs(dates.at(-1)) + DAY : toMs(todayKST);
const end = toMs(todayKST) + DAYS * DAY;

// 기록 끝에서부터 중복 없이 이어진 구간 = 현재 한 바퀴에서 이미 쓴 캐릭터
const history = dates.map((d) => answers[d]);
let used = new Set();
for (let i = history.length - 1; i >= 0 && !used.has(history[i]); i--) used.add(history[i]);
let last = history.at(-1);
let added = 0;

for (; cur <= end; cur += DAY) {
  let pool = ids.filter((id) => !used.has(id));
  if (pool.length === 0) {
    used = new Set(); // 새 바퀴 시작, 직전 정답은 제외
    pool = ids.filter((id) => id !== last);
    if (pool.length === 0) pool = ids;
  }
  const pick = pool[randomInt(pool.length)];
  answers[toDate(cur)] = pick;
  used.add(pick);
  last = pick;
  added++;
}

const sorted = Object.fromEntries(Object.keys(answers).sort().map((k) => [k, answers[k]]));
fs.writeFileSync(FILE, JSON.stringify(sorted, null, 2) + "\n");
console.log(`${added}일 추가 (총 ${Object.keys(sorted).length}일, 마지막 날짜 ${Object.keys(sorted).at(-1)})`);
