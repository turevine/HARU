"use client";

import { create } from "zustand";
import { folderOf } from "./ai";
import {
  dbDeleteCity, dbDeleteInbox, dbDeleteTask, dbInsertCity, dbInsertDayEvent,
  dbLoadAll, dbUpdateProfile, dbUpsertInbox, dbUpsertTask,
} from "./db";
import { addDays, todayStr } from "./dates";
import { nowHHmm } from "./time";
import type { AiModel, City, DayEvent, FolderKey, InboxItem, SubItem, Task } from "./types";

/* ────────────────────────────────────────────────────────────────
 * Supabase 백엔드 스토어.
 * 로컬(zustand)을 즉시 갱신(낙관적) + Supabase로 write-through (lib/db.ts).
 * 로그인 시 loadFromDb로 채우고, 로그아웃 시 reset. 회원가입 계정은 빈 상태.
 * 액션 시그니처는 이전과 동일 → 컴포넌트 무수정.
 * ──────────────────────────────────────────────────────────────── */

export const MAX_MAIN_PER_DAY = 3;

// crypto.randomUUID는 Safari 15.4 미만·비보안 컨텍스트엔 없어서, 구형 macOS
// 사파리에서 일정 추가 시 예외가 나 "추가가 안 되는" 증상이 있었다. 없으면
// getRandomValues 기반, 그것도 없으면 시각+난수로 폴백해 어디서든 동작하게 한다.
const uid = (): string => {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
    if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
      const b = crypto.getRandomValues(new Uint8Array(16));
      b[6] = (b[6] & 0x0f) | 0x40;
      b[8] = (b[8] & 0x3f) | 0x80;
      const h = [...b].map((x) => x.toString(16).padStart(2, "0"));
      return `${h.slice(0, 4).join("")}-${h.slice(4, 6).join("")}-${h.slice(6, 8).join("")}-${h.slice(8, 10).join("")}-${h.slice(10, 16).join("")}`;
    }
  } catch {}
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
};

function T(time: string, title: string, date: string, extra: Partial<Task> = {}): Task {
  return { id: uid(), title, date, time, done: false, isMain: false, note: "", sub: [], ...extra };
}

function IB(title: string, folder?: FolderKey): InboxItem {
  return { id: uid(), title, folder: folder ?? folderOf(title), sub: [], done: false };
}

