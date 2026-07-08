"use client";

import { supabase } from "./supabase";
import type { City, DayEvent, FolderKey, InboxItem, Task } from "./types";

/*
 * Supabase 데이터 계층 — 앱 타입(camelCase) ↔ DB 행(snake_case) 매핑 + CRUD.
 * 쓰기는 write-through(스토어가 로컬을 먼저 바꾸고, 여기로 비동기 반영).
 * supabase가 null이거나 userId가 없으면 no-op → 로그인 전/로컬 모드에서도 안전.
 */

// 실패해도 UI를 막지 않도록 fire-and-forget로 감싸되, 오류는 콘솔에 남긴다.
function fire(p: PromiseLike<{ error: unknown }>): void {
  Promise.resolve(p).then((r) => {
    if (r?.error) console.error("[haru] Supabase 쓰기 실패:", r.error);
  });
}

/* ── 매핑 ─────────────────────────────────────────────── */
type TaskRow = {
  id: string; user_id: string; title: string; date: string; time: string;
  done: boolean; is_main: boolean; note: string; sub: Task["sub"];
};
function taskRow(t: Task, userId: string): TaskRow {
  return { id: t.id, user_id: userId, title: t.title, date: t.date, time: t.time, done: t.done, is_main: t.isMain, note: t.note, sub: t.sub };
}
function rowTask(r: TaskRow): Task {
  return { id: r.id, title: r.title, date: r.date, time: r.time ?? "", done: !!r.done, isMain: !!r.is_main, note: r.note ?? "", sub: r.sub ?? [] };
}

type InboxRow = { id: string; user_id: string; title: string; folder: string; sub: InboxItem["sub"]; done: boolean };
function inboxRow(it: InboxItem, userId: string): InboxRow {
  return { id: it.id, user_id: userId, title: it.title, folder: it.folder, sub: it.sub, done: it.done };
}
function rowInbox(r: InboxRow): InboxItem {
  return { id: r.id, title: r.title, folder: (r.folder as FolderKey) ?? "etc", sub: r.sub ?? [], done: !!r.done };
}

type CityRow = { id: string; user_id: string; name: string; lat: number; lon: number; sort_order: number };
function rowCity(r: CityRow): City {
  return { id: r.id, name: r.name, lat: r.lat, lon: r.lon };
}

export type LoadedData = {
  tasks: Task[];
  inbox: InboxItem[];
  cities: City[];
  dayEvents: Record<string, DayEvent[]>;
  displayName: string;
  yearGoal: string;
  yearGoalSteps: string[];
  aiModel: "claude" | "gemini";
};

/** 로그인 후 사용자 전체 데이터 로드. RLS가 자동으로 본인 것만 필터. */
export async function dbLoadAll(userId: string): Promise<LoadedData | null> {
  if (!supabase) return null;
  const [tasks, inbox, cities, events, profile] = await Promise.all([
    supabase.from("tasks").select("*").order("created_at"),
    supabase.from("inbox_items").select("*").order("created_at"),
    supabase.from("cities").select("*").order("sort_order"),
    supabase.from("day_events").select("*").order("created_at"),
    supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
  ]);

  const dayEvents: Record<string, DayEvent[]> = {};
  for (const row of (events.data ?? []) as { date: string; event: DayEvent }[]) {
    (dayEvents[row.date] ??= []).push(row.event);
  }

  return {
    tasks: ((tasks.data ?? []) as TaskRow[]).map(rowTask),
    inbox: ((inbox.data ?? []) as InboxRow[]).map(rowInbox),
    cities: ((cities.data ?? []) as CityRow[]).map(rowCity),
    dayEvents,
    displayName: profile.data?.display_name ?? "",
    yearGoal: profile.data?.year_goal ?? "",
    yearGoalSteps: profile.data?.year_goal_steps ?? [],
    aiModel: profile.data?.ai_model ?? "gemini",
  };
}

/* ── 쓰기 ─────────────────────────────────────────────── */
export function dbUpsertTask(t: Task, userId: string | null): void {
  if (!supabase || !userId) return;
  fire(supabase.from("tasks").upsert(taskRow(t, userId)));
}
export function dbDeleteTask(id: string, userId: string | null): void {
  if (!supabase || !userId) return;
  fire(supabase.from("tasks").delete().eq("id", id));
}
export function dbUpsertInbox(it: InboxItem, userId: string | null): void {
  if (!supabase || !userId) return;
  fire(supabase.from("inbox_items").upsert(inboxRow(it, userId)));
}
export function dbDeleteInbox(id: string, userId: string | null): void {
  if (!supabase || !userId) return;
  fire(supabase.from("inbox_items").delete().eq("id", id));
}
export function dbInsertCity(c: City, userId: string | null, order: number): void {
  if (!supabase || !userId) return;
  fire(supabase.from("cities").insert({ id: c.id, user_id: userId, name: c.name, lat: c.lat, lon: c.lon, sort_order: order }));
}
export function dbDeleteCity(id: string, userId: string | null): void {
  if (!supabase || !userId) return;
  fire(supabase.from("cities").delete().eq("id", id));
}
export function dbInsertDayEvent(ev: DayEvent, date: string, userId: string | null): void {
  if (!supabase || !userId) return;
  fire(supabase.from("day_events").insert({ user_id: userId, date, event: ev }));
}
export function dbUpdateProfile(
  userId: string | null,
  patch: Partial<{ display_name: string; year_goal: string; year_goal_steps: string[]; ai_model: string }>,
): void {
  if (!supabase || !userId) return;
  fire(supabase.from("profiles").update(patch).eq("id", userId));
}
