"use client";

import { useEffect, useRef, useState } from "react";
import { koreanDate, todayStr } from "@/lib/dates";
import { useHaru } from "@/lib/store";

/**
 * 일정 상세 시트 (spec §3.4) — 수동 편집기.
 * 어디서든 일정을 누르면 열린다. 제목·시간·날짜·메인·설명·하위 체크리스트를
 * 모두 여기서 직접 고칠 수 있다(예전엔 AI 전용이었던 것들 포함). AI로도 계속 가능.
 */
export default function TaskDetailSheet({ taskId, onClose }: { taskId: string; onClose: () => void }) {
  const task = useHaru((s) => s.tasks.find((t) => t.id === taskId));
  const toggleTaskSub = useHaru((s) => s.toggleTaskSub);
  const toggleTask = useHaru((s) => s.toggleTask);
  const toggleMain = useHaru((s) => s.toggleMain);
  const moveTask = useHaru((s) => s.moveTask);
  const renameTask = useHaru((s) => s.renameTask);
  const setNote = useHaru((s) => s.setNote);
  const addSubTask = useHaru((s) => s.addSubTask);
  const removeSubTask = useHaru((s) => s.removeSubTask);
  const postponeTask = useHaru((s) => s.postponeTask);
  const taskToInbox = useHaru((s) => s.taskToInbox);
  const removeTask = useHaru((s) => s.removeTask);

  // 로컬 초안 — 제목/메모는 blur 때 저장, 시간/날짜는 즉시 저장
  const [title, setTitle] = useState("");
  const [note, setNote_] = useState("");
  const [newSub, setNewSub] = useState("");
  const [warn, setWarn] = useState("");
  const [confirmDel, setConfirmDel] = useState(false);
  const seededId = useRef<string | null>(null);

  // 다른 일정이 열릴 때만 초안을 새로 seed (타이핑 중 덮어쓰기 방지)
  useEffect(() => {
    if (task && seededId.current !== task.id) {
      seededId.current = task.id;
      setTitle(task.title);
      setNote_(task.note);
      setNewSub("");
      setWarn("");
      setConfirmDel(false);
    }
  }, [task]);

  if (!task) return null;
  const doneCnt = task.sub.filter((s) => s.done).length;

  const commitTitle = () => {
    const t = title.trim();
    if (t && t !== task.title) renameTask(task.id, t);
    else if (!t) setTitle(task.title); // 빈 값이면 되돌림
  };
  const commitNote = () => {
    if (note !== task.note) setNote(task.id, note);
  };
  const addSub = () => {
    const t = newSub.trim();
    if (!t) return;
    addSubTask(task.id, t);
    setNewSub("");
  };

  return (
    <div className="ds-wrap" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="ds-card td-card" role="dialog" aria-modal="true" aria-label="일정 상세">
        <button className="ds-x" onClick={onClose} aria-label="닫기">✕</button>

        <p className="td-meta">
          {koreanDate(task.date)}{task.date === todayStr() ? " · 오늘" : ""}
          {task.isMain && <span className="b-main">메인</span>}
        </p>

        <div className="td-title-row">
          <button
            className={`t-check td-check${task.done ? " on" : ""}`}
            onClick={() => toggleTask(task.id)}
            aria-label={task.done ? "완료 취소" : "완료"}
          >✓</button>
          <input
            className={`td-title-edit${task.done ? " done" : ""}`}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={commitTitle}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) e.currentTarget.blur(); }}
            aria-label="제목"
          />
        </div>

        {/* 시간·날짜 — 직접 변경 */}
        <div className="td-fields">
          <label className="td-field">
            <span>날짜</span>
            <input
              type="date"
              value={task.date}
              onChange={(e) => { if (e.target.value) moveTask(task.id, undefined, e.target.value); }}
            />
          </label>
          <label className="td-field">
            <span>시간</span>
            <input
              type="time"
              value={task.time}
              onChange={(e) => moveTask(task.id, e.target.value)}
            />
            {task.time && (
              <button className="td-clear" onClick={() => moveTask(task.id, "")} aria-label="시간 지우기" title="시간 비우기">✕</button>
            )}
          </label>
        </div>

        {/* 메모 — 직접 편집 */}
        <label className="td-sub-head" htmlFor="td-note-edit">설명</label>
        <textarea
          id="td-note-edit"
          className="td-note-edit"
          value={note}
          onChange={(e) => setNote_(e.target.value)}
          onBlur={commitNote}
          placeholder="이 일정에 대한 메모를 적어보세요."
          rows={2}
        />

        {/* 하위 체크리스트 — 추가·삭제·체크 */}
        <div className="td-sub">
          <p className="td-sub-head">
            체크리스트 {task.sub.length > 0 && <span className="td-sub-n">{doneCnt}/{task.sub.length}</span>}
          </p>
          {task.sub.map((s) => (
            <div key={s.id} className={`subrow${s.done ? " done" : ""}`}>
              <button className="subck" aria-label={`${s.title} 완료`} onClick={() => toggleTaskSub(task.id, s.id)}>✓</button>
              <span>{s.title}</span>
              <button className="subdel" aria-label={`${s.title} 삭제`} onClick={() => removeSubTask(task.id, s.id)}>✕</button>
            </div>
          ))}
          <div className="td-subadd">
            <input
              value={newSub}
              onChange={(e) => setNewSub(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); addSub(); } }}
              placeholder="단계 추가…"
              aria-label="하위 단계 추가"
            />
            <button onClick={addSub} disabled={!newSub.trim()} aria-label="단계 추가">＋</button>
          </div>
        </div>

        {/* 액션 버튼들 */}
        {warn && <p className="td-warn">{warn}</p>}
        <div className="td-actions">
          <button
            className={`td-act${task.isMain ? " on" : ""}`}
            onClick={() => { if (!toggleMain(task.id)) setWarn("메인은 하루 3개까지예요. 하나 해제하고 다시 해보세요."); else setWarn(""); }}
          >★ {task.isMain ? "메인 해제" : "메인 지정"}</button>
          <button className="td-act" onClick={() => { postponeTask(task.id); onClose(); }}>→ 내일로</button>
          <button className="td-act" onClick={() => { taskToInbox(task.id); onClose(); }}>📥 보관함으로</button>
          {confirmDel ? (
            <button className="td-act danger" onClick={() => { removeTask(task.id); onClose(); }}>정말 삭제</button>
          ) : (
            <button className="td-act danger" onClick={() => setConfirmDel(true)}>🗑 삭제</button>
          )}
        </div>
      </div>
    </div>
  );
}
