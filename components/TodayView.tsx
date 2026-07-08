"use client";

import InboxMini from "@/components/InboxMini";
import Timeline from "@/components/Timeline";
import WeekMini from "@/components/WeekMini";
import { todayStr } from "@/lib/dates";
import { useHaru } from "@/lib/store";

function DoneCount() {
  const tasks = useHaru((s) => s.tasks);
  const todays = tasks.filter((t) => t.date === todayStr());
  const done = todays.filter((t) => t.done).length;
  return <span className="muted">{done} / {todays.length} 완료</span>;
}

/** 오늘 탭 — 타임라인 + (≥900px) 이번 주 미리보기·보관함 요약 레일 (spec §3.4) */
export default function TodayView({
  onOpenDay,
  onOpenTask,
  onMainLimit,
}: {
  onOpenDay: (date: string) => void;
  onOpenTask: (id: string) => void;
  onMainLimit: () => void;
}) {
  return (
    <div className="today-grid">
      <div className="card">
        <div className="card-head">
          <h2>오늘 할 일</h2>
          <DoneCount />
        </div>
        <Timeline onMainLimit={onMainLimit} onOpenTask={onOpenTask} />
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
