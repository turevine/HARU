"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { localBrief, timeBucket } from "@/lib/ai";
import { todayStr } from "@/lib/dates";
import { useHaru } from "@/lib/store";
import { sortByTime, toMin } from "@/lib/time";
import type { CityWeatherResult } from "@/lib/types";

/**
 * 아침(시계 밑) 한 줄 브리핑 (spec §3.1, §5).
 * Gemini로 생성하되, 스케줄이 바뀔 때만 다시 요청(불필요한 호출·rate limit 방지).
 * 시간대(아침/점심/저녁/밤)에 따라 톤이 달라지고, Gemini 실패 시 로컬 문구로 폴백.
 */
export default function BriefLine({
  now,
  weather,
}: {
  now: Date;
  weather: CityWeatherResult[];
}) {
  const tasks = useHaru((s) => s.tasks);
  const today = todayStr();

  const ctx = useMemo(() => {
    const timed = sortByTime(tasks.filter((t) => t.date === today && t.time));
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const current = [...timed].reverse().find((t) => toMin(t.time) <= nowMin);
    const next = timed.find((t) => toMin(t.time) > nowMin);
    return {
      bucket: timeBucket(now.getHours()),
      todayStr: today,
      current: current?.title,
      next: next ? `${next.time} ${next.title}` : undefined,
      mains: tasks.filter((t) => t.date === today && t.isMain).length,
      rainCities: weather.filter((w) => !w.error && w.rain).map((w) => w.name),
    };
  }, [tasks, weather, now, today]);

  const [text, setText] = useState<string>(() => localBrief(ctx));
  // 스케줄·시간대·비 소식이 바뀔 때만 재생성하도록 시그니처화
  const sig = JSON.stringify([ctx.bucket, ctx.current, ctx.next, ctx.mains, ctx.rainCities]);
  const lastSig = useRef<string>("");

  useEffect(() => {
    if (sig === lastSig.current) return;
    lastSig.current = sig;
    setText(localBrief(ctx)); // 즉시 로컬로 채우고, Gemini 오면 교체
    let alive = true;
    fetch("/api/brief", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(ctx),
    })
      .then((r) => r.json())
      .then((d) => { if (alive && d?.text) setText(d.text); })
      .catch(() => {});
    return () => { alive = false; };
  }, [sig, ctx]);

  return <p className="brief-line">{text}</p>;
}
