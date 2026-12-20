-- 소원 공방: 응원·신고 추가 (supabase_lanterns.sql을 한 번 실행한 뒤, 이 파일을 SQL Editor에서 한 번 실행)
-- 여러 번 실행해도 괜찮습니다. 관리자 암호는 바뀌지 않습니다.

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

-- 3) 관리자: 신고 3개 이상 모아 보기 (자동으로 내려간 10개 이상도 포함)
create or replace function public.sv_admin_reported(p_code text)
returns table (id bigint, uid text, nick text, design jsonb, created_at timestamptz, report_count int, reasons text)
language plpgsql security definer set search_path = public as $$
begin
  if not public.sv_admin_check(p_code) then
    return;
  end if;
  return query
    select l.id, l.uid, l.nick, l.design, l.created_at, l.report_count,
      (select string_agg(r.reason || ' ' || r.n, ', ') from (select reason, count(*) as n from public.sv_lantern_reports where lantern_id = l.id group by reason order by count(*) desc) r)
    from public.sv_lanterns l
    where l.report_count >= 3
    order by l.report_count desc, l.created_at desc
    limit 200;
end;
$$;

-- 관리자: 풍등 내리기(delete) 또는 문제없음 처리(clear: 신고 지우기)
create or replace function public.sv_admin_lantern(p_code text, p_id bigint, p_action text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not public.sv_admin_check(p_code) then
    return false;
  end if;
  if p_action = 'delete' then
    delete from public.sv_lanterns where id = p_id;
  elsif p_action = 'clear' then
    delete from public.sv_lantern_reports where lantern_id = p_id;
    update public.sv_lanterns set report_count = 0 where id = p_id;
  else
    return false;
  end if;
  return true;
end;
$$;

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

grant execute on function public.sv_admin_reported(text) to anon, authenticated;
grant execute on function public.sv_admin_lantern(text, bigint, text) to anon, authenticated;
