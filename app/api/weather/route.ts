import { NextRequest, NextResponse } from "next/server";
import { hourLabel } from "@/lib/time";
import { isRainy, wmo } from "@/lib/weather";

/**
 * Open-Meteo 예보 프록시 + 정규화 (spec §4).
 * 키 불필요. fetch revalidate로 서버 캐시 20분 — 클라이언트는 얇게 유지.
 */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const lat = sp.get("lat");
  const lon = sp.get("lon");
  if (!lat || !lon) return NextResponse.json({ error: "lat/lon이 필요해요" }, { status: 400 });

  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,weather_code&hourly=temperature_2m,weather_code` +
    `&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=2`;

  const res = await fetch(url, { next: { revalidate: 1200 } });
  if (!res.ok) return NextResponse.json({ error: "open-meteo 오류" }, { status: 502 });
  const raw = await res.json();

  const cur = wmo(raw.current.weather_code);

  // 현지 시간 기준 다가오는 4구간(2시간 간격)
  const times: string[] = raw.hourly.time;
  let start = times.findIndex((t) => t > raw.current.time);
  if (start < 0) start = 0;
  const hours = [0, 2, 4, 6].map((off) => {
    const i = Math.min(start + off, times.length - 1);
    const k = wmo(raw.hourly.weather_code[i]);
    return {
      label: hourLabel(Number(times[i].slice(11, 13))),
      temp: Math.round(raw.hourly.temperature_2m[i]),
      kind: k.kind,
    };
  });

  return NextResponse.json({
    temp: Math.round(raw.current.temperature_2m),
    label: cur.label,
    kind: cur.kind,
    hi: Math.round(raw.daily.temperature_2m_max[0]),
    lo: Math.round(raw.daily.temperature_2m_min[0]),
    rain: isRainy(cur.kind) || hours.some((h) => isRainy(h.kind)),
    hours,
  });
}
