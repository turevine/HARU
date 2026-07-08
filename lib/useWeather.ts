"use client";

import { useEffect, useState } from "react";
import { useHaru } from "./store";
import type { CityWeatherResult } from "./types";

const REFRESH_MS = 20 * 60 * 1000; // 서버 캐시 주기와 맞춤 (spec §4)

/** 등록 도시들의 현재 날씨 — /api/weather 경유 (Open-Meteo, 키 불필요) */
export function useWeather(): { list: CityWeatherResult[]; loading: boolean } {
  const cities = useHaru((s) => s.cities);
  const [list, setList] = useState<CityWeatherResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), REFRESH_MS);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    let alive = true;
    Promise.all(
      cities.map(async (c): Promise<CityWeatherResult> => {
        try {
          const res = await fetch(`/api/weather?lat=${c.lat}&lon=${c.lon}`);
          if (!res.ok) throw new Error(`weather ${res.status}`);
          const w = await res.json();
          return { id: c.id, name: c.name, ...w };
        } catch {
          return { id: c.id, name: c.name, error: true };
        }
      }),
    ).then((rs) => {
      if (alive) {
        setList(rs);
        setLoading(false);
      }
    });
    return () => { alive = false; };
  }, [cities, tick]);

  return { list, loading };
}
