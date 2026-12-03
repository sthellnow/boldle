# Boldle

정답 캐릭터의 속성을 맞히는 한국어 데일리 추측 게임입니다.

## 규칙 변경 사항 (명세서와 다른 점)

- 원래 명세는 일치 개수만 공개했지만, 현재는 **일치한 속성을 속성별로 공개**한다. 일치한 속성은 값 아이콘으로 표시하고, 불일치 속성은 ✕로 표시한다. (불일치 속성의 값은 공개하지 않음)
- 서버는 `matchCount`와 `attributes`(속성별 결과)를 반환한다. 정답 속성 자체는 게임 종료 전에 전달하지 않는다.
- 복사되는 공유 텍스트에는 각 추측의 속성별 일치 여부를 종족, 성격, 역할, 공격 방식, 배치열 순서로 `✅`/`❌` 표시한다.

## 기타

- 속성 코드: personality, race, role, position, attackType. 한글 라벨은 `lib/labels.ts`.
- 속성 표시 순서: 종족, 성격, 역할, 공격 방식, 배치열.
- 게임 #001 시작일은 `lib/date.ts`의 `START`.
- 게임 종료 시 정답의 속성 아이콘이 표시된다. 파일 경로 규칙: `public/assets/icons/{속성}/{값 코드}.webp`
  (속성 폴더: `personality`, `race`, `role`, `position`, `attackType` / 파일명: `characters.json`에 쓰는 값 코드 그대로).
  파일이 없으면 아이콘만 숨겨지고 텍스트는 그대로 나온다. 확장자는 `GameResult.tsx`의 `ICON_EXT`에서 변경.
- 캐릭터 이미지는 현재 숨김 상태. 준비되면 `components/GameResult.tsx`의 `SHOW_IMAGE`를 `true`로 변경한다.

## 대결 모드

- 대결 방은 30분, 1시간, 3시간, 6시간, 12시간, 24시간 중 선택한 기간 동안 유지되며, 방 번호가 포함된 `?room=000000` 링크를 공유해 같은 정답을 풀 수 있다.
- 방 번호와 서버 전용 난수 해시는 Upstash Redis에 TTL과 함께 저장된다. 배포 환경에 `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `DAILY_SECRET`을 설정해야 한다.
- 각 플레이어의 추측 기록은 브라우저에 저장되며, 정답은 방 해시를 사용해 서버에서 결정된다.
