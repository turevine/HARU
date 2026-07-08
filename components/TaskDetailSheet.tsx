"use client";

import { koreanDate, todayStr } from "@/lib/dates";
import { useHaru } from "@/lib/store";

/**
 * 일정 상세 시트 (spec §3.4).
 * 어디서든 일정을 누르면 열린다: 시간·날짜·설명·하위 체크리스트.
 * 하위 항목 체크는 여기서 가능하지만, **생성·설명 수정은 AI로만** — 하단에 안내.
 */
export default function TaskDetailSheet({ taskId, onClose }: { taskId: string; onClose: () => void }) {
  const task = useHaru((s) => s.tasks.find((t) => t.id === taskId));
  const toggleTaskSub = useHaru((s) => s.toggleTaskSub);
  const toggleTask = useHaru((s) => s.toggleTask);

  if (!task) return null;
  const doneCnt = task.sub.filter((s) => s.done).length;

  return (
    <div className="ds-wrap" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="ds-card td-card" role="dialog" aria-modal="true" aria-label="일정 상세">
        <button className="ds-x" onClick={onClose} aria-label="닫기">✕</button>

        <p className="td-meta">
          {koreanDate(task.date)}{task.date === todayStr() ? " · 오늘" : ""}
          {task.time && <> · {task.time}</>}
          {task.isMain && <span className="b-main">메인</span>}
        </p>

        <div className="td-title-row">
          <button
            className={`t-check td-check${task.done ? " on" : ""}`}
            onClick={() => toggleTask(task.id)}
            aria-label={task.done ? "완료 취소" : "완료"}
          >✓</button>
          <h2 className={`td-title${task.done ? " done" : ""}`}>{task.title}</h2>
        </div>

        {task.note ? (
          <p className="td-note">{task.note}</p>
        ) : (
          <p className="td-note empty">아직 설명이 없어요. 아래처럼 AI에게 부탁하면 채워드려요.</p>
        )}

        {task.sub.length > 0 && (
          <div className="td-sub">
            <p className="td-sub-head">체크리스트 <span className="td-sub-n">{doneCnt}/{task.sub.length}</span></p>
            {task.sub.map((s) => (
              <div key={s.id} className={`subrow${s.done ? " done" : ""}`}>
                <button className="subck" aria-label={`${s.title} 완료`} onClick={() => toggleTaskSub(task.id, s.id)}>✓</button>
                <span>{s.title}</span>
              </div>
            ))}
          </div>
        )}

        <div className="td-hint">
          <span className="orb" aria-hidden />
          <div>
            <b>수정·추가는 AI에게 말하면 돼요</b>
            <p>예: “{task.title} 준비 단계로 쪼개줘” · “{task.title}에 설명 달아줘”</p>
          </div>
        </div>
      </div>
    </div>
  );
}
