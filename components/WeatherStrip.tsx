"use client";

import { useRef, useState } from "react";
import WeatherIcon from "@/components/WeatherIcon";
import { useHaru } from "@/lib/store";
import type { CityWeatherResult } from "@/lib/types";
import { CURRENT_LOC_ID } from "@/lib/useWeather";

/** 여러 도시 가로 스와이프(스크롤 스냅) + 도트 + 좌우 버튼 (spec §3.2). 도시 직접 추가·삭제 가능. */
export default function WeatherStrip({
  weather,
  loading,
}: {
  weather: CityWeatherResult[];
  loading: boolean;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [idx, setIdx] = useState(0);
  const addCity = useHaru((s) => s.addCity);
  const removeCity = useHaru((s) => s.removeCity);
  const [adding, setAdding] = useState(false);
  const [cityInput, setCityInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const onScroll = () => {
    const el = trackRef.current;
    if (el) setIdx(Math.round(el.scrollLeft / el.clientWidth));
  };
  const go = (i: number) => {
    const el = trackRef.current;
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  };

  const submitCity = async () => {
    const name = cityInput.trim();
    if (!name || busy) return;
    setBusy(true);
    setErr("");
    try {
      const res = await fetch(`/api/geocode?name=${encodeURIComponent(name)}`);
      if (!res.ok) { setErr("도시를 찾지 못했어요."); return; }
      const c: { name: string; lat: number; lon: number } = await res.json();
      if (!addCity(c)) { setErr("이미 추가된 도시예요."); return; }
      setCityInput("");
      setAdding(false);
    } catch {
      setErr("추가에 실패했어요. 다시 시도해줘요.");
    } finally {
      setBusy(false);
    }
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
              {w.id !== CURRENT_LOC_ID && (
                <button className="wx-del" onClick={() => removeCity(w.name)} aria-label={`${w.name} 삭제`} title="도시 삭제">✕</button>
              )}
              <div className="wx-lead">
                <WeatherIcon kind="cloud" />
                <div>
                  <div className="wx-city">{w.id === CURRENT_LOC_ID && "📍 "}{w.name}</div>
                  <div className="wx-temp">—</div>
                </div>
              </div>
              <div><span className="muted">날씨를 불러오지 못했어요</span></div>
            </div>
          ) : (
            <div className="wx-card" key={w.id}>
              {w.id !== CURRENT_LOC_ID && (
                <button className="wx-del" onClick={() => removeCity(w.name)} aria-label={`${w.name} 삭제`} title="도시 삭제">✕</button>
              )}
              <div className="wx-lead">
                <WeatherIcon kind={w.kind} />
                <div>
                  <div className="wx-city">{w.id === CURRENT_LOC_ID && "📍 "}{w.name}</div>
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
          <button className="ghost sm" onClick={() => setAdding((v) => !v)} aria-label="도시 추가" title="도시 추가">＋</button>
          <button className="ghost sm" onClick={() => go(Math.max(0, idx - 1))} aria-label="이전 도시">‹</button>
          <button className="ghost sm" onClick={() => go(Math.min(weather.length - 1, idx + 1))} aria-label="다음 도시">›</button>
        </div>
      </div>
      {adding && (
        <div className="wx-add">
          <input
            className="wx-add-input"
            value={cityInput}
            onChange={(e) => { setCityInput(e.target.value); setErr(""); }}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) submitCity(); }}
            placeholder="도시 이름 (예: 도쿄, 부산)"
            aria-label="추가할 도시"
            autoFocus
          />
          <button className="wx-add-go" onClick={submitCity} disabled={busy || !cityInput.trim()}>
            {busy ? "…" : "추가"}
          </button>
        </div>
      )}
      {adding && err && <p className="wx-add-err">{err}</p>}
    </section>
  );
}
