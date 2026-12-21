// 모두의 밤하늘 — 날린 풍등을 마을과 같은 Supabase 프로젝트(sv_lanterns 테이블)에 올리고, 다른 사람 풍등을 받아 온다.
// 서버가 없거나 테이블이 아직 없으면 조용히 이 기기 풍등만 보여 준다.

import { sanitizeDesign } from './design.js';
import { checkText, maskText } from './filter.js';

/** 닉네임도 쪽지와 같은 규칙: 걸리면 '눈꽃 친구'로 보인다 */
const safeNick = (n) => (n && checkText(n).ok ? n : '눈꽃 친구');

/** 다른 사람 풍등: 쪽지의 욕설·개인정보는 ○로 가린다 */
function cleanDesign(raw) {
  const d = sanitizeDesign(raw);
  if (d.text?.t) d.text.t = maskText(d.text.t);
  return d;
}

const CFG = {
  url: 'https://ulwiijcxonluotopyzaj.supabase.co', // 눈꽃마을·윷놀이와 같은 프로젝트
  anonKey: 'sb_publishable_8e_UoPH981FLhB7yrhe3UQ_IMdEBqhu', // 공개 키
  table: 'sv_lanterns',
  cheers: 'sv_lantern_cheers',
  sdk: 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2',
};