type HaruStore = {
  userId: string | null;
  /** 로그인한 계정 이메일 — 어떤 계정인지 식별용 */
  email: string;
  /** 사용자가 정한 표시 이름 (없으면 이메일로 대체 표시) */
  displayName: string;
  loaded: boolean;
  tasks: Task[];
  inbox: InboxItem[];
  cities: City[];
  /** 날짜별 변경 로그 — 밤 브리핑의 원천 (spec §6) */
  dayEvents: Record<string, DayEvent[]>;
  aiModel: AiModel;
  /** 올해의 목표 — 항상 보이는 상단 카드 (spec 확장) */
  yearGoal: string;
  /** 올해의 목표 하위 단계 */
  yearGoalSteps: string[];

  loadFromDb: (userId: string, email?: string) => Promise<void>;
  reset: () => void;

  log: (ev: DayEvent) => void;
  /** 표시 이름 변경 (프로필에 저장) */
  setDisplayName: (name: string) => void;
  setYearGoal: (goal: string) => void;
  setYearGoalSteps: (steps: string[]) => void;
  toggleTask: (id: string) => void;
  setTaskDone: (id: string, done: boolean) => void;
  /** 메인 지정 토글. 하루 3개 초과면 false */
  toggleMain: (id: string) => boolean;
  addTask: (title: string, date: string, time: string) => void;
  removeTask: (id: string) => void;
  setTaskTime: (id: string, time: string) => void;
  /** id로 시간·날짜 이동 (수동 편집) — 있는 값만 반영 */
  moveTask: (id: string, time?: string, date?: string) => void;
  /** id로 제목 편집 (수동) */
  renameTask: (id: string, title: string) => void;
  /** id로 상세 설명 설정 (수동) */
  setNote: (id: string, note: string) => void;
  /** id로 하위 체크리스트 한 줄 추가 (수동) */
  addSubTask: (id: string, title: string) => void;
  /** id로 하위 체크리스트 한 줄 삭제 (수동) */
  removeSubTask: (id: string, subId: string) => void;
  deleteTaskByTitle: (match: string) => boolean;
  /** 제목 매칭으로 시간/날짜 이동 (AI 전용) — 있는 값만 반영 */
  moveTaskByTitle: (match: string, time?: string, date?: string) => boolean;
  checkTaskByTitle: (match: string) => boolean;
  /** 제목 매칭으로 완료 취소 (AI 전용) */
  uncheckTaskByTitle: (match: string) => boolean;
  /** 제목 매칭으로 제목 편집 (AI 전용) */
  renameTaskByTitle: (match: string, title: string) => boolean;
  /** 제목 매칭으로 내일로 미루기 (AI 전용) */
  postponeTaskByTitle: (match: string) => boolean;
  /** 제목 매칭으로 메인 지정/해제 (AI 전용) — 하루 3개 초과 지정 시 false */
  setMainByTitle: (match: string, main: boolean) => boolean;
  /** 일정 하위 체크리스트 추가 (AI 전용) — spec §3.4 */
  addSubTasksByTitle: (match: string, items: string[]) => boolean;
  /** 일정 상세 설명 설정 (AI 전용) */
  setNoteByTitle: (match: string, note: string) => boolean;
  /** 일정 하위 항목 체크 토글 (+ 부모 완료 연동) */
  toggleTaskSub: (taskId: string, subId: string) => void;
  /** 오늘 → 내일로 이월 (시간은 비움) */
  postponeTask: (id: string) => void;
  /** 일정 → 보관함으로 이동 + 자동 폴더링 */
  taskToInbox: (id: string) => void;
  /** 내일 일정 추가 — 같은 제목이 있으면 시간만 갱신 (spec §6 STEP 4) */
  addTomorrow: (title: string, time: string) => void;
  addInboxItem: (title: string, folder?: FolderKey) => void;
  removeInboxItem: (id: string) => void;
  /** 보관함 항목 제목 편집(수동) — 편집 시 폴더 자동 재분류 */
  renameInboxItem: (id: string, title: string) => void;
  /** 제목 매칭으로 보관함 항목 제목 편집(AI) — 편집 시 폴더 자동 재분류 */
  renameInboxByTitle: (match: string, title: string) => boolean;
  /** 보관함 항목 완료 — 오늘 날짜·현재 시각의 완료 일정으로 기록하고 보관함에서 제거 */
  completeInboxItem: (id: string) => void;
  /** 제목 매칭으로 보관함 항목 삭제 (AI 전용) */
  deleteInboxByTitle: (match: string) => boolean;
  /** 제목 매칭으로 보관함 항목 완료 (AI 전용) — 오늘 완료 일정으로 기록 */
  completeInboxByTitle: (match: string) => boolean;
  /** 보관함 항목을 날짜·시간이 있는 일정으로 배치 + 보관함에서 제거 (AI 전용) — 하위항목 승계 */
  scheduleInboxByTitle: (match: string, date: string, time: string) => boolean;
  /** id로 보관함 항목을 일정으로 배치 (수동) — 하위항목 승계 */
  scheduleInbox: (id: string, date: string, time: string) => void;
  /** 보관함 전체 비우기 (AI 전용) — 삭제한 개수 반환 */
  clearInbox: () => number;
  toggleSub: (itemId: string, subId: string) => void;
  addCity: (c: { name: string; lat: number; lon: number }) => boolean;
  removeCity: (name: string) => boolean;
  setAiModel: (m: AiModel) => void;
};

/**
 * 제목으로 일정 찾기 — 오늘만이 아니라 모든 날짜에서 찾되, 오늘에서 가까운 것을 우선.
 * 정확 일치를 먼저 보고, 없으면 느슨한 포함 매칭으로 넓힌다. (AI 편집/삭제/조회 공용)
 */
