// 풍등 겉면 텍스처 = 한지 레이어 + 문양 레이어 + 글자 레이어 (각각 따로 만들고 합친다)
// rgba: 합친 색, a=0이면 한지 없음.  ink: 1=문양/글자(조명을 덜 통과)

import { geometry } from './shapes.js';
import { HANJI, HANJI_RGB, INK_RGB, patternAt, rng } from './palette.js';
import { bandTile, isBand, isSprite, rasterize, rasterizeColor } from './motifs.js';

const fiberCache = new Map();

/** 한지 섬유 결: -1(어두운 결) / 0 / +1(밝은 섬유) / +2(굵은 닥 섬유) */
function fiber(w, h) {
  const key = `${w}x${h}`;
  if (fiberCache.has(key)) return fiberCache.get(key);
  const f = new Int8Array(w * h);
  const R = rng(9137 + w * 31 + h);
  // 흩어진 점
  for (let i = 0; i < w * h; i++) {
    const r = R();
    f[i] = r < 0.05 ? 1 : r > 0.965 ? -1 : 0;
  }
  // 섬유 가닥 (짧은 곡선)
  const strands = Math.round((w * h) / 70);
  for (let s = 0; s < strands; s++) {
    let x = R() * w;
    let y = R() * h;
    let a = R() * Math.PI * 2;
    const len = 3 + R() * 7;
    const v = R() < 0.75 ? 1 : 2;
    for (let i = 0; i < len; i++) {
      const ix = ((Math.floor(x) % w) + w) % w;
      const iy = Math.floor(y);
      if (iy >= 0 && iy < h) f[iy * w + ix] = v;
      a += (R() - 0.5) * 0.9;
      x += Math.cos(a);
      y += Math.sin(a) * 0.6;
    }
  }
  fiberCache.set(key, f);
  return f;
}

const hash = (x, y, s) => {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};

export const TEXT_PX = [20, 25, 31];

/** 한 면의 텍스처 영역 계산용 */
function faceOfTexel(g, tx, ty, W, H) {
  const u = (tx + 0.5) / W;
  const v = 1 - (ty + 0.5) / H;
  return g.bandOf(v) * g.n + Math.min(g.n - 1, Math.floor(u * g.n));
}

/** 앞면에 글자를 쓸 수 있는 폭 (텍스처 px) */
export function textBox(g) {
  const W = g.texW;
  const H = g.texH;
  const wFrac = { square: 0.2, round: 0.22, wish: 0.24, roof: 0.2, diamond: 0.17, flower: 0.19 }[g.id] ?? 0.2;
  // 뼈대로 나뉜 구역 중 가장 넓은 구역에 쓴다
  const big = g.bands.reduce((a, b) => (b.tvBot - b.tvTop > a.tvBot - a.tvTop ? b : a));
  const top = Math.max(0.04, big.tvTop);
  const bot = big.tvBot;
  return { w: Math.floor(W * wFrac), h: Math.floor(H * (bot - top) * 0.92), tvTop: top, tvBot: bot };
}

/**
 * 글자를 줄 나눔·크기 줄이기로 상자 안에 맞춘다.
 * 반환 { lines, px }  (dir='v'면 lines는 세로줄들, 오른쪽→왼쪽 순)
 */
