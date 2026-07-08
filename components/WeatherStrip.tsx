"use client";

import { useRef, useState } from "react";
import WeatherIcon from "@/components/WeatherIcon";
import type { CityWeatherResult } from "@/lib/types";

/** 여러 도시 가로 스와이프(스크롤 스냅) + 도트 + 좌우 버튼 (spec §3.2) */
export default function WeatherStrip({
  weather,
  loading,
}: {
  weather: CityWeatherResult[];
  loading: boolean;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [idx, setIdx] = useState(0);

  const onScroll = () => {
    const el = trackRef.current;
    if (el) setIdx(Math.round(el.scrollLeft / el.clientWidth));
  };
  const go = (i: number) => {
    const el = trackRef.current;
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  };

  return (
    <section className="weather reveal" aria-label="날씨">
      <div className="wx-track" ref={trackRef} onScroll={onScroll}>
        {loading && weather.length === 0 && (
          <div className="wx-card"><span className="muted">날씨를 불러오는 중…</span></div>
        )}
        {weather.map((w) =>
          w.error ? (
            <div className="wx-card" key={w.id}>
              <div className="wx-lead">
                <WeatherIcon kind="cloud" />
                <div>
                  <div className="wx-city">{w.name}</div>
                  <div className="wx-temp">—</div>
                </div>
              </div>
              <div><span className="muted">날씨를 불러오지 못했어요</span></div>
            </div>
          ) : (
            <div className="wx-card" key={w.id}>
              <div className="wx-lead">
                <WeatherIcon kind={w.kind} />
                <div>
                  <div className="wx-city">{w.name}</div>
                  <div className="wx-temp">{w.temp}°</div>
                </div>
              </div>
              <div>
                <div className="wx-cond">{w.label}</div>
                <div className="wx-hilo">최고 {w.hi}° · 최저 {w.lo}°</div>
                {w.rain && <div className="wx-note">우산 챙기세요 ☔</div>}
              </div>
              <div className="wx-hours">
                {w.hours.map((h, i) => (
                  <div className="wx-hour" key={i}>
                    <span>{h.label}</span>
                    <WeatherIcon kind={h.kind} />
                    <b>{h.temp}°</b>
                  </div>
                ))}
              </div>
            </div>
          ),
        )}
      </div>
      <div className="wx-foot">
        <div className="wx-dots">
          {weather.map((w, i) => (
            <button key={w.id} className={`wx-dot${i === idx ? " on" : ""}`} aria-label={w.name} onClick={() => go(i)} />
          ))}
        </div>
        <div className="wx-nav">
          <button className="ghost sm" onClick={() => go(Math.max(0, idx - 1))} aria-label="이전 도시">‹</button>
          <button className="ghost sm" onClick={() => go(Math.min(weather.length - 1, idx + 1))} aria-label="다음 도시">›</button>
        </div>
      </div>
    </section>
  );
}
