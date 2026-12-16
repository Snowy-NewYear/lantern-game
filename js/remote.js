// 모두의 밤하늘 — 날린 풍등을 마을과 같은 Supabase 프로젝트(sv_lanterns 테이블)에 올리고, 다른 사람 풍등을 받아 온다.
// 서버가 없거나 테이블이 아직 없으면 조용히 이 기기 풍등만 보여 준다.

import { sanitizeDesign } from './design.js';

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

/** 풍등이 하늘에 떠 있는 시간 (하루). 지나면 내려온다 */
export const LIFE_MS = 24 * 60 * 60 * 1000;

/** 날린 풍등 올리기. 반환: 서버 번호(id) 또는 0 */
export async function shareLantern({ uid, design, nick, animal }) {
  const c = await withTimeout(client(), 6000);
  if (!c) return 0;
  try {
    const res = await withTimeout(c.from(CFG.table).insert({ uid: clean(uid, 24), nick: clean(nick, 10) || '눈꽃 친구', animal: clean(animal, 10), design }).select('id').single(), 8000);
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
      nick: clean(r.nick, 10) || '눈꽃 친구',
      animal: clean(r.animal, 10),
      design: sanitizeDesign(r.design),
      flown: Date.parse(r.created_at) || Date.now(),
    }));
  } catch {
    return [];
  }
}
