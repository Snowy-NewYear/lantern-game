// 배경 픽셀아트: 한옥 공방 / 소원 책상 / 겨울밤 마을·밤하늘
// 모두 '아트 픽셀' 해상도 캔버스에 직접 찍고, 화면에서는 정수배로 확대(pixelated)한다.

import { rng } from './palette.js';

const R = (g, x, y, w, h, c) => {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};
const P = (g, x, y, c) => R(g, x, y, 1, 1, c);

/** 계단식(픽셀) 빛 번짐 */
export function pixelGlow(g, x, y, rx, ry, color, steps = [0.09, 0.07, 0.06]) {
  g.save();
  g.fillStyle = color;
  steps.forEach((a, i) => {
    const k = 1 - i / steps.length;
    g.globalAlpha = a;
    const w = Math.round(rx * k);
    const h = Math.round(ry * k);
    // 계단 모양 타원
    for (let yy = -h; yy <= h; yy += 2) {
      const half = Math.round(w * Math.sqrt(Math.max(0, 1 - (yy * yy) / (h * h))));
      g.fillRect(Math.round(x - half), Math.round(y + yy), half * 2, 2);
    }
  });
  g.restore();
}

// ───────────────────────── 한옥 공방 ─────────────────────────

const WOOD_D = '#4a2c1c';
const WOOD = '#6b4128';
const WOOD_L = '#8a5a37';
const WOOD_H = '#a8744a';

function woodBeam(g, x, y, w, h, vertical = false) {
  R(g, x, y, w, h, WOOD);
  if (vertical) {
    R(g, x + 1, y, 1, h, WOOD_H);
    R(g, x + w - 1, y, 1, h, WOOD_D);
    for (let yy = y + 5; yy < y + h; yy += 13) R(g, x + 2, yy, w - 3, 1, WOOD_L);
  } else {
    R(g, x, y, w, 1, WOOD_H);
    R(g, x, y + h - 1, w, 1, WOOD_D);
    for (let xx = x + 7; xx < x + w; xx += 17) R(g, xx, y + 2, 5, 1, WOOD_L);
  }
}

/** 창밖 겨울 마을 (창 안쪽 영역) */
function outsideView(g, x, y, w, h, seed) {
  const r = rng(seed);
  // 하늘
  const sky = ['#16203f', '#1b2849', '#223155', '#2a3b62', '#33466f', '#3d517a'];
  const band = Math.ceil(h / sky.length);
  sky.forEach((c, i) => R(g, x, y + i * band, w, band, c));
  // 별
  for (let i = 0; i < w * h * 0.012; i++) P(g, x + r() * w, y + r() * h * 0.5, r() < 0.3 ? '#fff4d0' : '#9fb0d8');
  // 먼 산
  for (let xx = 0; xx < w; xx++) {
    const hh = Math.round(h * 0.28 + Math.sin((xx + seed) * 0.09) * 4 + Math.sin(xx * 0.23) * 2);
    R(g, x + xx, y + h - hh, 1, hh, '#2c3a60');
    R(g, x + xx, y + h - hh, 1, 1, '#dfe6f8');
  }
  // 지붕들 (작은 한옥 실루엣, 눈 덮인 지붕 + 노란 창)
  const roofs = Math.max(2, Math.floor(w / 22));
  for (let i = 0; i < roofs; i++) {
    const rw = 16 + Math.floor(r() * 8);
    const rx = x + Math.floor((i + 0.1) * (w / roofs) + r() * 4);
    const by = y + h - 2 - Math.floor(r() * 3);
    const wallH = 6;
    R(g, rx + 3, by - wallH, rw - 6, wallH, '#3a2d33');
    R(g, rx + 5, by - wallH + 2, 3, 3, '#ffd889');
    R(g, rx + rw - 9, by - wallH + 2, 3, 3, '#ffd889');
    for (let k = 0; k < 4; k++) R(g, rx + k - 1, by - wallH - 1 - k, rw - (k - 1) * 2, 1, k === 3 ? '#f4f6ff' : '#2a3047');
    R(g, rx - 2, by - wallH - 1, 2, 1, '#f4f6ff');
    R(g, rx + rw, by - wallH - 1, 2, 1, '#f4f6ff');
    R(g, rx + 2, by - wallH - 5, rw - 4, 2, '#f4f6ff');
  }
  // 눈 덮인 땅
  R(g, x, y + h - 2, w, 2, '#e8eefc');
}

