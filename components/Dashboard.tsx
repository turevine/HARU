"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import ChatFab from "@/components/ChatFab";
import DaySheet from "@/components/DaySheet";
import GoalCard from "@/components/GoalCard";
import InboxView from "@/components/InboxView";
import Masthead from "@/components/Masthead";
import MonthView from "@/components/MonthView";
import Tabs, { type View } from "@/components/Tabs";
import TaskDetailSheet from "@/components/TaskDetailSheet";
import TodayView from "@/components/TodayView";
import WeatherStrip from "@/components/WeatherStrip";
import WeekView from "@/components/WeekView";
import { useMounted } from "@/lib/hooks";
import { MAX_MAIN_PER_DAY } from "@/lib/store";
import { useWeather } from "@/lib/useWeather";

// 전체화면 오버레이는 열 때만 로드 — 초기 번들에서 제외
const NightBriefing = dynamic(() => import("@/components/night/NightBriefing"), { ssr: false });
const DayReport = dynamic(() => import("@/components/DayReport"), { ssr: false });

export default function Dashboard() {
  const mounted = useMounted();
  const [tab, setTab] = useState<View>("today");
  const [sheetDate, setSheetDate] = useState<string | null>(null);
  const [taskId, setTaskId] = useState<string | null>(null);
  const [reportDate, setReportDate] = useState<string | null>(null);
  const [nightOpen, setNightOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number>(0);
  const weather = useWeather();

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (nightOpen) setNightOpen(false);
      else if (reportDate) setReportDate(null);
      else if (taskId) setTaskId(null);
      else if (sheetDate) setSheetDate(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [nightOpen, reportDate, taskId, sheetDate]);

  // persist된 스토어 hydration 후에만 본문 렌더 (SSR mismatch 방지)
  if (!mounted) return <div className="app" aria-busy="true" />;

  return (
    <>
      <div className="app">
        <Masthead weather={weather.list} onOpenNight={() => setNightOpen(true)} />
        <div className="wx-goal-row">
          <WeatherStrip weather={weather.list} loading={weather.loading} />
          <GoalCard />
        </div>
        <Tabs tab={tab} onChange={setTab} />
        <main>
          {tab === "today" && (
            <section className="view">
              <TodayView
                onOpenDay={setSheetDate}
                onOpenTask={setTaskId}
                onMainLimit={() => showToast(`메인 일정은 하루 ${MAX_MAIN_PER_DAY}개까지예요. 하나 빼고 다시 정해볼까요?`)}
              />
            </section>
          )}
          {tab === "week" && (
            <section className="view"><WeekView onOpenDay={setSheetDate} onOpenTask={setTaskId} /></section>
          )}
          {tab === "month" && (
            <section className="view"><MonthView onOpenDay={setSheetDate} /></section>
          )}
          {tab === "inbox" && (
            <section className="view"><InboxView /></section>
          )}
        </main>
      </div>

      <ChatFab hidden={nightOpen} />
      {sheetDate && (
        <DaySheet
          date={sheetDate}
          onClose={() => setSheetDate(null)}
          onOpenTask={(id) => { setSheetDate(null); setTaskId(id); }}
          onOpenReport={(d) => { setSheetDate(null); setReportDate(d); }}
        />
      )}
      {taskId && <TaskDetailSheet taskId={taskId} onClose={() => setTaskId(null)} />}
      {reportDate && <DayReport date={reportDate} onClose={() => setReportDate(null)} />}
      {nightOpen && <NightBriefing onClose={() => setNightOpen(false)} />}
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}
