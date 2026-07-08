import type { AiResult, FolderKey } from "./types";
import { cleanTitle, parseTime } from "./time";

/* ────────────────────────────────────────────────────────────────
 * v1 스켈레톤: 규칙 기반 어시스턴트.
 * 실제 앱에서는 이 모듈이 Vercel AI SDK tool calling(Claude/Gemini,
 * AI Gateway 라우팅)으로 교체된다 — 반환 형태(AiResult)는 유지 (spec §5).
 * ──────────────────────────────────────────────────────────────── */

export const FOLDERS: { key: FolderKey; ic: string; name: string; re: RegExp }[] = [
  { key: "money", ic: "💰", name: "돈 · 행정", re: /세금|은행|보험|납부|카드|공과금|영수증|정산|월세|대출|송금|환불|계좌|결제|청구|연말정산|국세|주민센터|민원|서류/ },
  { key: "health", ic: "🩺", name: "건강", re: /병원|약국?|치과|운동|건강|검진|예약|진료|처방|한의원|헬스|요가|러닝|필라테스|수면|스트레칭|산책/ },
  { key: "learn", ic: "📚", name: "배움 · 기록", re: /책|반납|도서관|공부|원고|글|블로그|강의|초안|보고서|리포트|독서|읽기|논문|과제|시험|자격증|스터디|정리|노트|기획|발표|세미나|강좌|학습|번역|요약/ },
  { key: "people", ic: "🎁", name: "관계", re: /선물|부모님|친구|생일|연락|가족|모임|결혼|약속|축하|문자|전화|만남|데이트|조문|답례|안부|초대|집들이|경조사/ },
  { key: "etc", ic: "🗂", name: "기타", re: /.*/ },
];

/** 보관함 자동 폴더링 — v1은 키워드 정규식, 실제 앱은 LLM 배치 분류 (spec §3.7) */
export function folderOf(title: string): FolderKey {
  for (const f of FOLDERS) if (f.re.test(title)) return f.key;
  return "etc";
}

export function folderMeta(key: FolderKey) {
  return FOLDERS.find((f) => f.key === key) ?? FOLDERS[FOLDERS.length - 1];
}

/** 제목 후보 텍스트를 기존 제목 목록과 느슨하게 매칭 */
export function findTitle(titles: string[], text: string): string | null {
  if (!text) return null;
  for (const t of titles) if (t.includes(text) || text.includes(t)) return t;
  const w = text.split(" ")[0];
  if (w) for (const t of titles) if (t.includes(w)) return t;
  return null;
}

/** 자연어 명령 → 답변 + 구조화 액션 */
export function runAssistant(
  message: string,
  ctx: { todayTitles?: string[] } = {},
): AiResult {
  const v = message.trim();
  const titles = ctx.todayTitles ?? [];

  // 날씨 도시 관리: "도쿄 날씨 추가해줘" / "뉴욕 날씨 빼줘"
  if (/날씨/.test(v)) {
    const isRemove = /(빼|삭제|지워|제거)/.test(v);
    const name = v
      .replace(/날씨|좀|의|는|을|를|추가|등록|해\s?줘|빼줘|삭제|지워|제거|보여줘/g, "")
      .trim();
    if (name) {
      return isRemove
        ? { reply: `${name} 날씨를 목록에서 뺄게요.`, actions: [{ type: "removeCity", name }] }
        : { reply: `${name} 날씨를 찾아서 추가할게요. 잠시만요…`, actions: [{ type: "addCity", name }] };
    }
  }

  const t = parseTime(v);
  const title = cleanTitle(v);
  const isMove = /(미뤄|옮겨|바꿔|변경)/.test(v);
  const isDel = /(취소|삭제|빼줘|없애)/.test(v);
  const match = findTitle(titles, title);

  if (isDel) {
    if (match) {
      return { reply: `‘${match}’ 취소했어요. 홀가분하네요 👍`, actions: [{ type: "deleteTask", match }] };
    }
    return { reply: "그 일정을 못 찾았어요. 정확한 이름으로 다시 말해줄래요?", actions: [] };
  }

  if (isMove) {
    if (match && t) {
      return { reply: `‘${match}’를 ${t}로 옮겼어요. 정리해뒀어요.`, actions: [{ type: "moveTask", match, time: t }] };
    }
    return { reply: "어떤 일정을 몇 시로 옮길까요? 예: 회의 2시로 미뤄줘", actions: [] };
  }

  if (title) {
    if (t) {
      return { reply: `좋아요, ${t}에 ‘${title}’ 넣었어요. 타임라인에 정리됐어요.`, actions: [{ type: "addTask", title, time: t }] };
    }
    return {
      reply: "시간이 안 정해진 일 같아서 📥 보관함에 넣고 자동 분류해뒀어요.",
      actions: [{ type: "addTask", title }],
    };
  }

  return { reply: "네! ‘오후 3시에 치과 예약’, ‘디자인 리뷰 2시로 미뤄줘’ 처럼 말해주면 정리해줄게요.", actions: [] };
}

