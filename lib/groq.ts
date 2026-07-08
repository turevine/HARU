// 서버 전용 모듈 — app/api/ai/route.ts(채팅)에서만 import.
/*
 * Groq 백엔드 (무료 티어 · 채팅 전용).
 * console.groq.com 에서 발급한 GROQ_API_KEY 를 .env.local 에 넣으면 활성화된다.
 * 오픈모델(Llama 등)을 LPU로 매우 빠르게 돌린다. 무료 한도가 Gemini보다 훨씬 넉넉해
 * 채팅은 Groq를 메인으로 쓰고, brief/night 등 나머지 AI는 계속 Gemini(lib/gemini.ts).
 * 키가 없거나 호출 실패 시 route.ts 가 규칙 파서(lib/ai.ts)로 폴백한다.
 */
import { groq } from "@ai-sdk/groq";
import { runChat } from "./chat-engine";
import type { AiResult, ChatContext } from "./types";

// 기본 모델: gpt-oss-120b — 14개 도구 호출과 질문 답변 모두 안정적(실측 검증).
// llama-3.3-70b은 질문을 도구로 오인/간헐적 tool_use_failed가 있어 제외. 변경은 HARU_GROQ_MODEL로.
const MODEL_ID = process.env.HARU_GROQ_MODEL ?? "openai/gpt-oss-120b";

export function groqEnabled(): boolean {
  return !!process.env.GROQ_API_KEY;
}

export function runGroq(
  message: string,
  ctx: { todayStr: string; context?: ChatContext },
): Promise<AiResult> {
  return runChat(groq(MODEL_ID), "groq", message, ctx);
}
