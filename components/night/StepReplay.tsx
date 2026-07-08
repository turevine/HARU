"use client";

import { useEffect, useState } from "react";
import { koreanFullDate, todayStr } from "@/lib/dates";
import { useHaru } from "@/lib/store";
import { sortByTime } from "@/lib/time";
import type { DayEvent } from "@/lib/types";

/** 삭제 이벤트 행 — 등장 후 흔들리며 페이드아웃 */
function ChangeRow({ ev, delaySec }: { ev: DayEvent; delaySec: number }) {
  const [gone, setGone] = useState(false);

  useEffect(() => {
    if (ev.type !== "delete") return;
    const t = window.setTimeout(() => setGone(true), delaySec * 1000 + 950);
    return () => clearTimeout(t);
  }, [ev.type, delaySec]);

  const style = { animationDelay: `${delaySec}s` };
  if (ev.type === "delete") {
    return (
      <div className={`rp-row show del${gone ? " gone" : ""}`} style={style}>
        <span className="rp-ck">✕</span>
        <span className="rp-t"><s>{ev.title}</s></span>
        <span className="rp-tag red">삭제됨</span>
      </div>
    );
  }
  if (ev.type === "move") {
    return (
      <div className="rp-row show mov" style={style}>
        <span className="rp-ck">↻</span>
        <span className="rp-t"><s>{ev.from}</s> → {ev.to} {ev.title}</span>
        <span className="rp-tag amber">시간 변경</span>
      </div>
    );
  }
  return (
    <div className="rp-row show add" style={style}>
      <span className="rp-ck">＋</span>
      <span className="rp-t">{"time" in ev && ev.time ? `${ev.time} ` : ""}{ev.title}</span>
      <span className="rp-tag green">새로 추가</span>
    </div>
  );
}

/** STEP 1 — 오늘 돌아보기: 할 일·변경 사항 순차 리플레이 (spec §6 STEP 1) */
export default function StepReplay({ onNext }: { onNext: (hasUndone: boolean) => void }) {
  const tasks = useHaru((s) => s.tasks);
  const dayEvents = useHaru((s) => s.dayEvents);
  const today = todayStr();

  const todays = sortByTime(tasks.filter((t) => t.date === today));
  const changes = (dayEvents[today] ?? []).filter(
    (e) => e.type === "delete" || e.type === "move" || e.type === "add",
  );
  const hasUndone = todays.some((t) => !t.done);

  // CSS animation-delay 스태거 — 행마다 0.18s 간격
  let seq = 0;
  const next = (extra = 0) => 0.2 + (seq++) * 0.18 + extra;
  const totalDelay = 0.2 + (todays.length + changes.length + (changes.length ? 2 : 1)) * 0.18 + 0.3;

  return (
    <div className="nph">
      <p className="nph-date">{koreanFullDate(today)} 밤</p>
      <h1 className="nph-title">오늘 돌아보기</h1>
      <p className="nph-sub">오늘 하루에 있었던 일들을 하나씩 되짚어볼게요.</p>

      <div className="rp-list">
        <div className="rp-sub show" style={{ animationDelay: `${next()}s` }}>오늘의 할 일</div>
        {todays.map((t) => (
          <div
            key={t.id}
            className={`rp-row show ${t.done ? "done" : "skip"}`}
            style={{ animationDelay: `${next()}s` }}
          >
            <span className="rp-ck">{t.done ? "✓" : "○"}</span>
            <span className="rp-t">{t.time && `${t.time} `}{t.title}</span>
            {t.done ? <span className="rp-tag green">완료</span> : <span className="rp-tag dim">아직</span>}
          </div>
        ))}
        {changes.length > 0 && (
          <>
            <div className="rp-sub show" style={{ animationDelay: `${next(0.07)}s` }}>오늘 바뀐 것</div>
            {changes.map((ev, k) => <ChangeRow key={k} ev={ev} delaySec={next(0.07)} />)}
          </>
        )}
      </div>

      <div className="nph-actions show" style={{ animationDelay: `${totalDelay}s` }}>
        <button className="nbtn" onClick={() => onNext(hasUndone)}>
          {hasUndone ? "못한 일 정리하기 →" : "통계 보기 →"}
        </button>
      </div>
    </div>
  );
}
