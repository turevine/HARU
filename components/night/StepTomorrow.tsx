"use client";

import { useState } from "react";
import { addDays, koreanDate, todayStr } from "@/lib/dates";
import { useHaru } from "@/lib/store";
import { cleanTitle, parseTime, toMin } from "@/lib/time";
import type { Task } from "@/lib/types";

const QUICK = ["운동", "장보기", "청소", "공부", "산책"];

/** 시간 미정은 맨 뒤, 나머지는 시간순 */
function tomoSort(a: Task, b: Task): number {
  if (!a.time && !b.time) return 0;
  if (!a.time) return 1;
  if (!b.time) return -1;
  return toMin(a.time) - toMin(b.time);
}

/**
 * STEP 4 — 내일 준비: 미리 잡아둔 내일 일정(store의 내일 날짜 태스크)을
 * 불러와 인라인 시간 수정·빠른 추가·자연어 추가 (spec §6 STEP 4).
 * STEP 2에서 "내일로" 넘긴 항목도 이 목록에 합류한다.
 */
export default function StepTomorrow({ onNext }: { onNext: () => void }) {
  const tasks = useHaru((s) => s.tasks);
  const addTomorrow = useHaru((s) => s.addTomorrow);
  const setTaskTime = useHaru((s) => s.setTaskTime);
  const removeTask = useHaru((s) => s.removeTask);

  const tomorrow = addDays(todayStr(), 1);
  const list = tasks.filter((t) => t.date === tomorrow).sort(tomoSort);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const [inputValue, setInputValue] = useState("");
  const [used, setUsed] = useState<Set<string>>(new Set());

  const ready = list.length >= 1 && list.some((t) => t.time);

  function startEdit(t: Task) {
    setEditingId(t.id);
    setEditValue(t.time);
  }

  function commitEdit(id: string) {
    const v = editValue.trim();
    const time = /^\d{1,2}:\d{2}$/.test(v) ? v : parseTime(v) ?? "";
    setTaskTime(id, time);
    setEditingId(null);
  }

  function addFromInput(e: React.FormEvent) {
    e.preventDefault();
    const v = inputValue.trim();
    if (!v) return;
    setInputValue("");
    addTomorrow(cleanTitle(v) || v, parseTime(v) ?? "");
  }

  function addQuick(title: string) {
    addTomorrow(title, "");
    setUsed((s) => new Set(s).add(title));
  }

  return (
    <div className="nph">
      <p className="nph-date">내일 · {koreanDate(tomorrow)}</p>
      <h1 className="nph-title">내일 준비하기</h1>
      <div className="night-ai">
        <span className="orb big" aria-hidden />
        <p>미리 잡아둔 내일 일정이에요. 시간을 눌러 정하거나, 아래에서 자유롭게 더하고 빼면 돼요. 잘 다듬을수록 아침이 가벼워져요.</p>
      </div>

      <p className="rp-sub show">미리 잡아둔 내일 일정 · 시간을 눌러 수정</p>
      <div className="tm-list">
        {list.length === 0 && (
          <p className="tm-none">아직 비어 있어요. 아래 빠른 추가를 누르거나 ‘오전 10시 병원’처럼 말해줘요.</p>
        )}
        {list.map((t) => (
          <div key={t.id} className="tm-item">
            {editingId === t.id ? (
              <input
                className="tm-edit"
                autoFocus
                value={editValue}
                placeholder="예: 14:00 / 오후 2시"
                onChange={(e) => setEditValue(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); commitEdit(t.id); } }}
                onBlur={() => commitEdit(t.id)}
              />
            ) : (
              <button className={`tm-time${t.time ? "" : " empty"}`} title="시간 설정" onClick={() => startEdit(t)}>
                {t.time || "시간+"}
              </button>
            )}
            <span className="tm-title">{t.title}</span>
            <button className="tm-x" aria-label={`${t.title} 삭제`} onClick={() => removeTask(t.id)}>✕</button>
          </div>
        ))}
      </div>

      <p className="rp-sub show">빠른 추가</p>
      <div className="tm-sug">
        {QUICK.map((title) => (
          <button
            key={title}
            className={`tm-chip${used.has(title) ? " used" : ""}`}
            onClick={() => addQuick(title)}
          >
            + {title}
          </button>
        ))}
      </div>
      <form className="nchat" onSubmit={addFromInput}>
        <input
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder="예: 오전 10시 병원 · 오후 3시 은행"
        />
        <button type="submit" aria-label="추가">↑</button>
      </form>

      <div className="nph-actions show">
        <button className="nbtn" disabled={!ready} onClick={onNext}>보고 완성하기 ✓</button>
        {!ready && <span className="nbtn-hint">시간이 정해진 일정이 최소 1개 필요해요</span>}
      </div>
    </div>
  );
}
