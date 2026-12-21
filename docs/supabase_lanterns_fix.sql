-- 소원 공방: 모두의 밤하늘 공유 고치기 (2026-12-21)
-- 증상: 다른 사람 풍등이 안 보임. 원인: 표는 있는데 앱의 공개 키(anon)·로그인 사용자(authenticated)에게
--       표 권한(GRANT)이 없어서 "permission denied for table sv_lanterns" 로 읽기·올리기가 모두 실패했다.
-- Supabase 대시보드 → SQL Editor 에 통째로 붙여 넣고 Run 한 번. 여러 번 실행해도 괜찮다.

-- 1) 표 권한
grant usage on schema public to anon, authenticated;
grant select on public.sv_lanterns, public.sv_lantern_cheers, public.sv_npc_lanterns to anon, authenticated;
grant insert on public.sv_lanterns to authenticated;                       -- 풍등 올리기는 로그인한 사람만
grant insert on public.sv_lantern_cheers to anon, authenticated;          -- 응원은 손님도
grant usage, select on sequence public.sv_lanterns_id_seq, public.sv_lantern_cheers_id_seq to anon, authenticated;

-- 신고·NPC 응원 표가 있으면 같이 (없으면 건너뜀)
do $$
begin
  if to_regclass('public.sv_lantern_reports') is not null then
    execute 'grant insert on public.sv_lantern_reports to anon, authenticated';
    execute 'grant usage, select on all sequences in schema public to anon, authenticated';
  end if;
  if to_regclass('public.sv_npc_cheers') is not null then
    execute 'grant select, insert on public.sv_npc_cheers to anon, authenticated';
    execute 'grant usage, select on all sequences in schema public to anon, authenticated';
  end if;
end $$;

-- 2) 손님 풍등은 서버에 올리지 않는다: 올리기 정책을 로그인한 사람으로 좁힌다
--    (게임도 손님이면 올리지 않고 그 기기에만 저장한다)
drop policy if exists "lanterns write" on public.sv_lanterns;
create policy "lanterns write" on public.sv_lanterns for insert to authenticated with check (true);

-- 3) 확인: 아래가 오류 없이 숫자를 돌려주면 끝
select count(*) as lanterns from public.sv_lanterns;
