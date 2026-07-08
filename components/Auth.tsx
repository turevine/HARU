"use client";

import { useState } from "react";
import { supabase, supabaseEnabled } from "@/lib/supabase";

/** 로그인 / 회원가입 (이메일 + 비밀번호) — spec §10 */
export default function Auth() {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) { setMsg("Supabase 설정이 없어요."); return; }
    setBusy(true);
    setMsg(null);
    try {
      if (mode === "up") {
        const { data, error } = await supabase.auth.signUp({ email: email.trim(), password: pw });
        if (error) throw error;
        if (!data.session) setMsg("확인 메일을 보냈어요. 메일의 링크로 인증한 뒤 로그인해 주세요.");
        // 세션이 바로 오면 onAuthStateChange가 대시보드로 전환
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: pw });
        if (error) throw error;
      }
    } catch (err) {
      const m = err instanceof Error ? err.message : "문제가 생겼어요.";
      setMsg(
        /invalid login/i.test(m) ? "이메일이나 비밀번호가 맞지 않아요." :
        /not confirmed/i.test(m) ? "아직 이메일 인증이 안 됐어요. 메일함을 확인해 주세요." :
        /already registered/i.test(m) ? "이미 가입된 이메일이에요. 로그인해 주세요." :
        m,
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <div className="auth-brand">
          <span className="auth-dot" aria-hidden />
          <span>하루</span>
        </div>
        <h1 className="auth-title">{mode === "in" ? "다시 오신 걸 환영해요" : "하루를 시작해요"}</h1>
        <p className="auth-sub">날씨와 스케줄을 한 화면에서. 말로 정리하는 나만의 대시보드.</p>

        <form className="auth-form" onSubmit={submit}>
          <label className="auth-field">
            <span>이메일</span>
            <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </label>
          <label className="auth-field">
            <span>비밀번호</span>
            <input type="password" autoComplete={mode === "in" ? "current-password" : "new-password"} required minLength={6} value={pw} onChange={(e) => setPw(e.target.value)} placeholder="6자 이상" />
          </label>
          {msg && <p className="auth-msg">{msg}</p>}
          <button className="auth-submit" type="submit" disabled={busy || !supabaseEnabled}>
            {busy ? "잠시만요…" : mode === "in" ? "로그인" : "회원가입"}
          </button>
        </form>

        <button className="auth-switch" onClick={() => { setMode(mode === "in" ? "up" : "in"); setMsg(null); }}>
          {mode === "in" ? "계정이 없어요 · 회원가입" : "이미 계정이 있어요 · 로그인"}
        </button>
      </div>
    </div>
  );
}
