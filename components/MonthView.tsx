"use client";

import { useState } from "react";
import { addMonths, DOW, monthDiff, monthGrid, monthLabel, relLabel, todayStr } from "@/lib/dates";
import { useHaru } from "@/lib/store";

/** 이번 달 탭 — 캘린더 그리드, 메인 날짜 강조 + 이벤트 태그. 이전/다음 달 자유 이동 (spec §3.5~3.6) */
export default function MonthView({ onOpenDay }: { onOpenDay: (date: string) => void }) {
  const tasks = useHaru((s) => s.tasks);
  const today = todayStr();
  const [anchor, setAnchor] = useState(today);
  const diff = monthDiff(anchor, today);

  return (
    <div className="card">
      <div className="card-head">
        <div className="nav-title">
          <button className="nav-btn" aria-label="이전 달" onClick={() => setAnchor((a) => addMonths(a, -1))}>‹</button>
          <h2>{monthLabel(anchor)}</h2>
          <button className="nav-btn" aria-label="다음 달" onClick={() => setAnchor((a) => addMonths(a, 1))}>›</button>
          <span className={`nav-rel${diff === 0 ? " now" : ""}`}>{relLabel(diff, "달")}</span>
        </div>
        {diff !== 0
          ? <button className="nav-today" onClick={() => setAnchor(today)}>오늘로</button>
          : <span className="muted nav-hint">날짜를 눌러 브리핑</span>}
      </div>
      <div className="cal">
        {DOW.map((d) => <div key={d} className="dow">{d}</div>)}
        {monthGrid(anchor).map((d, i) => {
          if (!d) return <div key={`blank-${i}`} className="day blank" />;
          const dayTasks = tasks.filter((t) => t.date === d);
          const mains = dayTasks.filter((t) => t.isMain);
          return (
            <button
              key={d}
              className={`day${d === today ? " today" : ""}${mains.length ? " mainday" : ""}`}
              onClick={() => onOpenDay(d)}
            >
              <span className="d-num">{Number(d.slice(8))}</span>
              {mains.length > 0 ? (
                <span className="m-tags">
                  {mains.slice(0, 3).map((t) => (
                    <span key={t.id} className="m-tag">{t.title}</span>
                  ))}
                  {mains.length > 3 && <span className="m-more">+{mains.length - 3}</span>}
                </span>
              ) : (
                dayTasks.length > 0 && (
                  <span className="dots">
                    {Array.from({ length: Math.min(dayTasks.length, 3) }).map((_, k) => (
                      <span key={k} className="dot" />
                    ))}
                  </span>
                )
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