/** 밤 브리핑 STEP 2 — 자연어 트리아지 의도 분류 */
export function triageIntent(v: string): "check" | "postpone" | "inbox" | null {
  if (/했|끝|완료|체크|맞아|응|먹었|갔|봤/.test(v)) return "check";
  if (/미루|내일|모레|이틀|다음|나중/.test(v)) return "postpone";
  if (/보관|킵|보류/.test(v)) return "inbox";
  return null;
}

/* 밤 브리핑 문구 — 실제 앱에선 하루 데이터를 프롬프트로 넘겨 LLM이 생성.
 * 톤 가이드: ADHD 지지, 압박·비판 금지 (spec §1, §5) */

/** 시간대 버킷 — 브리핑 인사말 분기 (spec §3.1, §5) */
export function timeBucket(hour: number): "아침" | "점심" | "저녁" | "밤" {
  if (hour >= 5 && hour < 11) return "아침";
  if (hour >= 11 && hour < 17) return "점심";
  if (hour >= 17 && hour < 22) return "저녁";
  return "밤";
}

const GREETING: Record<string, string> = {
  아침: "좋은 아침이에요",
  점심: "좋은 점심시간이에요",
  저녁: "편안한 저녁이에요",
  밤: "고요한 밤이에요",
};

/** Gemini 없을 때의 로컬 브리핑(시간대 인사 + 현재/다음 + 메인 + 비) */
export function localBrief(ctx: {
  bucket: string;
  current?: string;
  next?: string;
  mains: number;
  rainCities: string[];
}): string {
  let s = (GREETING[ctx.bucket] ?? "안녕하세요") + ". ";
  if (ctx.current) s += `지금은 ${ctx.current} 시간이에요. `;
  else if (ctx.next) s += `다음 일정은 ${ctx.next}이에요. `;
  s += `오늘 메인 일정 ${ctx.mains}개`;
  if (ctx.rainCities.length) s += `, ${ctx.rainCities.join(" · ")}엔 비 소식이 있어요`;
  s += ". 무리하지 말고 하나씩 해요.";
  return s;
}

export function statText(done: number, chg: number): string {
  let s = `오늘 ${done}개를 해냈고, ${chg}번의 변화가 있었어요. `;
  s += done >= 4 ? "정말 알찬 하루였어요." : done >= 1 ? "차근차근 잘 해냈어요." : "오늘은 쉬어가는 날이었네요, 그것도 괜찮아요.";
  return s;
}

export function reportText(done: number, chg: number): string {
  return `오늘 ${done}개를 해냈고 ${chg}번 계획을 다듬었어요. 무엇보다 내일을 미리 그려둔 게 멋져요 — 아침의 당신이 오늘의 당신에게 고마워할 거예요. 이제 마음 놓고 푹 쉬어요. 🌙`;
}
