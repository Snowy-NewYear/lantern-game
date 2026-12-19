-- 서버에 저장된 플레이어 풍등을 모두 지운다 (되돌릴 수 없음)
-- NPC 풍등(sv_npc_lanterns, 관리자가 고친 소원)과 관리자 암호(sv_admin)는 그대로 둔다.
-- Supabase 대시보드 → SQL Editor 에 붙여 넣고 Run.

-- 지우기 전에 몇 개인지 확인
select count(*) as lanterns from public.sv_lanterns;
select count(*) as cheers from public.sv_lantern_cheers;

-- 응원(불꽃)은 풍등을 지우면 함께 지워지지만(on delete cascade) 확실히 먼저 비운다
delete from public.sv_lantern_cheers;
delete from public.sv_lanterns;

-- 확인: 둘 다 0 이어야 한다
select (select count(*) from public.sv_lanterns) as lanterns_left,
       (select count(*) from public.sv_lantern_cheers) as cheers_left,
       (select count(*) from public.sv_npc_lanterns) as npc_kept;