function findTask(tasks: Task[], match: string): Task | undefined {
  if (!match) return undefined;
  const today = todayStr();
  const dist = (t: Task) =>
    Math.abs((Date.parse(t.date) - Date.parse(today)) / 86_400_000) || 0;
  const closest = (a: Task, b: Task) => dist(a) - dist(b);

  const exact = tasks.filter((t) => t.title === match).sort(closest);
  if (exact.length) return exact[0];
  const fuzzy = tasks
    .filter((t) => t.title.includes(match) || match.includes(t.title))
    .sort(closest);
  return fuzzy[0];
}

/** 제목으로 보관함 항목 찾기 — 정확 일치 우선, 없으면 느슨한 포함 매칭 */
function findInbox(inbox: InboxItem[], match: string): InboxItem | undefined {
  if (!match) return undefined;
  return (
    inbox.find((i) => i.title === match) ??
    inbox.find((i) => i.title.includes(match) || match.includes(i.title))
  );
}

export const useHaru = create<HaruStore>()((set, get) => {
  // 로컬 상태 변경 후 해당 엔티티를 Supabase로 반영하는 도우미
  const syncTask = (id: string) => {
    const t = get().tasks.find((x) => x.id === id);
    if (t) dbUpsertTask(t, get().userId);
  };
  const syncInbox = (id: string) => {
    const it = get().inbox.find((x) => x.id === id);
    if (it) dbUpsertInbox(it, get().userId);
  };

  return {
    userId: null,
    email: "",
    displayName: "",
    loaded: false,
    tasks: [],
    inbox: [],
    cities: [],
    dayEvents: {},
    aiModel: "gemini",
    yearGoal: "",
    yearGoalSteps: [],

    async loadFromDb(userId, email = "") {
      const data = await dbLoadAll(userId);
      if (!data) { set({ userId, email, loaded: true }); return; }
      set({
        userId,
        email,
        displayName: data.displayName,
        loaded: true,
        tasks: data.tasks,
        inbox: data.inbox,
        cities: data.cities,
        dayEvents: data.dayEvents,
        yearGoal: data.yearGoal,
        yearGoalSteps: data.yearGoalSteps,
        aiModel: data.aiModel,
      });
    },

    reset() {
      set({ userId: null, email: "", displayName: "", loaded: false, tasks: [], inbox: [], cities: [], dayEvents: {}, yearGoal: "", yearGoalSteps: [] });
    },

    setDisplayName(name) {
      const trimmed = name.trim();
      set({ displayName: trimmed });
      dbUpdateProfile(get().userId, { display_name: trimmed });
    },

    log(ev) {
      const t = todayStr();
      set((s) => ({ dayEvents: { ...s.dayEvents, [t]: [...(s.dayEvents[t] ?? []), ev] } }));
      dbInsertDayEvent(ev, t, get().userId);
    },

    setYearGoal(goal) {
      set({ yearGoal: goal });
      dbUpdateProfile(get().userId, { year_goal: goal });
    },

    setYearGoalSteps(steps) {
      set({ yearGoalSteps: steps });
      dbUpdateProfile(get().userId, { year_goal_steps: steps });
    },

    toggleTask(id) {
      // 부모를 토글하면 하위도 일괄 동기화 (spec §3.4 완료 연동)
      set((s) => ({
        tasks: s.tasks.map((x) => {
          if (x.id !== id) return x;
          const done = !x.done;
          return { ...x, done, sub: x.sub.map((sb) => ({ ...sb, done })) };
        }),
      }));
      syncTask(id);
    },

    setTaskDone(id, done) {
      set((s) => ({
        tasks: s.tasks.map((x) =>
          x.id === id ? { ...x, done, sub: x.sub.map((sb) => ({ ...sb, done })) } : x,
        ),
      }));
      syncTask(id);
    },

    toggleMain(id) {
      const task = get().tasks.find((x) => x.id === id);
      if (!task) return true;
      if (!task.isMain) {
        const cnt = get().tasks.filter((x) => x.date === task.date && x.isMain).length;
        if (cnt >= MAX_MAIN_PER_DAY) return false;
      }
      set((s) => ({ tasks: s.tasks.map((x) => (x.id === id ? { ...x, isMain: !x.isMain } : x)) }));
      syncTask(id);
      return true;
    },

    addTask(title, date, time) {
      const task = T(time, title, date);
      set((s) => ({ tasks: [...s.tasks, task] }));
      dbUpsertTask(task, get().userId);
      if (date === todayStr()) get().log({ type: "add", title, time });
    },

    removeTask(id) {
      set((s) => ({ tasks: s.tasks.filter((x) => x.id !== id) }));
      dbDeleteTask(id, get().userId);
    },

    setTaskTime(id, time) {
      set((s) => ({ tasks: s.tasks.map((x) => (x.id === id ? { ...x, time } : x)) }));
      syncTask(id);
    },

    moveTask(id, time, date) {
      const task = get().tasks.find((x) => x.id === id);
      if (!task) return;
      const newTime = time ?? task.time;
      const newDate = date ?? task.date;
      if (newTime === task.time && newDate === task.date) return;
      set((s) => ({ tasks: s.tasks.map((x) => (x.id === id ? { ...x, time: newTime, date: newDate } : x)) }));
      syncTask(id);
      const changedTime = newTime !== task.time;
      get().log({ type: "move", title: task.title, from: task.time || "미정", to: changedTime ? (newTime || "미정") : newDate });
    },

    renameTask(id, title) {
      const next = title.trim();
      if (!next) return;
      set((s) => ({ tasks: s.tasks.map((x) => (x.id === id ? { ...x, title: next } : x)) }));
      syncTask(id);
    },

    setNote(id, note) {
      set((s) => ({ tasks: s.tasks.map((x) => (x.id === id ? { ...x, note } : x)) }));
      syncTask(id);
    },

    addSubTask(id, title) {
      const next = title.trim();
      if (!next) return;
      const sub: SubItem = { id: uid(), title: next, done: false };
      set((s) => ({
        tasks: s.tasks.map((x) => (x.id === id ? { ...x, sub: [...x.sub, sub], done: false } : x)),
      }));
      syncTask(id);
    },

    removeSubTask(id, subId) {
      set((s) => ({
        tasks: s.tasks.map((x) => {
          if (x.id !== id) return x;
          const sub = x.sub.filter((sb) => sb.id !== subId);
          // 남은 하위가 모두 완료면 부모도 완료 반영 (일관성)
          const done = sub.length > 0 ? sub.every((sb) => sb.done) : x.done;
          return { ...x, sub, done };
        }),
      }));
      syncTask(id);
    },

    deleteTaskByTitle(match) {
      const task = findTask(get().tasks, match);
      if (!task) return false;
      set((s) => ({ tasks: s.tasks.filter((x) => x.id !== task.id) }));
      dbDeleteTask(task.id, get().userId);
      get().log({ type: "delete", title: task.title, time: task.time });
      return true;
    },

    moveTaskByTitle(match, time, date) {
      const task = findTask(get().tasks, match);
      if (!task) return false;
      const newTime = time ?? task.time;
      const newDate = date ?? task.date;
      set((s) => ({ tasks: s.tasks.map((x) => (x.id === task.id ? { ...x, time: newTime, date: newDate } : x)) }));
      syncTask(task.id);
      // 시간이 바뀌면 시간 이동으로, 날짜만 바뀌면 날짜 표기로 기록
      const changedTime = newTime !== task.time;
      get().log({ type: "move", title: task.title, from: task.time || "미정", to: changedTime ? newTime : newDate });
      return true;
    },

    checkTaskByTitle(match) {
      const task = findTask(get().tasks, match);
      if (!task) return false;
      get().setTaskDone(task.id, true);
      get().log({ type: "check", title: task.title });
      return true;
    },

    uncheckTaskByTitle(match) {
      const task = findTask(get().tasks, match);
      if (!task) return false;
      get().setTaskDone(task.id, false);
      return true;
    },

    renameTaskByTitle(match, title) {
      const next = title.trim();
      if (!next) return false;
      const task = findTask(get().tasks, match);
      if (!task) return false;
      set((s) => ({ tasks: s.tasks.map((x) => (x.id === task.id ? { ...x, title: next } : x)) }));
      syncTask(task.id);
      return true;
    },

    postponeTaskByTitle(match) {
      const task = findTask(get().tasks, match);
      if (!task) return false;
      get().postponeTask(task.id);
      return true;
    },

    setMainByTitle(match, main) {
      const task = findTask(get().tasks, match);
      if (!task) return false;
      if (task.isMain === main) return true; // 이미 원하는 상태
      // toggleMain은 하루 3개 제한을 지켜줌(지정 시 초과면 false)
      return get().toggleMain(task.id);
    },

    addSubTasksByTitle(match, items) {
      const task = findTask(get().tasks, match);
      if (!task || items.length === 0) return false;
      const newSubs: SubItem[] = items.map((title) => ({ id: uid(), title, done: false }));
      set((s) => ({
        tasks: s.tasks.map((x) =>
          x.id === task.id ? { ...x, sub: [...x.sub, ...newSubs], done: false } : x,
        ),
      }));
      syncTask(task.id);
      return true;
    },

    setNoteByTitle(match, note) {
      const task = findTask(get().tasks, match);
      if (!task) return false;
      set((s) => ({ tasks: s.tasks.map((x) => (x.id === task.id ? { ...x, note } : x)) }));
      syncTask(task.id);
      return true;
    },

    toggleTaskSub(taskId, subId) {
      set((s) => ({
        tasks: s.tasks.map((x) => {
          if (x.id !== taskId) return x;
          const sub = x.sub.map((sb) => (sb.id === subId ? { ...sb, done: !sb.done } : sb));
          // 하위가 모두 완료면 부모도 완료, 하나라도 남으면 부모 미완료
          const done = sub.length > 0 && sub.every((sb) => sb.done);
          return { ...x, sub, done };
        }),
      }));
      syncTask(taskId);
    },

    postponeTask(id) {
      const task = get().tasks.find((x) => x.id === id);
      if (!task) return;
      const tomorrow = addDays(todayStr(), 1);
      set((s) => ({
        tasks: s.tasks.map((x) => (x.id === id ? { ...x, date: tomorrow, time: "", done: false } : x)),
      }));
      syncTask(id);
      get().log({ type: "postpone", title: task.title });
    },

    taskToInbox(id) {
      const task = get().tasks.find((x) => x.id === id);
      if (!task) return;
      const item = IB(task.title);
      set((s) => ({
        tasks: s.tasks.filter((x) => x.id !== id),
        inbox: [...s.inbox, item],
      }));
      dbDeleteTask(id, get().userId);
      dbUpsertInbox(item, get().userId);
      get().log({ type: "inbox", title: task.title });
    },

    addTomorrow(title, time) {
      const tomorrow = addDays(todayStr(), 1);
      const existing = get().tasks.find((x) => x.date === tomorrow && x.title === title);
      if (existing) {
        if (time) get().setTaskTime(existing.id, time);
        return;
      }
      const task = T(time, title, tomorrow);
      set((s) => ({ tasks: [...s.tasks, task] }));
      dbUpsertTask(task, get().userId);
    },

    addInboxItem(title, folder) {
      const item = IB(title, folder);
      set((s) => ({ inbox: [...s.inbox, item] }));
      dbUpsertInbox(item, get().userId);
      get().log({ type: "inbox", title });
    },

    removeInboxItem(id) {
      set((s) => ({ inbox: s.inbox.filter((x) => x.id !== id) }));
      dbDeleteInbox(id, get().userId);
    },

    renameInboxItem(id, title) {
      const next = title.trim();
      if (!next) return;
      // 제목을 바꾸면 폴더도 자동 재분류(folderOf) — 규칙 기반 자동 분류
      set((s) => ({
        inbox: s.inbox.map((x) => (x.id === id ? { ...x, title: next, folder: folderOf(next) } : x)),
      }));
      syncInbox(id);
    },

    renameInboxByTitle(match, title) {
      const item = findInbox(get().inbox, match);
      if (!item) return false;
      get().renameInboxItem(item.id, title);
      return true;
    },

    completeInboxItem(id) {
      const item = get().inbox.find((x) => x.id === id);
      if (!item) return;
      // 보관함 항목을 '오늘' 날짜·현재 시각에 '완료된' 일정으로 남긴다.
      // → 오늘 타임라인·그날 마무리에 "몇 시에 완료" 흔적이 뜬다(성취 기록).
      const today = todayStr();
      const time = nowHHmm();
      const task = T(time, item.title, today, {
        done: true,
        sub: item.sub.map((sb) => ({ ...sb, done: true })),
      });
      set((s) => ({
        tasks: [...s.tasks, task],
        inbox: s.inbox.filter((x) => x.id !== id),
      }));
      dbUpsertTask(task, get().userId);
      dbDeleteInbox(id, get().userId);
      get().log({ type: "check", title: item.title });
    },

    deleteInboxByTitle(match) {
      const item = findInbox(get().inbox, match);
      if (!item) return false;
      get().removeInboxItem(item.id);
      return true;
    },

    completeInboxByTitle(match) {
      const item = findInbox(get().inbox, match);
      if (!item) return false;
      get().completeInboxItem(item.id); // 완료 = 오늘 완료 일정으로 기록 후 보관함에서 정리
      return true;
    },

    scheduleInboxByTitle(match, date, time) {
      const item = findInbox(get().inbox, match);
      if (!item) return false;
      // 보관함 항목의 하위 체크리스트를 그대로 승계해 일정으로 옮긴다.
      const task = T(time, item.title, date, { sub: item.sub });
      set((s) => ({
        tasks: [...s.tasks, task],
        inbox: s.inbox.filter((x) => x.id !== item.id),
      }));
      dbUpsertTask(task, get().userId);
      dbDeleteInbox(item.id, get().userId);
      if (date === todayStr()) get().log({ type: "add", title: item.title, time });
      return true;
    },

    scheduleInbox(id, date, time) {
      const item = get().inbox.find((x) => x.id === id);
      if (!item) return;
      const task = T(time, item.title, date, { sub: item.sub });
      set((s) => ({
        tasks: [...s.tasks, task],
        inbox: s.inbox.filter((x) => x.id !== id),
      }));
      dbUpsertTask(task, get().userId);
      dbDeleteInbox(id, get().userId);
      if (date === todayStr()) get().log({ type: "add", title: item.title, time });
    },

    clearInbox() {
      const ids = get().inbox.map((x) => x.id);
      if (ids.length === 0) return 0;
      set({ inbox: [] });
      for (const id of ids) dbDeleteInbox(id, get().userId);
      return ids.length;
    },

    toggleSub(itemId, subId) {
      const item = get().inbox.find((x) => x.id === itemId);
      if (!item) return;
      const sub = item.sub.map((x) => (x.id === subId ? { ...x, done: !x.done } : x));
      // 하위를 전부 체크하면 = 완료 → 오늘 완료 일정으로 기록하고 보관함에서 정리한다.
      if (sub.length > 0 && sub.every((x) => x.done)) {
        get().completeInboxItem(itemId);
        return;
      }
      set((s) => ({ inbox: s.inbox.map((x) => (x.id === itemId ? { ...x, sub } : x)) }));
      syncInbox(itemId);
    },

    addCity(c) {
      if (get().cities.some((x) => x.name === c.name)) return false;
      const city: City = { id: uid(), ...c };
      set((s) => ({ cities: [...s.cities, city] }));
      dbInsertCity(city, get().userId, get().cities.length);
      return true;
    },

    removeCity(name) {
      const hit = get().cities.find((x) => x.name === name || x.name.includes(name));
      if (!hit) return false;
      set((s) => ({ cities: s.cities.filter((x) => x.id !== hit.id) }));
      dbDeleteCity(hit.id, get().userId);
      return true;
    },

    setAiModel(m) {
      set({ aiModel: m });
      dbUpdateProfile(get().userId, { ai_model: m });
    },
  };
});