let clientP = null;
function loadScript(src) {
  return new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = ok;
    s.onerror = no;
    document.head.append(s);
  });
}
/** 마을 창이 이미 연결해 둔 클라이언트를 빌려 쓰고, 없으면 직접 만든다 */
function client() {
  if (clientP) return clientP;
  clientP = (async () => {
    try {
      const p = window.parent !== window ? window.parent : null;
      if (p && p.__svOnlineReady) {
        const c = await p.__svOnlineReady;
        if (c) return c;
      }
    } catch {}
    try {
      if (!window.supabase) await loadScript(CFG.sdk);
      return window.supabase.createClient(CFG.url, CFG.anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
    } catch {
      return null;
    }
  })();
  return clientP;
}

const withTimeout = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(() => r(null), ms))]);
const clean = (s, n) => String(s || '').replace(/[<>&"'`\u0000-\u001f]/g, '').slice(0, n);

/** 마을에 로그인한 사람인가 (손님이면 false).
 *  마을의 로그인 모드 sv_auth.mode === 'save' 이고, 빌려 쓴 마을 클라이언트에 로그인 세션이 있어야 한다.
 *  손님 풍등은 서버에 올리지 않아 그 손님 기기에서만 보인다 (수정 요청 2026-12-21). */
export async function isLoggedIn() {
  let a = null;
  try {
    a = JSON.parse(localStorage.getItem('sv_auth') || 'null');
  } catch {}
  if (!a || a.mode !== 'save') return false;
  const c = await withTimeout(client(), 6000);
  if (!c || !c.auth) return false;
  try {
    const res = await withTimeout(c.auth.getSession(), 6000);
    return !!res?.data?.session;
  } catch {
    return false;
  }
}

/** 풍등이 하늘에 떠 있는 시간 (하루). 지나면 내려온다 */
export const LIFE_MS = 24 * 60 * 60 * 1000;

/** 날린 풍등 올리기 (로그인한 사람만). 반환: 서버 번호(id) 또는 0 */
export async function shareLantern({ uid, design, nick, animal }) {
  if (!(await isLoggedIn())) return 0;
  const c = await withTimeout(client(), 6000);
  if (!c) return 0;
  try {
    const res = await withTimeout(c.from(CFG.table).insert({ uid: clean(uid, 24), nick: safeNick(clean(nick, 10)), animal: clean(animal, 10), design }).select('id').single(), 8000);
    return res && !res.error && res.data ? Number(res.data.id) || 0 : 0;
  } catch {
    return 0;
  }
}

/** 응원(불꽃) 보내기 — 한 사람이 한 풍등에 한 번. 반환 true(보냄·이미 보냄)/false */
export async function cheerLantern(sid, uid) {
  const c = await withTimeout(client(), 6000);
  if (!c || !sid) return false;
  try {
    const res = await withTimeout(c.from(CFG.cheers).insert({ lantern_id: sid, uid: clean(uid, 24) }), 8000);
    return !!res && (!res.error || res.error.code === '23505');
  } catch {
    return false;
  }
}

/** 풍등 번호들 → { 번호: 받은 응원 수 } */
export async function fetchCheers(sids) {
  const ids = [...new Set(sids.filter(Boolean))].slice(0, 300);
  const c = ids.length ? await withTimeout(client(), 6000) : null;
  if (!c) return {};
  try {
    const res = await withTimeout(c.from(CFG.cheers).select('lantern_id').in('lantern_id', ids).limit(5000), 8000);
    if (!res || res.error || !Array.isArray(res.data)) return {};
    const out = {};
    for (const r of res.data) out[r.lantern_id] = (out[r.lantern_id] || 0) + 1;
    return out;
  } catch {
    return {};
  }
}

/** 지금 하늘에 떠 있는(하루 안에 날린) 다른 사람들 풍등 → [{ key, sid, uid, nick, animal, design, flown }] */
export async function fetchSky(limit = 60) {
  const c = await withTimeout(client(), 6000);
  if (!c) return [];
  try {
    const res = await withTimeout(c.from(CFG.table).select('id,uid,nick,animal,design,created_at').gte('created_at', new Date(Date.now() - LIFE_MS).toISOString()).order('created_at', { ascending: false }).limit(limit), 8000);
    if (!res || res.error || !Array.isArray(res.data)) return [];
    return res.data.map((r) => ({
      key: `s${r.id}`,
      sid: Number(r.id),
      uid: clean(r.uid, 24),
      nick: safeNick(clean(r.nick, 10)),
      animal: clean(r.animal, 10),
      design: cleanDesign(r.design),
      flown: Date.parse(r.created_at) || Date.now(),
    }));
  } catch {
    return [];
  }
}

// ── 마을 사람(NPC) 풍등: 누구나 읽고, 관리자 암호를 아는 사람만 고친다 (암호 확인은 서버 함수가 한다)

/** 관리자 암호 확인. 반환 'ok' | 'wrong' | 'offline' */
export async function adminCheck(code) {
  const c = await withTimeout(client(), 6000);
  if (!c) return 'offline';
  try {
    const res = await withTimeout(c.rpc('sv_admin_check', { p_code: String(code || '') }), 8000);
    if (!res || res.error) return res?.error?.code === 'PGRST202' ? 'offline' : 'offline';
    return res.data === true ? 'ok' : 'wrong';
  } catch {
    return 'offline';
  }
}

/** 고친 NPC 풍등 → { key: data } */
export async function fetchNpc() {
  const c = await withTimeout(client(), 6000);
  if (!c) return {};
  try {
    const res = await withTimeout(c.from('sv_npc_lanterns').select('key,data'), 8000);
    if (!res || res.error || !Array.isArray(res.data)) return {};
    const out = {};
    for (const r of res.data) if (r && typeof r.key === 'string' && r.data && typeof r.data === 'object') out[r.key] = r.data;
    return out;
  } catch {
    return {};
  }
}

/** NPC 풍등 저장 (관리자). 반환 true/false */
export async function saveNpc(code, key, data) {
  const c = await withTimeout(client(), 6000);
  if (!c) return false;
  try {
    const res = await withTimeout(c.rpc('sv_npc_save', { p_code: String(code || ''), p_key: key, p_data: data }), 8000);
    return !!res && !res.error && res.data === true;
  } catch {
    return false;
  }
}

// ── 신고 · NPC 응원

/** 신고 — 한 사람이 한 풍등에 한 번. 반환 true(보냄·이미 보냄)/false */
export async function reportLantern(sid, uid, reason) {
  const c = await withTimeout(client(), 6000);
  if (!c || !sid) return false;
  try {
    const res = await withTimeout(c.from('sv_lantern_reports').insert({ lantern_id: sid, uid: clean(uid, 24), reason: clean(reason, 20) }), 8000);
    return !!res && (!res.error || res.error.code === '23505');
  } catch {
    return false;
  }
}

/** 관리자: 신고 3개 이상 풍등 → [{ sid, nick, design, flown, reports, reasons }] 또는 null(서버 없음·실패) */
export async function fetchReported(code) {
  const c = await withTimeout(client(), 6000);
  if (!c) return null;
  try {
    const res = await withTimeout(c.rpc('sv_admin_reported', { p_code: String(code || '') }), 8000);
    if (!res || res.error || !Array.isArray(res.data)) return null;
    return res.data.map((r) => ({
      sid: Number(r.id),
      nick: clean(r.nick, 10) || '눈꽃 친구',
      design: sanitizeDesign(r.design),
      flown: Date.parse(r.created_at) || Date.now(),
      reports: Number(r.report_count) || 0,
      reasons: clean(r.reasons, 120),
    }));
  } catch {
    return null;
  }
}

/** 관리자: 'delete'(내리기) | 'clear'(문제없음, 신고 지우기). 반환 true/false */
export async function adminLantern(code, sid, action) {
  const c = await withTimeout(client(), 6000);
  if (!c) return false;
  try {
    const res = await withTimeout(c.rpc('sv_admin_lantern', { p_code: String(code || ''), p_id: sid, p_action: action }), 8000);
    return !!res && !res.error && res.data === true;
  } catch {
    return false;
  }
}

/** NPC 풍등 응원 보내기 */
export async function cheerNpc(key, uid) {
  const c = await withTimeout(client(), 6000);
  if (!c) return false;
  try {
    const res = await withTimeout(c.from('sv_npc_cheers').insert({ npc_key: key, uid: clean(uid, 24) }), 8000);
    return !!res && (!res.error || res.error.code === '23505');
  } catch {
    return false;
  }
}

/** NPC 풍등 응원 수 → { key: n } */
export async function fetchNpcCheers() {
  const c = await withTimeout(client(), 6000);
  if (!c) return {};
  try {
    const res = await withTimeout(c.from('sv_npc_cheers').select('npc_key').limit(5000), 8000);
    if (!res || res.error || !Array.isArray(res.data)) return {};
    const out = {};
    for (const r of res.data) out[r.npc_key] = (out[r.npc_key] || 0) + 1;
    return out;
  } catch {
    return {};
  }
}
