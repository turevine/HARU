const HANMAP: Record<string, number> = {
  한: 1, 두: 2, 세: 3, 네: 4, 다섯: 5, 여섯: 6,
  일곱: 7, 여덟: 8, 아홉: 9, 열: 10, 열한: 11, 열두: 12,
};

export function pad(n: number): string {
  return (n < 10 ? "0" : "") + n;
}

/** 지금 시각을 "HH:mm"으로 (보관함 완료 시 완료 시각 기록용 등) */
export function nowHHmm(d: Date = new Date()): string {
  return pad(d.getHours()) + ":" + pad(d.getMinutes());
}

/** "HH:mm" → 분. 시간 미정("")은 정렬 시 맨 뒤로 */
export function toMin(t: string): number {
  if (!t) return 24 * 60 + 1;
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

export function sortByTime<T extends { time: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => toMin(a.time) - toMin(b.time));
}

/**
 * "오후 3시" / "15:00" / "세시 반" 등 자연어 시간 파싱 → "HH:mm" | null.
 * v1 규칙 기반 — 실제 앱에서는 LLM tool calling이 대체한다 (spec §5).
 */
export function parseTime(s: string): string | null {
  let m = s.match(/(\d{1,2})\s*:\s*(\d{2})/);
  if (m) return pad(+m[1]) + ":" + m[2];
  const isPm = /(오후|저녁|밤|낮)/.test(s);
  const isAm = /(오전|아침|새벽)/.test(s);
  m = s.match(/(\d{1,2})\s*시\s*(?:(\d{1,2})\s*분|반)?/);
  let h: number | null = null;
  let min = "00";
  if (m) {
    h = +m[1];
    if (m[2]) min = pad(+m[2]);
    if (/반/.test(m[0])) min = "30";
  } else {
    for (const k of Object.keys(HANMAP)) {
      if (s.includes(k + "시")) { h = HANMAP[k]; break; }
    }
  }
  if (h == null) return null;
  if (isPm && h < 12) h += 12;
  if (isAm && h === 12) h = 0;
  if (!isPm && !isAm && h < 8) h += 12; // 오전/오후 표시 없는 "3시"는 오후로 해석
  return pad(h) + ":" + min;
}

/** 명령 문장에서 시간 표현·조사·동사를 제거해 일정 제목 후보를 남긴다 */
export function cleanTitle(s: string): string {
  return s
    .replace(/(\d{1,2}\s*:\s*\d{2})|(\d{1,2}\s*시(\s*\d{1,2}\s*분|\s*반)?)/g, "")
    .replace(/(오전|오후|저녁|아침|밤|낮|새벽|에|으로|로|잡아줘?|추가해?줘?|넣어줘?|해줘|미뤄줘?|옮겨줘?|바꿔줘?|변경해?줘?|취소해?줘?|삭제해?줘?|를|을|은|는|이|가)/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function clockParts(d: Date): { ap: string; text: string } {
  const h = d.getHours();
  return { ap: h < 12 ? "오전" : "오후", text: `${h % 12 || 12}:${pad(d.getMinutes())}` };
}

/** 0~23시 → "오전 9시" / "정오" / "오후 3시" */
export function hourLabel(h: number): string {
  if (h === 12) return "정오";
  return h < 12 ? `오전 ${h === 0 ? 12 : h}시` : `오후 ${h - 12}시`;
}