/** 창살 (띠살) 문 한 짝 — 한지가 은은하게 빛난다 */
function latticePanel(g, x, y, w, h) {
  R(g, x, y, w, h, '#efdcb2');
  // 안쪽 빛
  R(g, x + 1, y + Math.floor(h * 0.25), w - 2, Math.floor(h * 0.5), '#f5e6c2');
  const cw = 5;
  for (let xx = x; xx <= x + w; xx += cw) R(g, xx, y, 1, h, '#8a5c38');
  for (let yy = y + 3; yy < y + h; yy += 7) R(g, x, yy, w, 1, '#8a5c38');
  R(g, x, y, w, 2, WOOD);
  R(g, x, y + h - 2, w, 2, WOOD);
  R(g, x, y, 2, h, WOOD);
  R(g, x + w - 2, y, 2, h, WOOD);
}

/** 매화 가지 */
function plumBranch(g, x0, y0, dir, len, seed) {
  const r = rng(seed);
  const pts = [];
  let x = x0;
  let y = y0;
  let a = dir;
  for (let i = 0; i < len; i++) {
    pts.push([x, y]);
    a += (r() - 0.5) * 0.5;
    x += Math.cos(a);
    y += Math.sin(a);
  }
  pts.forEach(([px, py], i) => {
    const t = i < len * 0.5 ? 2 : 1;
    R(g, px, py, t, t, '#4b2b22');
    if (i % 9 === 4 && i < len - 4) {
      // 잔가지
      let bx = px;
      let by = py;
      const ba = a + (r() < 0.5 ? -1 : 1) * (0.6 + r() * 0.5);
      for (let k = 0; k < 6; k++) {
        bx += Math.cos(ba);
        by += Math.sin(ba);
        P(g, bx, by, '#4b2b22');
      }
      blossom(g, bx, by, r);
    }
  });
  for (let i = 6; i < len; i += 5) {
    const [px, py] = pts[i];
    blossom(g, px + (r() - 0.5) * 4, py + (r() - 0.5) * 4, r);
  }
}
function blossom(g, x, y, r) {
  const c = r() < 0.5 ? '#f3a3bb' : '#f7c3d0';
  const big = r() < 0.6;
  if (big) {
    R(g, x - 1, y, 3, 1, c);
    R(g, x, y - 1, 1, 3, c);
    P(g, x, y, '#fff3c4');
  } else {
    R(g, x, y, 2, 2, c);
  }
}

/** 매달린 전통 조명 (청사초롱 느낌) */
function hangingLamp(g, x, y, top, color = '#c9473b') {
  R(g, x, top, 1, y - top, '#3a2418');
  pixelGlow(g, x, y + 8, 24, 20, '#ffc56a', [0.08, 0.07, 0.07, 0.06]);
  R(g, x - 4, y, 9, 2, '#3a2418');
  R(g, x - 5, y + 2, 11, 12, '#f6d38c');
  R(g, x - 5, y + 2, 11, 3, color);
  R(g, x - 5, y + 11, 11, 3, color);
  R(g, x - 3, y + 6, 7, 4, '#fff0c4');
  R(g, x - 4, y + 14, 9, 2, '#3a2418');
  R(g, x, y + 16, 1, 3, color);
}

