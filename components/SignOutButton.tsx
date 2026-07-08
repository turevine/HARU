"use client";

import { supabase } from "@/lib/supabase";

/** 로그아웃 — 로컬 세션 제거 후 새로고침으로 확실히 로그인 화면으로 */
export default function SignOutButton() {
  if (!supabase) return null;
  const client = supabase;

  async function logout() {
    try {
      await client.auth.signOut({ scope: "local" });
    } catch {
      // 무시 — 로컬 세션은 아래 새로고침으로 정리됨
    }
    location.reload();
  }

  return (
    <button className="signout" onClick={logout}>로그아웃</button>
  );
}