export function layoutText(measure, text, dir, sizeIdx, boxW, boxH) {
  const t = text.trim();
  if (!t) return { lines: [], px: TEXT_PX[sizeIdx] };
  const tryAt = (px, allowSplit) => {
    const lh = Math.round(px * 1.2);
    if (dir === 'v') {
      const perCol = Math.max(1, Math.floor(boxH / lh));
      const cols = [];
      for (const word of t.split(/\s+/)) {
        const chars = [...word];
        if (chars.length > perCol && !allowSplit) return null;
        for (let i = 0; i < chars.length; i += perCol) cols.push(chars.slice(i, i + perCol).join(''));
      }
      return cols.length * lh <= boxW ? { lines: cols, px, lh } : null;
    }
    const fits = (s) => measure(s, px) <= boxW;
    const lines = [];
    let cur = '';
    for (const w of t.split(/\s+/)) {
      const cand = cur ? `${cur} ${w}` : w;
      if (fits(cand)) {
        cur = cand;
        continue;
      }
      if (cur) lines.push(cur);
      cur = '';
      if (fits(w)) {
        cur = w;
        continue;
      }
      if (!allowSplit) return null;
      for (const ch of w) {
        if (fits(cur + ch)) cur += ch;
        else {
          lines.push(cur);
          cur = ch;
        }
      }
    }
    if (cur) lines.push(cur);
    return lines.length * lh <= boxH ? { lines, px, lh } : null;
  };
  for (const split of [false, true])
    for (let px = TEXT_PX[sizeIdx]; px >= 13; px--) {
      const r = tryAt(px, split);
      if (r) return r;
    }
  return tryAt(13, true) || { lines: [t], px: 13, lh: 16 };
}

