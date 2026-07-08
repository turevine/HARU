"use client";

import { useState } from "react";
import { addDays, dowOf, koreanMonthDay, relLabel, todayStr, weekDiff, weekOf } from "@/lib/dates";
import { useHaru } from "@/lib/store";
import { sortByTime } from "@/lib/time";

/** 이번 주 탭 — 7일 컬럼. 요일 눌러 브리핑, 일정 눌러 상세. 이전/다음 주 자유 이동 (spec §3.6) */
export default function WeekView({
  onOpenDay,
  onOpenTask,
}: {
  onOpenDay: (date: string) => void;
  onOpenTask: (id: string) => void;
}) {
  const tasks = useHaru((s) => s.tasks);
  const today = todayStr();
  const [anchor, setAnchor] = useState(today);
  const week = weekOf(anchor);
  const diff = weekDiff(anchor, today);

  return (
    <div className="card">
      <div className="card-head">
        <div className="nav-title">
          <button className="nav-btn" aria-label="이전 주" onClick={() => setAnchor((a) => addDays(a, -7))}>‹</button>
          <h2>{relLabel(diff, "주")}</h2>
          <button className="nav-btn" aria-label="다음 주" onClick={() => setAnchor((a) => addDays(a, 7))}>›</button>
          <span className="muted nav-range">{koreanMonthDay(week[0])} – {koreanMonthDay(week[6])}</span>
        </div>
        {diff !== 0
          ? <button className="nav-today" onClick={() => setAnchor(today)}>오늘로</button>
          : <span className="muted nav-hint">요일을 눌러 브리핑</span>}
      </div>
      <div className="week-grid">
        {week.map((d) => {
          const dayTasks = sortByTime(tasks.filter((t) => t.date === d));
          return (
            <div key={d} className={`wk-col${d === today ? " today" : ""}`}>
              <button className="wk-col-head" onClick={() => onOpenDay(d)}>
                <h3>{dowOf(d)}{d === today ? " · 오늘" : ""}</h3>
              </button>
              {dayTasks.length === 0 && <span className="muted wk-empty">일정 없음</span>}
              {dayTasks.map((t) => (
                <button
                  key={t.id}
                  className={`wk-ev${t.isMain ? " is-main" : ""}${t.done ? " done" : ""}`}
                  onClick={() => onOpenTask(t.id)}
                >
                  <span className="wk-ev-t">{t.title}</span>
                  {t.isMain && <span className="b-main">메인</span>}
                </button>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
