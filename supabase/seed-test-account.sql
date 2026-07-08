-- ============================================================
-- 하루(Haru) — 테스트 계정에만 데모 데이터 넣기
-- ⚠️ 본인 실제 계정에는 절대 실행하지 마세요. (실제 계정은 빈 상태여야 함)
--
-- 순서:
--   1) 앱에서 test@haruharu.kr 로 회원가입 (계정이 이미 있으면 생략)
--   2) SQL Editor 에 이 파일을 붙여넣고 Run
-- UID는 아래에서 이메일로 자동 조회하므로 손댈 필요 없습니다.
-- 날짜는 오늘 기준(current_date)이라 언제 실행해도 "오늘/내일"로 맞춰집니다.
-- ============================================================

do $$
declare
  test_email text := 'test@haruharu.kr';  -- ← 데모 데이터를 넣을 테스트 계정 이메일
  test_uid uuid;
begin
  -- 이메일로 테스트 계정 UID 조회
  select id into test_uid from auth.users where email = test_email;
  if test_uid is null then
    raise exception '테스트 계정(%)을 찾을 수 없습니다. 먼저 앱에서 회원가입해 주세요.', test_email;
  end if;

  -- 프로필: 올해의 목표
  update public.profiles
     set year_goal = '총신대학교 신학과 편입학 하기',
         year_goal_steps = array['편입영어 준비하기', '성경고사 준비하기']
   where id = test_uid;

  -- 날씨 도시
  insert into public.cities (user_id, name, lat, lon, sort_order) values
    (test_uid, '서울', 37.5665, 126.9780, 0),
    (test_uid, '부산', 35.1796, 129.0756, 1),
    (test_uid, '뉴욕', 40.7128, -74.0060, 2);

  -- 오늘 + 내일 일정 (디자인 리뷰엔 설명 + 하위 체크리스트)
  insert into public.tasks (user_id, title, date, "time", done, is_main, note, sub) values
    (test_uid, '아침 운동',    current_date,     '07:00', true,  false, '', '[]'::jsonb),
    (test_uid, '팀 스탠드업',  current_date,     '09:30', true,  false, '', '[]'::jsonb),
    (test_uid, '디자인 리뷰',  current_date,     '11:00', false, true,  '새 대시보드 시안 최종 점검. 피드백은 회의 전에 문서로 남기기.',
      '[{"id":"s1","title":"시안 3개 다시 훑기","done":false},{"id":"s2","title":"피드백 메모 정리","done":false},{"id":"s3","title":"회의록 템플릿 열기","done":false}]'::jsonb),
    (test_uid, '점심 · 지현',  current_date,     '13:00', false, false, '', '[]'::jsonb),
    (test_uid, '병원 예약',    current_date,     '15:00', false, true,  '', '[{"id":"h1","title":"보험증 챙기기","done":false},{"id":"h2","title":"증상 메모","done":false}]'::jsonb),
    (test_uid, '저녁 · 독서',  current_date,     '19:00', false, false, '', '[]'::jsonb),
    (test_uid, '아침 운동',    current_date + 1, '08:00', false, false, '', '[]'::jsonb),
    (test_uid, '원고 마감',    current_date + 1, '14:00', false, true,  '', '[]'::jsonb),
    (test_uid, '은행 들르기',  current_date + 1, '',      false, false, '', '[]'::jsonb);

  -- 보관함 (완료함 데모 포함)
  insert into public.inbox_items (user_id, title, folder, sub, done) values
    (test_uid, '세금 신고 자료 정리', 'money',
      '[{"id":"i1","title":"홈택스 로그인","done":false},{"id":"i2","title":"공제 항목 정리","done":false}]'::jsonb, false),
    (test_uid, '도서관 책 반납', 'learn', '[]'::jsonb, false),
    (test_uid, '부모님 선물 알아보기', 'people', '[]'::jsonb, false),
    (test_uid, '전기요금 납부', 'money', '[]'::jsonb, true);
end $$;
