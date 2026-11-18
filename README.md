# Boldle — 트릭컬 리바이브 일일 캐릭터 추리 게임

## 실행
```bash
npm install
cp .env.example .env.local   # DAILY_SECRET 값을 긴 랜덤 문자열로 변경
npm run dev
```

## 배포 (Vercel)
GitHub에 push → Vercel에서 import → Environment Variables에 `DAILY_SECRET` 등록.

## 운영 순서
1. `data/characters.json`을 공식 인게임 정보로 검수한 실제 데이터로 교체한다. (현재 파일은 **가짜 샘플**)
2. `node scripts/generate-answers.mjs 90` 으로 `data/daily-answers.json`을 생성하고 커밋한다.
   - 기록된 날짜의 정답은 이후 캐릭터를 추가/삭제해도 바뀌지 않는다.
   - 샘플 데이터로 생성한 파일이 있다면 서비스 시작 전에 `{}`로 비우고 다시 생성한다.
   - 정답이 평문으로 들어 있으니 저장소는 private로 유지한다.
3. 정답 파일이 소진되기 전에 같은 명령을 다시 실행해 이어서 채운다. (기록이 없는 날짜는 `DAILY_SECRET` 기반 해시로 대신 선정되지만, 이 경우 캐릭터 목록 변경에 영향을 받는다.)
4. 한 번 서비스한 날짜의 캐릭터 **속성**을 수정하면 그날 일치 개수가 달라지므로 주의한다.

## 기타
- 속성 코드: personality, race, role, position, attackType. 한글 라벨은 `lib/labels.ts`.
- 와일드카드 코드(`"resonance"`, `"all"`)를 바꾸면 `lib/game.ts`의 `countMatches`도 같이 수정한다.
- 게임 #001 시작일은 `lib/date.ts`의 `START`.
- 이미지는 현재 숨김 상태. 준비되면 `components/GameResult.tsx`의 `SHOW_IMAGE`를 `true`로 변경한다.