/** 작업대 위 도구들 */
function benchTools(g, W, benchY) {
  const y = benchY;
  // ── 왼쪽: 한지 더미
  const papers = ['#f4e7c9', '#d64a3a', '#2e8a7f', '#f6c5cf', '#e3b23e', '#bfe0f1'];
  papers.forEach((c, i) => {
    R(g, 3 + (i % 2), y - 4 - i * 2, 18, 2, c);
    R(g, 3 + (i % 2), y - 3 - i * 2, 18, 1, 'rgba(0,0,0,.12)');
  });
  // 붓통 (청화백자)
  const bx = 24;
  R(g, bx + 1, y - 22, 1, 10, '#3a2a20');
  R(g, bx + 4, y - 25, 1, 13, '#3a2a20');
  R(g, bx + 7, y - 21, 1, 9, '#3a2a20');
  R(g, bx + 1, y - 23, 1, 2, '#1d1a1a');
  R(g, bx + 4, y - 26, 1, 2, '#1d1a1a');
  R(g, bx, y - 13, 9, 11, '#e9eef5');
  R(g, bx, y - 13, 9, 1, '#ffffff');
  R(g, bx + 8, y - 12, 1, 10, '#b9c3d3');
  R(g, bx + 2, y - 9, 5, 1, '#3d5aa8');
  R(g, bx + 3, y - 7, 3, 2, '#3d5aa8');
  // 풀 그릇
  const gx = 36;
  R(g, gx, y - 6, 11, 4, '#ddd2c0');
  R(g, gx + 1, y - 7, 9, 2, '#fbf6ea');
  R(g, gx + 1, y - 3, 9, 1, '#a69a88');
  R(g, gx + 6, y - 13, 1, 7, '#8a5a37');
  R(g, gx + 5, y - 7, 3, 1, '#f2ead8');
  // ── 오른쪽: 인주, 도장, 가위
  const ix = W - 18;
  R(g, ix, y - 7, 13, 5, '#5b2a22');
  R(g, ix + 1, y - 8, 11, 2, '#7a3a2e');
  R(g, ix + 2, y - 7, 9, 2, '#d0362b');
  R(g, ix + 3, y - 7, 3, 1, '#ef6a55');
  // 나무 도장 3개
  for (let i = 0; i < 3; i++) {
    const sx = W - 36 + i * 6 - (i === 1 ? 0 : 0);
    const sy = y - 9 - (i % 2);
    R(g, sx, sy, 5, 6, '#b98250');
    R(g, sx, sy, 5, 1, '#d8a46a');
    R(g, sx + 4, sy + 1, 1, 5, '#80522c');
    R(g, sx + 1, sy - 3, 3, 3, '#9a6a3f');
    R(g, sx + 1, sy + 5, 3, 1, ['#c7372d', '#26397a', '#21766a'][i]);
  }
  // 가위
  const cx2 = W - 44;
  R(g, cx2, y - 3, 12, 1, '#9aa3b2');
  R(g, cx2 + 1, y - 4, 10, 1, '#cfd6e2');
  R(g, cx2 + 10, y - 6, 4, 4, '#b8342c');
  R(g, cx2 + 11, y - 5, 2, 2, '#7a5a3a');
  R(g, cx2 + 9, y - 2, 4, 3, '#b8342c');
  R(g, cx2 + 10, y - 1, 2, 1, '#7a5a3a');
}

/**
 * 공방 정적 배경 (한 번 그려 둔다)
 * benchY: 풍등 바닥이 닿는 높이 (작업대 윗면)
 */
