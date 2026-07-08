// 서버 전용 모듈 — app/api/brief, app/api/night-summary 에서 import(브라우저 번들 제외).
import { google } from "@ai-sdk/google";
import { generateText } from "ai";

/* ────────────────────────────────────────────────────────────────
 * Gemini 백엔드 (무료 티어 · BYOK).
 * Google AI Studio에서 발급한 GOOGLE_GENERATIVE_AI_API_KEY 를 .env.local 에 넣으면
 * 활성화된다. 채팅(/api/ai)은 Groq(lib/groq.ts)를 메인으로 쓰고, 여기 Gemini는
 * 날짜 밑 한 줄 브리핑(brief)과 하루 마무리(night-summary) 등 앱 곳곳에서 쓴다.
 * ──────────────────────────────────────────────────────────────── */

// flash-lite: 무료 티어 일일 한도가 flash보다 큼. 더 똑똑하게 쓰려면 HARU_GEMINI_MODEL 지정.
const MODEL_ID = process.env.HARU_GEMINI_MODEL ?? "gemini-2.5-flash-lite";

export function geminiEnabled(): boolean {
  return !!process.env.GOOGLE_GENERATIVE_AI_API_KEY;
}

/** 아침(시계 밑) 한 줄 브리핑 — 시간대별 톤, 계획 바뀔 때마다 재생성 (spec §3.1) */
export async function runBrief(ctx: {
  bucket: string; // 아침 | 점심 | 저녁 | 밤
  todayStr: string;
  current?: string; // 지금 진행 중 일정
  next?: string; // 다음 일정(시간 포함)
  mains: number;
  rainCities: string[];
}): Promise<string> {
  const { text } = await generateText({
    model: google(MODEL_ID),
    system: [
      "너는 '하루' 대시보드의 비서야. ADHD 사용자를 위한 따뜻하고 담백한 한 줄 브리핑을 쓴다.",
      "규칙: 1~2문장, 한국어. 압박·훈계 금지. 이모지 최대 1개. 과장·클리셰 금지.",
      `지금 시간대는 '${ctx.bucket}'이야. 인사말을 그 시간대에 맞춰(아침/점심/저녁/밤) 자연스럽게 시작해.`,
      "주어진 정보(현재/다음 일정, 메인 개수, 비 오는 도시)만 활용하고 없는 사실은 지어내지 마.",
    ].join("\n"),
    prompt: [
      ctx.current ? `지금 진행 중: ${ctx.current}` : "지금 진행 중인 일정 없음",
      ctx.next ? `다음 일정: ${ctx.next}` : "다음 일정 없음",
      `오늘 메인 일정 수: ${ctx.mains}`,
      ctx.rainCities.length ? `비 소식 도시: ${ctx.rainCities.join(", ")}` : "비 소식 없음",
    ].join("\n"),
  });
  return text.trim();
}

/** 밤 브리핑 총평 — kind: "stats"(STEP3) | "report"(STEP5) */
export async function runNightSummary(ctx: {
  kind: "stats" | "report";
  done: number;
  changed: number;
  moved?: number;
  tomorrowCount?: number;
}): Promise<string> {
  const { text } = await generateText({
    model: google(MODEL_ID),
    system: [
      "너는 '하루' 대시보드의 비서야. 하루를 마무리하는 사용자에게 따뜻한 총평을 건넨다.",
      "톤: ADHD 지지, 압박·비판·죄책감 금지. 못한 일도 탓하지 않는다. 1~2문장, 한국어, 이모지 최대 1개.",
      ctx.kind === "report" ? "마지막 마무리 인사. 내일을 미리 준비한 걸 다정하게 칭찬하고 편히 쉬라고 해." : "하루 통계를 짧게 격려로 감싸.",
    ].join("\n"),
    prompt: [
      `해낸 일: ${ctx.done}개`,
      `변동된 일(추가·이동·삭제): ${ctx.changed}번`,
      ctx.moved != null ? `보관·이동: ${ctx.moved}개` : "",
      ctx.tomorrowCount != null ? `내일 계획: ${ctx.tomorrowCount}개` : "",
    ].filter(Boolean).join("\n"),
  });
  return text.trim();
}
