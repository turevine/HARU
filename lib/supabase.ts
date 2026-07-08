"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/*
 * 하루(Haru) Supabase 클라이언트 (브라우저).
 * 개인용 SPA라 클라이언트 사이드 인증 + RLS로 충분(서버/미들웨어 불필요).
 * 세션은 localStorage에 자동 저장돼 로그인 상태가 유지된다.
 *
 * env 없으면 supabase=null → 아직 연결 전에는 앱이 로컬(zustand) 모드로 동작.
 */
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const supabaseEnabled = Boolean(url && anon);

export const supabase: SupabaseClient | null = supabaseEnabled
  ? createClient(url!, anon!)
  : null;
