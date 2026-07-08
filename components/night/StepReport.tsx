"use client";

import { useEffect, useState } from "react";
import { reportText } from "@/lib/ai";
import { addDays, koreanDate, todayStr } from "@/lib/dates";
import { useHaru } from "@/lib/store";
import { toMin } from "@/lib/time";

/**
 * STEP 5 — 완성된 보고 (spec §6 STEP 5).
 * 내일 일정은 store에 이미 반영·persist됨 — 실제 앱에선 이 시점에 DB 확정 저장.
 */
export default function StepReport({ onClose }: { onClose: () => void }) {
  const tasks = useHaru((s) => s.tasks);
  const dayEvents = useHaru((s) => s.dayEvents);
  const today = todayStr();
  const tomorrow = addDays(today, 1);

  const done = tasks.filter((t) => t.date === today && t.done).length;
  const chg = (dayEvents[today] ?? []).filter((e) => e.type !== "check").length;
  const tomo = tasks
    .filter((t) => t.date === tomorrow)
    .sort((a, b) => (!a.time ? 1 : !b.time ? -1 : toMin(a.time) - toMin(b.time)));

  // 마무리 총평 — Gemini(/api/night-summary), 실패 시 로컬 문구
  const [summary, setSummary] = useState(() => reportText(done, chg));
  useEffect(() => {
    let alive = true;
    fetch("/api/night-summary", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "report", done, changed: chg, tomorrowCount: tomo.length }),
    })
      .then((r) => r.json())
      .then((d) => { if (alive && d?.text) setSummary(d.text); })
      .catch(() => {});
    return () => { alive = false; };
  }, [done, chg, tomo.length]);

  return (
    <div className="nph rep-final">
      <div className="rep-badge">🌙</div>
      <h1 className="nph-title">브리핑 완료</h1>
      <p className="nph-sub">오늘도 잘 마무리했어요. 내일 계획까지 세팅 끝!</p>

      <div className="night-ai rep-wide">
        <span className="orb big" aria-hidden />
        <p>{summary}</p>
      </div>

      <div className="night-stats rep-wide">
        <div className="nstat pop done"><div className="num">{done}</div><div className="lab">해낸 일</div></div>
        <div className="nstat pop chg"><div className="num">{chg}</div><div className="lab">변동</div></div>
        <div className="nstat pop left"><div className="num">{tomo.length}</div><div className="lab">내일 일정</div></div>
      </div>

      <div className="rep-tomo rep-wide">
        <h3>내일 · {koreanDate(tomorrow)}</h3>
        {tomo.length === 0 && <p className="tm-none">계획한 일정이 없어요</p>}
        {tomo.map((t) => (
          <div key={t.id} className="rep-line">
            <span className="tm-time">{t.time || "—"}</span>
            <span>{t.title}</span>
          </div>
        ))}
      </div>

      <div className="nph-actions show rep-center">
        <button className="nbtn" onClick={onClose}>좋아요, 오늘 끝! 🌙</button>
      </div>
    </div>
  );
}
