// 클라이언트에서 사용 가능한 표시용 라벨 (정답 데이터 없음)
export const ATTR_LABELS: Record<string, string> = {
  personality: "성격",
  race: "종족",
  role: "역할",
  position: "배치열",
  attackType: "공격 방식",
};
const VALUES: Record<string, string> = {
  innocent: "순수",
  composed: "냉정",
  mad: "광기",
  vivacious: "활발",
  depressed: "우울",
  resonance: "공명",
  sprite: "요정",
  witch: "마녀",
  elf: "엘프",
  werebeast: "수인",
  elemental: "정령",
  phantom: "유령",
  dragon: "용족",
  mystic: "미스틱",
  tank: "탱커",
  dealer: "딜러",
  supporter: "서포터",
  front: "전열",
  middle: "중열",
  back: "후열",
  all: "모든열",
  physical: "물리",
  magic: "마법",
};
export const valueLabel = (v: string) => VALUES[v] ?? v;
