-- 소원 공방: 모두의 밤하늘 (눈꽃마을과 같은 Supabase 프로젝트에서 SQL Editor로 한 번 실행)
create table if not exists public.sv_lanterns (
  id bigserial primary key,
  uid text not null default '',
  nick text not null default '눈꽃 친구',
  animal text not null default '',
  design jsonb not null,
  created_at timestamptz not null default now(),
  constraint sv_lanterns_nick_len check (char_length(nick) <= 10),
  constraint sv_lanterns_design_size check (octet_length(design::text) < 12000)
);
create index if not exists sv_lanterns_created on public.sv_lanterns (created_at desc);

alter table public.sv_lanterns enable row level security;
drop policy if exists "lanterns read" on public.sv_lanterns;
drop policy if exists "lanterns write" on public.sv_lanterns;
create policy "lanterns read" on public.sv_lanterns for select using (true);
create policy "lanterns write" on public.sv_lanterns for insert with check (true);

-- 응원(불꽃): 한 사람(기기)이 한 풍등에 한 번
create table if not exists public.sv_lantern_cheers (
  id bigserial primary key,
  lantern_id bigint not null references public.sv_lanterns (id) on delete cascade,
  uid text not null,
  created_at timestamptz not null default now(),
  unique (lantern_id, uid)
);
create index if not exists sv_lantern_cheers_lantern on public.sv_lantern_cheers (lantern_id);
alter table public.sv_lantern_cheers enable row level security;
drop policy if exists "cheers read" on public.sv_lantern_cheers;
drop policy if exists "cheers write" on public.sv_lantern_cheers;
create policy "cheers read" on public.sv_lantern_cheers for select using (true);
create policy "cheers write" on public.sv_lantern_cheers for insert with check (char_length(uid) between 1 and 24);
