/** 하루(Haru) 공용 타입 — dashboard-spec.md §7 데이터 모델 */

export type SubItem = { id: string; title: string; done: boolean };

export type Task = {
  id: string;
  title: string;
  /** YYYY-MM-DD */
  date: string;
  /** HH:mm — 빈 문자열이면 시간 미정 */
  time: string;
  done: boolean;
  isMain: boolean;
  /** 상세 설명 — AI로만 수정 (spec §3.4) */
  note: string;
  /** 하위 체크리스트 — 생성은 AI로만 (spec §3.4) */
  sub: SubItem[];
};

export type FolderKey = "money" | "health" | "learn" | "people" | "etc";

export type InboxItem = {
  id: string;
  title: string;
  folder: FolderKey;
  sub: SubItem[];
  /** 완료 보관(완료함) 여부 */
  done: boolean;
};

export type City = { id: string; name: string; lat: number; lon: number };

/** 하루 동안의 변경 기록 — 밤 브리핑 리플레이·통계의 원천 (spec §6) */
export type DayEvent =
  | { type: "add"; title: string; time?: string }
  | { type: "delete"; title: string; time?: string }
  | { type: "move"; title: string; from: string; to: string }
  | { type: "check"; title: string }
  | { type: "postpone"; title: string }
  | { type: "inbox"; title: string };

export type AiModel = "claude" | "gemini";

/** AI가 반환하는 구조화 액션 — LLM tool calling 결과 (spec §5). match=대상 일정 제목(느슨한 매칭) */
export type AiAction =
  /** folder: 시간 없이 보관함으로 갈 때 LLM이 고른 분류(없으면 규칙 폴백) */
  | { type: "addTask"; title: string; time?: string; date?: string; folder?: FolderKey }
  /** 시간·날짜 이동 — time 또는 date 중 있는 것만 반영 */
  | { type: "moveTask"; match: string; time?: string; date?: string }
  | { type: "deleteTask"; match: string }
  | { type: "checkTask"; match: string }
  /** 완료 취소(되돌리기) */
  | { type: "uncheckTask"; match: string }
  /** 제목 편집 */
  | { type: "renameTask"; match: string; title: string }
  /** 내일로 미루기(시간 비움) */
  | { type: "postponeTask"; match: string }
  /** 메인(오늘의 중요 일정) 지정/해제 */
  | { type: "setMain"; match: string; main: boolean }
  /** 일정 하위 체크리스트 추가 — 생성의 유일한 경로 (spec §3.4) */
  | { type: "addSubTasks"; match: string; items: string[] }
  /** 일정 상세 설명 설정 */
  | { type: "setNote"; match: string; note: string }
  /** 올해의 목표 문구 설정 */
  | { type: "setYearGoal"; goal: string }
  /** 올해의 목표 하위 단계 설정 */
  | { type: "setYearGoalSteps"; steps: string[] }
  /** 보관함 항목 삭제 (inbox — tasks와 별개) */
  | { type: "deleteInbox"; match: string }
  /** 보관함 항목 제목 편집 — 편집 시 폴더 자동 재분류 */
  | { type: "renameInbox"; match: string; title: string }
  /** 보관함 항목 완료(완료함으로) */
  | { type: "completeInbox"; match: string }
  /** 보관함 항목을 특정 날짜·시간의 일정으로 배치(보관함에서 빠지고 하위항목 승계) */
  | { type: "scheduleInbox"; match: string; time: string; date?: string }
  /** 보관함 비우기 — 모든 보관함 항목 삭제 */
  | { type: "clearInbox" }
  | { type: "addCity"; name: string }
  | { type: "removeCity"; name: string };

/** 채팅이 질문에 답할 수 있도록 클라이언트가 넘기는 읽기용 컨텍스트 */
export type ChatContext = {
  /** 전체 일정(과거·오늘·미래) — 질문/매칭의 근거 */
  tasks: { title: string; date: string; time: string; done: boolean; isMain: boolean; note?: string }[];
  inbox: { title: string; folder: string; done: boolean }[];
  yearGoal: string;
  yearGoalSteps: string[];
  /** 최근 변경 기록(며칠에 무엇을 했는지) — "그거 며칠에 했어?" 답변용 */
  history: { date: string; type: DayEvent["type"]; title: string }[];
};

/**
 * limit: Gemini 무료 티어 한도 초과로 규칙 폴백된 경우의 종류.
 *   "rpm" = 분당 요청 한도(잠시 후 복구) · "rpd" = 일일 한도(내일 리셋)
 */
export type AiLimit = "rpm" | "rpd";

/** engine: 실제 응답을 만든 백엔드 — "groq"(채팅 메인) | "gemini" | "rule"(키 없이/한도로 규칙 폴백) */
export type AiResult = { reply: string; actions: AiAction[]; engine?: "groq" | "gemini" | "rule"; limit?: AiLimit };

export type IconKind = "sun" | "partly" | "cloud" | "rain" | "snow" | "storm" | "fog";

export type HourForecast = { label: string; temp: number; kind: IconKind };

export type CityWeather = {
  id: string;
  name: string;
  temp: number;
  /** 한글 날씨 상태 (맑음/흐림/소나기…) */
  label: string;
  kind: IconKind;
  hi: number;
  lo: number;
  rain: boolean;
  hours: HourForecast[];
  error?: undefined;
};

export type CityWeatherError = { id: string; name: string; error: true };
export type CityWeatherResult = CityWeather | CityWeatherError;
