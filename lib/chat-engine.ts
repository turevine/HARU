// 서버 전용 모듈 — 채팅 어시스턴트의 공용 엔진(모델만 갈아끼움).
// Gemini/Groq 어느 모델이든 같은 시스템 프롬프트·도구·후처리를 쓰도록 한 곳에 모음.
import { generateText, stepCountIs, tool, type LanguageModel } from "ai";
import { z } from "zod";
import { dowOf, koreanFullDate } from "./dates";
import type { AiAction, AiLimit, AiResult, ChatContext } from "./types";

/** 읽기용 컨텍스트를 모델이 이해할 압축 텍스트로 — 질문 답변·매칭의 근거 */
function dataBlock(todayStr: string, ctx?: ChatContext): string {
  if (!ctx) return "오늘 등록된 일정은 아직 없어.";
  const lines: string[] = [];

  if (ctx.yearGoal) {
    lines.push(`[올해의 목표] ${ctx.yearGoal}` + (ctx.yearGoalSteps.length ? ` (단계: ${ctx.yearGoalSteps.join(" → ")})` : ""));
  }

  if (ctx.tasks.length) {
    lines.push("[일정] (날짜 | 시간 | 완료 | 메인 | 제목)");
    for (const t of ctx.tasks) {
      lines.push(`- ${t.date} | ${t.time || "미정"} | ${t.done ? "완료" : "미완"} | ${t.isMain ? "메인" : "-"} | ${t.title}${t.note ? ` (메모: ${t.note})` : ""}`);
    }
  } else {
    lines.push("[일정] 없음");
  }

  if (ctx.inbox.length) {
    lines.push("[보관함] " + ctx.inbox.map((i) => `${i.title}${i.done ? "(완료)" : ""}`).join(", "));
  }

  if (ctx.history.length) {
    const label: Record<string, string> = { add: "추가", delete: "삭제", move: "이동", check: "완료", postpone: "미룸", inbox: "보관" };
    lines.push("[최근 기록] (며칠에 무엇을 했는지 — 이걸로 '언제 했어?'에 답해)");
    for (const h of ctx.history) lines.push(`- ${h.date}: ${label[h.type] ?? h.type} — ${h.title}`);
  }

  return lines.join("\n");
}

function systemPrompt(todayStr: string, ctx?: ChatContext): string {
  return [
    "너는 '하루'라는 개인 대시보드의 비서야. ADHD인 사용자를 돕는다.",
    "톤: 따뜻하고 담백하게. 압박·죄책감·훈계 금지. 못한 일도 '아껴둔 것'처럼 대한다.",
    `오늘은 ${koreanFullDate(todayStr)}(${dowOf(todayStr)}요일), 날짜값은 ${todayStr}.`,
    "'내일/모레/이번 주 금요일' 같은 표현은 오늘 기준 YYYY-MM-DD로 환산해서 date에 넣어.",
    "시간은 24시간 HH:mm. '오후 3시'=15:00. 시간이 안 나오면 time을 비워(보관함으로 들어감).",
    "보관함으로 보낼 땐(시간 없음) addTask의 folder를 내용에 맞게 골라라: money=돈·행정(세금·납부·카드·서류), health=건강(병원·약·운동·검진), learn=배움·기록(책·공부·보고서·독서·글·발표), people=관계(약속·선물·연락·모임·생일), etc=나머지. '보고서'나 '독서'는 learn이다.",
    "",
    "■ 두 가지 일을 한다:",
    "1) 조작 요청이면 반드시 알맞은 '도구'를 호출한다(말로만 설명하지 말 것).",
    "   추가=addTask, 시간/날짜 변경=moveTask, 삭제=deleteTask, 완료=checkTask, 완료취소=uncheckTask,",
    "   제목편집=renameTask, 내일로 미루기=postponeTask, 메인 지정/해제=setMain,",
    "   쪼개기(2~5단계)=addSubTasks, 메모=setNote, 올해목표 수정=setYearGoal, 목표단계=setYearGoalSteps,",
    "   날씨 도시=addCity/removeCity. move/delete/check/rename 등의 match는 아래 [일정]에서 고르되,",
    "   match·title에는 '제목 문자열만' 넣어라(날짜·시간·완료여부 같은 앞 항목은 절대 넣지 말 것). 예: '원고 마감'.",
    "   ★ [보관함] 항목은 [일정]과 다른 데이터다. 보관함 삭제=deleteInbox, 보관함 완료=completeInbox, 보관함 제목수정=renameInbox,",
    "   보관함 '모두/전부' 삭제·비우기=clearInbox(한 번만 호출). 보관함 항목엔 절대 deleteTask를 쓰지 마.",
    "   ★ '보관함의 ○○를 (언제) 몇 시에 넣어/배치해/잡아줘'처럼 보관함 항목에 시간을 정해주는 요청은 scheduleInbox 하나로 처리한다",
    "   (addTask로 새로 만들지 말 것 — 중복된다). match=보관함 제목, time=HH:mm, date=YYYY-MM-DD.",
    "2) 질문이면(예: '그거 며칠에 했어?', '올해 목표 뭐였지?', '내일 뭐 있어?') 아래 데이터에서 찾아 답한다.",
    "   데이터에 근거가 없으면 지어내지 말고 '기록에 없어요'라고 솔직히 말해.",
    "도구를 호출한 뒤에는 한국어로 따뜻하게 1문장 결과를 요약해. 조작이 아니면 도구 없이 다정하게 답만 해.",
    "",
    "── 사용자 데이터 ──",
    dataBlock(todayStr, ctx),
  ].join("\n");
}

