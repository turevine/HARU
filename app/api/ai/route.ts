import { NextRequest, NextResponse } from "next/server";
import { runAssistant } from "@/lib/ai";
import { classifyRateLimit } from "@/lib/chat-engine";
import { todayStr } from "@/lib/dates";
import { groqEnabled, runGroq } from "@/lib/groq";
import type { AiLimit, ChatContext } from "@/lib/types";

/**
 * AI 채팅 엔드포인트 — 채팅은 Groq(무료·넉넉한 한도)를 메인으로 사용.
 *
 * 우선순위:
 *   1) GROQ_API_KEY 가 있으면 → Groq(무료 티어, lib/groq.ts)
 *   2) 키가 없거나 Groq 호출 실패 시 → 규칙 기반 파서(lib/ai.ts)로 폴백
 * 두 경로 모두 { reply, actions } 형태를 반환하므로 클라이언트는 수정 불필요 (spec §5).
 *
 * 참고: 날짜 밑 브리핑·하루 마무리 등 나머지 AI는 계속 Gemini(lib/gemini.ts).
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const message: unknown = body?.message;
  if (typeof message !== "string" || !message.trim()) {
    return NextResponse.json({ error: "message가 필요해요" }, { status: 400 });
  }

  // 읽기용 컨텍스트를 안전한 형태로 정규화(누락 필드는 빈 값) — 질문 답변·매칭 근거
  const raw = body?.context as Partial<ChatContext> | undefined;
  const context: ChatContext | undefined = raw && typeof raw === "object"
    ? {
        tasks: Array.isArray(raw.tasks) ? raw.tasks : [],
        inbox: Array.isArray(raw.inbox) ? raw.inbox : [],
        yearGoal: typeof raw.yearGoal === "string" ? raw.yearGoal : "",
        yearGoalSteps: Array.isArray(raw.yearGoalSteps) ? raw.yearGoalSteps : [],
        history: Array.isArray(raw.history) ? raw.history : [],
      }
    : undefined;

  // 규칙 폴백용 오늘 일정 제목
  const today = todayStr();
  const todayTitles: string[] = (context?.tasks ?? [])
    .filter((t) => t.date === today)
    .map((t) => t.title);

  // 한도 초과(429)로 폴백된 경우 그 종류를 클라이언트에 전달 → 배지·안내를 구분해 표시
  let limit: AiLimit | undefined;

  if (groqEnabled()) {
    try {
      const result = await runGroq(message, { todayStr: today, context });
      return NextResponse.json(result);
    } catch (err) {
      // 키 만료·쿼터·네트워크 등 — 규칙 파서로 폴백(앱이 멈추지 않게)
      limit = classifyRateLimit(err) ?? undefined;
      console.error(`[haru] Groq 호출 실패(${limit ?? "기타"}), 규칙 파서로 폴백:`, err);
    }
  }

  const fallback = runAssistant(message, { todayTitles });
  return NextResponse.json({ ...fallback, engine: "rule", ...(limit && { limit }) });
}
