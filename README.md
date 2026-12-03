# Boldle

트릭컬 사도 속성 추측 게임입니다. 오늘의 문제, 연습 모드, 방 링크로 같은 정답을 푸는 **vs. Boldle**를 제공합니다.

## 개발 환경 설치

필요한 도구:

- Node.js 20 LTS 권장
- npm
- vs. Boldle 방을 사용할 경우 Upstash Redis REST API 계정

```bash
git clone https://github.com/sthellnow/boldle.git
cd boldle
npm ci
cp .env.example .env.local
```

`.env.local`의 `DAILY_SECRET` 값을 길고 임의적인 문자열로 바꿉니다. 방 생성과 참가까지 로컬에서 확인하려면 Upstash Redis의 REST URL과 토큰도 입력합니다. 일일 문제와 연습 모드는 Redis 없이 실행할 수 있습니다.

```bash
npm run dev
```

개발 서버는 기본적으로 `http://localhost:3000`에서 실행됩니다.

### 빌드와 배포

```bash
npm run build
npm start
```

Vercel에서는 아래 환경변수를 Project Settings → Environment Variables에 등록하고 재배포합니다. `.env.local`이나 실제 비밀값은 Git에 커밋하지 않습니다.

| 변수 | 용도 |
| --- | --- |
| `DAILY_SECRET` | 정답 선택 및 추측 상태 서명에 사용하는 서버 비밀값. 배포 환경에 설정하고 안정적으로 유지합니다. |
| `UPSTASH_REDIS_REST_URL` | vs. Boldle 방 정보를 저장하는 Upstash Redis REST URL |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash Redis REST 인증 토큰 |

방 기능을 Preview와 Production에서 각각 시험할 때는 서로 다른 Redis 데이터베이스를 쓰는 것을 권장합니다. 프로젝트에는 별도의 `test` 스크립트가 없으며, `npm run build`로 프로덕션 빌드와 타입 검사를 확인합니다.

## 게임 명세

### 공통 규칙

- 정답 후보와 검색 결과는 `data/characters.json`의 유효한 캐릭터입니다.
- 캐릭터는 `id`, `name`, 다섯 속성(`personality`, `race`, `role`, `position`, `attackType`)을 가집니다. `aliases`는 검색 별칭이며 선택 항목입니다.
- 한 게임에서 최대 8번 추측할 수 있습니다. 이미 제출한 캐릭터는 다시 제출할 수 없습니다.
- 추측 결과는 일치한 속성의 값만 공개합니다. 정답 캐릭터와 전체 속성은 정답을 맞히거나 추측 기회를 모두 사용한 뒤에 공개합니다.
- 속성 표시 순서는 종족, 성격, 역할, 공격 방식, 배치열입니다. 한글 표시는 `lib/labels.ts`에서 관리합니다.

### 오늘의 문제

- 한국 시간(KST) 매일 자정에 날짜가 바뀝니다.
- 게임 #001의 시작 날짜는 `lib/date.ts`의 `START`입니다.
- `data/daily-answers.json`에 정답이 기록된 날짜는 해당 캐릭터를 사용합니다. 기록되지 않은 날짜는 날짜와 `DAILY_SECRET`을 이용해 서버에서 결정적으로 선택합니다.
- 브라우저는 현재 날짜의 추측 기록을 저장하며 날짜가 바뀌면 새 게임을 불러옵니다.

### 연습 모드

- 사용자가 새 라운드를 시작할 때마다 고유한 `roundId`로 정답을 결정합니다.
- 연습 기록은 브라우저에 저장되며, 정답을 맞히거나 기회를 모두 사용한 뒤 새 라운드를 시작할 수 있습니다.

### vs. Boldle 방

- 방 생성 시 **30분, 1시간, 3시간, 6시간, 12시간, 24시간** 중 하나를 고릅니다.
- 방 번호는 6자리이며, 공유 URL은 `/?room=123456` 형식입니다.
- 서버는 방 번호와 임의 해시를 Redis에 선택한 기간의 TTL과 함께 저장합니다. 서버는 이 해시로 방의 정답을 결정하므로 같은 방의 참가자는 같은 정답을 받습니다.
- API와 Redis 등록 함수 모두 허용된 만료 시간만 받습니다. UI를 우회해 잘못된 기간을 보내도 저장되지 않습니다.
- 각 참가자의 추측 기록은 브라우저에 별도로 저장됩니다. 방 정보는 만료되면 Redis에서 자동 삭제됩니다.
- 결과 공유 문자열에는 `vs. Boldle`과 방 번호가 표시됩니다.

## API

| Method | 경로 | 설명 |
| --- | --- | --- |
| `GET` | `/api/game/today` | KST 날짜, 게임 번호, 최대 추측 횟수를 반환합니다. |
| `GET` | `/api/characters/search?q=...` | 캐릭터 이름과 별칭을 검색합니다. |
| `POST` | `/api/game/guess` | 오늘의 문제, 연습, 방 모드의 추측을 검증하고 속성 비교 결과를 반환합니다. |
| `POST` | `/api/game/rooms` | `{ "expiresInMinutes": 30 }` 형식으로 방을 생성합니다. 허용 값은 `30`, `60`, `180`, `360`, `720`, `1440`입니다. |
| `GET` | `/api/game/rooms/{roomId}` | 방이 유효한지 확인하고 방 번호와 만료 시각을 반환합니다. |

방 생성 API는 잘못된 요청에 `400 INVALID_EXPIRY`, Redis 연결 또는 등록 실패에는 `503 ROOM_SERVICE_UNAVAILABLE`을 반환합니다. 정답은 게임이 끝나기 전 추측 API 응답에 포함하지 않습니다.

## 프로젝트 구조

```text
app/
  api/                 Next.js Route Handlers
  page.tsx             게임 화면 및 모드 전환
components/            검색, 추측 기록, 결과, 방 생성 UI
data/
  characters.json      캐릭터와 속성 데이터
  daily-answers.json   날짜별로 고정한 정답
lib/                   정답 선택, 날짜, Redis 방 저장소, 브라우저 저장
types/game.ts          게임 타입과 공유 상수
scripts/               날짜별 정답 데이터 생성 도구
public/assets/icons/   속성 아이콘
```

## 데이터 수정 참고

- 새 캐릭터는 필수 속성 다섯 개를 모두 채워 `data/characters.json`에 추가합니다. 값은 아이콘 파일명 및 `lib/labels.ts`의 코드와 일치시킵니다.
- 과거 날짜의 정답을 바꾸지 않도록 `data/daily-answers.json`은 기존 항목을 수정하지 않고 뒤에 날짜를 추가합니다. `node scripts/generate-answers.mjs [일수]`는 기본 90일치의 누락된 날짜를 추가합니다.
- 아이콘은 `public/assets/icons/{속성}/{값 코드}.webp` 경로에 둡니다. 아이콘이 없어도 텍스트 값은 표시됩니다.
- 서버 전용 비밀값은 클라이언트 코드나 응답에 넣지 않습니다. 새 API에서 정답을 게임 종료 전에 반환하지 않도록 유지합니다.
