"use client";

import { useEffect, useState } from "react";
import Auth from "@/components/Auth";
import Dashboard from "@/components/Dashboard";
import { useHaru } from "@/lib/store";
import { supabase, supabaseEnabled } from "@/lib/supabase";

/**
 * 세션 게이트: 로그인 상태면 데이터 로드 후 대시보드, 아니면 로그인 화면.
 * Supabase 미설정 시엔 로그인 화면(안내)만 노출.
 */
export default function AuthGate() {
  const [status, setStatus] = useState<"loading" | "in" | "out">("loading");
  const loadFromDb = useHaru((s) => s.loadFromDb);
  const reset = useHaru((s) => s.reset);

  useEffect(() => {
    if (!supabaseEnabled || !supabase) { setStatus("out"); return; }
    const client = supabase;

    const { data: sub } = client.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        const uid = session.user.id;
        const email = session.user.email ?? "";
        // onAuthStateChange 콜백 안에서 다른 supabase 호출 시 데드락 방지 → 다음 틱으로
        setTimeout(() => { loadFromDb(uid, email).then(() => setStatus("in")); }, 0);
      } else {
        reset();
        setStatus("out");
      }
    });
    return () => sub.subscription.unsubscribe();
  }, [loadFromDb, reset]);

  if (status === "loading") return <div className="app" aria-busy="true" />;
  if (status === "out") return <Auth />;
  return <Dashboard />;
}