/**
 * 채팅 어시스턴트 실행 — 모델(Gemini/Groq 등)만 주입하면 동일하게 동작.
 * 도구 실행부는 액션을 '기록'만 하고, 실제 스토어 변경은 클라이언트가 수행한다.
 */
export async function runChat(
  model: LanguageModel,
  engine: NonNullable<AiResult["engine"]>,
  message: string,
  ctx: { todayStr: string; context?: ChatContext },
): Promise<AiResult> {
  const actions: AiAction[] = [];
  const ok = async () => ({ ok: true });

  const result = await generateText({
    model,
    system: systemPrompt(ctx.todayStr, ctx.context),
    prompt: message,
    stopWhen: stepCountIs(6),
    tools: {
      addTask: tool({
        description:
          "새 일정 추가. 시간(HH:mm)이 있으면 타임라인, 없으면 보관함으로. 상대 날짜는 date(YYYY-MM-DD). " +
          "시간이 없어 보관함으로 갈 땐 내용에 맞는 folder를 반드시 골라라(분류 정확도의 핵심).",
        inputSchema: z.object({
          title: z.string(),
          time: z.string().optional(),
          date: z.string().optional(),
          folder: z.enum(["money", "health", "learn", "people", "etc"]).optional()
            .describe("보관함 분류: money=돈·행정, health=건강, learn=배움·기록, people=관계, etc=기타"),
        }),
        execute: async ({ title, time, date, folder }) => { actions.push({ type: "addTask", title, time: time || undefined, date: date || undefined, folder }); return ok(); },
      }),
      moveTask: tool({
        description: "기존 일정의 시간/날짜 변경. time·date 중 바꿀 것만 채워라.",
        inputSchema: z.object({ match: z.string(), time: z.string().optional(), date: z.string().optional() }),
        execute: async ({ match, time, date }) => { actions.push({ type: "moveTask", match, time: time || undefined, date: date || undefined }); return ok(); },
      }),
      deleteTask: tool({
        description: "일정 삭제/취소.",
        inputSchema: z.object({ match: z.string() }),
        execute: async ({ match }) => { actions.push({ type: "deleteTask", match }); return ok(); },
      }),
      checkTask: tool({
        description: "일정 완료 체크.",
        inputSchema: z.object({ match: z.string() }),
        execute: async ({ match }) => { actions.push({ type: "checkTask", match }); return ok(); },
      }),
      uncheckTask: tool({
        description: "완료를 취소(되돌리기). '아직 안 했어/체크 풀어줘' 등.",
        inputSchema: z.object({ match: z.string() }),
        execute: async ({ match }) => { actions.push({ type: "uncheckTask", match }); return ok(); },
      }),
      renameTask: tool({
        description: "일정 제목을 편집. match=현재 제목, title=새 제목.",
        inputSchema: z.object({ match: z.string(), title: z.string() }),
        execute: async ({ match, title }) => { actions.push({ type: "renameTask", match, title }); return ok(); },
      }),
      postponeTask: tool({
        description: "일정을 내일로 미룸(시간은 비워짐).",
        inputSchema: z.object({ match: z.string() }),
        execute: async ({ match }) => { actions.push({ type: "postponeTask", match }); return ok(); },
      }),
      setMain: tool({
        description: "오늘의 중요(메인) 일정 지정/해제. main=true면 지정, false면 해제.",
        inputSchema: z.object({ match: z.string(), main: z.boolean() }),
        execute: async ({ match, main }) => { actions.push({ type: "setMain", match, main }); return ok(); },
      }),
      addSubTasks: tool({
        description: "일정을 2~5개의 하위 단계(체크리스트)로 쪼갬. match=대상 일정, items=단계 문자열들.",
        inputSchema: z.object({ match: z.string(), items: z.array(z.string()).min(1).max(5) }),
        execute: async ({ match, items }) => { actions.push({ type: "addSubTasks", match, items: items.slice(0, 5) }); return ok(); },
      }),
      setNote: tool({
        description: "일정에 상세 설명(메모)을 붙임.",
        inputSchema: z.object({ match: z.string(), note: z.string() }),
        execute: async ({ match, note }) => { actions.push({ type: "setNote", match, note }); return ok(); },
      }),
      setYearGoal: tool({
        description: "올해의 목표 문구를 설정/변경.",
        inputSchema: z.object({ goal: z.string() }),
        execute: async ({ goal }) => { actions.push({ type: "setYearGoal", goal }); return ok(); },
      }),
      setYearGoalSteps: tool({
        description: "올해의 목표를 이루기 위한 하위 단계 목록을 설정(2~6개 권장).",
        inputSchema: z.object({ steps: z.array(z.string()).min(1).max(8) }),
        execute: async ({ steps }) => { actions.push({ type: "setYearGoalSteps", steps }); return ok(); },
      }),
      deleteInbox: tool({
        description: "보관함 항목 삭제(일정 아님). match=[보관함]의 제목.",
        inputSchema: z.object({ match: z.string() }),
        execute: async ({ match }) => { actions.push({ type: "deleteInbox", match }); return ok(); },
      }),
      renameInbox: tool({
        description: "보관함 항목의 제목을 편집. match=현재 [보관함] 제목, title=새 제목. 제목을 바꾸면 폴더는 자동 재분류된다.",
        inputSchema: z.object({ match: z.string(), title: z.string() }),
        execute: async ({ match, title }) => { actions.push({ type: "renameInbox", match, title }); return ok(); },
      }),
      completeInbox: tool({
        description: "보관함 항목을 완료 처리(목록에서 정리·삭제). match=[보관함]의 제목.",
        inputSchema: z.object({ match: z.string() }),
        execute: async ({ match }) => { actions.push({ type: "completeInbox", match }); return ok(); },
      }),
      scheduleInbox: tool({
        description:
          "[보관함] 항목을 특정 날짜·시간의 [일정]으로 배치. '보관함의 ○○를 내일 3시에 넣어줘/배치해줘' 등. " +
          "match=[보관함]의 제목, time=HH:mm(필수), date=YYYY-MM-DD(미지정 시 오늘). 항목은 보관함에서 빠지고 하위항목은 승계된다. " +
          "이럴 땐 addTask+completeInbox를 따로 쓰지 말고 이 도구 하나만 호출해라.",
        inputSchema: z.object({ match: z.string(), time: z.string(), date: z.string().optional() }),
        execute: async ({ match, time, date }) => { actions.push({ type: "scheduleInbox", match, time, date: date || undefined }); return ok(); },
      }),
      clearInbox: tool({
        description: "보관함을 통째로 비움(모든 보관함 항목 삭제). '보관함 다 지워/모두 삭제/비워줘'일 때 한 번만 호출.",
        inputSchema: z.object({}),
        execute: async () => { actions.push({ type: "clearInbox" }); return ok(); },
      }),
      addCity: tool({
        description: "날씨 도시 추가.",
        inputSchema: z.object({ name: z.string() }),
        execute: async ({ name }) => { actions.push({ type: "addCity", name }); return ok(); },
      }),
      removeCity: tool({
        description: "날씨 도시 삭제.",
        inputSchema: z.object({ name: z.string() }),
        execute: async ({ name }) => { actions.push({ type: "removeCity", name }); return ok(); },
      }),
    },
  });

  const reply =
    result.text?.trim() ||
    (actions.length ? "네, 정리해뒀어요." : "네! ‘오후 3시에 치과 예약’, ‘디자인 리뷰 쪼개줘’, ‘그거 며칠에 했어?’ 처럼 말해주면 돼요.");
  return { reply, actions, engine };
}

/**
 * 채팅 모델 호출 에러가 무료 티어 한도(429)인지 분류.
 *   "rpd" = 일일 한도(내일 리셋) · "rpm" = 분당/버스트 한도(잠시 후 복구) · null = 다른 실패
 * Gemini("…PerDay…")와 Groq("… per day …") 문구를 모두 잡도록 넓게 검사한다.
 * AI SDK 에러 형태가 버전마다 달라, 에러 전체를 문자열화해 견고하게 검사한다.
 */
export function classifyRateLimit(err: unknown): AiLimit | null {
  const e = err as { statusCode?: number; responseBody?: string; message?: string };
  const blob = [
    e?.responseBody,
    e?.message,
    (() => { try { return JSON.stringify(err); } catch { return ""; } })(),
  ].filter(Boolean).join(" ");

  const is429 = e?.statusCode === 429 || /\b429\b|RESOURCE_EXHAUSTED|rate limit|exceeded your current quota/i.test(blob);
  if (!is429) return null;
  return /PerDay|per[\s-]?day|daily/i.test(blob) ? "rpd" : "rpm";
}
