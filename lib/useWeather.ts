"use client";

import { useEffect, useState } from "react";
import { useHaru } from "./store";
import type { CityWeatherResult } from "./types";

const REFRESH_MS = 20 * 60 * 1000; // 서버 캐시 주기와 맞춤 (spec §4)

/** 현재 위치 카드의 고정 id — 삭제 불가 카드 식별용 */
export const CURRENT_LOC_ID = "__current__";

async function fetchWeather(lat: number, lon: number, id: string, name: string): Promise<CityWeatherResult> {
  try {
    const res = await fetch(`/api/weather?lat=${lat}&lon=${lon}`);
    if (!res.ok) throw new Error(`weather ${res.status}`);
    const w = await res.json();
    return { id, name, ...w };
  } catch {
    return { id, name, error: true };
  }
}

/**
 * 현재 위치 + 등록 도시들의 현재 날씨 — /api/weather 경유 (Open-Meteo, 키 불필요).
 * 현재 위치는 브라우저 Geolocation으로 1회 받아 맨 앞 카드로 넣는다 (권한 거부 시 생략).
 */
export function useWeather(): { list: CityWeatherResult[]; loading: boolean } {
  const cities = useHaru((s) => s.cities);
  const [list, setList] = useState<CityWeatherResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null);

  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), REFRESH_MS);
    return () => clearInterval(t);
  }, []);

  // 현재 위치 1회 요청 — 권한 거부/미지원 시 조용히 넘어가고 등록 도시만 보여준다
  useEffect(() => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => setCoords({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
      () => {},
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 10 * 60 * 1000 },
    );
  }, []);

  useEffect(() => {
    let alive = true;
    const jobs: Promise<CityWeatherResult>[] = [];
    if (coords) jobs.push(fetchWeather(coords.lat, coords.lon, CURRENT_LOC_ID, "현재 위치"));
    for (const c of cities) jobs.push(fetchWeather(c.lat, c.lon, c.id, c.name));
    Promise.all(jobs).then((rs) => {
      if (alive) {
        setList(rs);
        setLoading(false);
      }
    });
    return () => { alive = false; };
  }, [cities, coords, tick]);

  return { list, loading };
}