export function drawWorkshop(g, W, H, benchY) {
  const r = rng(77);
  // 흙벽
  R(g, 0, 0, W, H, '#b8916a');
  for (let i = 0; i < W * H * 0.05; i++) P(g, r() * W, r() * benchY, r() < 0.5 ? '#c29c74' : '#ad8661');
  // 아랫벽 머름(나무판)
  const lowY = Math.round(benchY - 34);
  R(g, 0, lowY, W, benchY - lowY, '#7c4f31');
  for (let xx = 4; xx < W; xx += 16) R(g, xx, lowY + 3, 12, benchY - lowY - 10, '#8b5b39');
  // 들보·기둥
  woodBeam(g, 0, 0, W, 7);
  woodBeam(g, 0, lowY - 4, W, 5);
  woodBeam(g, 0, 0, 7, benchY, true);
  woodBeam(g, W - 7, 0, 7, benchY, true);
  // 창호 (가운데: 열린 창으로 눈 오는 마을)
  const wx = 12;
  const ww = W - 24;
  const wy = 12;
  const wh = Math.max(40, Math.round(lowY - 18 - wy));
  R(g, wx - 3, wy - 3, ww + 6, wh + 6, WOOD_D);
  R(g, wx - 2, wy - 2, ww + 4, 1, WOOD_H);
  const panel = Math.round(ww * 0.26);
  outsideView(g, wx + panel, wy, ww - panel * 2, wh, 5);
  latticePanel(g, wx, wy, panel, wh);
  latticePanel(g, wx + ww - panel, wy, panel, wh);
  // 창턱
  R(g, wx - 4, wy + wh + 2, ww + 8, 3, WOOD_L);
  R(g, wx - 4, wy + wh + 2, ww + 8, 1, WOOD_H);
  // 매화 가지 (왼쪽 위에서 창 앞으로)
  plumBranch(g, 2, 9, 0.35, Math.round(W * 0.45), 11);
  plumBranch(g, W - 3, 14, Math.PI - 0.5, Math.round(W * 0.22), 23);
  // 조명
  hangingLamp(g, 18, wy + 6, 7);
  hangingLamp(g, W - 19, wy + 14, 7, '#2e5ea8');
  // 벽 선반의 한지 두루마리
  const shY = lowY - 12;
  R(g, W - 34, shY + 6, 26, 2, WOOD_L);
  ['#d64a3a', '#f4e7c9', '#2e8a7f', '#e3b23e'].forEach((c, i) => {
    R(g, W - 33 + i * 6, shY, 5, 6, c);
    R(g, W - 33 + i * 6, shY, 5, 1, 'rgba(255,255,255,.35)');
    P(g, W - 31 + i * 6, shY + 3, 'rgba(0,0,0,.25)');
  });
  // 작업대
  const topY = benchY - 16;
  R(g, 0, topY, W, H - topY, '#9a6640');
  for (let yy = topY + 1; yy < benchY + 8; yy += 5) R(g, 0, yy, W, 1, '#8a5a37');
  for (let i = 0; i < W * 0.6; i++) R(g, r() * W, topY + r() * 22, 2 + r() * 4, 1, r() < 0.5 ? '#a8714a' : '#8f5e3a');
  R(g, 0, topY, W, 1, '#c08a5c');
  R(g, 0, benchY + 8, W, 2, '#c08a5c');
  R(g, 0, benchY + 10, W, H, '#5a3520');
  for (let xx = 0; xx < W; xx += 22) R(g, xx, benchY + 10, 1, H, '#4a2c1c');
  // 풍등 받침 (작은 원형 깔개)
  const cx = Math.round(W / 2);
  for (let yy = -3; yy <= 3; yy++) {
    const half = Math.round(30 * Math.sqrt(1 - (yy * yy) / 10));
    R(g, cx - half, benchY + yy, half * 2, 1, yy < 0 ? '#e2cfa6' : '#cdb58a');
  }
  benchTools(g, W, benchY);
  return { win: { x: wx + panel, y: wy, w: ww - panel * 2, h: wh } };
}

/** 창밖 눈 (매 프레임) */
export function drawWindowSnow(g, win, t, flakes) {
  for (const f of flakes) {
    const y = (f.y + t * f.v) % (win.h + 4);
    const x = (f.x + Math.sin(t * 0.8 + f.p) * 2 + win.w) % win.w;
    P(g, win.x + x, win.y + y - 2, f.big ? '#ffffff' : '#c9d4ee');
  }
}
export function makeFlakes(n, w, h, seed = 3) {
  const r = rng(seed);
  return Array.from({ length: n }, () => ({ x: r() * w, y: r() * h, v: 4 + r() * 8, p: r() * 6, big: r() < 0.3 }));
}

// ───────────────────────── 소원 책상 ─────────────────────────

export function drawDesk(g, W, H) {
  const r = rng(31);
  R(g, 0, 0, W, H, '#8d5a36');
  for (let yy = 0; yy < H; yy += 9) {
    R(g, 0, yy, W, 1, '#7a4c2d');
    R(g, 0, yy + 1, W, 1, '#9a6640');
  }
  for (let i = 0; i < W * H * 0.02; i++) R(g, r() * W, r() * H, 3 + r() * 6, 1, r() < 0.5 ? '#9f6a43' : '#80502f');
  // 위쪽: 창호 그림자 빛
  g.save();
  g.globalAlpha = 0.08;
  for (let xx = 6; xx < W; xx += 14) R(g, xx, 0, 9, H * 0.4, '#ffe8b0');
  g.restore();
  // 벼루와 먹
  const by = H - 30;
  R(g, 4, by, 18, 12, '#2b2a2e');
  R(g, 5, by + 1, 16, 10, '#3c3b40');
  R(g, 7, by + 3, 12, 6, '#161519');
  R(g, 9, by - 6, 4, 9, '#1d1c20');
  // 붓
  R(g, W - 6, 10, 2, 30, '#8a5a37');
  R(g, W - 6, 40, 2, 5, '#1d1a1a');
  // 매화 가지
  plumBranch(g, W - 2, 4, Math.PI - 0.4, Math.round(W * 0.3), 41);
}

