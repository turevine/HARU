# 하루 (Haru) — 나만의 날씨·스케줄 대시보드

ADHD 친화형 개인 대시보드의 **v1 코드 스켈레톤**. 기획·디자인 근거는 상위 폴더의
`dashboard-spec.md`(마스터 스펙)와 `dashboard-prototype.html`(UX 프로토타입) 참고.

## 실행

```bash
npm install
npm run dev   # http://localhost:3007
```

## AI 켜기 — Gemini 무료 키 (선택, 비용 0원)

키가 **없어도** 앱은 규칙 기반("오프라인 모드")으로 동작합니다. 하지만 "내일 오전 10시"
같은 상대 날짜·자연스러운 문장은 Gemini를 붙여야 제대로 이해해요. Gemini는 **무료 티어**가
있어서 개인용으론 사실상 0원입니다.

1. https://aistudio.google.com/apikey 접속 → 구글 로그인 → **Create API key** → 키 복사
2. 키 등록:
   ```bash
   cp .env.local.example .env.local
   # .env.local 을 열어 GOOGLE_GENERATIVE_AI_API_KEY= 뒤에 키 붙여넣기
   ```
3. 개발 서버 재시작(`npm run dev`)

연결되면 채팅 헤더 배지가 **"오프라인 모드"(오크색 점) → "Gemini"(초록 점)** 로 바뀝니다.
Claude는 API 무료 티어가 없어 v1에선 제외했습니다(나중에 유료 전환 시 `app/api/ai/route.ts`에서 분기 추가).

## 지금 동작하는 것

- **마스트헤드**: 실시간 시계 + 아침 한 줄 브리핑. 하루 마무리 버튼 밑에 **올해 진행률 바**(예: 51% · 176일 남음)
- **올해의 목표**: 날씨(70%) 옆 카드(30%)에 항상 노출. 목표 텍스트 + 연간 진행률 바 (`lib/dates.ts` `yearProgress`)
- **날씨**: Open-Meteo **실제 연동** (`/api/weather` 프록시, 서버 캐시 20분, 키 불필요).
  도시 스와이프/도트/좌우 버튼. AI 채팅으로 도시 추가·삭제(`/api/geocode` 지오코딩)
- **오늘 탭**: 타임라인(체크 팝, NOW 하이라이트, ★ 메인 지정 — 하루 3개 제한) + 데스크탑 레일
- **이번 주 / 이번 달**: 실제 날짜 기준 그리드, 날짜 클릭 → 브리핑 시트 팝업
- **보관함**: 키워드 자동 폴더링 + 펼침 하위 체크리스트
- **AI 채팅(FAB)**: 자연어 일정 추가/이동/삭제, **일정 쪼개기(하위 항목 생성)·설명 달기**, 시간 없으면 보관함으로. **Gemini tool calling**(키 있으면 자동, 없으면 규칙 폴백). 헤더에 엔진 배지
- **일정 상세**: 어디서든 일정을 누르면 상세 시트(시간·설명·하위 체크리스트). **하위/설명 생성·수정은 AI로만**, 체크는 수동 (spec §3.4)
- **보관함**: 폴더 자동 분류 + 펼침 하위 체크리스트. 오늘 레일에서도 펼쳐 보기. **완료함**(완료 항목을 AI 폴더별로 모아둠)
- **하루 마무리**: 전체화면 5단계 브리핑(리플레이 → 트리아지 → 통계 → 내일 준비 → 완성 보고). 총평은 Gemini
- **지난 날 마무리**: 이번 주/달에서 날짜 클릭 → 브리핑 시트 → **“그날 마무리 보기”**로 그날 리포트(읽기 전용)
- **아침 브리핑**: 시계 밑 한 줄을 Gemini가 생성. 시간대(아침/점심/저녁/밤) 톤, 일정이 바뀔 때마다 갱신
- **모바일 최적화**: 이번 주=세로 요일 리스트, 이번 달=7열 유지 컴팩트, 배지 줄바꿈 방지 (spec §9)
- **저장**: zustand + localStorage persist (`haru-store-v2`). 새로고침해도 유지

## 구조

```
app/
  layout.tsx            # Noto Serif/Sans KR (next/font), 메타데이터
  page.tsx              # → components/Dashboard
  globals.css           # 디자인 시스템: 화이트 에디토리얼 토큰 (spec §8)
  api/
    weather/route.ts    # Open-Meteo 예보 프록시 + WMO 정규화 (spec §4)
    geocode/route.ts    # 도시명 → 좌표
    ai/route.ts         # 어시스턴트 — Gemini 우선, 키 없으면 규칙 폴백
components/
  Dashboard.tsx         # 셸: 탭/시트/밤 브리핑/토스트 오케스트레이션
  Masthead, BriefLine, WeatherStrip, WeatherIcon, Tabs
  TodayView, Timeline, WeekMini, InboxMini      # 오늘 + 레일
  WeekView, MonthView, InboxView, DaySheet
  ChatFab.tsx           # AI 채팅 — 구조화 액션 적용부
  night/                # 5단계 하루 마무리 (spec §6)
    NightBriefing, StepReplay, StepTriage, StepStats, StepTomorrow, StepReport
lib/
  types.ts              # Task/InboxItem/City/DayEvent/AiAction (spec §7)
  store.ts              # zustand persist + 시드 데이터 — DB 교체 지점 ★
  ai.ts                 # 규칙 기반 파서/폴더링/브리핑 문구 (Gemini 없을 때 폴백)
  gemini.ts             # Gemini 백엔드 — AI SDK generateText + Output.object (구조화 액션)
  dates.ts, time.ts     # 날짜/시간·자연어 시간 파싱 유틸
  weather.ts            # WMO 코드 → 아이콘/한글 상태
  useWeather.ts, hooks.ts
```

## v2 교체 지점 (스펙 대응)

| 영역 | v1 스켈레톤 | 실제 앱 (spec) |
|---|---|---|
| AI | **Gemini 무료 API 연동됨**(`lib/gemini.ts`, 키 없으면 `lib/ai.ts` 규칙 폴백) | Claude 추가(유료), 보관함 LLM 분류, 브리핑 LLM 총평. 응답 형태 `{reply, actions}` 유지 → 클라이언트 무수정 (§5) |
| 보관함 분류 | 키워드 정규식 `folderOf` | LLM 배치 분류 (§3.7) |
| 밤 브리핑 총평 | `statText`/`reportText` 고정 문구 | 하루 데이터 → LLM 1문단 생성, ADHD 지지 톤 (§5·§6) |
| 저장 | localStorage (zustand persist) | 사용자별 클라우드 DB(Neon Postgres 등) + 간단 암호 로그인/회원가입 (§7·§10) |
| 날씨 캐시 | `fetch revalidate` 20분 | 동일 (충분) |

다크모드는 v1 미사용(화이트 단일 — spec §8). 캘린더 연동·알림·반복 일정은 non-goal (§11).
