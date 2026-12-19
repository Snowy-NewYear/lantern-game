// 풍등 장식 부품 (도트): 금테 테두리·윗고리·밑받침·매듭·술·방울·별 장식·연잎.
// 한지 텍스처(설계 좌표) 밖에 따로 그린다 → 저장된 풍등의 문양 위치는 그대로.
// 모든 크기는 마을 도트 기준(풍등 한 단위 28칸)에서 정하고, 작은 그림(res<28)에서는 비율대로 줄인다.

import { drawTagBody, tagExtra } from './tag.js';

export const GOLD = { hi: [252, 228, 156], base: [232, 186, 100], mid: [204, 150, 74], lo: [158, 108, 54], dk: [116, 74, 40] };

/** 장식이 들어갈 여백 (텍셀) — 위·아래·옆 */
export function trimPad(res, tag = false) {
  const s = res / 28;
  return { x: Math.round(10 * s) + 2, t: Math.round(11 * s) + 2, b: Math.max(Math.round(25 * s), tag ? tagExtra(res) + Math.round(4 * s) : 0) + 2 };
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

function rgb2hsl([r, g, b]) {
  r /= 255;
  g /= 255;
  b /= 255;
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  const l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn;
  const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  let h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h / 6, s, l];
}
function hsl2rgb([h, s, l]) {
  const f = (n) => {
    const k = (n + h * 12) % 12;
    const a = s * Math.min(l, 1 - l);
    return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
  };
  return [f(0), f(8), f(4)];
}

/** 한지 평균색으로 술 색 정하기 (색이 거의 없는 한지는 다홍 술) */
export function tasselFrom(avg) {
  if (!avg) return [214, 98, 90];
  const [h, s, l] = rgb2hsl(avg);
  if (s < 0.14 || (l > 0.86 && s < 0.5)) return [214, 98, 90];
  return hsl2rgb([h, clamp(s * 1.25 + 0.12, 0.42, 0.72), clamp(l * 0.78, 0.5, 0.62)]);
}

/**
 * out: RGBA 버퍼 (W2×H2). g: geometry. 몸통은 (ox, oy)에 그려져 있다.
 * o: { res, light, tassel:[r,g,b], under:true(몸통보다 먼저 그릴 것만) }
 */
