// 풍등 디자인 데이터 (저장·공유되는 모양). 좌표는 텍스처 비율(0~1)이라 해상도와 상관없다.
//  shape: 모양 id
//  papers: 면별 한지 색 번호(HANJI) 또는 -1(안 붙임)
//  motifs: [{ id, k, x, y, z, r, c }]  앞면 텍스처 비율 위치 x(왼→오) y(위→아래), z=32칸 그림을 몇 배로(1~4), r=회전(도), c=색
//  (뒷면은 앞면과 대칭이라 저장하지 않는다)
//  text: { t, on, c, size, x, y, dir, mode }  dir='h'|'v', size=0작게 1보통 2크게, mode='tag'(밑에 다는 쪽지)|'front'(예전: 정면 글씨)

import { DEFAULT_SHAPE, geometry, splitFaceMap, SHAPE_BY_ID } from './shapes.js';
import { HANJI, INK } from './palette.js';
import { MOTIFS, OLD_INK } from './motifs.js';

export const LIMITS = { PHRASE: 40, MOTIFS: 40 };

export function newDesign(shape = DEFAULT_SHAPE) {
  const g = geometry(shape);
  const tb = g.text;
  return {
    v: 2,
    pv: 5,
    shape,
    papers: new Array(g.faceCount).fill(-1),
    motifs: [],
    text: { t: '', on: true, c: 4, size: 1, x: (tb.x0 + tb.x1) / 2 / g.W, y: (tb.ty0 + tb.ty1) / 2 / g.H, dir: 'h', mode: 'tag' },
  };
}

/** 모양을 바꾸면 면 수에 맞게 한지를 이어 붙인다 (같은 색이면 그대로) */
export function changeShape(d, shape) {
  if (d.shape === shape) return d;
  const g = geometry(shape);
  const old = d.papers;
  const allSame = old.length && old.every((p) => p === old[0]);
  const papers = new Array(g.faceCount).fill(-1).map((_, i) => (allSame ? old[0] : old[i % old.length] ?? -1));
  const tb = g.text;
  const { gradFaces, ...rest } = d; // 면별 물들임은 면 번호가 바뀌면 맞지 않는다
  return { ...rest, shape, papers, text: { ...d.text, x: (tb.x0 + tb.x1) / 2 / g.W, y: (tb.ty0 + tb.ty1) / 2 / g.H } };
}

// NPC 풍등만 쓰는 값: grad(위→아래 물들인 한지, [위 rgb, 아래 rgb]) · gradFaces(면별 물들임) · gradPaper(물들임이 들어가는 한지 번호) · tassel(술 색 rgb)
const rgb = (v) => Array.isArray(v) && v.length === 3 && v.every((x) => Number.isFinite(x)) ? v.map((x) => clamp(Math.round(x), 0, 255)) : null;
const pair = (v) => (Array.isArray(v) && v.length === 2 && rgb(v[0]) && rgb(v[1]) ? [rgb(v[0]), rgb(v[1])] : null);
/** 예전 면 번호로 된 { 면: 값 } 을 새 면 번호로 */
function remapFaces(obj, lmap) {
  if (!obj || typeof obj !== 'object') return obj;
  const out = {};
  lmap.forEach((o, f) => o >= 0 && obj[o] && (out[f] = obj[o]));
  return out;
}
function npcExtras(r, g) {
  const o = {};
  const gr = pair(r.grad);
  if (gr) {
    o.grad = gr;
    if (Number.isInteger(r.gradPaper) && r.gradPaper >= 0 && r.gradPaper < HANJI.length) o.gradPaper = r.gradPaper;
    if (r.gradFaces && typeof r.gradFaces === 'object') {
      const gf = {};
      for (const [f, v] of Object.entries(r.gradFaces)) if (+f >= 0 && +f < g.faceCount && pair(v)) gf[f] = pair(v);
      if (Object.keys(gf).length) o.gradFaces = gf;
    }
  }
  const ts = rgb(r.tassel);
  if (ts) o.tassel = ts;
  return o;
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const num = (v, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const str = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, n) : '');

