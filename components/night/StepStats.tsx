"use client";

import { useEffect, useState } from "react";
import { statText } from "@/lib/ai";
import { todayStr } from "@/lib/dates";
import { useCountUp } from "@/lib/hooks";
import { useHaru } from "@/lib/store";

function Stat({ cls, label, value, delaySec }: { cls: string; label: string; value: number; delaySec: number }) {
  const n = useCountUp(value, delaySec * 1000 + 110);
  return (
    <div className={`nstat pop ${cls}`} style={{ animationDelay: `${delaySec}s` }}>
      <div className="num">{n}</div>
      <div className="lab">{label}</div>
    </div>
  );
}

/** STEP 3 — 통계: 카운트업 + AI 총평 (spec §6 STEP 3) */
export default function StepStats({ onNext }: { onNext: () => void }) {
  const tasks = useHaru((s) => s.tasks);
  const dayEvents = useHaru((s) => s.dayEvents);
  const today = todayStr();

  const done = tasks.filter((t) => t.date === today && t.done).length;
  const evs = dayEvents[today] ?? [];
  const chg = evs.filter((e) => e.type !== "check").length;
  const moved = evs.filter((e) => e.type === "inbox" || e.type === "postpone").length;

  // 총평 — Gemini(/api/night-summary), 실패 시 로컬 문구 (spec §5)
  const [summary, setSummary] = useState(() => statText(done, chg));
  useEffect(() => {
    let alive = true;
    fetch("/api/night-summary", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "stats", done, changed: chg, moved }),
    })
      .then((r) => r.json())
      .then((d) => { if (alive && d?.text) setSummary(d.text); })
      .catch(() => {});
    return () => { alive = false; };
  }, [done, chg, moved]);

  return (
    <div className="nph">
      <p className="nph-date">STEP 3 · 오늘의 기록</p>
      <h1 className="nph-title">오늘, 이만큼 살았어요</h1>
      <div className="night-ai">
        <span className="orb big" aria-hidden />
        <p>{summary}</p>
      </div>
      <div className="night-stats">
        <Stat cls="done" label="해낸 일" value={done} delaySec={0.15} />
        <Stat cls="chg" label="변동된 일" value={chg} delaySec={0.3} />
        <Stat cls="left" label="보관·이동" value={moved} delaySec={0.45} />
      </div>
      <div className="nph-actions show">
        <button className="nbtn" onClick={onNext}>하루 정리하기 →</button>
      </div>
    </div>
  );
}
