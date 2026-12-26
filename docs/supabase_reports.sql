-- 소원 공방: 응원·신고 추가 (supabase_lanterns.sql을 한 번 실행한 뒤, 이 파일을 SQL Editor에서 한 번 실행)
-- 여러 번 실행해도 괜찮습니다.

-- 1) 풍등마다 신고 수. 10개 이상이면 모두의 밤하늘에서 자동으로 내려간다 (읽기 정책에서 숨김)
alter table public.sv_lanterns add column if not exists report_count int not null default 0;
drop policy if exists "lanterns read" on public.sv_lanterns;
create policy "lanterns read" on public.sv_lanterns for select using (report_count < 10);

-- 2) 신고: 한 사람(기기)이 한 풍등에 한 번. 누가 신고했는지는 앱에서 읽을 수 없다
create table if not exists public.sv_lantern_reports (
  id bigserial primary key,
  lantern_id bigint not null references public.sv_lanterns (id) on delete cascade,
  uid text not null,
  reason text not null default '',
  created_at timestamptz not null default now(),
  unique (lantern_id, uid)
);
alter table public.sv_lantern_reports enable row level security;
drop policy if exists "reports write" on public.sv_lantern_reports;
create policy "reports write" on public.sv_lantern_reports for insert
  with check (char_length(uid) between 1 and 24 and char_length(reason) <= 20);

-- 신고가 들어오면 그 풍등의 신고 수를 다시 센다
create or replace function public.sv_report_count() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.sv_lanterns set report_count = (select count(*) from public.sv_lantern_reports where lantern_id = new.lantern_id)
  where id = new.lantern_id;
  return new;
end;
$$;
drop trigger if exists sv_report_count on public.sv_lantern_reports;
create trigger sv_report_count after insert on public.sv_lantern_reports for each row execute function public.sv_report_count();

-- 3) 관리자: 신고 모아 보기·내리기는 윷놀이 저장소의 supabase/admin.sql (sv_adm_reported, sv_adm_lantern)

-- 4) 마을 사람(NPC) 풍등 응원
create table if not exists public.sv_npc_cheers (
  id bigserial primary key,
  npc_key text not null,
  uid text not null,
  created_at timestamptz not null default now(),
  unique (npc_key, uid)
);
alter table public.sv_npc_cheers enable row level security;
drop policy if exists "npc cheers read" on public.sv_npc_cheers;
drop policy if exists "npc cheers write" on public.sv_npc_cheers;
create policy "npc cheers read" on public.sv_npc_cheers for select using (true);
create policy "npc cheers write" on public.sv_npc_cheers for insert
  with check (char_length(uid) between 1 and 24 and npc_key in ('monkey', 'snowman', 'yangsun', 'snake', 'nyang', 'rabbit', 'hunjang', 'horse', 'dog', 'halmae'));

