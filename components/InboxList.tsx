"use client";

import { useState } from "react";
import { FOLDERS } from "@/lib/ai";
import { todayStr } from "@/lib/dates";
import { useHaru } from "@/lib/store";

/**
 * 보관함 폴더 그룹 + 펼침 하위 체크리스트 (spec §3.7).
 * 오늘 레일(compact)과 보관함 탭에서 공유. 활성(미완료) 항목만 렌더한다.
 * 각 항목은 직접 삭제하거나 날짜·시간을 정해 일정으로 보낼 수 있다.
 */
export default function InboxList({ compact = false }: { compact?: boolean }) {
  const inbox = useHaru((s) => s.inbox);
  const toggleSub = useHaru((s) => s.toggleSub);
  const removeInboxItem = useHaru((s) => s.removeInboxItem);
  const completeInboxItem = useHaru((s) => s.completeInboxItem);
  const renameInboxItem = useHaru((s) => s.renameInboxItem);
  const scheduleInbox = useHaru((s) => s.scheduleInbox);
  const [open, setOpen] = useState<Set<string>>(new Set());
  // 일정 배치 중인 항목 id + 날짜/시간 초안
  const [schedId, setSchedId] = useState<string | null>(null);
  const [schedDate, setSchedDate] = useState(todayStr());
  const [schedTime, setSchedTime] = useState("09:00");
  // 제목 편집 중인 항목 id + 초안
  const [editId, setEditId] = useState<string | null>(null);
  const [editVal, setEditVal] = useState("");

  const active = inbox.filter((i) => !i.done);
  const groups = FOLDERS
    .map((f) => ({ f, items: active.filter((i) => i.folder === f.key) }))
    .filter((g) => g.items.length > 0);

  const toggleOpen = (id: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const startSchedule = (id: string) => {
    setSchedId(id);
    setSchedDate(todayStr());
    setSchedTime("09:00");
  };
  const confirmSchedule = (id: string) => {
    if (!schedTime) return;
    scheduleInbox(id, schedDate, schedTime);
    setSchedId(null);
  };

  const startEdit = (id: string, title: string) => {
    setEditId(id);
    setEditVal(title);
  };
  const commitEdit = (id: string) => {
    if (editVal.trim()) renameInboxItem(id, editVal); // 제목 변경 → 폴더 자동 재분류
    setEditId(null);
  };

  if (groups.length === 0) return <span className="muted">보관함이 비었어요 🎉</span>;

  return (
    <div className={`ib-full${compact ? " compact" : ""}`}>
      {groups.map((g) => (
        <div key={g.f.key} className="ib-group">
          <h4>{g.f.ic} {g.f.name} <span className="cnt">{g.items.length}</span></h4>
          {g.items.map((item) => {
            const hasSub = item.sub.length > 0;
            const isOpen = open.has(item.id);
            const doneCnt = item.sub.filter((s) => s.done).length;
            const isSched = schedId === item.id;
            const isEdit = editId === item.id;
            return (
              <div key={item.id} className={`ib-item${isOpen ? " open" : ""}`}>
                <div
                  className={`ib-head${hasSub && !isEdit ? " clickable" : ""}`}
                  aria-expanded={hasSub ? isOpen : undefined}
                  onClick={hasSub && !isEdit ? () => toggleOpen(item.id) : undefined}
                >
                  <span className="mk" />
                  {isEdit ? (
                    <input
                      className="ib-edit"
                      value={editVal}
                      autoFocus
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => setEditVal(e.target.value)}
                      onBlur={() => commitEdit(item.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.nativeEvent.isComposing) e.currentTarget.blur();
                        else if (e.key === "Escape") setEditId(null);
                      }}
                      aria-label="보관함 항목 제목"
                    />
                  ) : (
                    <span className="ttl">{item.title}</span>
                  )}
                  {!isEdit && (
                    <span className="car">
                      {hasSub && <span className="subn">{doneCnt}/{item.sub.length}</span>}
                      {!compact && (
                        <button
                          className="ib-mini"
                          title="제목 수정 (폴더 자동 재분류)"
                          aria-label={`${item.title} 제목 수정`}
                          onClick={(e) => { e.stopPropagation(); startEdit(item.id, item.title); }}
                        >✎</button>
                      )}
                      {!compact && (
                        <button
                          className="ib-mini"
                          title="날짜·시간 정해 일정으로 보내기"
                          aria-label={`${item.title} 일정으로 보내기`}
                          onClick={(e) => { e.stopPropagation(); startSchedule(item.id); }}
                        >📅</button>
                      )}
                      <button
                        className="ib-done"
                        onClick={(e) => { e.stopPropagation(); completeInboxItem(item.id); }}
                      >완료</button>
                      {!compact && (
                        <button
                          className="ib-mini del"
                          title="삭제 (기록 없이)"
                          aria-label={`${item.title} 삭제`}
                          onClick={(e) => { e.stopPropagation(); removeInboxItem(item.id); }}
                        >✕</button>
                      )}
                      {hasSub && <span className="caret">▸</span>}
                    </span>
                  )}
                </div>
                {isSched && (
                  <div className="ib-sched" onClick={(e) => e.stopPropagation()}>
                    <input type="date" value={schedDate} onChange={(e) => setSchedDate(e.target.value)} aria-label="날짜" />
                    <input type="time" value={schedTime} onChange={(e) => setSchedTime(e.target.value)} aria-label="시간" />
                    <button className="ib-sched-go" onClick={() => confirmSchedule(item.id)}>일정으로</button>
                    <button className="ib-sched-x" onClick={() => setSchedId(null)} aria-label="취소">✕</button>
                  </div>
                )}
                {hasSub && (
                  <div className="ib-sub">
                    {item.sub.map((s) => (
                      <div key={s.id} className={`subrow${s.done ? " done" : ""}`}>
                        <button
                          className="subck"
                          aria-label={`${s.title} 완료`}
                          onClick={(e) => { e.stopPropagation(); toggleSub(item.id, s.id); }}
                        >✓</button>
                        <span>{s.title}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