// ───────────────────────── 겨울밤 ─────────────────────────

const SKY = ['#0d1430', '#111a3a', '#152045', '#19264f', '#1e2d58', '#233461', '#283b69', '#2f4372'];

/** 세로로 긴 밤하늘 그라데이션 (worldY 0 = 맨 위) */
export function drawSkyBand(g, W, H, camY, worldH) {
  const n = SKY.length;
  for (let y = 0; y < H; y++) {
    const wy = (y + camY) / worldH;
    const i = Math.max(0, Math.min(n - 1, Math.floor(wy * n)));
    // 경계는 디더링
    const f = wy * n - Math.floor(wy * n);
    const j = f > 0.85 && (y & 1) ? Math.min(n - 1, i + 1) : i;
    R(g, 0, y, W, 1, SKY[j]);
  }
}

export function makeStars(n, W, worldH, seed = 9) {
  const r = rng(seed);
  return Array.from({ length: n }, () => ({ x: r() * W, y: r() * worldH * 0.85, b: r(), p: r() * 6, big: r() < 0.08 }));
}
export function drawStars(g, stars, camY, H, t, W, scrollX = 0) {
  for (const s of stars) {
    const y = s.y - camY;
    if (y < -2 || y > H) continue;
    const x = (((s.x - scrollX) % W) + W) % W;
    const tw = 0.5 + 0.5 * Math.sin(t * (1 + s.b * 2) + s.p);
    if (s.big) {
      const c = tw > 0.5 ? '#fff6d6' : '#c8d2f0';
      P(g, x, y, c);
      if (tw > 0.65) {
        P(g, x - 1, y, '#8d9ccf');
        P(g, x + 1, y, '#8d9ccf');
        P(g, x, y - 1, '#8d9ccf');
        P(g, x, y + 1, '#8d9ccf');
      }
    } else if (tw > 0.25) P(g, x, y, s.b > 0.6 ? '#dfe6ff' : '#7f8fc4');
  }
}

/** 산 능선 */
export function drawRidge(g, W, baseY, amp, color, snowColor, seed, scrollX = 0) {
  for (let x = 0; x < W; x++) {
    const xx = x + scrollX;
    const h = Math.round(amp * (0.55 + 0.25 * Math.sin(xx * 0.021 + seed) + 0.15 * Math.sin(xx * 0.057 + seed * 2) + 0.05 * Math.sin(xx * 0.13)));
    R(g, x, baseY - h, 1, h + 400, color);
    if (snowColor) R(g, x, baseY - h, 1, 1 + ((xx * 7) % 3 === 0 ? 1 : 0), snowColor);
  }
}

