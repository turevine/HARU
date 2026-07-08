"use client";

import { useEffect, useState } from "react";
import { statText } from "@/lib/ai";
import { koreanFullDate } from "@/lib/dates";
import { useHaru } from "@/lib/store";
import { sortByTime } from "@/lib/time";

/**
 * 지난 날의 하루 마무리 — 읽기 전용 리포트 (spec §3.6 확장).
 * 이번달/이번주 날짜 클릭 → "그날 마무리 보기"로 진입. 저장된 tasks + dayEvents로 재구성.
 * 총평은 Gemini(/api/night-summary), 실패 시 로컬 문구.
 */
export default function DayReport({ date, onClose }: { date: string; onClose: () => void }) {
  const tasks = useHaru((s) => s.tasks);
  const dayEvents = useHaru((s) => s.dayEvents);

  const dayTasks = sortByTime(tasks.filter((t) => t.date === date));
  const evs = dayEvents[date] ?? [];
  const done = dayTasks.filter((t) => t.done).length;
  const changed = evs.filter((e) => e.type !== "check").length;
  const moved = evs.filter((e) => e.type === "inbox" || e.type === "postpone").length;
  const changes = evs.filter((e) => e.type === "delete" || e.type === "move" || e.type === "add");

  const [summary, setSummary] = useState<string>(statText(done, changed));

  useEffect(() => {
    document.body.style.overflow = "hidden";
    let alive = true;
    fetch("/api/night-summary", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "stats", done, changed, moved }),
    })
      .then((r) => r.json())
      .then((d) => { if (alive && d?.text) setSummary(d.text); })
      .catch(() => {});
    return () => { alive = false; document.body.style.overflow = ""; };
  }, [done, changed, moved]);

  return (
    <div className="night" role="dialog" aria-modal="true" aria-label="지난 날 마무리">
      <div className="night-inner">
        <div className="night-bar">
          <button className="night-back" onClick={onClose}>← 닫기</button>
        </div>

        <div className="nph">
          <p className="nph-date">{koreanFullDate(date)}</p>
          <h1 className="nph-title">그날의 마무리</h1>

          <div className="night-ai">
            <span className="orb big" aria-hidden />
            <p>{summary}</p>
          </div>

          <div className="night-stats">
            <div className="nstat pop done"><div className="num">{done}</div><div className="lab">해낸 일</div></div>
            <div className="nstat pop chg"><div className="num">{changed}</div><div className="lab">변동된 일</div></div>
            <div className="nstat pop left"><div className="num">{moved}</div><div className="lab">보관·이동</div></div>
          </div>

          <p className="rp-sub show">그날의 할 일</p>
          <div className="rp-list">
            {dayTasks.length === 0 && <p className="tm-none">기록된 일정이 없어요</p>}
            {dayTasks.map((t) => (
              <div key={t.id} className={`rp-row show ${t.done ? "done" : "skip"}`}>
                <span className="rp-ck">{t.done ? "✓" : "○"}</span>
                <span className="rp-t">{t.time && `${t.time} `}{t.title}</span>
                {t.done ? <span className="rp-tag green">완료</span> : <span className="rp-tag dim">아직</span>}
              </div>
            ))}
          </div>

          {changes.length > 0 && (
            <>
              <p className="rp-sub show">그날 바뀐 것</p>
              <div className="rp-list">
                {changes.map((ev, i) => (
                  <div key={i} className={`rp-row show ${ev.type === "delete" ? "del" : ev.type === "move" ? "mov" : "add"}`}>
                    <span className="rp-ck">{ev.type === "delete" ? "✕" : ev.type === "move" ? "↻" : "＋"}</span>
                    <span className="rp-t">
                      {ev.type === "move" ? <><s>{ev.from}</s> → {ev.to} {ev.title}</> : ev.type === "delete" ? <s>{ev.title}</s> : <>{"time" in ev && ev.time ? `${ev.time} ` : ""}{ev.title}</>}
                    </span>
                    <span className={`rp-tag ${ev.type === "delete" ? "red" : ev.type === "move" ? "amber" : "green"}`}>
                      {ev.type === "delete" ? "삭제됨" : ev.type === "move" ? "시간 변경" : "새로 추가"}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}

          <div className="nph-actions show">
            <button className="nbtn" onClick={onClose}>닫기</button>
          </div>
        </div>
      </div>
    </div>
  );
}
