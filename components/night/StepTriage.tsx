"use client";

import { useState } from "react";
import { triageIntent } from "@/lib/ai";
import { todayStr } from "@/lib/dates";
import { useHaru } from "@/lib/store";
import { sortByTime } from "@/lib/time";
import type { Task } from "@/lib/types";

type Bubble = { who: "me" | "ai"; text: string };
type TriageAction = "check" | "postpone" | "inbox";

/** STEP 2 — 미완료 인터랙티브 트리아지: 버튼 + 자연어 (spec §6 STEP 2) */
export default function StepTriage({ onNext }: { onNext: () => void }) {
  const setTaskDone = useHaru((s) => s.setTaskDone);
  const postponeTask = useHaru((s) => s.postponeTask);
  const taskToInbox = useHaru((s) => s.taskToInbox);
  const log = useHaru((s) => s.log);

  // 열리는 순간의 미완료 스냅샷 — 처리하면 하나씩 사라진다
  const [undone, setUndone] = useState<Task[]>(() =>
    sortByTime(useHaru.getState().tasks.filter((t) => t.date === todayStr() && !t.done)),
  );
  const [leaving, setLeaving] = useState<Set<string>>(new Set());
  const [chat, setChat] = useState<Bubble[]>([]);
  const [value, setValue] = useState("");

  const remaining = undone.filter((t) => !leaving.has(t.id));
  const say = (who: Bubble["who"], text: string) => setChat((c) => [...c, { who, text }]);

  function apply(task: Task, action: TriageAction) {
    if (action === "check") {
      setTaskDone(task.id, true);
      log({ type: "check", title: task.title });
      say("ai", `‘${task.title}’ 체크했어요. 잘했어요!`);
    } else if (action === "postpone") {
      postponeTask(task.id); // 내일로 이월 — STEP 4 목록에 합류
      say("ai", `‘${task.title}’ 내일로 넘겼어요.`);
    } else {
      taskToInbox(task.id); // 보관함 이동 + 자동 폴더링
      say("ai", `‘${task.title}’ 보관함으로 옮겼어요.`);
    }
    setLeaving((s) => new Set(s).add(task.id));
    setTimeout(() => setUndone((u) => u.filter((x) => x.id !== task.id)), 480);
  }

  function handleNL(e: React.FormEvent) {
    e.preventDefault();
    const v = value.trim();
    if (!v) return;
    setValue("");
    say("me", v);
    const target = remaining.find(
      (t) => v.includes(t.title) || t.title.split(/[\s·]+/).some((w) => w.length >= 2 && v.includes(w)),
    );
    if (!target) {
      say("ai", `어떤 일을 말하는지 못 찾았어요. ${remaining[0] ? `‘${remaining[0].title}’` : ""}처럼 이름을 넣어 말해줄래요?`);
      return;
    }
    const action = triageIntent(v);
    if (!action) {
      say("ai", `‘${target.title}’은 어떻게 할까요? 했어요 / 내일로 / 보관함 중에 말해줘요.`);
      return;
    }
    apply(target, action);
  }

  return (
    <div className="nph">
      <p className="nph-date">STEP 2 · 남은 일 정리</p>
      <h1 className="nph-title">못한 일, 어떻게 할까요?</h1>
      <div className="night-ai">
        <span className="orb big" aria-hidden />
        <p>아직 남은 일이 {remaining.length}개 있어요. 버튼을 눌러도 되고, 아래에 자유롭게 말해도 정리해드릴게요.</p>
      </div>

      <div className="tri-list">
        {undone.map((t) => (
          <div key={t.id} className={`tri-row${leaving.has(t.id) ? " gone" : ""}`}>
            <span className="tri-time">{t.time || "—"}</span>
            <span className="tri-t">{t.title}</span>
            <span className="tri-acts">
              <button className="tri-b ck" onClick={() => apply(t, "check")}>했어요 ✓</button>
              <button className="tri-b pp" onClick={() => apply(t, "postpone")}>내일로 ⏰</button>
              <button className="tri-b ib" onClick={() => apply(t, "inbox")}>보관함 📥</button>
            </span>
          </div>
        ))}
      </div>

      <div className="nchat-log">
        {chat.map((b, i) => (
          <div key={i} className={`nbub ${b.who}`}>{b.who === "me" ? "나 · " : "AI · "}{b.text}</div>
        ))}
      </div>
      <form className="nchat" onSubmit={handleNL}>
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="예: 병원은 했어 · 저녁은 이틀 뒤로 · 독서는 보관함"
        />
        <button type="submit" aria-label="보내기">↑</button>
      </form>

      <div className="nph-actions show">
        {remaining.length === 0 ? (
          <button className="nbtn" onClick={onNext}>정리 끝! 통계 보기 →</button>
        ) : (
          <button className="nbtn ghost-n" onClick={onNext}>남은 {remaining.length}개는 두고 넘어가기 →</button>
        )}
      </div>
    </div>
  );
}