/** 저장소·서버에서 온 값을 믿지 않고 정리한다 */
export function sanitizeDesign(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const shape = SHAPE_BY_ID[r.shape] ? r.shape : DEFAULT_SHAPE;
  const g = geometry(shape);
  // pv: 면 나누기 판. 4 = 지금. 없음·3 = 달 가운데 뼈대가 장식이던 판(달만 다르다). 2 = 2026-12-23 잠깐 쓰던 판(비치는 뒤쪽 고리까지 경계)
  const lmap = r.pv >= 4 ? null : r.pv === 2 ? splitFaceMap(shape) : shape === 'moon' ? splitFaceMap(shape, 'v3') : null;
  const papers = new Array(g.faceCount).fill(-1).map((_, i) => {
    const p = Array.isArray(r.papers) ? r.papers[lmap ? lmap[i] : i] : -1;
    return Number.isInteger(p) && p >= 0 && p < HANJI.length ? p : -1;
  });
  const old = r.v !== 2; // 예전(돌려 보던 입체) 풍등: 둘레 위치를 앞면 쪽으로 옮긴다
  const motifs = (Array.isArray(r.motifs) ? r.motifs : [])
    .filter((m) => m && MOTIFS[m.k])
    .slice(0, LIMITS.MOTIFS)
    .map((m, i) => {
      const band = !!MOTIFS[m.k].band;
      const zMax = band ? 4 : 5;
      const z = Number.isInteger(m.z) ? m.z : Math.round((num(m.s, 0.3) * 210) / (band ? 10 : 32));
      return {
        id: typeof m.id === 'string' ? m.id.slice(0, 12) : `m${i}`,
        k: m.k,
        x: old ? clamp(0.5 + (((num(m.x) + 0.25) % 1) - 0.5) * 0.9, 0.1, 0.9) : clamp(num(m.x, 0.5), 0, 1),
        y: clamp(num(m.y, 0.5), 0, 1),
        z: clamp(z, 1, zMax),
        r: ((Math.round(num(m.r)) % 360) + 360) % 360,
        f: m.f ? 1 : 0, // 좌우 뒤집기
        // pv 5 전: 기본 먹 번호가 달랐다 (예전 기본 먹 = 그림 원래 색). 원래 색으로 보이던 건 그대로 원래 색으로
        c: Number.isInteger(m.c) && m.c >= 0 && m.c < INK.length ? (!(r.pv >= 5) && OLD_INK[m.k] !== undefined && m.c === OLD_INK[m.k] ? MOTIFS[m.k].ink : m.c) : 0,
      };
    });
  const t = r.text && typeof r.text === 'object' ? r.text : {};
  const tb = g.text;
  return {
    v: 2,
    shape,
    papers,
    motifs,
    pv: 5,
    ...npcExtras(lmap ? { ...r, gradFaces: remapFaces(r.gradFaces, lmap) } : r, g),
    text: {
      t: str(t.t, LIMITS.PHRASE),
      on: t.on !== false,
      c: Number.isInteger(t.c) && t.c >= 0 && t.c < INK.length ? t.c : 4,
      size: [0, 1, 2].includes(t.size) ? t.size : 1,
      x: old ? (tb.x0 + tb.x1) / 2 / g.W : clamp(num(t.x, 0.5), 0.05, 0.95),
      y: old ? (tb.ty0 + tb.ty1) / 2 / g.H : clamp(num(t.y, 0.5), 0.05, 0.95),
      dir: t.dir === 'v' ? 'v' : 'h',
      mode: t.mode === 'tag' ? 'tag' : 'front', // tag = 풍등 밑 소원 쪽지 (예전 풍등은 정면 글씨)
    },
  };
}

export const hasAnyPaper = (d) => d.papers.some((p) => p >= 0);
export const shapeName = (id) => SHAPE_BY_ID[id]?.name ?? '풍등';
export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
