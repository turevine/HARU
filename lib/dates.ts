export const DOW = ["일", "월", "화", "수", "목", "금", "토"] as const;

export function toDateStr(d: Date): string {
  const m = `${d.getMonth() + 1}`.padStart(2, "0");
  const day = `${d.getDate()}`.padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

// 항상 한국 시간대(KST) 기준으로 "오늘"을 계산한다. 서버(예: Vercel Functions)는
// UTC로 돌기 때문에 new Date()의 로컬 게터를 쓰면 KST 자정~오전 9시 사이엔 하루
// 어긋나(어제로) 나온다 — AI가 "오늘" 일정을 어제 날짜에 만드는 버그의 원인. en-CA는
// "YYYY-MM-DD" 형식을 준다. 클라이언트(브라우저 = KST)에서도 결과는 동일하다.
const KST_YMD = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function todayStr(): string {
  return KST_YMD.format(new Date());
}

export function parseDateStr(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(dateStr: string, n: number): string {
  const d = parseDateStr(dateStr);
  d.setDate(d.getDate() + n);
  return toDateStr(d);
}

export function dowOf(dateStr: string): string {
  return DOW[parseDateStr(dateStr).getDay()];
}

/** n개월 이동 — 해당 월 1일로 정규화(월 뷰 앵커용) */
export function addMonths(dateStr: string, n: number): string {
  const d = parseDateStr(dateStr);
  return toDateStr(new Date(d.getFullYear(), d.getMonth() + n, 1));
}

/** 두 날짜 앵커의 주 간격(월요일 기준). 같은 주=0, 다음 주=+1, 지난주=-1 */
export function weekDiff(a: string, b: string): number {
  const ms = parseDateStr(weekOf(a)[0]).getTime() - parseDateStr(weekOf(b)[0]).getTime();
  return Math.round(ms / (7 * 86_400_000));
}

/** 두 날짜 앵커의 월 간격. 같은 달=0, 다음 달=+1, 지난달=-1 */
export function monthDiff(a: string, b: string): number {
  const da = parseDateStr(a), db = parseDateStr(b);
  return (da.getFullYear() - db.getFullYear()) * 12 + (da.getMonth() - db.getMonth());
}

/** 상대 주/월 레이블 — 0="이번", ±1="지난/다음", 그 외 "N주 전/후" */
export function relLabel(diff: number, unit: "주" | "달"): string {
  if (diff === 0) return unit === "주" ? "이번 주" : "이번 달";
  if (diff === -1) return unit === "주" ? "지난주" : "지난달";
  if (diff === 1) return unit === "주" ? "다음 주" : "다음 달";
  return diff < 0 ? `${-diff}${unit} 전` : `${diff}${unit} 후`;
}

/** 오늘 기준 상대 날짜 레이블 — 0="오늘", ±1="어제/내일", ±2="그저께/모레", 그 외 "N일 전/후" */
export function relDayLabel(offset: number): string {
  switch (offset) {
    case 0: return "오늘";
    case -1: return "어제";
    case 1: return "내일";
    case -2: return "그저께";
    case 2: return "모레";
    default: return offset < 0 ? `${-offset}일 전` : `${offset}일 후`;
  }
}

/** "7월 7일" */
export function koreanMonthDay(dateStr: string): string {
  const d = parseDateStr(dateStr);
  return `${d.getMonth() + 1}월 ${d.getDate()}일`;
}

/** "7월 7일 화요일" */
export function koreanDate(dateStr: string): string {
  return `${koreanMonthDay(dateStr)} ${dowOf(dateStr)}요일`;
}

/** "2026년 7월 7일 화요일" */
export function koreanFullDate(dateStr: string): string {
  return `${parseDateStr(dateStr).getFullYear()}년 ${koreanDate(dateStr)}`;
}

/** 해당 날짜가 속한 주(월~일)의 날짜 문자열 7개 */
export function weekOf(dateStr: string): string[] {
  const shift = (parseDateStr(dateStr).getDay() + 6) % 7; // 월요일 = 0
  const mon = addDays(dateStr, -shift);
  return Array.from({ length: 7 }, (_, i) => addDays(mon, i));
}

/** 해당 월 캘린더 그리드(일요일 시작) — 앞쪽 빈칸은 null */
export function monthGrid(dateStr: string): (string | null)[] {
  const d = parseDateStr(dateStr);
  const first = new Date(d.getFullYear(), d.getMonth(), 1);
  const days = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  const cells: (string | null)[] = Array.from({ length: first.getDay() }, () => null);
  for (let i = 1; i <= days; i++) cells.push(toDateStr(new Date(d.getFullYear(), d.getMonth(), i)));
  return cells;
}

/** "2026년 7월" */
export function monthLabel(dateStr: string): string {
  const d = parseDateStr(dateStr);
  return `${d.getFullYear()}년 ${d.getMonth() + 1}월`;
}

/** 이번 달의 n일 날짜 문자열 */
export function dayOfThisMonth(dateStr: string, day: number): string {
  const d = parseDateStr(dateStr);
  return toDateStr(new Date(d.getFullYear(), d.getMonth(), day));
}

/** 올해 진행률 — 지난 비율(%)과 남은 일수. 예: 2026-07-08 → 51% · 176일 남음 */
export function yearProgress(dateStr: string): {
  pct: number;
  daysLeft: number;
  year: number;
  dayOfYear: number;
  totalDays: number;
} {
  const d = parseDateStr(dateStr);
  const year = d.getFullYear();
  const DAY = 86_400_000;
  const start = new Date(year, 0, 1).getTime();
  const nextStart = new Date(year + 1, 0, 1).getTime();
  const totalDays = Math.round((nextStart - start) / DAY);
  const dayOfYear = Math.round((d.getTime() - start) / DAY) + 1; // 오늘 포함
  const daysLeft = totalDays - dayOfYear;
  const pct = Math.floor((dayOfYear / totalDays) * 100);
  return { pct, daysLeft, year, dayOfYear, totalDays };
}
