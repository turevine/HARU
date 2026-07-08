-- ============================================================
-- 하루(Haru) — Supabase 스키마
-- 사용법: Supabase 대시보드 → SQL Editor → New query → 전체 붙여넣고 Run
-- 한 번만 실행하면 됩니다. RLS로 각 사용자는 자기 데이터만 봅니다.
-- 회원가입하면 빈 프로필이 자동 생성됩니다(= 내 실제 계정은 빈 상태로 시작).
-- 데모 데이터는 seed-test-account.sql 로 "테스트 계정에만" 따로 넣습니다.
-- ============================================================

-- 1) 프로필 (사용자별 설정: 표시 이름, 올해의 목표, AI 모델)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  year_goal text not null default '',
  year_goal_steps text[] not null default '{}',
  ai_model text not null default 'gemini',
  created_at timestamptz not null default now()
);
-- 이미 profiles 가 있는 기존 DB에도 표시 이름 컬럼 보강
alter table public.profiles add column if not exists display_name text not null default '';

-- 2) 일정 (하위 체크리스트는 sub jsonb: [{id,title,done}])
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  date date not null,
  "time" text not null default '',
  done boolean not null default false,
  is_main boolean not null default false,
  note text not null default '',
  sub jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists tasks_user_date_idx on public.tasks(user_id, date);

-- 3) 보관함
create table if not exists public.inbox_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  folder text not null default 'etc',
  sub jsonb not null default '[]'::jsonb,
  done boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists inbox_user_idx on public.inbox_items(user_id);

-- 4) 날씨 도시
create table if not exists public.cities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  lat double precision not null,
  lon double precision not null,
  sort_order int not null default 0
);
create index if not exists cities_user_idx on public.cities(user_id);

-- 5) 하루 변경 로그 (밤 브리핑 리플레이·통계의 원천)
create table if not exists public.day_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  event jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists day_events_user_date_idx on public.day_events(user_id, date);

-- ── RLS: 각 사용자는 자기 행만 읽고/쓸 수 있음 ──────────────
alter table public.profiles     enable row level security;
alter table public.tasks        enable row level security;
alter table public.inbox_items  enable row level security;
alter table public.cities       enable row level security;
alter table public.day_events   enable row level security;

-- drop 후 create → 파일을 여러 번 실행해도 "이미 존재" 에러가 안 남
drop policy if exists "own profile"    on public.profiles;
drop policy if exists "own tasks"      on public.tasks;
drop policy if exists "own inbox"      on public.inbox_items;
drop policy if exists "own cities"     on public.cities;
drop policy if exists "own day_events" on public.day_events;

create policy "own profile"    on public.profiles    for all using (auth.uid() = id)      with check (auth.uid() = id);
create policy "own tasks"      on public.tasks       for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own inbox"      on public.inbox_items for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own cities"     on public.cities      for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own day_events" on public.day_events  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ── 회원가입 시 빈 프로필 자동 생성 ────────────────────────
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
