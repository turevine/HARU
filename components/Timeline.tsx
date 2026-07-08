"use client";

import { todayStr } from "@/lib/dates";
import { useNow } from "@/lib/hooks";
import { useHaru } from "@/lib/store";
import { sortByTime, toMin } from "@/lib/time";

/** 오늘 타임라인 — 체크 토글, NOW 하이라이트, ★ 메인 지정, 제목 눌러 상세 (spec §3.4) */
export default function Timeline({
  onMainLimit,
  onOpenTask,
}: {
  onMainLimit: () => void;
  onOpenTask: (id: string) => void;
}) {
  const tasks = useHaru((s) => s.tasks);
  const toggleTask = useHaru((s) => s.toggleTask);
  const toggleMain = useHaru((s) => s.toggleMain);
  const now = useNow(30_000);

  const todays = sortByTime(tasks.filter((t) => t.date === todayStr()));
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const current = [...todays]
    .filter((t) => t.time)
    .reverse()
    .find((t) => toMin(t.time) <= nowMin);

  if (todays.length === 0) {
    return <p className="muted">오늘은 일정이 없어요. 비워둔 하루도 좋은 계획이에요.</p>;
  }

  return (
    <ol className="timeline">
      {todays.map((t) => {
        const isNow = current?.id === t.id;
        return (
          <li key={t.id} className={`t-item${t.done ? " done" : ""}${isNow ? " now" : ""}`}>
            <span className="t-time">{t.time || "—"}</span>
            <span className="t-rail">
              <button className="t-check" aria-label={`${t.title} 완료`} onClick={() => toggleTask(t.id)}>✓</button>
            </span>
            <button className="t-title t-open" onClick={() => onOpenTask(t.id)} title="눌러서 상세 보기">
              {t.title}
              {isNow && <span className="b-now">NOW</span>}
              {t.isMain && <span className="b-main">메인</span>}
              {t.sub.length > 0 && <span className="t-subn">{t.sub.filter((s) => s.done).length}/{t.sub.length}</span>}
            </button>
            <button
              className={`t-star${t.isMain ? " on" : ""}`}
              aria-label="메인 이벤트로 지정"
              title="메인 이벤트로 지정 (하루 3개까지)"
              onClick={() => { if (!toggleMain(t.id)) onMainLimit(); }}
            >
              ★
            </button>
          </li>
        );
      })}
    </ol>
  );
}
