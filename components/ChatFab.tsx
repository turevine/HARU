"use client";

import { useEffect, useRef, useState } from "react";
import { todayStr } from "@/lib/dates";
import { useHaru } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import type { AiAction, AiResult, ChatContext } from "@/lib/types";

// 채팅에 넘길 최근 기록 상한(질문 답변용) — 오래된 것/과다 토큰 방지
const HISTORY_MAX = 80;

type Bubble = { who: "me" | "ai"; text: string };

/** 플로팅 AI 대화 — FAB + 패널. 백엔드는 Gemini(무료), 키 없으면 규칙 폴백 (spec §3.8) */
export default function ChatFab({ hidden }: { hidden?: boolean }) {
  const addTask = useHaru((s) => s.addTask);
  const addInboxItem = useHaru((s) => s.addInboxItem);
  const deleteInboxByTitle = useHaru((s) => s.deleteInboxByTitle);
  const renameInboxByTitle = useHaru((s) => s.renameInboxByTitle);
  const completeInboxByTitle = useHaru((s) => s.completeInboxByTitle);
  const scheduleInboxByTitle = useHaru((s) => s.scheduleInboxByTitle);
  const clearInbox = useHaru((s) => s.clearInbox);
  const moveTaskByTitle = useHaru((s) => s.moveTaskByTitle);
  const deleteTaskByTitle = useHaru((s) => s.deleteTaskByTitle);
  const checkTaskByTitle = useHaru((s) => s.checkTaskByTitle);
  const uncheckTaskByTitle = useHaru((s) => s.uncheckTaskByTitle);
  const renameTaskByTitle = useHaru((s) => s.renameTaskByTitle);
  const postponeTaskByTitle = useHaru((s) => s.postponeTaskByTitle);
  const setMainByTitle = useHaru((s) => s.setMainByTitle);
  const addSubTasksByTitle = useHaru((s) => s.addSubTasksByTitle);
  const setNoteByTitle = useHaru((s) => s.setNoteByTitle);
  const setYearGoal = useHaru((s) => s.setYearGoal);
  const setYearGoalSteps = useHaru((s) => s.setYearGoalSteps);
  const addCity = useHaru((s) => s.addCity);
  const removeCity = useHaru((s) => s.removeCity);

  const [open, setOpen] = useState(false);
  const [log, setLog] = useState<Bubble[]>([]);
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  // 실제 응답을 만든 백엔드: groq(채팅 메인) | gemini | rule(키 없이 규칙) | null(아직 모름)
  const [engine, setEngine] = useState<"groq" | "gemini" | "rule" | null>(null);
  // 마지막 응답이 무료 한도 초과로 폴백됐는지: rpm(분당) | rpd(일일) | null
  const [limit, setLimit] = useState<"rpm" | "rpd" | null>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const push = (who: Bubble["who"], text: string) => setLog((l) => [...l, { who, text }]);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [log, busy]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const openChat = () => {
    setOpen(true);
    setTimeout(() => inputRef.current?.focus(), 60);
    if (log.length === 0) {
      push("ai", "안녕하세요. 오늘 일정 말해주면 정리해드릴게요. 예: ‘오후 3시에 치과 예약’");
    }
  };

  /** 구조화 액션을 스토어에 적용 — 실패 시 추가 안내 문구 반환 */
  async function applyAction(a: AiAction): Promise<string | null> {
    switch (a.type) {
      case "addTask":
        if (a.time) addTask(a.title, a.date ?? todayStr(), a.time);
        else addInboxItem(a.title, a.folder); // 시간 미정 → 보관함 (LLM 분류, 없으면 규칙 폴백)
        return null;
      case "moveTask":
        return moveTaskByTitle(a.match, a.time, a.date) ? null : "그 일정을 못 찾았어요. 정확한 이름으로 다시 말해줄래요?";
      case "deleteTask":
        return deleteTaskByTitle(a.match) ? null : "그 일정을 못 찾았어요. 정확한 이름으로 다시 말해줄래요?";
      case "checkTask":
        return checkTaskByTitle(a.match) ? null : "그 일정을 못 찾았어요.";
      case "uncheckTask":
        return uncheckTaskByTitle(a.match) ? null : "그 일정을 못 찾았어요.";
      case "renameTask":
        return renameTaskByTitle(a.match, a.title) ? null : "이름을 바꿀 일정을 못 찾았어요.";
      case "postponeTask":
        return postponeTaskByTitle(a.match) ? null : "미룰 일정을 못 찾았어요.";
      case "setMain":
        return setMainByTitle(a.match, a.main)
          ? null
          : (a.main ? "메인은 하루 3개까지예요. 하나 해제하고 다시 시도해줄래요?" : "그 일정을 못 찾았어요.");
      case "addSubTasks":
        return addSubTasksByTitle(a.match, a.items)
          ? null
          : "어느 일정을 쪼갤지 못 찾았어요. 일정 이름을 넣어 다시 말해줄래요?";
      case "setNote":
        return setNoteByTitle(a.match, a.note) ? null : "설명을 붙일 일정을 못 찾았어요.";
      case "setYearGoal":
        setYearGoal(a.goal);
        return null;
      case "setYearGoalSteps":
        setYearGoalSteps(a.steps);
        return null;
      case "deleteInbox":
        return deleteInboxByTitle(a.match) ? null : "보관함에서 그 항목을 못 찾았어요.";
      case "renameInbox":
        return renameInboxByTitle(a.match, a.title) ? null : "이름을 바꿀 보관함 항목을 못 찾았어요.";
      case "completeInbox":
        return completeInboxByTitle(a.match) ? null : "보관함에서 그 항목을 못 찾았어요.";
      case "scheduleInbox":
        return scheduleInboxByTitle(a.match, a.date ?? todayStr(), a.time)
          ? null
          : "보관함에서 그 항목을 못 찾았어요.";
      case "clearInbox": {
        const n = clearInbox();
        return n > 0 ? `보관함 ${n}개를 모두 비웠어요.` : "보관함이 이미 비어있어요.";
      }
      case "addCity": {
        try {
          const res = await fetch(`/api/geocode?name=${encodeURIComponent(a.name)}`);
          if (!res.ok) return `‘${a.name}’ 도시를 찾지 못했어요. 다른 이름으로 말해줄래요?`;
          const c: { name: string; lat: number; lon: number } = await res.json();
          return addCity(c) ? `${c.name} 날씨를 추가했어요. 위에서 넘겨보세요.` : `${c.name}은(는) 이미 등록돼 있어요.`;
        } catch {
          return "지오코딩에 실패했어요. 잠시 후 다시 시도해줘요.";
        }
      }
      case "removeCity":
        return removeCity(a.name) ? `${a.name} 날씨를 목록에서 뺐어요.` : `${a.name}은(는) 목록에 없어요.`;
    }
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const v = value.trim();
    if (!v || busy) return;
    setValue("");
    push("me", v);

    // 로그아웃 명령은 클라이언트에서 바로 처리 (AI 호출 없이)
    if (/로그\s*아웃|logout|sign\s*out/i.test(v)) {
      push("ai", "로그아웃할게요. 안녕히 가세요 👋");
      setTimeout(async () => {
        try { await supabase?.auth.signOut({ scope: "local" }); } catch {}
        location.reload();
      }, 600);
      return;
    }

    setBusy(true);
    try {
      const st = useHaru.getState();
      // 최근 기록(며칠에 무엇을 했는지) — 날짜 최신순으로 상한만큼
      const history = Object.entries(st.dayEvents)
        .flatMap(([date, evs]) => evs.map((ev) => ({ date, type: ev.type, title: ev.title })))
        .sort((a, b) => (a.date < b.date ? 1 : -1))
        .slice(0, HISTORY_MAX);
      const context: ChatContext = {
        tasks: st.tasks.map((t) => ({
          title: t.title, date: t.date, time: t.time, done: t.done, isMain: t.isMain,
          ...(t.note ? { note: t.note } : {}),
        })),
        inbox: st.inbox.map((i) => ({ title: i.title, folder: i.folder, done: i.done })),
        yearGoal: st.yearGoal,
        yearGoalSteps: st.yearGoalSteps,
        history,
      };
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: v, context }),
      });
      if (!res.ok) throw new Error(`ai ${res.status}`);
      const { reply, actions, engine: eng, limit: lim }: AiResult = await res.json();
      if (eng) setEngine(eng);
      setLimit(lim ?? null);
      // 무료 한도로 폴백됐으면 종류에 맞는 안내를 먼저 띄운다
      if (lim === "rpm") push("ai", "⏳ 분당 요청 한도를 넘었어요. 잠시 후 다시 시도해주세요.");
      else if (lim === "rpd") push("ai", "🚦 오늘 무료 AI 일일 한도를 다 썼어요. 내일 다시 이용할 수 있어요. (규칙 모드로 계속 도와드릴게요)");
      push("ai", reply);
      for (const a of actions ?? []) {
        const extra = await applyAction(a);
        if (extra) push("ai", extra);
      }
    } catch {
      push("ai", "연결이 잠시 불안정해요. 다시 말해줄래요?");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        className={`fab${open || hidden ? " hidden" : ""}`}
        onClick={openChat}
        aria-label="AI 대화 열기"
      >
        <svg
          className="fab-ic"
          viewBox="0 0 24 24"
          width="26"
          height="26"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M17 3a2.83 2.83 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z" />
          <path d="M15 5l4 4" />
        </svg>
      </button>

      {open && (
        <div className="chat" role="dialog" aria-label="AI 대화">
          <div className="chat-head">
            <div className="model-pill" title={
              limit === "rpd" ? "무료 일일 한도 초과 — 리셋 후 자동 복구. 지금은 규칙 모드로 동작"
              : limit === "rpm" ? "요청이 몰렸어요 — 잠시 후 자동 복구. 지금은 규칙 모드로 동작"
              : engine === "groq" ? "Groq 무료 API 연결됨 (Llama)"
              : engine === "gemini" ? "Gemini 무료 API 연결됨"
              : engine === "rule" ? "API 키 없음 — 규칙 기반으로 동작 중"
              : "Groq 무료 API (키 연결 시 활성화)"
            }>
              <span className={`engine-dot ${limit ? "warn" : engine === "groq" ? "groq" : engine ?? "idle"}`} aria-hidden />
              <span>{
                limit === "rpd" ? "일일 한도 초과"
                : limit === "rpm" ? "분당 한도 초과"
                : engine === "gemini" ? "Gemini"
                : engine === "rule" ? "오프라인 모드"
                : "Groq"
              }</span>
              <span className="engine-free">무료</span>
            </div>
            <button className="chat-x" onClick={() => setOpen(false)} aria-label="닫기">✕</button>
          </div>
          <div className="ai-log" ref={logRef}>
            {log.map((b, i) => <div key={i} className={`bub ${b.who}`}>{b.text}</div>)}
            {busy && (
              <div className="bub ai typing" aria-label="답변 작성 중" aria-live="polite">
                <span className="typing-dot" />
                <span className="typing-dot" />
                <span className="typing-dot" />
              </div>
            )}
          </div>
          <form className="ai-row" onSubmit={send} autoComplete="off">
            <input
              ref={inputRef}
              className="ai-input"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="예: 3시에 치과 예약 · 회의 2시로 미뤄줘 · 도쿄 날씨 추가"
            />
            <button className="ai-send" type="submit" aria-label="보내기" disabled={busy}>↑</button>
          </form>
        </div>
      )}
    </>
  );
}
