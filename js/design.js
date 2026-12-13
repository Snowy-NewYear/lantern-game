// 풍등 디자인 데이터 (저장·공유되는 모양). 좌표는 텍스처 비율(0~1)이라 해상도와 상관없다.
//  shape: 모양 id
//  papers: 면별 한지 색 번호(HANJI) 또는 -1(안 붙임)
//  motifs: [{ id, k, x, y, s, r, c, st }]  x=둘레(0~1) y=위→아래(0~1) s=크기(텍스처 높이 비율) r=회전(도) c=색 st='stamp'|'paper'
//  text: { t, on, c, size, x, y, dir }  dir='h'|'v', size=0작게 1보통 2크게

import { DEFAULT_SHAPE, geometry, SHAPE_BY_ID } from './shapes.js';
import { HANJI, INK } from './palette.js';
import { MOTIFS } from './motifs.js';

export const LIMITS = { PHRASE: 24, MOTIFS: 40 };

export function newDesign(shape = DEFAULT_SHAPE) {
  const g = geometry(shape);
  return {
    v: 1,
    shape,
    papers: new Array(g.faceCount).fill(-1),
    motifs: [],
    text: { t: '', on: true, c: 4, size: 1, x: 0, y: 0.42, dir: 'h' },
  };
}

/** 모양을 바꾸면 면 수에 맞게 한지를 이어 붙인다 (같은 색이면 그대로) */
export function changeShape(d, shape) {
  if (d.shape === shape) return d;
  const g = geometry(shape);
  const old = d.papers;
  const allSame = old.length && old.every((p) => p === old[0]);
  const papers = new Array(g.faceCount).fill(-1).map((_, i) => (allSame ? old[0] : old[i % old.length] ?? -1));
  return { ...d, shape, papers };
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const num = (v, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const str = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, n) : '');

/** 저장소·서버에서 온 값을 믿지 않고 정리한다 */
export function sanitizeDesign(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const shape = SHAPE_BY_ID[r.shape] ? r.shape : DEFAULT_SHAPE;
  const g = geometry(shape);
  const papers = new Array(g.faceCount).fill(-1).map((_, i) => {
    const p = Array.isArray(r.papers) ? r.papers[i] : -1;
    return Number.isInteger(p) && p >= 0 && p < HANJI.length ? p : -1;
  });
  const motifs = (Array.isArray(r.motifs) ? r.motifs : [])
    .filter((m) => m && MOTIFS[m.k])
    .slice(0, LIMITS.MOTIFS)
    .map((m, i) => ({
      id: typeof m.id === 'string' ? m.id.slice(0, 12) : `m${i}`,
      k: m.k,
      x: ((num(m.x) % 1) + 1) % 1,
      y: clamp(num(m.y, 0.5), 0, 1),
      s: clamp(num(m.s, 0.2), 0.04, 0.9),
      r: Math.round(num(m.r)) % 360,
      c: Number.isInteger(m.c) && m.c >= 0 && m.c < INK.length ? m.c : 0,
      st: m.st === 'paper' ? 'paper' : 'stamp',
    }));
  const t = r.text && typeof r.text === 'object' ? r.text : {};
  return {
    v: 1,
    shape,
    papers,
    motifs,
    text: {
      t: str(t.t, LIMITS.PHRASE),
      on: t.on !== false,
      c: Number.isInteger(t.c) && t.c >= 0 && t.c < INK.length ? t.c : 4,
      size: [0, 1, 2].includes(t.size) ? t.size : 1,
      x: ((num(t.x) % 1) + 1) % 1,
      y: clamp(num(t.y, 0.42), 0.05, 0.95),
      dir: t.dir === 'v' ? 'v' : 'h',
    },
  };
}

export const hasAnyPaper = (d) => d.papers.some((p) => p >= 0);
export const shapeName = (id) => SHAPE_BY_ID[id]?.name ?? '풍등';
export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