let mctx = null;
const FONT = (px) => `700 ${px}px SnowText, "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
function measure(s, px) {
  if (!mctx) mctx = document.createElement('canvas').getContext('2d');
  mctx.font = FONT(px);
  return mctx.measureText(s).width;
}

/** 글자 한 묶음을 1비트 픽셀로 그린다 */
function rasterText(lines, px, lh, dir) {
  const c = document.createElement('canvas');
  const pad = 2;
  let w;
  let h;
  if (dir === 'v') {
    w = lines.length * lh + pad * 2;
    h = Math.max(...lines.map((l) => [...l].length)) * lh + pad * 2;
  } else {
    w = Math.ceil(Math.max(...lines.map((l) => measure(l, px)))) + pad * 2;
    h = lines.length * lh + pad * 2;
  }
  const SS = 4; // 크게 그린 뒤 줄여서 픽셀로 (획이 끊기지 않게)
  c.width = Math.max(1, w) * SS;
  c.height = Math.max(1, h) * SS;
  const g = c.getContext('2d');
  g.scale(SS, SS);
  g.font = FONT(px);
  g.fillStyle = '#000';
  g.textBaseline = 'middle';
  g.textAlign = 'center';
  if (dir === 'v') {
    lines.forEach((col, i) => {
      const x = w - pad - lh * (i + 0.5);
      [...col].forEach((ch, j) => g.fillText(ch, x, pad + lh * (j + 0.5) + 0.5));
    });
  } else {
    lines.forEach((l, i) => g.fillText(l, w / 2, pad + lh * (i + 0.5) + 0.5));
  }
  const id = g.getImageData(0, 0, c.width, c.height).data;
  const W2 = Math.max(1, w);
  const H2 = Math.max(1, h);
  const a = new Uint8Array(W2 * H2);
  for (let y = 0; y < H2; y++)
    for (let x = 0; x < W2; x++) {
      let sum = 0;
      for (let sy = 0; sy < SS; sy++) for (let sx = 0; sx < SS; sx++) sum += id[((y * SS + sy) * c.width + x * SS + sx) * 4 + 3];
      a[y * W2 + x] = sum / (SS * SS * 255) >= 0.4 ? 1 : 0;
    }
  return { w: W2, h: H2, a };
}

/**
 * 텍스처 만들기.
 * 반환 { W, H, rgba, ink, face, motifHit } — motifHit: 텍스처 픽셀마다 맨 위 문양 번호+1 (선택용)
 */
export class Skin {
  constructor() {
    this.key = '';
  }

  build(design, layers = { paper: true, motifs: true, text: true }) {
    const g = geometry(design.shape);
    const W = g.texW;
    const H = g.texH;
    if (!this.rgba || this.W !== W || this.H !== H) {
      this.W = W;
      this.H = H;
      this.rgba = new Uint8ClampedArray(W * H * 4);
      this.ink = new Uint8Array(W * H);
      this.face = new Int16Array(W * H);
      this.motifHit = new Int16Array(W * H);
      this.paperL = new Uint8ClampedArray(W * H * 4);
      this.motifL = new Uint8ClampedArray(W * H * 4);
      this.textL = new Uint8ClampedArray(W * H * 4);
      this.paperKey = this.motifKey = this.textKey = this.composeKey = '';
    }
    const fib = fiber(W, H);

    // ── 한지 레이어
    const pk = design.shape + design.papers.join(',');
    if (layers.paper && pk !== this.paperKey) {
      this.paperKey = pk;
      const P = this.paperL;
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const i = y * W + x;
          const f = faceOfTexel(g, x, y, W, H);
          this.face[i] = f;
          const p = design.papers[f];
          if (p < 0 || p === undefined) {
            P[i * 4 + 3] = 0;
            continue;
          }
          const pat = HANJI[p].pattern;
          const [r, gg, b] = (pat && patternAt(pat, x, y, 2)) || HANJI_RGB[p];
          const fv = fib[i];
          const dark = (r + gg + b) / 3 < 110;
          const k = fv === 1 ? (dark ? 1.18 : 1.05) : fv === 2 ? (dark ? 1.28 : 1.09) : fv === -1 ? 0.93 : 1;
          P[i * 4] = r * k;
          P[i * 4 + 1] = gg * k;
          P[i * 4 + 2] = b * k;
          P[i * 4 + 3] = 255;
        }
      }
      this.motifKey = '';
      this.textKey = '';
    }

    // ── 문양 레이어
    const mk = JSON.stringify(design.motifs) + pk;
    if (layers.motifs && mk !== this.motifKey) {
      this.motifKey = mk;
      const M = this.motifL;
      M.fill(0);
      this.motifHit.fill(0);
      design.motifs.forEach((m, idx) => this.drawMotif(m, idx, g, W, H, M, fib));
    }

    // ── 글자 레이어
    const t = design.text;
    const tk = `${t.on ? t.t : ''}|${t.c}|${t.size}|${t.x.toFixed(4)}|${t.y.toFixed(4)}|${t.dir}|${pk}`;
    if (layers.text && tk !== this.textKey) {
      this.textKey = tk;
      const T = this.textL;
      T.fill(0);
      this.textBounds = null;
      if (t.on && t.t.trim()) this.drawText(t, g, W, H, T);
    }

    // ── 합치기 (문양·글자는 한지가 있는 곳에만) — 바뀐 게 없으면 건너뛴다
    const ck = `${this.paperKey}|${this.motifKey.length}|${this.motifKey}|${this.textKey}`;
    if (ck === this.composeKey) return this;
    this.composeKey = ck;
    const out = this.rgba;
    const P = this.paperL;
    const M = this.motifL;
    const T = this.textL;
    for (let i = 0; i < W * H; i++) {
      const o = i * 4;
      if (!P[o + 3]) {
        out[o + 3] = 0;
        this.ink[i] = 0;
        continue;
      }
      let r = P[o];
      let gg = P[o + 1];
      let b = P[o + 2];
      let ink = 0;
      if (M[o + 3]) {
        const a = M[o + 3] / 255;
        r += (M[o] - r) * a;
        gg += (M[o + 1] - gg) * a;
        b += (M[o + 2] - b) * a;
        ink = a > 0.5 ? (M[o + 3] === 254 ? 2 : 1) : 0;
      }
      if (T[o + 3]) {
        const a = T[o + 3] / 255;
        r += (T[o] - r) * a;
        gg += (T[o + 1] - gg) * a;
        b += (T[o + 2] - b) * a;
        ink = 1;
      }
      out[o] = r;
      out[o + 1] = gg;
      out[o + 2] = b;
      out[o + 3] = 255;
      this.ink[i] = ink;
    }
    return this;
  }

  drawMotif(m, idx, g, W, H, M, fib) {
    const [cr, cg, cb] = [...(INK_RGB[m.c] ?? INK_RGB[0])];
    const seed = idx * 977 + m.k.length * 131 + Math.round(m.x * 1000);
    const put = (x, y, r, gg, b, a, hit = true) => {
      if (y < 0 || y >= H) return;
      const xx = ((x % W) + W) % W;
      const i = yIdx(xx, y);
      const o = i * 4;
      M[o] = r;
      M[o + 1] = gg;
      M[o + 2] = b;
      M[o + 3] = a;
      if (hit) this.motifHit[i] = idx + 1;
    };
    const yIdx = (x, y) => y * W + x;

    if (isBand(m.k)) {
      const t = bandTile(m.k);
      const scale = Math.max(1, Math.round((m.s * H) / t.h));
      const bh = t.h * scale;
      const y0 = Math.round(m.y * H - bh / 2);
      const reps = Math.max(1, Math.round(W / (t.w * scale)));
      const cellW = W / reps;
      for (let y = 0; y < bh; y++) {
        for (let x = 0; x < W; x++) {
          const local = ((x % cellW) / cellW) * t.w;
          const tx = Math.min(t.w - 1, Math.floor(local));
          const ty = Math.floor(y / scale);
          if (!t.at(tx, ty)) continue;
          if (m.st === 'stamp' && hash(x, y, seed) < 0.07) continue;
          put(x, y0 + y, cr, cg, cb, 255);
        }
      }
      // 선택용: 띠 전체를 맞힐 수 있게
      for (let y = 0; y < bh; y++) for (let x = 0; x < W; x++) if (y0 + y >= 0 && y0 + y < H) this.motifHit[(y0 + y) * W + x] = idx + 1;
      return;
    }

    const sizePx = m.s * H;
    if (isSprite(m.k) && m.st === 'paper') {
      // 마을 동물 스티커: 원래 색 + 아래 그림자 + 테두리 흰 여백(오려 붙인 느낌)
      const c = rasterizeColor(m.k, sizePx, m.r);
      const ox = Math.round(m.x * W) - c.cx;
      const oy = Math.round(m.y * H) - c.cy;
      const on = (x, y) => x >= 0 && y >= 0 && x < c.w && y < c.h && c.rgba[(y * c.w + x) * 4 + 3];
      for (let y = -2; y < c.h + 2; y++)
        for (let x = -2; x < c.w + 2; x++) {
          if (on(x, y)) continue;
          let near = false;
          for (let dy = -2; dy <= 2 && !near; dy++) for (let dx = -2; dx <= 2; dx++) if (Math.abs(dx) + Math.abs(dy) <= 2 && on(x + dx, y + dy)) near = true;
          if (near) put(ox + x + 1, oy + y + 1, 60, 40, 30, 60, false);
        }
      for (let y = -2; y < c.h + 2; y++)
        for (let x = -2; x < c.w + 2; x++) {
          if (on(x, y)) continue;
          let near = false;
          for (let dy = -2; dy <= 2 && !near; dy++) for (let dx = -2; dx <= 2; dx++) if (Math.abs(dx) + Math.abs(dy) <= 2 && on(x + dx, y + dy)) near = true;
          if (near) put(ox + x, oy + y, 252, 248, 236, 254);
        }
      for (let y = 0; y < c.h; y++)
        for (let x = 0; x < c.w; x++) {
          const o = (y * c.w + x) * 4;
          if (c.rgba[o + 3]) put(ox + x, oy + y, c.rgba[o], c.rgba[o + 1], c.rgba[o + 2], 254);
        }
      return;
    }
    const r = rasterize(m.k, sizePx, m.r);
    const ox = Math.round(m.x * W) - r.cx;
    const oy = Math.round(m.y * H) - r.cy;
    if (m.st === 'paper') {
      // 오린 한지: 살짝 그림자 + 섬유 결 + 밝은 테두리
      for (let y = 0; y < r.h; y++)
        for (let x = 0; x < r.w; x++) {
          if (!r.a[y * r.w + x]) continue;
          const below = y + 1 < r.h && r.a[(y + 1) * r.w + x];
          const right = x + 1 < r.w && r.a[y * r.w + x + 1];
          if (!below || !right) put(ox + x + 1, oy + y + 1, 40, 25, 20, 70, false);
        }
      for (let y = 0; y < r.h; y++)
        for (let x = 0; x < r.w; x++) {
          if (!r.a[y * r.w + x]) continue;
          const edge =
            !(y > 0 && r.a[(y - 1) * r.w + x]) || !(x > 0 && r.a[y * r.w + x - 1]);
          const fi = fib[((((oy + y) % H) + H) % H) * W + ((((ox + x) % W) + W) % W)];
          const k = edge ? 1.18 : fi === 1 ? 1.07 : fi === -1 ? 0.94 : 1;
          put(ox + x, oy + y, Math.min(255, cr * k + (edge ? 14 : 0)), Math.min(255, cg * k + (edge ? 14 : 0)), Math.min(255, cb * k + (edge ? 14 : 0)), 254);
        }
      return;
    }
    // 도장: 인주 결 (군데군데 비고, 가장자리가 옅다)
    for (let y = 0; y < r.h; y++)
      for (let x = 0; x < r.w; x++) {
        if (!r.a[y * r.w + x]) continue;
        const hv = hash(ox + x, oy + y, seed);
        const edge =
          !(y > 0 && r.a[(y - 1) * r.w + x]) || !(y + 1 < r.h && r.a[(y + 1) * r.w + x]) || !(x > 0 && r.a[y * r.w + x - 1]) || !(x + 1 < r.w && r.a[y * r.w + x + 1]);
        if (hv < (edge ? 0.14 : 0.06)) continue;
        const k = hv > 0.93 ? 1.14 : hv < 0.2 ? 0.9 : 1;
        put(ox + x, oy + y, cr * k, cg * k, cb * k, edge ? 225 : 248);
      }
  }

  drawText(t, g, W, H, T) {
    const box = textBox(g);
    const lay = layoutText(measure, t.t, t.dir, t.size, box.w, box.h);
    if (!lay.lines.length) return;
    const r = rasterText(lay.lines, lay.px, lay.lh, t.dir);
    const [cr, cg, cb] = INK_RGB[t.c] ?? INK_RGB[4];
    const ox = Math.round(t.x * W - r.w / 2);
    let oy = Math.round(t.y * H - r.h / 2);
    // 위아래로 풍등 밖에 나가지 않게
    oy = Math.max(Math.round(box.tvTop * H), Math.min(Math.round(box.tvBot * H) - r.h, oy));
    for (let y = 0; y < r.h; y++)
      for (let x = 0; x < r.w; x++) {
        if (!r.a[y * r.w + x]) continue;
        const yy = oy + y;
        if (yy < 0 || yy >= H) continue;
        const xx = (((ox + x) % W) + W) % W;
        const o = (yy * W + xx) * 4;
        T[o] = cr;
        T[o + 1] = cg;
        T[o + 2] = cb;
        T[o + 3] = 255;
      }
    this.textBounds = { x0: ox, y0: oy, x1: ox + r.w, y1: oy + r.h, px: lay.px, lines: lay.lines.length };
  }
}

/** 문양이 텍스처에서 차지하는 네모 (px). 띠 문양은 한 바퀴 전체 */
export function motifRect(m, W, H) {
  if (isBand(m.k)) {
    const t = bandTile(m.k);
    const scale = Math.max(1, Math.round((m.s * H) / t.h));
    const bh = t.h * scale;
    const y0 = Math.round(m.y * H - bh / 2);
    return { x0: 0, x1: W, y0, y1: y0 + bh };
  }
  const sizePx = m.s * H;
  const r = isSprite(m.k) && m.st === 'paper' ? rasterizeColor(m.k, sizePx, m.r) : rasterize(m.k, sizePx, m.r);
  const cx = Math.round(m.x * W);
  const cy = Math.round(m.y * H);
  return { x0: cx - r.cx, x1: cx - r.cx + r.w, y0: cy - r.cy, y1: cy - r.cy + r.h };
}
