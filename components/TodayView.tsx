"use client";

import { useState } from "react";
import InboxMini from "@/components/InboxMini";
import Timeline from "@/components/Timeline";
import WeekMini from "@/components/WeekMini";
import { addDays, dowOf, koreanMonthDay, relDayLabel, todayStr } from "@/lib/dates";
import { useHaru } from "@/lib/store";
import { cleanTitle, parseTime } from "@/lib/time";

function DoneCount({ date }: { date: string }) {
  const tasks = useHaru((s) => s.tasks);
  const days = tasks.filter((t) => t.date === date);
  const done = days.filter((t) => t.done).length;
  return <span className="muted">{done} / {days.length} 완료</span>;
}

/** 일정 직접 추가 — 제목을 보고 있는 날짜에 추가. 시간 없이도 추가 가능.
 *  제목에 "오후 2시 운동하기"처럼 자연어 시간을 적으면 자동으로 시간이 세팅된다. */
function AddTaskRow({ date }: { date: string }) {
  const addTask = useHaru((s) => s.addTask);
  const [title, setTitle] = useState("");

  const submit = () => {
    const t = title.trim();
    if (!t) return;
    // 제목의 자연어 시간을 파싱 ("오후 2시 운동하기" → 14:00 + "운동하기")
    const parsed = parseTime(t);
    const finalTitle = parsed ? cleanTitle(t) || t : t;
    addTask(finalTitle, date, parsed || "");
    setTitle("");
  };

  return (
    <div className="addrow">
      <input
        className="addrow-title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) submit(); }}
        placeholder="예: 오후 2시 운동하기"
        aria-label="새 일정 제목"
      />
      <button className="addrow-go" onClick={submit} disabled={!title.trim()} aria-label="추가">＋</button>
    </div>
  );
}

/** 오늘 탭 — 타임라인 + (≥900px) 이번 주 미리보기·보관함 요약 레일 (spec §3.4).
 *  ‹ › 버튼으로 어제/내일 등 다른 날짜의 일정도 보고 추가할 수 있다. */
export default function TodayView({
  onOpenDay,
  onOpenTask,
  onMainLimit,
}: {
  onOpenDay: (date: string) => void;
  onOpenTask: (id: string) => void;
  onMainLimit: () => void;
}) {
  // 오늘 기준 날짜 오프셋(0=오늘). ‹ = -1일, › = +1일
  const [offset, setOffset] = useState(0);
  const viewDate = addDays(todayStr(), offset);

  return (
    <div className="today-grid">
      <div className="card">
        <div className="card-head daybar">
          <div className="day-nav">
            <button className="day-arrow" onClick={() => setOffset((o) => o - 1)} aria-label="이전 날">‹</button>
            <div className="day-label">
              <h2>{relDayLabel(offset)} 할 일</h2>
              <span className="muted">{koreanMonthDay(viewDate)} · {dowOf(viewDate)}요일</span>
            </div>
            <button className="day-arrow" onClick={() => setOffset((o) => o + 1)} aria-label="다음 날">›</button>
          </div>
          <div className="day-right">
            {offset !== 0 && (
              <button className="day-today" onClick={() => setOffset(0)}>오늘로</button>
            )}
            <DoneCount date={viewDate} />
          </div>
        </div>
        <AddTaskRow date={viewDate} />
        <Timeline date={viewDate} onMainLimit={onMainLimit} onOpenTask={onOpenTask} />
      </div>
      <aside className="rail">
        <div className="card">
          <div className="card-head">
            <h2>이번 주</h2>
            <span className="muted">미리보기</span>
          </div>
          <WeekMini onOpenDay={onOpenDay} />
        </div>
        <div className="card">
          <div className="card-head">
            <h2>📥 보관함</h2>
            <span className="chip-ai">AI 자동 분류</span>
          </div>
          <InboxMini />
        </div>
      </aside>
    </div>
  );
}