/** 눈 덮인 한옥 한 채 (x=가운데, y=바닥) */
export function drawHanok(g, cx, by, w, opts = {}) {
  const wallH = opts.wallH ?? Math.round(w * 0.28);
  const roofH = opts.roofH ?? Math.round(w * 0.3);
  const dim = opts.dim ?? 1; // 멀수록 어둡게
  const col = (c, k = dim) => {
    const n = parseInt(c.slice(1), 16);
    const m = (v) => Math.round(v * k + 22 * (1 - k));
    return `rgb(${m((n >> 16) & 255)},${m((n >> 8) & 255)},${m(n & 255)})`;
  };
  const x0 = Math.round(cx - w / 2);
  // 기단
  R(g, x0 + 2, by - 3, w - 4, 3, col('#6d6f80'));
  R(g, x0 + 2, by - 3, w - 4, 1, col('#e9eefb'));
  // 벽과 기둥
  const wy = by - 3 - wallH;
  R(g, x0 + 5, wy, w - 10, wallH, col('#d9cbb0'));
  const posts = Math.max(2, Math.round(w / 18));
  for (let i = 0; i <= posts; i++) {
    const px = x0 + 5 + Math.round(((w - 12) * i) / posts);
    R(g, px, wy, 2, wallH, col('#5a3724'));
  }
  // 창호 (따뜻한 불빛)
  for (let i = 0; i < posts; i++) {
    const px = x0 + 8 + Math.round(((w - 12) * i) / posts);
    const pw = Math.round((w - 12) / posts) - 5;
    if (pw < 4) continue;
    const ph = Math.round(wallH * 0.62);
    const py = wy + Math.round(wallH * 0.18);
    const lit = opts.litSeed === undefined ? true : ((opts.litSeed * 7 + i * 3) % 5) !== 0;
    R(g, px, py, pw, ph, lit ? '#ffcf72' : col('#8a7a66'));
    if (lit) R(g, px + 1, py + 1, pw - 2, Math.max(1, Math.round(ph * 0.4)), '#ffe3a1');
    for (let xx = px + 3; xx < px + pw; xx += 3) R(g, xx, py, 1, ph, lit ? '#c98f3e' : col('#6a5a48'));
    R(g, px, py + Math.round(ph / 2), pw, 1, lit ? '#c98f3e' : col('#6a5a48'));
    if (lit && opts.glow !== false) pixelGlow(g, px + pw / 2, py + ph / 2, pw * 0.9, ph * 0.9, '#ffbf5a', [0.06, 0.05]);
  }
  // 지붕 (처마 끝이 살짝 들린 기와 + 눈)
  const ry = wy;
  const over = Math.round(w * 0.1);
  for (let k = 0; k < roofH; k++) {
    const t = k / roofH; // 0 처마 → 1 용마루
    const inset = Math.round(t * t * w * 0.22 + t * w * 0.08);
    const lift = Math.round(Math.pow(1 - t, 3) * 4);
    const xa = x0 - over + inset;
    const xb = x0 + w + over - inset;
    const y = ry - k;
    R(g, xa, y, xb - xa, 1, col(k % 3 === 0 ? '#2b3047' : '#3a4060'));
    // 들린 처마 끝
    if (k < 3) {
      R(g, xa - lift, y - lift, 2, 1, col('#3a4060'));
      R(g, xb - 2 + lift, y - lift, 2, 1, col('#3a4060'));
    }
  }
  // 기와 골
  for (let xx = x0 - over + 3; xx < x0 + w + over - 3; xx += 4) R(g, xx, ry - Math.round(roofH * 0.5), 1, Math.round(roofH * 0.45), col('#262a3d'));
  // 눈
  for (let k = Math.round(roofH * 0.35); k < roofH; k++) {
    const t = k / roofH;
    const inset = Math.round(t * t * w * 0.22 + t * w * 0.08);
    const xa = x0 - over + inset + 1;
    const xb = x0 + w + over - inset - 1;
    R(g, xa, ry - k, xb - xa, 1, k > roofH - 3 ? col('#ffffff', Math.max(dim, 0.7)) : col('#e6ecfb', Math.max(dim, 0.7)));
  }
  // 처마 아래 눈 고드름
  for (let xx = x0 - over + 2; xx < x0 + w + over - 2; xx += 5) R(g, xx, ry + 1, 1, 1 + (xx % 3), col('#dfe7fb', Math.max(dim, 0.7)));
  // 용마루
  const ridgeW = Math.round(w * 0.55);
  R(g, Math.round(cx - ridgeW / 2), ry - roofH - 2, ridgeW, 3, col('#252a3e'));
  R(g, Math.round(cx - ridgeW / 2), ry - roofH - 3, ridgeW, 1, col('#f4f7ff', Math.max(dim, 0.7)));
}

/** 눈송이 (화면 좌표) */
export function drawSnow(g, flakes, W, H, t) {
  for (const f of flakes) {
    const y = (f.y + t * f.v * 1.4) % (H + 6);
    const x = (((f.x + Math.sin(t * 0.7 + f.p) * 4 - t * 2) % W) + W) % W;
    if (f.big) R(g, x, y - 3, 2, 2, '#f4f7ff');
    else P(g, x, y - 3, '#c9d4ee');
  }
}

/** 이미지 어둡게(밤) 만든 캔버스 */
export function nightTint(img, k = 0.55, tint = '#1a2550') {
  const c = document.createElement('canvas');
  c.width = img.naturalWidth || img.width;
  c.height = img.naturalHeight || img.height;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.globalAlpha = 1 - k;
  g.fillStyle = tint;
  g.fillRect(0, 0, c.width, c.height);
  return c;
}
