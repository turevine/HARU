import type { IconKind } from "./types";

/** WMO weather_code → 아이콘 종류 + 한글 상태 (Open-Meteo 문서 기준, spec §4) */
export function wmo(code: number): { kind: IconKind; label: string } {
  if (code === 0) return { kind: "sun", label: "맑음" };
  if (code === 1) return { kind: "sun", label: "대체로 맑음" };
  if (code === 2) return { kind: "partly", label: "구름 조금" };
  if (code === 3) return { kind: "cloud", label: "흐림" };
  if (code === 45 || code === 48) return { kind: "fog", label: "안개" };
  if (code >= 51 && code <= 57) return { kind: "rain", label: "이슬비" };
  if (code >= 61 && code <= 67) return { kind: "rain", label: "비" };
  if (code >= 71 && code <= 77) return { kind: "snow", label: "눈" };
  if (code >= 80 && code <= 82) return { kind: "rain", label: "소나기" };
  if (code === 85 || code === 86) return { kind: "snow", label: "소낙눈" };
  if (code >= 95) return { kind: "storm", label: "뇌우" };
  return { kind: "cloud", label: "흐림" };
}

export function isRainy(kind: IconKind): boolean {
  return kind === "rain" || kind === "storm";
}
