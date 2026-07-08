"use client";

import { dowOf, todayStr, weekOf } from "@/lib/dates";
import { useHaru } from "@/lib/store";

/** 레일용 이번 주 미리보기 — 요일 · 개수 · 메인 칩 (spec §3.5) */
export default function WeekMini({ onOpenDay }: { onOpenDay: (date: string) => void }) {
  const tasks = useHaru((s) => s.tasks);
  const today = todayStr();

  return (
    <div className="wk-mini">
      {weekOf(today).map((d) => {
        const dayTasks = tasks.filter((t) => t.date === d);
        const mains = dayTasks.filter((t) => t.isMain);
        return (
          <button key={d} className={`wk-row${d === today ? " today" : ""}`} onClick={() => onOpenDay(d)}>
            <span className="d">{dowOf(d)}</span>
            <span className="wk-cnt">{dayTasks.length}</span>
            {mains.length > 0 ? (
              <span className="wk-mains">
                {mains.map((m) => <span key={m.id} className="m-chip">{m.title}</span>)}
              </span>
            ) : (
              <span className="wk-none">{dayTasks.length ? `일반 일정 ${dayTasks.length}개` : "쉬는 날"}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