export function drawTrim(out, W2, H2, g, o) {
  const s = o.res / 28;
  const u = (n) => Math.max(1, Math.round(n * s));
  const lit = o.light || 0;
  const put = (x, y, c, a = 255) => {
    x |= 0;
    y |= 0;
    if (x < 0 || y < 0 || x >= W2 || y >= H2) return;
    const p = (y * W2 + x) * 4;
    if (a < 255 && out[p + 3]) {
      const k = a / 255;
      out[p] += (c[0] - out[p]) * k;
      out[p + 1] += (c[1] - out[p + 1]) * k;
      out[p + 2] += (c[2] - out[p + 2]) * k;
      return;
    }
    out[p] = c[0];
    out[p + 1] = c[1];
    out[p + 2] = c[2];
    out[p + 3] = 255;
  };
  const warm = (c) => (lit > 0.2 ? mix(c, [255, 214, 140], 0.12 * lit) : c);
  const ox = o.ox;
  const oy = o.oy;

  // ── 몸통 줄별 가로 범위
  const rows = [];
  let topTy = -1;
  let botTy = -1;
  for (let ty = 0; ty < g.H; ty++) {
    let a = 1e9;
    let b = -1;
    for (let tx = 0; tx < g.W; tx++)
      if (g.face[ty * g.W + tx] >= 0) {
        if (tx < a) a = tx;
        b = tx;
      }
    rows.push(b >= 0 ? [a, b] : null);
    if (b >= 0) {
      if (topTy < 0) topTy = ty;
      botTy = ty;
    }
  }
  if (topTy < 0) return;
  const row = (ty) => rows[clamp(ty, topTy, botTy)] || [g.W / 2, g.W / 2];
  const halfAt = (ty) => {
    const r = row(ty);
    return (r[1] - r[0] + 1) / 2;
  };
  const midAt = (ty) => {
    const r = row(ty);
    return (r[0] + r[1] + 1) / 2;
  };
  const X = (tx) => ox + tx;
  const Y = (ty) => oy + ty;

  // ── 부품
  /** 금테 받침/고리: 위에서 본 타원(cx,cy,a,e) + 앞쪽 띠 두께 h */
  const collar = (cx, cy, a, e, h, open = false, bandOnly = false) => {
    a = Math.max(1.5, a);
    for (let y = Math.floor(cy - e - 1); y <= Math.ceil(cy + e + h + 1); y++)
      for (let x = Math.floor(cx - a - 1); x <= Math.ceil(cx + a + 1); x++) {
        const dx = x + 0.5 - cx;
        const yy = y + 0.5;
        const xn = dx / a;
        if (Math.abs(xn) > 1) continue;
        const arc = e * Math.sqrt(1 - xn * xn);
        if (yy < cy - arc - 0.5 || yy > cy + arc + h + 0.5) continue;
        if (bandOnly && yy <= cy + arc - 0.5) continue; // 밑받침: 바닥판(위에서 본 면)은 몸통에 가려 안 보인다
        let c;
        if (yy <= cy + arc - 0.5 && e >= 1.2) {
          const ia = a - Math.max(1.2, 1.6 * s);
          const ie = e - 1;
          const inner = ia > 0.5 && ie > 0.3 && (dx / ia) ** 2 + ((yy - cy) / ie) ** 2 < 1;
          if (inner) c = open ? (lit > 0.2 ? [255, 220, 150] : [124, 84, 58]) : GOLD.hi;
          else c = yy < cy ? GOLD.mid : GOLD.hi;
        } else {
          const t = (yy - (cy + arc)) / Math.max(1, h);
          c = t < 0.34 ? GOLD.hi : t < 0.72 ? GOLD.base : GOLD.lo;
          if (Math.abs(xn) > 0.82) c = mix(c, GOLD.lo, 0.55);
          else if (xn < -0.35 && t < 0.72) c = mix(c, GOLD.hi, 0.4);
        }
        put(x, y, warm(c));
      }
    return cy + e + h; // 아래 끝
  };
  /** 동그란 금 꼭지 */
  const knob = (cx, cy, r) => {
    for (let y = Math.floor(cy - r - 1); y <= Math.ceil(cy + r); y++)
      for (let x = Math.floor(cx - r - 1); x <= Math.ceil(cx + r); x++) {
        const dx = x + 0.5 - cx;
        const dy = y + 0.5 - cy;
        if (dx * dx + dy * dy > r * r + 0.3) continue;
        const l = (-dx - dy) / Math.max(1, r);
        put(x, y, warm(l > 0.5 ? GOLD.hi : l > -0.4 ? GOLD.base : GOLD.lo));
      }
  };
  /** 거는 고리 */
  const ring = (cx, cy, r) => {
    for (let y = Math.floor(cy - r - 1); y <= Math.ceil(cy + r + 1); y++)
      for (let x = Math.floor(cx - r - 1); x <= Math.ceil(cx + r + 1); x++) {
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
        if (Math.abs(d - r) < 0.62) put(x, y, warm(y + 0.5 < cy ? GOLD.hi : GOLD.mid));
      }
  };
  const vline = (x, y0, y1, c) => {
    for (let y = Math.round(y0); y < Math.round(y1); y++) put(x, y, c);
  };
  const sprite = (cx, y0, rowsS, pal) => {
    const w = rowsS[0].length;
    const x0 = Math.round(cx - (w - 1) / 2);
    rowsS.forEach((r, j) => {
      for (let i = 0; i < w; i++) {
        const ch = r[i];
        if (ch !== ' ' && pal[ch]) put(x0 + i, Math.round(y0) + j, pal[ch]);
      }
    });
    return Math.round(y0) + rowsS.length;
  };
  const col = o.tassel || [214, 98, 90];
  const colD = mix(col, [70, 30, 40], 0.38);
  const colL = mix(col, [255, 246, 230], 0.42);
  /** 매듭 + 술 */
  const tassel = (cx, y0) => {
    cx = Math.round(cx - 0.5);
    let y = Math.round(y0);
    if (s < 0.5) {
      // 아주 작은 그림: 끈 + 술 덩어리
      vline(cx, y, y + 1, colD);
      put(cx, y + 1, colL);
      vline(cx, y + 2, y + 2 + u(7), col);
      return;
    }
    vline(cx, y, y + u(2), colD);
    y += u(2);
    y = sprite(cx + 0.5, y, s >= 0.8 ? [' a a ', 'aabaa', ' bcb ', 'aabaa', ' a a '] : [' a ', 'aca', ' a '], { a: col, b: colD, c: colL });
    vline(cx, y, y + 1, colD);
    y += 1;
    y = sprite(cx + 0.5, y, s >= 0.8 ? [' hgh ', ' ggg '] : ['ggg'], { h: GOLD.hi, g: GOLD.mid });
    const L = u(9);
    const pal = { d: colD, m: col, l: colL };
    const body = s >= 0.8 ? ['dmlmd', 'dmlmd'] : ['mlm'];
    for (let j = 0; j < L; j++) {
      let r = body[j % body.length];
      if (j === 0 && s >= 0.8) r = ' mlm ';
      if (j === L - 1) r = s >= 0.8 ? 'm l m' : 'l l';
      sprite(cx + 0.5, y + j, [r], pal);
    }
  };
  const bell = (cx, y0) => {
    let y = Math.round(y0);
    vline(Math.round(cx - 0.5), y, y + u(2), GOLD.dk);
    y += u(2);
    const pal = { h: GOLD.hi, b: GOLD.base, l: GOLD.lo };
    y = sprite(cx, y, s >= 0.8 ? ['  b  ', ' hbb ', ' hbl ', 'hbbbl', 'lllll'] : [' b ', 'hbl', 'lll'], pal);
    sprite(cx, y, s >= 0.8 ? [' m ', ' m '] : [' m '], { m: [136, 118, 196] });
  };
  const star = (cx, cy) =>
    sprite(cx, cy - 2, s >= 0.8 ? ['  y  ', ' yYy ', 'yyYyy', ' yyy ', ' y y '] : [' y ', 'yYy', 'y y'], { y: [255, 214, 96], Y: [255, 246, 196] });
  const leaf = (cx, cy, dir, len, wid) => {
    const ang = dir;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const R = len + 2;
    for (let y = Math.floor(cy - R); y <= Math.ceil(cy + R); y++)
      for (let x = Math.floor(cx - R); x <= Math.ceil(cx + R); x++) {
        const dx = x + 0.5 - cx;
        const dy = y + 0.5 - cy;
        const t = dx * ca + dy * sa; // 잎 길이 방향
        const n = -dx * sa + dy * ca;
        if (t < 0 || t > len) continue;
        const w = wid * Math.sin((Math.PI * t) / len) ** 0.8;
        if (Math.abs(n) > w) continue;
        let c = n < 0 ? [150, 196, 124] : [112, 160, 98];
        if (Math.abs(n) < 0.55 && t > 1 && t < len - 1) c = [92, 138, 84];
        if (Math.abs(n) > w - 0.9) c = mix(c, [70, 112, 70], 0.5);
        put(x, y, c);
      }
  };

  const id = g.id;
  const e16 = (a) => Math.max(0.8, 0.16 * a);

  if (o.under) {
    if (id === 'flower') {
      const by = Y(botTy) - u(1);
      const cx = X(midAt(botTy));
      leaf(cx - u(2), by, Math.PI * 0.94, u(19), u(4.2));
      leaf(cx + u(2), by, Math.PI * 0.06, u(19), u(4.2));
      leaf(cx - u(4), by + u(1), Math.PI * 0.8, u(13), u(3.2));
      leaf(cx + u(4), by + u(1), Math.PI * 0.2, u(13), u(3.2));
    }
    return;
  }

  // 밑받침 + 술 (모든 모양)
  const bottomOf = () => {
    if (id === 'moon' || id === 'flower' || id === 'animal' || id === 'diamond') {
      const a = id === 'diamond' ? Math.max(u(4), halfAt(botTy - 1) + 1) : u(id === 'flower' ? 8 : 7);
      const cx = X(midAt(botTy - u(1)));
      const e = e16(a);
      return [cx, collar(cx, Y(botTy) - e + 0.5, a, e, u(id === 'flower' ? 3 : 2), false, true)];
    }
    const e0 = e16(halfAt(botTy));
    const tyA = botTy - Math.round(e0) - 1;
    const a = halfAt(tyA) + (id === 'round' ? -u(8) : 0.5);
    const e = e16(a);
    const cx = X(midAt(tyA));
    return [cx, collar(cx, Y(botTy) - e + 0.5, a, e, u(id === 'round' ? 4 : 3), false, true)];
  };

  // 위 장식
  if (id === 'wish') {
    let a = 0;
    for (let ty = topTy; ty < topTy + u(7); ty++) a = Math.max(a, halfAt(ty));
    const e = e16(a);
    collar(X(midAt(topTy + 1)), Y(topTy) + e - 0.5, a + 0.5, e, u(2), true);
  } else if (id === 'round') {
    const cx = X(midAt(topTy));
    const a = u(9);
    const e = e16(a);
    const top = Y(topTy) - u(3);
    collar(cx, top, a, e, u(4));
    knob(cx, top - e - u(1), u(1.6));
    ring(cx, top - e - u(4.6), u(2.4));
  } else if (id === 'square') {
    const e0 = e16(halfAt(topTy + 2));
    const tyM = Math.min(botTy, topTy + Math.round(e0) + 1);
    const r = row(tyM);
    const cx = X(midAt(tyM));
    for (const [x, y] of [[X(r[0]) + 0.5, Y(tyM)], [X(r[1]) + 0.5, Y(tyM)], [cx, Y(topTy + Math.round(e0 * 2))]]) {
      vline(Math.round(x - 0.5), y - u(2), y, GOLD.mid);
      knob(x, y - u(2.6), u(1.6));
    }
    const rb = row(botTy - Math.round(e0) - 1);
    for (const x of [X(rb[0]) + 0.5, X(rb[1]) + 0.5]) knob(x, Y(botTy - Math.round(e0)) + u(1), u(1.4));
  } else if (id === 'roof') {
    const cx = X(midAt(topTy));
    knob(cx, Y(topTy) - u(1.8), u(1.8));
    vline(Math.round(cx - 0.5), Y(topTy) - u(6), Y(topTy) - u(3), GOLD.mid);
    knob(cx, Y(topTy) - u(6.6), u(1.1));
    // 처마 끝 (지붕 부분에서 가장 넓은 줄)
    let best = topTy;
    for (let ty = topTy; ty < topTy + (botTy - topTy) * 0.55; ty++) if (halfAt(ty) >= halfAt(best)) best = ty;
    const r = row(best);
    bell(X(r[0]) + u(1.5), Y(best) + 1);
    bell(X(r[1]) - u(1.5) + 1, Y(best) + 1);
  } else if (id === 'diamond') {
    const cx = X(midAt(topTy));
    knob(cx, Y(topTy) - u(1), u(2));
    ring(cx, Y(topTy) - u(5.4), u(2.2));
  } else if (id === 'moon') {
    const cx = X(midAt(topTy));
    ring(cx, Y(topTy) - u(2.6), u(2.2));
    // 위 뿔 안쪽에 매단 별
    const ty = topTy + u(5);
    const r = row(ty);
    const hx = X(r[1]) - u(1);
    vline(Math.round(hx), Y(ty), Y(ty) + u(9), GOLD.mid);
    star(hx + 0.5, Y(ty) + u(9) + 2);
  } else if (id === 'animal') {
    // 두 귀 사이에 작은 고리
    const cx = X(g.W / 2);
    let ty = topTy;
    while (ty < botTy && g.face[ty * g.W + Math.round(g.W / 2)] < 0) ty++;
    knob(cx, Y(ty) - u(1), u(1.4));
    ring(cx, Y(ty) - u(4.2), u(2));
  }

  const [bx, by] = bottomOf();
  if (o.tag) o.tagRect = drawTagBody(put, bx - 0.5, Math.round(by), o.res); // 소원 쪽지 (술 대신)
  else tassel(bx, by);
}
