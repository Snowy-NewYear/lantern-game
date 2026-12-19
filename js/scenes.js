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

const hex2 = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mixHex = (a, b, k) => {
  const A = hex2(a);
  const B = hex2(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`;
};
const SKY_NIGHT = ['#16203f', '#1b2849', '#223155', '#2a3b62', '#33466f', '#3d517a'];
const SKY_DAY = ['#7684c8', '#7d8aca', '#8792cd', '#949cd2', '#a7a9d8', '#c0b8de']; // 마을 하늘빛
const SKY_DUSK = ['#4f4785', '#7a5590', '#a8618d', '#d6747f', '#f0936f', '#f9b874'];
// 해가 막 진 뒤 (풍등 만드는 동안): 위는 짙은 남보라, 산 위로만 노을이 남는다
const SKY_TWI = ['#1d2350', '#27295c', '#3a3168', '#5a3b70', '#8c4d76', '#c66c78'];

/** 창밖 겨울 마을 (창 안쪽 영역). sky: null = 밤, 0 = 한낮 … 1 = 올해의 마지막 해가 지는 저녁 */
// 마을 배경 그림 (snow-village sky_top + world_ground 윗줄, 하늘은 빼고 원본 크기 — 2px = 배경 한 칸)
const HZ = new Image();
const hzWait = [];
HZ.onload = () => hzWait.splice(0).forEach((f) => f());
HZ.src = new URL('../assets/village/horizon.png', import.meta.url).href;
/** 배경 그림이 늦게 오면 다시 그리게 */
export const onHorizon = (f) => (HZ.complete && HZ.naturalWidth ? f() : hzWait.push(f));
const HZ_S = 2; // 그림 2px = 배경 한 칸 (고해상도 창밖 캔버스에선 그대로 또렷하게)
const HZ_X = 180; // 산 사이 골짜기가 창 가운데 오는 자리 (배경 칸 단위)
const hzCv = { c: null };
function drawHorizon(g, x, y, w, h, dark, warm) {
  if (!HZ.complete || !HZ.naturalWidth) return;
  const ih = Math.min(Math.floor(HZ.height / HZ_S), h); // 배경 칸
  const sx = Math.max(0, Math.min(Math.floor(HZ.width / HZ_S) - w, HZ_X + 25 - Math.round(w / 2)));
  const cw = w * HZ_S;
  const ch = ih * HZ_S;
  if (!hzCv.c) hzCv.c = document.createElement('canvas');
  const c = hzCv.c;
  if (c.width !== cw || c.height !== ch) {
    c.width = cw;
    c.height = ch;
  }
  const d = c.getContext('2d');
  d.globalCompositeOperation = 'source-over';
  d.clearRect(0, 0, cw, ch);
  d.imageSmoothingEnabled = false;
  d.drawImage(HZ, sx * HZ_S, HZ.height - ch, cw, ch, 0, 0, cw, ch);
  d.globalCompositeOperation = 'source-atop';
  if (warm > 0) {
    d.fillStyle = `rgba(255,150,120,${(0.22 * warm).toFixed(3)})`;
    d.fillRect(0, 0, cw, ch);
  }
  if (dark > 0) {
    d.fillStyle = `rgba(30,30,80,${(0.62 * dark).toFixed(3)})`;
    d.fillRect(0, 0, cw, ch);
  }
  g.imageSmoothingEnabled = false;
  g.drawImage(c, x, y + h - ih, w, ih);
}
export const horizonReady = new Promise((res) => onHorizon(res));
/** 넓은 하늘(밤하늘·날리기) 아래에 마을 배경 그림을 가로로 이어 붙인다. baseY = 그림 바닥, height = 그림 높이 */
export function drawVillageHorizon(g, WW, baseY, height, { dark = 0.5, warm = 0 } = {}) {
  if (!HZ.complete || !HZ.naturalWidth) return;
  // 원본 크기로 색을 입힌 뒤, 그릴 때 늘린다 (고해상도 캔버스에서 또렷하게)
  const c = document.createElement('canvas');
  c.width = HZ.width;
  c.height = HZ.height;
  const d = c.getContext('2d');
  d.drawImage(HZ, 0, 0);
  // 밤에는 그림 속 해를 은은한 달로 (노란 칸만 골라 빛 바랜 달빛으로)
  let moon = null;
  if (dark > 0.4) {
    const im = d.getImageData(0, 0, c.width, c.height);
    const p = im.data;
    moon = d.createImageData(c.width, c.height);
    const m = moon.data;
    for (let i = 0; i < p.length; i += 4) {
      const r = p[i];
      const g2 = p[i + 1];
      const b = p[i + 2];
      if (p[i + 3] && r > 215 && g2 > 165 && b < 215 && r - b > 25) {
        const v = (r + g2 + b) / 3;
        m[i] = Math.min(255, v * 0.98 + 18);
        m[i + 1] = Math.min(255, v * 0.98 + 16);
        m[i + 2] = Math.min(255, v * 0.9 + 4);
        m[i + 3] = 255;
      }
    }
  }
  d.globalCompositeOperation = 'source-atop';
  if (warm > 0) {
    d.fillStyle = `rgba(255,150,120,${(0.22 * warm).toFixed(3)})`;
    d.fillRect(0, 0, c.width, c.height);
  }
  if (dark > 0) {
    d.fillStyle = `rgba(30,30,80,${(0.62 * dark).toFixed(3)})`;
    d.fillRect(0, 0, c.width, c.height);
  }
  if (moon) {
    const mc = document.createElement('canvas');
    mc.width = c.width;
    mc.height = c.height;
    mc.getContext('2d').putImageData(moon, 0, 0);
    d.globalCompositeOperation = 'source-over';
    d.globalAlpha = 0.85;
    d.drawImage(mc, 0, 0);
    d.globalAlpha = 1;
  }
  const k = height / HZ.height;
  const tw = HZ.width * k;
  const sm = g.imageSmoothingEnabled;
  g.imageSmoothingEnabled = k * (g.getTransform?.().a || 1) < 1; // 줄일 땐 부드럽게, 늘릴 땐 도트 그대로
  for (let x = -Math.round(tw * 0.3); x < WW; x += tw) g.drawImage(c, x, baseY - height, tw, height);
  g.imageSmoothingEnabled = sm;
}
export function outsideView(g, x, y, w, h, seed, sky = null) {
  const r = rng(seed);
  const night = sky === null || sky === undefined;
  const k = night ? 0 : Math.max(0, Math.min(1, sky));
  const tw = night ? 0 : Math.max(0, Math.min(1, sky - 1)); // 1 넘으면 해가 진 뒤
  const cols = night ? SKY_NIGHT : tw > 0 ? SKY_DUSK.map((c, i) => mixHex(c, SKY_TWI[i], tw)) : SKY_DAY.map((c, i) => mixHex(c, SKY_DUSK[i], k));
  const band = Math.ceil(h / cols.length);
  cols.forEach((c, i) => R(g, x, y + i * band, w, band, c));
  for (let i = 1; i < cols.length; i++) for (let xx = i % 2; xx < w; xx += 2) P(g, x + xx, y + i * band - 1, cols[i]);
  if (!night && tw > 0) {
    // 해가 진 뒤: 첫 별 몇 개 + 옅은 노을 구름
    for (let i = 0; i < w * h * 0.006 * tw; i++) P(g, x + r() * w, y + r() * h * 0.45, r() < 0.4 ? '#fff4d0' : '#b8c2e6');
    for (let q = 0; q < 3; q++) {
      const cy = y + Math.round(h * (0.45 + q * 0.08));
      const cx = x + Math.round(r() * w * 0.7);
      const cw = 10 + Math.round(r() * 12);
      R(g, cx, cy, cw, 1, mixHex('#e88f96', '#7a4f80', tw));
    }
  } else if (!night) {
    // 해: 낮엔 높이 떠 있다가 산 너머로 진다 (지는 동안 커지고 붉어진다)
    // 마을 그림의 해: 노란 동그라미 + 빗금 + 점점이 번지는 빛
    const sx = x + Math.round(w / 2);
    const sy = y + Math.round(h * (0.2 + 0.52 * k));
    const big = Math.round(7 + 4 * k);
    for (let i = 0; i < 70; i++) {
      const an = ph(i, 3) * Math.PI * 2;
      const rd = big + 1 + ph(i, 5) * 5;
      P(g, sx + Math.round(Math.cos(an) * rd), sy + Math.round(Math.sin(an) * rd), k > 0.5 ? 'rgba(255,200,140,.7)' : 'rgba(255,240,190,.7)');
    }
    for (let yy = -big; yy <= big; yy++) {
      const half = Math.round(Math.sqrt(big * big - yy * yy));
      R(g, sx - half, sy + yy, half * 2 + 1, 1, mixHex('#f3c46c', '#f09a5a', k)); // 테두리
      if (Math.abs(yy) < big) {
        const h2 = Math.max(0, half - 1);
        R(g, sx - h2, sy + yy, h2 * 2 + 1, 1, mixHex('#ffe7a6', '#ffc58a', k));
        for (let xx = -h2; xx <= h2; xx++) if ((xx + yy + 64) % 4 === 0) P(g, sx + xx, sy + yy, mixHex('#f8d27e', '#f7a978', k)); // 빗금
      }
    }
    // 구름: 낮엔 흰 구름, 저녁엔 노을빛
    for (let q = 0; q < 4; q++) {
      const cy = y + Math.round(h * (0.12 + q * 0.12));
      const cx = x + Math.round(r() * w * 0.7);
      const cw = 10 + Math.round(r() * 14);
      R(g, cx, cy, cw, 1, mixHex('#ffffff', q < 2 ? '#e88f96' : '#ffc89a', k));
      R(g, cx + 3, cy - 1, cw - 7, 1, mixHex('#f4f8ff', q < 2 ? '#f4a9a6' : '#ffdcb0', k));
    }
  } else {
    for (let i = 0; i < w * h * 0.012; i++) P(g, x + r() * w, y + r() * h * 0.5, r() < 0.3 ? '#fff4d0' : '#9fb0d8');
  }
  // 눈꽃마을 배경 (마을 하늘 위 눈 덮인 산·소나무 그림 그대로) — 시간에 따라 노을빛·밤빛을 입힌다
  drawHorizon(g, x, y, w, h, night ? 1 : tw > 0 ? 0.35 + 0.45 * tw : 0.35 * k * k, night ? 0 : tw > 0 ? 1 - tw : k);
}


/** 창살 (띠살) 문 한 짝 — 한지가 은은하게 빛난다 */
export function latticePanel(g, x, y, w, h) {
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
export function hangingLamp(g, x, y, top, color = '#c9473b', lit = true) {
  R(g, x, top, 1, y - top, '#3a2418');
  if (lit) pixelGlow(g, x, y + 8, 24, 20, '#ffc56a', [0.08, 0.07, 0.07, 0.06]);
  R(g, x - 4, y, 9, 2, '#3a2418');
  R(g, x - 5, y + 2, 11, 12, lit ? '#f6d38c' : '#d9c9a6');
  R(g, x - 5, y + 2, 11, 3, color);
  R(g, x - 5, y + 11, 11, 3, color);
  R(g, x - 3, y + 6, 7, 4, lit ? '#fff0c4' : '#cdbb94');
  R(g, x - 4, y + 14, 9, 2, '#3a2418');
  R(g, x, y + 16, 1, 3, color);
}

/** 벽 촛대 (기둥에 건 작은 놋쇠 촛대 + 흰 초). (x, y) = 불꽃 자리 */
export function wallCandle(g, x, y, lit = true, t = 0) {
  R(g, x - 3, y + 8, 7, 2, '#b48a3c'); // 받침
  R(g, x - 3, y + 8, 7, 1, '#e2b85c');
  R(g, x - 1, y + 10, 3, 2, '#8a6428');
  R(g, x - 1, y + 2, 3, 6, '#f6efe0'); // 초
  R(g, x + 1, y + 2, 1, 6, '#d8cfbc');
  R(g, x, y + 1, 1, 1, '#3a2418'); // 심지
  if (!lit) return;
  const f = Math.sin(t * 11 + x) > 0.4 ? 1 : 0;
  R(g, x, y - 2 - f, 1, 3 + f, '#ffb43c');
  R(g, x, y - 1, 1, 1, '#fff3c0');
  R(g, x - 1, y - 1, 1, 1, '#f07a2c');
}

/** 작업대 위 촛대 (y = 심지 높이, 받침 바닥은 y+13) */
export const DESK_CANDLE_X = 13; // 왼쪽 기둥 옆 (8~18)
export const deskCandleY = (benchY) => benchY - 15;
export function deskCandle(g, x, y, lit = true, t = 0) {
  R(g, x - 5, y + 11, 11, 2, '#b48a3c'); // 받침 접시
  R(g, x - 5, y + 11, 11, 1, '#e2b85c');
  R(g, x - 4, y + 13, 9, 1, '#8a6428');
  R(g, x - 2, y + 2, 5, 9, '#f6efe0'); // 초
  R(g, x - 2, y + 2, 1, 9, '#fffaf0');
  R(g, x + 2, y + 2, 1, 9, '#d8cfbc');
  R(g, x - 1, y + 2, 2, 2, '#fffaf0'); // 녹은 촛농
  R(g, x - 2, y + 4, 1, 2, '#efe6d2');
  R(g, x, y + 1, 1, 1, '#3a2418'); // 심지
  if (!lit) return;
  const f = Math.sin(t * 11 + x) > 0.4 ? 1 : 0;
  R(g, x - 1, y - 2, 3, 3, '#f07a2c');
  R(g, x, y - 4 - f, 1, 5 + f, '#ffb43c');
  R(g, x, y - 1, 1, 2, '#fff3c0');
}

/** 작업대 위 도구들 */
// 작업대 도구 (하나씩 따로 그린다 → 준비 화면에서 하나씩 가져와 정리)
const TOOLS = [
  {
    id: 'pot', // 붓통 (청화백자)
    from: -1,
    draw(g, W, y) {
      const bx = 20; // 촛대 오른쪽 (20~28)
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
    },
  },
  {
    id: 'glue', // 풀 그릇 + 풀솔
    from: -1,
    draw(g, W, y) {
      const gx = 30; // 붓통 오른쪽 (30~40), 가운데 풍등 자리는 비운다
      R(g, gx, y - 6, 11, 4, '#e8a6b4');
      R(g, gx + 1, y - 7, 9, 2, '#fbf6ea');
      R(g, gx + 1, y - 3, 9, 1, '#c67f90');
      R(g, gx + 2, y - 7, 3, 1, '#ffffff');
      R(g, gx + 6, y - 13, 1, 7, '#8a5a37');
      R(g, gx + 5, y - 7, 3, 1, '#f2ead8');
    },
  },
  {
    id: 'stamps', // 나무 도장 3개
    from: 1,
    draw(g, W, y) {
      for (let i = 0; i < 3; i++) {
        const sx = W - 38 + i * 6; // 92~108
        const sy = y - 9 - (i % 2);
        R(g, sx, sy, 5, 6, '#b98250');
        R(g, sx, sy, 5, 1, '#d8a46a');
        R(g, sx + 4, sy + 1, 1, 5, '#80522c');
        R(g, sx + 1, sy - 3, 3, 3, '#9a6a3f');
        R(g, sx + 1, sy + 5, 3, 1, ['#c7372d', '#26397a', '#21766a'][i]);
      }
    },
  },
  {
    id: 'ink', // 인주
    from: 1,
    draw(g, W, y) {
      const ix = W - 20; // 110~122 (기둥 앞)
      R(g, ix, y - 7, 13, 5, '#5b2a22');
      R(g, ix + 1, y - 8, 11, 2, '#7a3a2e');
      R(g, ix + 2, y - 7, 9, 2, '#d0362b');
      R(g, ix + 3, y - 7, 3, 1, '#ef6a55');
    },
  },
];

// 한지 걸이대 (마을 풍등 만들기 마당의 그것): 나무 기둥 두 개 + 가로대 + 걸린 한지들
export const RACK_X = -51; // 왼쪽은 화면 밖으로 살짝 잘린다
export const RACK_W = 96;
export const RACK_TOP = 125; // 걸이대 꼭대기 높이 (바닥은 화면 아래쪽)
const RACK_SHEETS = ['#f7f1e2', '#f5c9d2', '#f6e3a4', '#bfe3cf', '#c9ddf2', '#e2c6ec'];
/** baseY = 바닥 (다리는 작업대 뒤로 가려진다) */
export function drawRack(g, x, baseY) {
  const w = RACK_W;
  const top = Math.min(RACK_TOP, baseY - 90);
  const h = baseY - top;
  // 걸린 한지 (기둥 사이)
  const n = Math.floor((w - 10) / 9);
  for (let i = 0; i < n; i++) {
    const c = RACK_SHEETS[i % RACK_SHEETS.length];
    const sx = x + 6 + i * 9;
    const sh = Math.round(h * 0.42) + ((i * 7) % 8);
    R(g, sx, top + 7, 8, sh, c);
    R(g, sx, top + 7, 1, sh, 'rgba(255,255,255,.45)');
    R(g, sx + 7, top + 7, 1, sh, 'rgba(0,0,0,.08)');
    R(g, sx, top + 7 + sh - 1, 8, 1, 'rgba(0,0,0,.1)');
    for (let f = 0; f < 6; f++) P(g, sx + 1 + ((i * 3 + f * 2) % 6), top + 12 + f * 10 + (i % 3), 'rgba(255,255,255,.6)'); // 섬유
    R(g, sx + 2, top + 4, 4, 4, '#7a4b2c'); // 집게
    R(g, sx + 3, top + 4, 1, 1, '#a77048');
  }
  // 기둥·가로대·받침
  const post = (px) => {
    R(g, px, top, 5, h, '#b77a45');
    R(g, px, top, 1, h, '#d79c5e');
    R(g, px + 4, top, 1, h, '#8a5530');
    R(g, px - 4, baseY - 4, 13, 4, '#8a5530');
    R(g, px - 4, baseY - 4, 13, 1, '#a86d3c');
  };
  post(x);
  post(x + w - 5);
  R(g, x - 4, top + 1, w + 8, 5, '#c4884f');
  R(g, x - 4, top + 1, w + 8, 1, '#e0aa6c');
  R(g, x - 4, top + 5, w + 8, 1, '#8a5530');
  R(g, x - 3, top - 1, 4, 2, '#e0aa6c');
  R(g, x + w - 1, top - 1, 4, 2, '#e0aa6c');
  // 가운데 받침대
  const my = Math.round(top + h * 0.62);
  R(g, x + 3, my, w - 6, 3, '#a86d3c');
  R(g, x + 3, my, w - 6, 1, '#c4884f');
}

/** 작업대 (+ 도구) */
function drawBench(g, W, H, benchY, noTools, lit = true) {
  const r = rng(78);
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
  deskCandle(g, DESK_CANDLE_X, deskCandleY(benchY), lit);
  if (!noTools) for (const t of TOOLS) t.draw(g, W, benchY);
}

/**
 * 공방 정적 배경 (한 번 그려 둔다)
 * benchY: 풍등 바닥이 닿는 높이 (작업대 윗면)
 */
export function drawWorkshop(g, W, H, benchY, { sky = null, hole = false, skyHole = false, noTools = false, rack = true, layer = 'all', lit = true } = {}) {
  // layer: 'back' = 벽·창(걸이대는 이 위에), 'front' = 작업대·도구 (준비 화면에서 사이에 걸이대를 움직인다)
  const r = rng(77);
  const back = layer !== 'front';
  const front = layer !== 'back';
  const lowY0 = Math.round(benchY - 34);
  const wy0 = 12;
  const wh0 = Math.max(40, Math.round(lowY0 - 18 - wy0));
  const panel0 = Math.round((W - 24) * 0.26);
  const win = { x: 12 + panel0, y: wy0, w: W - 24 - panel0 * 2, h: wh0 };
  if (!back) {
    drawBench(g, W, H, benchY, noTools, lit);
    return { win };
  }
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
  if (hole) g.clearRect(wx, wy, ww, wh); // 창밖·창문은 매 프레임 따로 (창문이 열리고 해가 진다)
  else {
    // skyHole: 창밖은 고해상도 캔버스에 따로 그린다 (여기는 비워 둔다)
    if (skyHole) g.clearRect(wx + panel, wy, ww - panel * 2, wh);
    else outsideView(g, wx + panel, wy, ww - panel * 2, wh, 5, sky);
    latticePanel(g, wx, wy, panel, wh);
    latticePanel(g, wx + ww - panel, wy, panel, wh);
  }
  // 창턱
  R(g, wx - 4, wy + wh + 2, ww + 8, 3, WOOD_L);
  R(g, wx - 4, wy + wh + 2, ww + 8, 1, WOOD_H);
  // 매화 가지 (왼쪽 위에서 창 앞으로)
  plumBranch(g, 2, 9, 0.35, Math.round(W * 0.45), 11);
  plumBranch(g, W - 3, 14, Math.PI - 0.5, Math.round(W * 0.22), 23);
  // 조명
  hangingLamp(g, 18, wy + 6, 7, '#c9473b', lit);
  hangingLamp(g, W - 19, wy + 14, 7, '#2e5ea8', lit);
  // 벽 선반의 한지 두루마리
  const shY = lowY - 12;
  R(g, W - 34, shY + 6, 26, 2, WOOD_L);
  ['#d64a3a', '#f4e7c9', '#2e8a7f', '#e3b23e'].forEach((c, i) => {
    R(g, W - 33 + i * 6, shY, 5, 6, c);
    R(g, W - 33 + i * 6, shY, 5, 1, 'rgba(255,255,255,.35)');
    P(g, W - 31 + i * 6, shY + 3, 'rgba(0,0,0,.25)');
  });
  // 걸이대는 바닥에 선다 (다리는 작업대 뒤로 가려진다)
  if (rack) drawRack(g, RACK_X, H - 6);
  if (front) drawBench(g, W, H, benchY, noTools, lit);
  if (sky !== null && sky > 0.6 && sky <= 1) {
    // 노을빛이 방 안으로
    g.fillStyle = 'rgba(255,150,90,.08)';
    g.fillRect(0, 0, W, benchY + 10);
  }
  const lights = [
    { x: 18, y: wy + 14, kind: 'lamp', color: '#c9473b', top: 7, ly: wy + 6 },
    { x: W - 19, y: wy + 22, kind: 'lamp', color: '#2e5ea8', top: 7, ly: wy + 14 },
    { x: DESK_CANDLE_X, y: deskCandleY(benchY), kind: 'candle' },
  ];
  if (sky !== null && sky > 1 && lit && layer === 'all') {
    // 해가 진 뒤의 공방: 조금 어둡고, 등불 둘레만 따뜻하게
    roomLight(g, W, H, lights, lights.map(() => 1), 0.22, { x: wx + panel, y: wy, w: ww - panel * 2, h: wh });
  }
  return { lights, frame: { x: wx, y: wy, w: ww, h: wh, panel }, win: { x: wx + panel, y: wy, w: ww - panel * 2, h: wh } };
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

/** 두께 있는 도트 선 */
function dline(g, x0, y0, x1, y1, w, c) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1;
  for (let i = 0; i <= n; i++) R(g, Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), w, w, c);
}

/** 소원 적기 책상 위 문방구 (쪽지 양옆, baseY = 아래 판이 시작되는 높이쯤) */
function drawDeskProps(g, W, baseY) {
  const shadow = 'rgba(40,20,8,.28)';
  // ── 왼쪽 위: 한지 묶음 + 문진
  const px = 5;
  const py = baseY - 66;
  R(g, px + 2, py + 3, 30, 20, shadow);
  R(g, px + 1, py + 1, 30, 20, '#e9dfc8');
  R(g, px, py, 30, 20, '#f7f1e2');
  R(g, px, py, 30, 1, '#fffaf0');
  for (let i = 0; i < 14; i++) P(g, px + 2 + ((i * 7) % 26), py + 3 + ((i * 5) % 15), 'rgba(170,140,100,.35)'); // 섬유
  R(g, px - 1, py + 8, 32, 4, '#3a2a22'); // 문진
  R(g, px - 1, py + 8, 32, 1, '#6b5244');
  R(g, px + 12, py + 9, 6, 2, '#c89a4c');
  // ── 왼쪽 아래: 벼루 + 먹 + 먹물 튄 자국
  const bx = 4;
  const by = baseY - 26;
  R(g, bx + 2, by + 2, 32, 20, shadow);
  R(g, bx + 1, by, 30, 20, '#2b2a2f');
  R(g, bx, by + 1, 32, 18, '#2b2a2f');
  R(g, bx + 2, by + 2, 28, 16, '#3d3c43');
  R(g, bx + 2, by + 2, 28, 1, '#55535c');
  R(g, bx + 4, by + 3, 24, 5, '#141318'); // 먹물 고인 곳
  R(g, bx + 6, by + 4, 4, 1, '#3a3f58'); // 먹물 반짝
  R(g, bx + 6, by + 10, 20, 6, '#24232a'); // 가는 면
  R(g, bx + 8, by + 11, 6, 1, '#4a4952');
  dline(g, bx + 18, by + 9, bx + 34, by - 3, 3, '#1b1a1f'); // 먹 (비스듬히)
  dline(g, bx + 26, by + 3, bx + 29, by + 1, 3, '#b8893e'); // 먹의 금 글씨 띠
  for (const [dx, dy] of [[36, 14], [38, 18], [34, 21], [40, 11]]) P(g, bx + dx, by + dy, '#1d1c22');
  R(g, bx + 37, by + 16, 2, 2, '#1d1c22');
  // ── 오른쪽 아래: 청자 붓통 + 붓 셋
  const cx = 104;
  const cy = baseY - 24;
  const brush = (x0, y0, x1, y1, tassel) => {
    dline(g, x0, y0, x1, y1, 2, '#a7743f');
    dline(g, x0, y0, x1, y1, 1, '#d2a062');
    R(g, x1 - 1, y1 - 2, 3, 2, tassel);
    P(g, x1, y1 - 3, tassel);
  };
  brush(cx + 5, cy + 2, cx + 1, cy - 26, '#c8443a');
  brush(cx + 8, cy + 2, cx + 9, cy - 30, '#3f6fb0');
  brush(cx + 11, cy + 2, cx + 16, cy - 24, '#d9a53a');
  R(g, cx + 2, cy + 2, 18, 24, shadow);
  R(g, cx, cy, 16, 24, '#8fbcae');
  R(g, cx, cy, 16, 2, '#b8dccf');
  R(g, cx, cy, 2, 24, '#a8d2c4');
  R(g, cx + 13, cy, 3, 24, '#76a394');
  R(g, cx - 1, cy - 1, 18, 2, '#6f9a8c');
  for (const [dx, dy] of [[5, 7], [6, 8], [9, 13], [10, 14], [4, 17], [11, 19]]) P(g, cx + dx, cy + dy, '#79a798'); // 빙렬
  R(g, cx + 4, cy + 9, 8, 3, '#6d9b8c'); // 띠 무늬
  // ── 오른쪽 위: 붓 한 자루를 붓받침에 + 도장·인주
  const rx = 90;
  const ry = baseY - 62;
  R(g, rx, ry + 10, 34, 3, '#5a3a24'); // 붓받침
  R(g, rx + 2, ry + 7, 3, 4, '#5a3a24');
  R(g, rx + 28, ry + 7, 3, 4, '#5a3a24');
  dline(g, rx - 2, ry + 7, rx + 30, ry + 7, 2, '#c08a4c'); // 누운 붓
  R(g, rx - 6, ry + 6, 5, 4, '#f1ead8'); // 붓털
  R(g, rx - 8, ry + 7, 2, 2, '#1c1b20'); // 먹 묻은 끝
  R(g, rx + 30, ry + 6, 3, 4, '#c8443a');
  R(g, rx + 8, ry + 18, 10, 7, '#7a1e1a'); // 인주함
  R(g, rx + 9, ry + 19, 8, 4, '#d23a2e');
  R(g, rx + 22, ry + 15, 5, 9, '#c9a36a'); // 도장
  R(g, rx + 22, ry + 15, 5, 1, '#e6c48a');
  R(g, rx + 22, ry + 24, 5, 1, '#b02a22');
}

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
  drawDeskProps(g, W, Math.round(H * 0.44));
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

/**
 * 방 조명: 어둠(dark 0~1)을 덮고, 켜진 등불(on[i] 0~1) 둘레만 걷어 내며 따뜻한 빛을 번지게 한다.
 * 도트 느낌이 나게 동그라미를 계단식으로.
 */
const darkCv = { c: null };
export function roomLight(g, W, H, lights, on, dark, hole = null) {
  if (!darkCv.c || darkCv.c.width !== W || darkCv.c.height !== H) {
    darkCv.c = document.createElement('canvas');
    darkCv.c.width = W;
    darkCv.c.height = H;
  }
  const d = darkCv.c.getContext('2d');
  d.globalCompositeOperation = 'source-over';
  d.clearRect(0, 0, W, H);
  d.fillStyle = `rgba(18,16,46,${dark.toFixed(3)})`;
  d.fillRect(0, 0, W, H);
  // 켜진 등불 둘레의 어둠을 걷어 낸다 (계단식 원)
  d.globalCompositeOperation = 'destination-out';
  lights.forEach((L, i) => {
    const k = on[i] || 0;
    if (k <= 0) return;
    const R0 = (L.kind === 'lamp' ? 46 : 34) * k;
    for (let s = 4; s >= 1; s--) {
      d.fillStyle = `rgba(0,0,0,${(0.22 * k).toFixed(3)})`;
      const r = Math.round((R0 * s) / 4);
      for (let yy = -r; yy <= r; yy += 2) {
        const half = Math.round(Math.sqrt(Math.max(0, r * r - yy * yy)));
        d.fillRect(Math.round(L.x - half), Math.round(L.y + yy), half * 2, 2);
      }
    }
  });
  if (hole) d.clearRect(hole.x, hole.y, hole.w, hole.h); // 창밖 풍경은 방 빛과 상관없이 그대로
  g.drawImage(darkCv.c, 0, 0);
  // 따뜻한 빛 (창밖에는 번지지 않게)
  g.save();
  if (hole) {
    g.beginPath();
    g.rect(0, 0, W, H);
    g.rect(hole.x, hole.y, hole.w, hole.h);
    g.clip('evenodd');
  }
  lights.forEach((L, i) => {
    const k = on[i] || 0;
    if (k > 0) pixelGlow(g, L.x, L.y, (L.kind === 'lamp' ? 40 : 28) * k, (L.kind === 'lamp' ? 34 : 24) * k, '#ffc56a', [0.08, 0.09, 0.1, 0.12].map((a) => a * k));
  });
  g.restore();
}

// ───────────────────────── 풍등 만들 준비 ─────────────────────────
// 내 캐릭터가 걸어가 크게 뛰면 창문이 열림 → 2026년의 해가 저묾 (가운데 한마디)
// → 2026 질문 + 걸이대·도구 준비 → 해가 다 지면 방 안 등불이 하나씩 켜짐
export const PREP_T = {
  walk: [0.2, 2.0],
  jump: [2.0, 2.7],
  exit: [2.9, 4.4], // 창문을 열고 가던 방향(오른쪽)으로 나간다
  open: [2.3, 3.0],
  sky: [2.8, 12.8], // 해가 지는 동안 (질문을 읽는 동안 천천히)
  msg: [3.0, 5.6], // "2026년의 해가 저물어가요"
  q26: [6.4, 12.4], // 2026 질문: 6초 동안 천천히 읽게
  q27: 16.0, // 등불이 다 켜진 뒤 2027 질문 (버튼은 3초 뒤에 켜진다)
  rack: [6.0, 7.8],
  tools: [7.6, 9.6],
  tidy: 10.2,
  lights: 13.2, // 해가 다 지면 하나씩 (0.6초 간격)
  done: 19.0,
};
const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - (1 - x) ** 3);
const ph = (i, k) => {
  let h = (i * 374761393 + k * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
/** 하늘: 0 낮 → 1 해가 짐 → 1.7 해가 진 뒤 */
export function prepSky(t) {
  const [a, b] = PREP_T.sky;
  if (t < a) return 0;
  if (t < b) return ease((t - a) / (b - a));
  return 1 + Math.min(0.7, ((t - b) / 2.5) * 0.7);
}
/** 창문 열림 정도 0(닫힘)~1(열림) */
export const prepOpen = (t) => ease((t - PREP_T.open[0]) / (PREP_T.open[1] - PREP_T.open[0]));
/** 창문 두 짝: 닫히면 창 전체를 덮고, 열리면 양옆으로 접힌다 */
export function drawPrepDoors(g, fr, t) {
  const k = prepOpen(t);
  const pw = Math.round(fr.w / 2 + (fr.panel - fr.w / 2) * k);
  latticePanel(g, fr.x, fr.y, pw, fr.h);
  latticePanel(g, fr.x + fr.w - pw, fr.y, pw, fr.h);
}
/** 방 안 어둠 + 등불 켜기 (해가 다 지면 하나씩) */
export function drawPrepLights(g, W, H, lights, t, hole = null) {
  const sk = prepSky(t);
  const dark = sk <= 0.75 ? 0 : Math.min(0.58, ((sk - 0.75) / 0.6) * 0.58);
  const on = lights.map((_, i) => ease((t - PREP_T.lights - i * 0.6) / 0.55));
  // 켜진 등은 밝은 그림으로 다시
  lights.forEach((L, i) => {
    if (on[i] <= 0) return;
    if (L.kind === 'lamp') hangingLamp(g, L.x, L.ly, L.top, L.color, true);
    else deskCandle(g, L.x, L.y, true, t);
    // 불 붙이는 순간 작은 불티
    const age = t - PREP_T.lights - i * 0.6;
    if (age > 0 && age < 0.4) for (let p = 0; p < 5; p++) P(g, L.x + Math.round((ph(i, p) - 0.5) * 8), L.y - Math.round(age * 20 * ph(p, i + 3)), '#ffe08a');
  });
  if (dark > 0) roomLight(g, W, H, lights, on, dark * (1 - 0.45 * Math.min(1, on.reduce((a, b) => a + b, 0) / lights.length)), hole);
}
/** 내 캐릭터 (크게, 작업대 뒤): 걸어가서 크게 뛰어 창문을 연다 → 그 자리에서 창밖을 본다 (뒷모습) */
export const CHAR_SCALE = 2.4; // 처음보다 80%
export function drawPrepChar(g, img, W, benchY, t) {
  if (!img || !img.width) return;
  const [w0, w1] = PREP_T.walk;
  const [j0, j1] = PREP_T.jump;
  const cw = img.width * CHAR_SCALE;
  const chh = img.height * CHAR_SCALE;
  const [e0, e1] = PREP_T.exit;
  if (t >= e1) return;
  const x1 = Math.round(W * 0.5); // 창문 한가운데에서 뛴다
  let x;
  if (t < j0) x = -cw / 2 + (x1 + cw / 2) * Math.max(0, Math.min(1, (t - w0) / (w1 - w0)));
  else if (t < e0) x = x1;
  else x = x1 + (W + cw / 2 - x1) * ((t - e0) / (e1 - e0));
  x = Math.round(x);
  let y = Math.round(g.canvas.height * 0.6);
  const walking = t < w1 || t >= e0;
  if (walking) y -= (Math.floor(t * 8) % 2) * 2; // 걸음
  if (t > j0 && t < j1) y -= Math.round(Math.sin(((t - j0) / (j1 - j0)) * Math.PI) * 40); // 크게 점프
  g.imageSmoothingEnabled = false;
  g.drawImage(img, Math.round(x - cw / 2), y, cw, chh);
}

/** 걸이대: 오른쪽에서 스윽 밀려 들어와 왼쪽 벽 앞에 선다 (벽과 작업대 사이에 그린다) */
export function drawPrepRack(g, W, benchY, t) {
  // (등장 시간은 PREP_T.rack)
  const [a, b] = PREP_T.rack;
  if (t <= a) return;
  const u = Math.max(0, Math.min(1, (t - a) / (b - a)));
  const k = u * u * (3 - 2 * u); // 천천히 출발 → 미끄러지듯 → 사뿐히 멈춤
  drawRack(g, Math.round(W + 6 + (RACK_X - W - 6) * k), g.canvas.height - 6);
}
/** t초째 움직이는 것들: 도구 (창밖·배경·걸이대는 따로) */
export function drawPrep(g, W, benchY, t) {
  // 도구: 하나씩 가져와 작업대에 놓고(조금 삐뚤게) → 가지런히
  const [ta, tb] = PREP_T.tools;
  const step = (tb - ta) / TOOLS.length;
  TOOLS.forEach((tool, i) => {
    const t0 = ta + i * step;
    const k = ease((t - t0) / (step * 1.6));
    if (k <= 0) return;
    const off = Math.round((1 - k) * tool.from * (W * 0.6)); // 옆에서 미끄러져 들어온다
    const hop = k < 1 ? -Math.round(Math.sin(k * Math.PI) * 6) : 0; // 톡 올려 놓기
    const tidy = ease((t - PREP_T.tools[1]) / (PREP_T.tidy - PREP_T.tools[1]));
    const mess = Math.round((ph(i, 7) - 0.5) * 8 * (1 - tidy)); // 정리 전엔 삐뚤삐뚤
    g.save();
    g.translate(off + mess, hop);
    tool.draw(g, W, benchY);
    g.restore();
  });
  // 정리 끝: 반짝
  if (t > PREP_T.tidy - 0.2) {
    const tw = (t - PREP_T.tidy) * 3;
    const spots = [
      [28, benchY - 28],
      [42, benchY - 16],
      [W - 30, benchY - 14],
      [RACK_X + RACK_W - 20, RACK_TOP + 30],
    ];
    spots.forEach(([sx, sy], q) => {
      if (Math.sin(tw + q * 1.7) < 0.3) return;
      R(g, sx, sy - 1, 1, 3, '#fff6d0');
      R(g, sx - 1, sy, 3, 1, '#fff6d0');
    });
  }
}

/**
 * 마을 그림 같은 눈 덮인 산 (둥근 봉우리 + 톱니 모양 눈 모자), 밤 색으로
 * baseY = 산 밑동, height = 가장 높은 봉우리 높이
 */
export function drawVillageMountains(g, W, baseY, { seed = 1, height = 60, n = 6, body = '#5a548f', shade = '#4a4580', snow = '#d7d3f2', snowShade = '#b4aee0', ground = 400 } = {}) {
  const r = rng(seed);
  const peaks = [];
  const step = W / n;
  for (let i = -1; i <= n; i++) peaks.push({ x: (i + 0.5) * step + (r() - 0.5) * step * 0.5, h: height * (0.62 + r() * 0.38), w: step * (0.55 + r() * 0.25) });
  for (let x = 0; x < W; x++) {
    let best = 0;
    let bp = peaks[0];
    for (const p of peaks) {
      const d = (x - p.x) / p.w;
      const hh = p.h * Math.exp(-d * d * 1.6);
      if (hh > best) (best = hh), (bp = p);
    }
    const top = Math.round(baseY - best);
    const right = x > bp.x;
    R(g, x, top, 1, baseY - top + ground, right ? shade : body);
    // 눈 모자: 봉우리 위쪽, 아래 끝은 톱니
    const cap = bp.h * 0.34 + ((Math.abs(Math.round(x / 3)) % 3) - 1) * 3 + (Math.abs(x) % 7 === 0 ? 2 : 0);
    const snowY = Math.round(baseY - bp.h + cap);
    if (snowY > top) {
      R(g, x, top, 1, snowY - top, right ? snowShade : snow);
      R(g, x, snowY, 1, 1, shade);
    }
  }
}

/** 해가 진 지평선의 옅은 노을빛 (산 뒤) */
export function drawHorizonGlow(g, W, baseY, h, color = [206, 124, 156], a = 0.38) {
  for (let y = 0; y < h; y++) {
    const k = (y / h) ** 1.6 * a;
    g.fillStyle = `rgba(${color[0]},${color[1]},${color[2]},${k.toFixed(3)})`;
    for (let x = y % 2; x < W; x += 1) {
      g.fillRect(0, baseY - h + y, W, 1);
      break;
    }
  }
}
