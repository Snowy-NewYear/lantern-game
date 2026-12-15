// 모두의 밤하늘 — 날린 풍등을 마을과 같은 Supabase 프로젝트(sv_lanterns 테이블)에 올리고, 다른 사람 풍등을 받아 온다.
// 서버가 없거나 테이블이 아직 없으면 조용히 이 기기 풍등만 보여 준다.

import { sanitizeDesign } from './design.js';

const CFG = {
  url: 'https://ulwiijcxonluotopyzaj.supabase.co', // 눈꽃마을·윷놀이와 같은 프로젝트
  anonKey: 'sb_publishable_8e_UoPH981FLhB7yrhe3UQ_IMdEBqhu', // 공개 키
  table: 'sv_lanterns',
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

/** 날린 풍등 올리기. 반환 true/false */
export async function shareLantern({ uid, design, nick, animal }) {
  const c = await withTimeout(client(), 6000);
  if (!c) return false;
  try {
    const res = await withTimeout(c.from(CFG.table).insert({ uid: clean(uid, 24), nick: clean(nick, 10) || '눈꽃 친구', animal: clean(animal, 10), design }), 8000);
    return !!res && !res.error;
  } catch {
    return false;
  }
}

/** 다른 사람들 풍등 (최근 것부터) → [{ key, uid, nick, animal, design, flown }] */
export async function fetchSky(limit = 60) {
  const c = await withTimeout(client(), 6000);
  if (!c) return [];
  try {
    const res = await withTimeout(c.from(CFG.table).select('id,uid,nick,animal,design,created_at').order('created_at', { ascending: false }).limit(limit), 8000);
    if (!res || res.error || !Array.isArray(res.data)) return [];
    return res.data.map((r) => ({
      key: `s${r.id}`,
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
