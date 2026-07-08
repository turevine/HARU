"use client";

import { koreanDate, todayStr } from "@/lib/dates";
import { useHaru } from "@/lib/store";
import { sortByTime } from "@/lib/time";

/** 주간·월간 날짜 클릭 → 브리핑 카드 팝업 + 그날 마무리 열기 (spec §3.6) */
export default function DaySheet({
  date,
  onClose,
  onOpenTask,
  onOpenReport,
}: {
  date: string;
  onClose: () => void;
  onOpenTask: (id: string) => void;
  onOpenReport: (date: string) => void;
}) {
  const tasks = useHaru((s) => s.tasks);
  const dayEvents = useHaru((s) => s.dayEvents);
  const dayTasks = sortByTime(tasks.filter((t) => t.date === date));
  const mains = dayTasks.filter((t) => t.isMain);
  const hasHistory = (dayEvents[date]?.length ?? 0) > 0 || dayTasks.length > 0;

  let ai: string;
  if (dayTasks.length === 0) {
    ai = "이 날은 예정된 일정이 없어요. 비워둔 하루도 좋은 계획이에요.";
  } else {
    ai = `이 날은 일정이 ${dayTasks.length}개 있어요.`;
    if (mains.length > 0) ai += ` 메인은 ‘${mains.map((m) => m.title).join("’, ‘")}’ 예요.`;
  }

  return (
    <div className="ds-wrap" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="ds-card" role="dialog" aria-modal="true" aria-label="날짜 브리핑">
        <button className="ds-x" onClick={onClose} aria-label="닫기">✕</button>
        <p className="ds-date">{koreanDate(date)}{date === todayStr() ? " · 오늘" : ""}</p>
        <div className="ds-ai">
          <span className="orb" aria-hidden />
          <p>{ai}</p>
        </div>
        <div className="ds-list">
          {dayTasks.length === 0 && <p className="ds-empty">📭 일정이 없어요</p>}
          {dayTasks.map((t, i) => (
            <button
              key={t.id}
              className={`ds-line show${t.isMain ? " main" : ""}`}
              style={{ animationDelay: `${0.08 + i * 0.07}s` }}
              onClick={() => onOpenTask(t.id)}
            >
              <span className="tdot" />
              {t.time && <span className="ds-time">{t.time}</span>}
              <span className="ds-name">{t.title}</span>
              {t.sub.length > 0 && <span className="td-sub-n">{t.sub.filter((s) => s.done).length}/{t.sub.length}</span>}
              {t.isMain && <span className="b-main">메인</span>}
            </button>
          ))}
        </div>
        {hasHistory && (
          <button className="ds-report" onClick={() => onOpenReport(date)}>🌙 그날 마무리 보기</button>
        )}
      </div>
    </div>
  );
}
