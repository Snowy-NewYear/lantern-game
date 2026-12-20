// 풍등 겉면 텍스처 = 한지 레이어 + 문양 레이어 + 글자 레이어 (각각 따로 만들고 합친다)
// rgba: 합친 색, a=0이면 한지 없음.  ink: 1=문양/글자(조명을 덜 통과)

import { geometry, TEX_S } from './shapes.js';
import { HANJI, HANJI_RGB, INK_RGB, patternAt, rng } from './palette.js';
import { bandSprite, isBand, isPix, motifSprite, pixBand, pixMain, pixScale, pixSprite } from './motifs.js';

const fiberCache = new Map();

/** 부드러운 얼룩 (0~1): 큰 칸 값을 이어 붙인 값 잡음 */
const hv = (i, j) => {
  let h = (i * 374761393 + j * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
function mottle(x, y) {
  const c = 9;
  const X = x / c;
  const Y = y / c;
  const i = Math.floor(X);
  const j = Math.floor(Y);
  const fx = X - i;
  const fy = Y - j;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const a = hv(i, j) + (hv(i + 1, j) - hv(i, j)) * sx;
  const b = hv(i, j + 1) + (hv(i + 1, j + 1) - hv(i, j + 1)) * sx;
  return a + (b - a) * sy;
}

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

// 글자 크기 (풍등 한 단위에 대한 비율). 글자는 풍등 도트보다 3배 촘촘하게 따로 그려 또렷하게 읽힌다
export const TEXT_U = [0.22, 0.27, 0.33];
export const TEXT_TS = 3;
const TEXT_MIN_U = 0.15;
export const TEXT_PX = TEXT_U.map((u) => u * TEX_S);

/** 앞면에 글자를 쓸 수 있는 상자 (텍스처 px) */
export function textBox(g) {
  const t = g.text;
  return { x0: t.x0, x1: t.x1, y0: t.ty0, y1: t.ty1, w: t.x1 - t.x0, h: t.ty1 - t.ty0, cx: (t.x0 + t.x1) / 2 / g.W, cy: (t.ty0 + t.ty1) / 2 / g.H };
}

/**
 * 글자를 줄 나눔·크기 줄이기로 상자 안에 맞춘다.
 * 반환 { lines, px }  (dir='v'면 lines는 세로줄들, 오른쪽→왼쪽 순)
 */
export function layoutText(measure, text, dir, sizeIdx, boxW, boxH, res = TEX_S) {
  const maxPx = TEXT_U[sizeIdx] * res;
  const minPx = TEXT_MIN_U * res;
  const step = Math.max(0.1, res / 92);
  const t = text.trim();
  if (!t) return { lines: [], px: maxPx };
  const tryAt = (px, allowSplit) => {
    const lh = px * 1.2;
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
    for (let px = maxPx; px >= minPx; px -= step) {
      const r = tryAt(px, split);
      if (r) return r;
    }
  return tryAt(minPx, true) || { lines: [t], px: minPx, lh: minPx * 1.2 };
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
 * 텍스처 만들기 (앞면 하나).
 * 반환 { W, H, rgba, ink, motifHit } — motifHit: 텍스처 픽셀마다 맨 위 문양 번호+1 (선택용)
 */
export class Skin {
  constructor() {
    this.key = '';
  }

  build(design, res = TEX_S) {
    const g = geometry(design.shape, res);
    this.res = res;
    const W = g.W;
    const H = g.H;
    if (!this.rgba || this.W !== W || this.H !== H) {
      this.W = W;
      this.H = H;
      this.rgba = new Uint8ClampedArray(W * H * 4);
      this.ink = new Uint8Array(W * H);
      this.motifHit = new Int16Array(W * H);
      this.paperL = new Uint8ClampedArray(W * H * 4);
      this.motifL = new Uint8ClampedArray(W * H * 4);
      this.textL = new Uint8ClampedArray(W * H * 4);
      this.paperKey = this.motifKey = this.textKey = this.composeKey = '';
    }
    const fib = fiber(W, H);

    // ── 한지 레이어
    const grad = design.grad; // NPC 풍등: 위→아래로 물들인 한지
    const pk = design.shape + res + design.papers.join(',') + (grad ? JSON.stringify(grad) + JSON.stringify(design.gradFaces || '') + design.gradPaper : '');
    if (pk !== this.paperKey) {
      this.paperKey = pk;
      const P = this.paperL;
      for (let i = 0; i < W * H; i++) {
        const f = g.face[i];
        const p = f >= 0 ? design.papers[f] : -1;
        if (p < 0 || p === undefined) {
          P[i * 4 + 3] = 0;
          continue;
        }
        const x = i % W;
        const y = (i / W) | 0;
        const pat = HANJI[p].pattern;
        let [r, gg, b] = (pat && patternAt(pat, x, y, Math.max(0.6, (2 * res) / 92))) || HANJI_RGB[p];
        const gr = design.gradPaper == null || p === design.gradPaper ? (design.gradFaces && design.gradFaces[f]) || grad : null;
        if (gr) {
          // 4×4 순서 디더로 단계 사이를 섞는다
          const t = Math.max(0, Math.min(1, Math.floor((y / H) * 10 + ((((y & 3) * 4 + (x & 3)) * 7) % 16) / 16) / 10));
          [r, gg, b] = [0, 1, 2].map((k) => gr[0][k] + (gr[1][k] - gr[0][k]) * t);
        }
        const fv = fib[i];
        if (HANJI[p].fib && !gr) {
          // 운용지: 구름처럼 은은한 얼룩 + 흰 섬유 가닥이 또렷하게 비친다
          const mo = 1 + (mottle(x, y) - 0.5) * 0.1;
          r *= mo;
          gg *= mo;
          b *= mo;
          const wv = fv === 2 ? 0.55 : fv === 1 ? 0.22 : 0;
          if (wv) {
            r += (255 - r) * wv;
            gg += (255 - gg) * wv;
            b += (255 - b) * wv;
          } else if (fv === -1) {
            r *= 0.95;
            gg *= 0.95;
            b *= 0.95;
          }
          P[i * 4] = r;
          P[i * 4 + 1] = gg;
          P[i * 4 + 2] = b;
          P[i * 4 + 3] = 255;
          continue;
        }
        const dark = (r + gg + b) / 3 < 110;
        const k = fv === 1 ? (dark ? 1.18 : 1.05) : fv === 2 ? (dark ? 1.28 : 1.09) : fv === -1 ? 0.93 : 1;
        P[i * 4] = r * k;
        P[i * 4 + 1] = gg * k;
        P[i * 4 + 2] = b * k;
        P[i * 4 + 3] = 255;
      }
    }

    // ── 문양 레이어
    const mk = JSON.stringify(design.motifs) + design.shape + res;
    if (mk !== this.motifKey) {
      this.motifKey = mk;
      this.motifL.fill(0);
      this.motifHit.fill(0);
      this.motifBounds = [];
      design.motifs.forEach((m, idx) => this.drawMotif(m, idx, g));
    }

    // ── 글자 레이어
    const t = design.text;
    const tk = `${t.on ? t.t : ''}|${t.mode}|${t.c}|${t.size}|${t.x.toFixed(4)}|${t.y.toFixed(4)}|${t.dir}|${design.shape}|${res}`;
    if (tk !== this.textKey) {
      this.textKey = tk;
      this.textBounds = null;
      this.textLayer = null;
      if (t.on && t.t.trim() && t.mode !== 'tag') this.textLayer = textLayer(t, g, res, TEXT_TS); // 쪽지에 쓴 소원은 정면에 안 쓴다
      if (this.textLayer) this.textBounds = this.textLayer.bounds;
    }

    const ck = `${this.paperKey}|${this.motifKey}|${this.textKey}`;
    if (ck === this.composeKey) return this;
    this.composeKey = ck;
    const out = this.rgba;
    const P = this.paperL;
    const M = this.motifL;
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
        const st = M[o + 3] === 254;
        const pt = M[o + 3] === 253; // 동화 그림: 한지에 물감으로 그린 것
        const a = st || pt ? 1 : M[o + 3] / 255;
        let mr = M[o];
        let mg = M[o + 1];
        let mb = M[o + 2];
        if (pt) {
          mr = mr * 0.84 + ((mr * r) / 255) * 0.1 + r * 0.06;
          mg = mg * 0.84 + ((mg * gg) / 255) * 0.1 + gg * 0.06;
          mb = mb * 0.84 + ((mb * b) / 255) * 0.1 + b * 0.06;
        } else if (!st) {
          // 한지에 붓으로 그린 것처럼: 한지 색이 살짝 배어 나오고 결이 비친다
          mr = (mr * 0.7 + (mr * r) / 255 * 0.3) * 0.88 + r * 0.12;
          mg = (mg * 0.7 + (mg * gg) / 255 * 0.3) * 0.88 + gg * 0.12;
          mb = (mb * 0.7 + (mb * b) / 255 * 0.3) * 0.88 + b * 0.12;
        }
        r += (mr - r) * a;
        gg += (mg - gg) * a;
        b += (mb - b) * a;
        ink = a > 0.5 ? (st || pt ? 2 : 1) : 0;
      }
      out[o] = r;
      out[o + 1] = gg;
      out[o + 2] = b;
      out[o + 3] = 255;
      this.ink[i] = ink;
    }
    return this;
  }

  /**
   * 문양 찍기 — 풍등 표면 좌표(su, sv)를 따라 찍는다.
   * 그래서 둥근 옆쪽·비스듬한 면에서는 좁아지고, 고리를 따라 휘어 보인다 (입체를 2D로 그린 느낌).
   */
  drawMotif(m, idx, g) {
    const W = g.W;
    const H = g.H;
    const M = this.motifL;
    const rgb = [...(INK_RGB[m.c] ?? INK_RGB[0])];
    // 도장 크기: 풍등 도트 그대로 (크기 단계마다 몇 칸짜리 그림인지)
    const zi = Math.max(1, Math.min(5, m.z | 0)) - 1;
    const res = this.res || TEX_S;
    const z = 1;
    const c = surfaceAt(g, m.x * W, m.y * H);
    const b = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 };
    const put = (i, so, sp) => {
      const a = sp.rgba[so + 3];
      if (!a) return;
      const o = i * 4;
      M[o] = sp.rgba[so];
      M[o + 1] = sp.rgba[so + 1];
      M[o + 2] = sp.rgba[so + 2];
      M[o + 3] = a < 255 ? a : sp.sticker ? 254 : sp.painted ? 253 : 255;
      if (a === 255) {
        this.motifHit[i] = idx + 1;
        const x = i % W;
        const y = (i / W) | 0;
        if (x < b.x0) b.x0 = x;
        if (x > b.x1) b.x1 = x;
        if (y < b.y0) b.y0 = y;
        if (y > b.y1) b.y1 = y;
      }
    };
    if (isBand(m.k)) {
      const Wb = Math.max(12, Math.round(res * 1.6));
      const sp = isPix(m.k)
        ? pixBand(m.k, pixMain(m.k, m.c), Wb, res >= TEX_S ? pixScale(m.k, zi) : pixScale(m.k, zi) * (res / TEX_S))
        : bandSprite(m.k, rgb, Wb, Math.max(3, Math.round(BAND_H[Math.min(2, zi)] * (res / TEX_S))));
      const Wb2 = sp.w;
      const half = (sp.h * z) / 2;
      for (let i = 0; i < W * H; i++) {
        if (g.face[i] < 0 || g.noDecor.has(g.face[i])) continue;
        const dv = g.sv[i] - c.sv;
        if (dv < -half || dv >= half) continue;
        const py = Math.floor(dv / z + sp.h / 2);
        const px = ((Math.floor((g.su[i] - c.su) / z) % Wb2) + Wb2) % Wb2;
        put(i, (py * sp.w + px) * 4, sp);
      }
    } else {
      const sp = isPix(m.k)
        ? pixSprite(m.k, pixMain(m.k, m.c), m.r, pixScale(m.k, zi) * (res / TEX_S), m.f)
        : motifSprite(m.k, rgb, m.r, Math.max(4, Math.round(STAMP_PX[Math.min(3, zi)] * (res / TEX_S))));
      const rx = Math.ceil(sp.w * z) + 4;
      const ry = Math.ceil(sp.h * z) + 4;
      const cx = Math.round(m.x * W);
      const cy = Math.round(m.y * H);
      for (let y = Math.max(0, cy - ry); y < Math.min(H, cy + ry); y++)
        for (let x = Math.max(0, cx - rx); x < Math.min(W, cx + rx); x++) {
          const i = y * W + x;
          if (g.face[i] < 0 || g.noDecor.has(g.face[i])) continue; // 위에서 본 뚜껑에는 붙이지 않는다
          const px = Math.floor((g.su[i] - c.su) / z + sp.cx);
          const py = Math.floor((g.sv[i] - c.sv) / z + sp.cy);
          if (px < 0 || py < 0 || px >= sp.w || py >= sp.h) continue;
          put(i, (py * sp.w + px) * 4, sp);
        }
    }
    this.motifBounds[idx] = b.x1 >= b.x0 ? { x0: b.x0, y0: b.y0, x1: b.x1 + 1, y1: b.y1 + 1 } : null;
  }

}

/**
 * 글자 층: 풍등 도트보다 ts배 촘촘한 1비트 그림 (따로 겹쳐 그린다).
 * 반환 { a, w, h (글자 픽셀), x, y (텍셀), ts, rgb, bounds (텍셀) }
 */
export function textLayer(t, g, res, ts) {
  const box = textBox(g);
  const lay = layoutText(measure, t.t, t.dir, t.size, box.w, box.h, res);
  if (!lay.lines.length) return null;
  const r = rasterText(lay.lines, lay.px * ts, lay.lh * ts, t.dir);
  const w = r.w / ts;
  const h = r.h / ts;
  let x = t.x * g.W - w / 2;
  let y = t.y * g.H - h / 2;
  // 풍등 밖으로 나가지 않게
  const m = res * 0.1;
  x = Math.max(box.x0 - m, Math.min(box.x1 + m - w, x));
  y = Math.max(box.y0 - m * 3, Math.min(box.y1 + m * 3 - h, y));
  x = Math.round(x * ts) / ts;
  y = Math.round(y * ts) / ts;
  const rgb = INK_RGB[t.c] ?? INK_RGB[4];
  return { a: r.a, w: r.w, h: r.h, x, y, ts, rgb, bounds: { x0: x, y0: y, x1: x + w, y1: y + h, px: lay.px, lines: lay.lines.length } };
}

/** 글자 층을 캔버스로 (색 입혀서). light>0 이면 불빛에 살짝 비친 색 */
export function textCanvas(L, light = 0) {
  const c = document.createElement('canvas');
  c.width = L.w;
  c.height = L.h;
  const g = c.getContext('2d');
  const img = g.createImageData(L.w, L.h);
  const [r, gg, b] = L.rgb;
  const k = light > 0.3 ? 0.72 : 1;
  for (let i = 0; i < L.w * L.h; i++) {
    if (!L.a[i]) continue;
    img.data[i * 4] = r * k + (light > 0.3 ? 30 : 0);
    img.data[i * 4 + 1] = gg * k + (light > 0.3 ? 8 : 0);
    img.data[i * 4 + 2] = b * k;
    img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c;
}

/** 도장 크기 단계별 칸 수 (마을 도트 크기 기준) / 테두리 띠 높이 */
export const STAMP_PX = [8, 11, 15, 20];
const BAND_H = [4, 6, 8];

/** 텍스처 위치(px)의 표면 좌표. 풍등 밖이면 가장 가까운 안쪽 점 */
export function surfaceAt(g, fx, fy) {
  const W = g.W;
  const x0 = Math.max(0, Math.min(W - 1, Math.round(fx)));
  const y0 = Math.max(0, Math.min(g.H - 1, Math.round(fy)));
  for (let r = 0; r < 40; r += 2)
    for (let dy = -r; dy <= r; dy += Math.max(1, r))
      for (let dx = -r; dx <= r; dx += 1) {
        const x = x0 + dx;
        const y = y0 + dy;
        if (x < 0 || y < 0 || x >= W || y >= g.H) continue;
        const i = y * W + x;
        if (g.face[i] >= 0 && !g.noDecor.has(g.face[i])) return { su: g.su[i] - dx, sv: g.sv[i] - dy };
      }
  return { su: fx, sv: fy };
}
