// 이 기기 저장 (localStorage). 마을과 같은 sv_ 접두사라, 마을에서 "저장하고 하기"로 로그인한 사람은
// 마을의 클라우드 저장(sv_saves, 본인만 읽기)에 함께 백업된다.

import { sanitizeDesign } from './design.js';

export const KEYS = {
  draft: 'sv_ldraft', // 만들던 풍등 (새로고침해도 복구)
  mine: 'sv_lanterns', // 내가 만든 풍등들
  settings: 'sv_lamp_set',
};
export const MAX_MINE = 40;

let memory = {};
function get(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return memory[key] ?? null;
  }
}
function set(key, v) {
  memory[key] = v;
  try {
    localStorage.setItem(key, JSON.stringify(v));
    return true;
  } catch {
    return false;
  }
}

// ── 만들던 풍등
export function loadDraft() {
  const d = get(KEYS.draft);
  if (!d || typeof d !== 'object' || !d.design) return null;
  return {
    design: sanitizeDesign(d.design),
    step: ['shape', 'paper', 'decor', 'wish', 'done'].includes(d.step) ? d.step : 'shape',
    angle: typeof d.angle === 'number' && Number.isFinite(d.angle) ? d.angle : 0,
    visited: Array.isArray(d.visited) ? d.visited.filter((s) => typeof s === 'string').slice(0, 6) : [],
    editing: typeof d.editing === 'string' ? d.editing.slice(0, 40) : null,
    made: typeof d.made === 'number' ? d.made : Date.now(),
    t: d.t || 0,
  };
}
export function saveDraft(draft) {
  return set(KEYS.draft, { ...draft, t: Date.now() });
}
export function clearDraft() {
  try {
    localStorage.removeItem(KEYS.draft);
  } catch {}
  delete memory[KEYS.draft];
}

// ── 내 풍등
/** { id, design, made, flown } */
export function loadMine() {
  const list = get(KEYS.mine);
  if (!Array.isArray(list)) return [];
  return list
    .filter((r) => r && typeof r.id === 'string')
    .map((r) => ({
      id: r.id.slice(0, 40),
      design: sanitizeDesign(r.design),
      made: Number(r.made) || Date.now(),
      flown: Number(r.flown) || 0,
      shared: r.shared ? 1 : 0, // 모두의 밤하늘에 올라감
      sid: Number(r.sid) || 0, // 서버 번호
      guest: r.guest ? 1 : 0, // 손님일 때 날림 (올리지 않음)
    }));
}
export function saveMine(list) {
  return set(KEYS.mine, list.slice(0, MAX_MINE));
}
export function upsertMine(rec) {
  const list = loadMine();
  const i = list.findIndex((r) => r.id === rec.id);
  if (i >= 0) list[i] = rec;
  else list.unshift(rec);
  const ok = saveMine(list);
  return { ok, full: list.length > MAX_MINE };
}
export function removeMine(id) {
  saveMine(loadMine().filter((r) => r.id !== id));
}

export function loadSettings() {
  const s = get(KEYS.settings) || {};
  return { sound: s.sound !== false, vibration: s.vibration !== false };
}
export function saveSettings(s) {
  set(KEYS.settings, s);
}
