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
-- 풍등 올리기는 마을에 로그인한 사람만 (손님 풍등은 그 기기에만 남는다)
create policy "lanterns write" on public.sv_lanterns for insert to authenticated with check (true);
-- 표 권한: 이게 없으면 정책이 있어도 "permission denied" 로 아무도 못 읽는다
grant select on public.sv_lanterns to anon, authenticated;
grant insert on public.sv_lanterns to authenticated;
grant usage, select on sequence public.sv_lanterns_id_seq to anon, authenticated;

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
grant select, insert on public.sv_lantern_cheers to anon, authenticated;
grant usage, select on sequence public.sv_lantern_cheers_id_seq to anon, authenticated;

-- ───── 마을 사람(NPC) 풍등 · 관리자 ─────
-- NPC 풍등: 누구나 읽기만. 고치기는 관리자 암호를 확인하는 함수(sv_npc_save)로만.
create table if not exists public.sv_npc_lanterns (
  key text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  constraint sv_npc_size check (octet_length(data::text) < 20000)
);
alter table public.sv_npc_lanterns enable row level security;
drop policy if exists "npc read" on public.sv_npc_lanterns;
create policy "npc read" on public.sv_npc_lanterns for select using (true);
grant select on public.sv_npc_lanterns to anon, authenticated;

-- 관리자 암호(해시만 저장). 이 표는 정책이 없어서 앱에서는 읽을 수 없다.
create table if not exists public.sv_admin (
  id int primary key default 1,
  code_hash text not null
);
alter table public.sv_admin enable row level security;

-- ▼ 아래 '여기에-관리자-암호'를 원하는 암호로 바꿔서 실행하세요 (다시 실행하면 암호가 바뀝니다)
insert into public.sv_admin (id, code_hash)
values (1, encode(sha256(convert_to('여기에-관리자-암호', 'UTF8')), 'hex'))
on conflict (id) do update set code_hash = excluded.code_hash;

create or replace function public.sv_admin_check(p_code text)
returns boolean language sql security definer set search_path = public as $$
  select exists (select 1 from public.sv_admin where code_hash = encode(sha256(convert_to(coalesce(p_code, ''), 'UTF8')), 'hex'));
$$;

create or replace function public.sv_npc_save(p_code text, p_key text, p_data jsonb)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not public.sv_admin_check(p_code) then
    return false;
  end if;
  if p_key not in ('monkey', 'snowman', 'yangsun', 'snake', 'nyang', 'rabbit', 'hunjang', 'horse', 'dog', 'halmae') then
    return false;
  end if;
  insert into public.sv_npc_lanterns (key, data, updated_at) values (p_key, p_data, now())
  on conflict (key) do update set data = excluded.data, updated_at = now();
  return true;
end;
$$;
grant execute on function public.sv_admin_check(text) to anon, authenticated;
grant execute on function public.sv_npc_save(text, text, jsonb) to anon, authenticated;
