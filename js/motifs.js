// 전통 문양: 도장(인주 결) / 종이(오린 한지) 두 가지로 찍는다.
// 실루엣은 참고 문양 이미지에서 뽑은 72px 1비트 마스크(motif-data.js)를 원하는 크기·각도로 다시 픽셀화한다.
import { EXTRA_MASKS } from './motif-extra.js';
Object.assign(MASKS, EXTRA_MASKS); // 설날 문양 (눈송이·방울·댕기·물고기·떡국·책)
// 테두리 문양은 둘레를 따라 한 바퀴 이어지는 띠.

import { MASKS } from './motif-data.js';
import { CUTE } from './cute-art.js';
import { INK, INK_RGB } from './palette.js';

export const CATEGORIES = [
  { id: 'seol', name: '설날', items: ['pouch', 'yut', 'tteokguk', 'hanbok', 'c_kite', 'norigae', 'yeopjeon', 'bok', 'moonjar', 'fan', 'magpie', 'bell', 'daenggi', 'book'] },
  { id: 'trad', name: '전통문양', items: ['dancheong', 'sipjang', 'taegeuk', 'em_maedeup', 'em_su', 'changho', 'em_guk', 'em_dang', 'knot'] },
  { id: 'nature', name: '자연', items: ['bamboo', 'plum_branch', 'pine', 'willow', 'rock', 'mountain', 'cloud', 'sun', 'moon', 'star', 'snowflake', 'c_snowman', 'pavilion', 'landscape', 'wave'] },
  { id: 'plant', name: '식물·꽃', items: ['lotus', 'plum', 'camellia', 'chrysanthemum', 'orchid', 'cherry', 'lotus_leaf', 'maple', 'peach', 'mugunghwa', 'ginkgo'] },
  { id: 'villager', name: '주민', items: ['z_mouse', 'z_cow', 'z_tiger', 'z_rabbit', 'z_dragon', 'z_snake', 'z_horse', 'z_sheep', 'z_monkey', 'z_chicken', 'z_dog', 'z_pig'] },
  { id: 'border', name: '테두리', items: ['bd_cloud', 'bd_fan1', 'bd_wave', 'bd_lattice', 'bd_bamboo', 'bd_changho', 'bd_dangcho', 'bd_fan2', 'bd_fan3', 'bd_fan4', 'bd_vine', 'bd_geo', 'bd_knot1', 'bd_knot2', 'bd_knot3', 'bd_knot4', 'bd_knot5'] },
];

/** 이름과 기본 색 — 모든 문양은 인주 다홍(INK 0)으로 통일. 찍은 뒤 색 바꾸기는 그대로 된다 */
export const MOTIFS = {
  sun: { name: '해', ink: 0 },
  snowflake: { name: '눈송이', ink: 0 },
  bell: { name: '방울', ink: 0 },
  daenggi: { name: '댕기', ink: 0 },
  fish: { name: '물고기', ink: 0 },
  tteokguk: { name: '떡국', ink: 0 },
  book: { name: '화보집', ink: 0 },
  moon: { name: '달', ink: 0 },
  star: { name: '별', ink: 0 },
  mountain: { name: '산', ink: 0 },
  cloud: { name: '구름', ink: 0 },
  wave: { name: '물결', ink: 0 },
  plum: { name: '매화', ink: 0 },
  pine: { name: '소나무', ink: 0 },
  ginkgo: { name: '은행잎', ink: 0 },
  bamboo: { name: '대나무', ink: 0 },
  orchid: { name: '난초', ink: 0 },
  chrysanthemum: { name: '국화', ink: 0 },
  mugunghwa: { name: '무궁화', ink: 0 },
  lotus: { name: '연꽃', ink: 0 },
  // 눈꽃마을 12지 동물 (종이 스티커는 마을 그림 그대로의 색)
  z_mouse: { name: '쥐', ink: 0, sprite: true },
  z_cow: { name: '소', ink: 0, sprite: true },
  z_tiger: { name: '호랑이', ink: 0, sprite: true },
  z_rabbit: { name: '토끼', ink: 0, sprite: true },
  z_dragon: { name: '용', ink: 0, sprite: true },
  z_snake: { name: '뱀', ink: 0, sprite: true },
  z_horse: { name: '말', ink: 0, sprite: true },
  z_sheep: { name: '양', ink: 0, sprite: true },
  z_monkey: { name: '원숭이', ink: 0, sprite: true },
  z_chicken: { name: '닭', ink: 0, sprite: true },
  z_dog: { name: '개', ink: 0, sprite: true },
  z_pig: { name: '돼지', ink: 0, sprite: true },
  pouch: { name: '복주머니', ink: 0 },
  bangpae: { name: '방패연', ink: 0 },
  knot: { name: '전통 매듭', ink: 0 },
  bok: { name: '福', ink: 0 },
  bd_fan1: { name: '꽃살 띠', ink: 0, band: true, line: true },
  bd_fan2: { name: '국화 띠', ink: 0, band: true, line: true },
  bd_fan3: { name: '수 띠', ink: 0, band: true, line: true },
  bd_fan4: { name: '꽃잎 띠', ink: 0, band: true, line: true },
  bd_knot1: { name: '마름모 매듭', ink: 0, band: true, line: true },
  bd_knot2: { name: '나비 매듭', ink: 0, band: true, line: true },
  bd_knot3: { name: '고리 매듭', ink: 0, band: true, line: true },
  bd_knot4: { name: '꽃 매듭', ink: 0, band: true, line: true },
  bd_knot5: { name: '긴 매듭', ink: 0, band: true, line: true },
  em_su: { name: '수복문', ink: 0 },
  em_guk: { name: '국화 원문', ink: 0 },
  em_dang: { name: '당초 꽃', ink: 0 },
  em_maedeup: { name: '꽃 매듭', ink: 0 },
  bd_vine: { name: '덩굴 띠', ink: 0, band: true, line: true },
  bd_cloud: { name: '구름 이음', ink: 0, band: true, line: true },
  bd_lattice: { name: '꽃 격자', ink: 0, band: true, line: true },
  bd_geo: { name: '기하학 문양', ink: 0, band: true },
  bd_flower: { name: '꽃무늬', ink: 0, band: true },
  bd_wave: { name: '물결무늬', ink: 0, band: true },
};

// 모든 문양·스티커는 도트 그림(js/cute-art.js). 기본 색은 그림의 원래 파스텔 색이고, 그 색은 색 고르기에서
// '기본 먹'(그림 색과 같은 계열의 먹)에 붙는다. 다른 먹을 고르면 그 먹 색으로 바뀐다.
// 예전엔 RGB 거리로 골라 밝은 파스텔이 거의 다 '분홍'이 됐다 → 노란 엽전에서 분홍을 골라도 노랑 그대로였다.
// 이제 색상(hue) 기준으로 고르고, 예전 기본 먹(OLD_INK)은 저장된 풍등을 옮길 때만 쓴다
const hslOf = ([r, g, b]) => {
  (r /= 255), (g /= 255), (b /= 255);
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  const l = (mx + mn) / 2;
  const d = mx - mn;
  if (!d) return [0, 0, l];
  let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60;
  if (h < 0) h += 360;
  return [h, d / (1 - Math.abs(2 * l - 1)), l];
};
const INK_ID = Object.fromEntries(INK.map((c, i) => [c.id, i]));
function inkByHue(rgb) {
  const [h, s, l] = hslOf(rgb);
  if (s < 0.15 || l > 0.93) return l < 0.4 ? INK_ID.black : INK_ID.white; // 거의 무채색
  if (l < 0.3) return INK_ID.black;
  // 빨강 계열(분홍~다홍)은 밝기로: 밝은 파스텔은 분홍, 진한 색은 다홍
  if (h >= 325 || h < 18) return l >= 0.72 || (h >= 325 && h < 352 && l >= 0.6) ? INK_ID.pink : INK_ID.red;
  const hues = [['gold', 40], ['green', 150], ['navy', 222], ['purple', 264]];
  let best = 'gold';
  let bd = 1e9;
  for (const [id, hh] of hues) {
    const d = Math.min(Math.abs(h - hh), 360 - Math.abs(h - hh));
    if (d < bd) (bd = d), (best = id);
  }
  return INK_ID[best];
}
export const OLD_INK = {};
const COLORLESS = new Set();
for (const [k, v] of Object.entries(CUTE)) {
  let best = 0;
  let bd = 1e9;
  INK_RGB.forEach((c, i) => {
    const d = (c[0] - v.main[0]) ** 2 + (c[1] - v.main[1]) ** 2 + (c[2] - v.main[2]) ** 2;
    if (d < bd) (bd = d), (best = i);
  });
  OLD_INK[k] = best;
  // 고른 색이 칠해지는 칸(M·L·D·O)이 하나도 없으면 색을 바꿀 수 없는 그림
  //  (띠가 아닌 그림에서 칠해지는 칸이 열 칸도 안 되면 색을 바꿔도 거의 안 보여서 같은 취급: 노리개·편지)
  let nColor = 0;
  for (const row of v.rows)
    for (const ch of row) {
      const p = v.pal ? v.pal[ch] : undefined;
      if (p === 'M' || p === 'L' || p === 'D' || p === 'O' || (!p && (ch === '*' || ch === '+' || ch === '-'))) nColor++;
    }
  if (nColor === 0 || (!v.band && nColor < 10)) COLORLESS.add(k);
  MOTIFS[k] = { ...(MOTIFS[k] || {}), name: v.name, ink: inkByHue(v.main), pix: true, fixed: !!v.fixed, band: !!v.band || !!MOTIFS[k]?.band };
}
/** 색을 바꿀 수 없는 그림 (원래 색 그대로) */
export const isColorless = (k) => COLORLESS.has(k) || !!MOTIFS[k]?.sprite;
export const isPix = (k) => !!MOTIFS[k]?.pix;
/** 문양의 주 색: 기본 색이면 그림 원래 색 (파스텔), 다른 색을 고르면 그 색을 조금 밝게 */
export function pixMain(k, c) {
  if (c === MOTIFS[k].ink || c === undefined) return CUTE[k].main;
  const m = INK_RGB[c] ?? INK_RGB[0];
  return m.map((v) => v + (255 - v) * 0.22);
}
/** 크기 단계(z) → 원래 그림의 몇 배 (동물 얼굴은 큰 그림이라 반으로 시작, 띠는 1·2·3배) */
export function pixScale(k, zi) {
  if (isBand(k)) return [1, 2, 3, 4][Math.min(3, zi)];
  if (CUTE[k]?.fixed) return [0.25, 0.375, 0.5, 1, 1.5][Math.min(4, zi)];
  return [0.5, 0.75, 1, 2, 3][Math.min(4, zi)];
}
const hashJ = (x, y, s) => {
  let h = (x * 374761393 + y * 668265263 + s * 2246822519) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
/** 글자 하나의 색 (고른 색 계열은 M·L·D·O) */
function pixColor(art, ch, main) {
  const p = art.pal ? art.pal[ch] : null;
  if (p === 'M' || (!p && ch === '*')) return main;
  if (p === 'L' || (!p && ch === '+')) return main.map((v) => v + (255 - v) * 0.45);
  if (p === 'D' || (!p && ch === '-')) return main.map((v) => v * 0.78);
  if (p === 'O') return main.map((v) => v * 0.64);
  return p || null;
}
/** 종이 결처럼 아주 살짝 얼룩지게 (참고 스티커의 크레용 느낌) */
function grain(c, x, y, seed) {
  const j = 1 + (hashJ(x, y, seed) - 0.5) * 0.08;
  return [c[0] * j, c[1] * j, c[2] * j];
}

const pixCache = new Map();
/**
 * 동화 그림 한 장 (도트 그대로). scale 1 = 원래 크기, 2 = 두 배, 1보다 작으면 칸을 모아 많은 색으로 줄인다.
 * 반환 { w, h, rgba, cx, cy, painted:true }
 */
export function pixSprite(k, main, rot = 0, scale = 1, flip = 0) {
  const key = `${k}|${main.map(Math.round).join(',')}|${rot}|${scale.toFixed(3)}|${flip ? 1 : 0}`;
  if (pixCache.has(key)) return pixCache.get(key);
  const art = CUTE[k];
  const rows = art.rows;
  const w = rows[0].length;
  const h = rows.length;
  const cc = new Map();
  const col = (ch) => {
    if (ch === ' ') return null;
    if (!cc.has(ch)) cc.set(ch, pixColor(art, ch, main));
    return cc.get(ch);
  };
  const dw = Math.max(1, Math.round(w * scale));
  const dh = Math.max(1, Math.round(h * scale));
  const a = ((rot % 360) * Math.PI) / 180;
  const ca = Math.cos(a);
  const sa = Math.sin(a);
  const ow = rot % 360 ? Math.ceil(Math.abs(dw * ca) + Math.abs(dh * sa)) : dw;
  const oh = rot % 360 ? Math.ceil(Math.abs(dw * sa) + Math.abs(dh * ca)) : dh;
  const rgba = new Uint8ClampedArray(ow * oh * 4);
  const bs = 1 / scale;
  for (let y = 0; y < oh; y++)
    for (let x = 0; x < ow; x++) {
      // 결과 칸 가운데 → 돌리기 전 자리 → 원래 그림 칸
      const px = x + 0.5 - ow / 2;
      const py = y + 0.5 - oh / 2;
      let ux = (px * ca + py * sa + dw / 2) / scale;
      if (flip) ux = w - ux; // 좌우 뒤집기 (돌리기 전 그림 기준)
      const uy = (-px * sa + py * ca + dh / 2) / scale;
      let c = null;
      if (scale >= 1) {
        const sx = Math.floor(ux);
        const sy = Math.floor(uy);
        if (sx >= 0 && sy >= 0 && sx < w && sy < h) c = col(rows[sy][sx]);
      } else {
        // 칸 모으기: 가장 많은 색 (테두리색은 조금 덜 친다)
        const x0 = Math.floor(ux - bs / 2 + 0.01);
        const y0 = Math.floor(uy - bs / 2 + 0.01);
        const x1 = Math.ceil(ux + bs / 2 - 0.01);
        const y1 = Math.ceil(uy + bs / 2 - 0.01);
        const votes = new Map();
        let n = 0;
        let on = 0;
        for (let sy = y0; sy < y1; sy++)
          for (let sx = x0; sx < x1; sx++) {
            n++;
            if (sx < 0 || sy < 0 || sx >= w || sy >= h) continue;
            const ch = rows[sy][sx];
            if (ch === ' ') continue;
            on++;
            votes.set(ch, (votes.get(ch) || 0) + (ch === 'o' ? 0.7 : 1));
          }
        if (on >= n * 0.4 && votes.size) c = col([...votes.entries()].sort((p, q) => q[1] - p[1])[0][0]);
      }
      if (!c) continue;
      if (!art.fixed) c = grain(c, x, y, k.length);
      const o = (y * ow + x) * 4;
      rgba[o] = c[0];
      rgba[o + 1] = c[1];
      rgba[o + 2] = c[2];
      rgba[o + 3] = 255;
    }
  const out = { w: ow, h: oh, rgba, cx: ow / 2, cy: oh / 2, painted: true, sticker: false };
  if (pixCache.size > 300) pixCache.clear();
  pixCache.set(key, out);
  return out;
}

export const isBand = (k) => !!MOTIFS[k]?.band;
let fbox = null;
function fixedBox() {
  if (!fbox) {
    fbox = { w: 1, h: 1 };
    for (const v of Object.values(CUTE))
      if (v.fixed) {
        fbox.w = Math.max(fbox.w, v.rows[0].length);
        fbox.h = Math.max(fbox.h, v.rows.length);
      }
  }
  return fbox;
}

/** 도트 띠: 타일을 가로로 이어 붙인다. 폭 Wb는 타일 폭의 배수로 맞춰 이음매가 없게 */
export function pixBand(k, main, Wb, scale = 1) {
  const key = `band|${k}|${main.map(Math.round).join(',')}|${Wb}|${scale}`;
  if (pixCache.has(key)) return pixCache.get(key);
  const art = CUTE[k];
  const rows = art.rows;
  const R = rows.length;
  const C = rows[0].length;
  const tw = Math.max(2, Math.round(C * scale));
  const n = Math.max(1, Math.round(Wb / tw));
  const w = n * tw;
  const h = Math.max(1, Math.round(R * scale));
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const ch = rows[Math.min(R - 1, Math.floor(((y + 0.5) / h) * R))][Math.min(C - 1, Math.floor((((x % tw) + 0.5) / tw) * C))];
      if (ch === ' ') continue;
      const c = grain(pixColor(art, ch, main), x, y, 7);
      const o = (y * w + x) * 4;
      rgba[o] = c[0];
      rgba[o + 1] = c[1];
      rgba[o + 2] = c[2];
      rgba[o + 3] = 255;
    }
  const out = { w, h, rgba, cx: w / 2, cy: h / 2, painted: true, sticker: false };
  pixCache.set(key, out);
  return out;
}
export const isSprite = (k) => !!MOTIFS[k]?.sprite;

// ── 마스크 풀기
const unpacked = {};
function mask(k) {
  if (unpacked[k]) return unpacked[k];
  const m = MASKS[k];
  const bin = atob(m.b);
  const bits = new Uint8Array(m.w * m.h);
  for (let i = 0; i < bits.length; i++) bits[i] = (bin.charCodeAt(i >> 3) >> (7 - (i & 7))) & 1;
  return (unpacked[k] = { w: m.w, h: m.h, bits });
}

/** 마스크의 가로세로 비율 (긴 변 = 1) */
export function aspect(k) {
  if (isBand(k)) return { w: 1, h: 1 };
  const m = mask(k);
  const s = Math.max(m.w, m.h);
  return { w: m.w / s, h: m.h / s };
}

// ── 테두리 띠 타일 (픽셀 그대로, 크기는 정수배)
const BAND_TILES = {
  bd_geo: [
    '##########',
    '..........',
    '#######.#.',
    '#.....#.#.',
    '#.###.#.#.',
    '#.#...#.#.',
    '#.#####.#.',
    '#.......#.',
    '#########.',
    '..........',
    '##########',
  ],
  bd_flower: [
    '....#.....',
    '...###....',
    '..##.##...',
    '.##.#.##..',
    '##.###.###',
    '.##.#.##..',
    '..##.##...',
    '...###....',
    '....#.....',
  ],
  bd_wave: [
    '....####....',
    '..##....##..',
    '.#..####..#.',
    '#..#....#..#',
    '..#......#..',
    '.#........#.',
    '############',
  ],
};

const bandCache = new Map();
/**
 * 테두리 띠를 텍스처 폭 W에 딱 맞게 한 바퀴 이어 그린 마스크.
 * 픽셀 타일 띠는 정수배로 키우고, 선 그림 띠(보내 준 전통 문양 참고)는 높이 bh에 맞춰 다시 픽셀로 찍는다.
 * 반환 { h, a: Uint8Array(W*h) }
 */
export function bandRaster(k, bh, W) {
  const key = `${k}|${Math.round(bh)}|${W}`;
  if (bandCache.has(key)) return bandCache.get(key);
  let out;
  if (MOTIFS[k]?.line) {
    const m = mask(k);
    const h = Math.max(6, Math.round(bh));
    const s = h / m.h;
    const reps = Math.max(1, Math.round(W / (m.w * s)));
    const cellW = W / reps;
    const a = new Uint8Array(W * h);
    const SS = 3;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < W; x++) {
        let c = 0;
        for (let sy = 0; sy < SS; sy++)
          for (let sx = 0; sx < SS; sx++) {
            const lx = (((x + (sx + 0.5) / SS) % cellW) / cellW) * m.w;
            const ly = ((y + (sy + 0.5) / SS) / h) * m.h;
            c += m.bits[Math.min(m.h - 1, Math.floor(ly)) * m.w + Math.min(m.w - 1, Math.floor(lx))];
          }
        a[y * W + x] = c / (SS * SS) >= 0.34 ? 1 : 0;
      }
    out = { h, a };
  } else {
    const t = bandTile(k);
    const scale = Math.max(1, Math.round(bh / t.h));
    const h = t.h * scale;
    const reps = Math.max(1, Math.round(W / (t.w * scale)));
    const cellW = W / reps;
    const a = new Uint8Array(W * h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < W; x++) a[y * W + x] = t.at(Math.min(t.w - 1, Math.floor(((x % cellW) / cellW) * t.w)), Math.floor(y / scale)) ? 1 : 0;
    out = { h, a };
  }
  if (bandCache.size > 60) bandCache.clear();
  bandCache.set(key, out);
  return out;
}

export function bandTile(k) {
  const rows = BAND_TILES[k];
  return { w: rows[0].length, h: rows.length, at: (x, y) => rows[y][x] === '#' };
}

const rasterCache = new Map();

/**
 * 문양을 size(px, 긴 변)·rot(도) 로 다시 픽셀화한 마스크.
 * 반환: { w, h, a: Uint8Array(0/1), cx, cy }  (cx,cy = 중심)
 */
export function rasterize(k, size, rot = 0, th = 0.45) {
  const sz = Math.max(4, Math.round(size));
  const r = ((Math.round(rot) % 360) + 360) % 360;
  const key = `${k}|${sz}|${r}|${th}`;
  const hit = rasterCache.get(key);
  if (hit) return hit;
  const m = mask(k);
  const s = sz / Math.max(m.w, m.h); // 마스크 px → 결과 px
  const hw = (m.w * s) / 2;
  const hh = (m.h * s) / 2;
  const rad = (r * Math.PI) / 180;
  const cs = Math.cos(rad);
  const sn = Math.sin(rad);
  const ext = Math.ceil(Math.abs(hw * cs) + Math.abs(hh * sn)) + 1;
  const eyt = Math.ceil(Math.abs(hw * sn) + Math.abs(hh * cs)) + 1;
  const w = ext * 2;
  const h = eyt * 2;
  const a = new Uint8Array(w * h);
  const SS = 3;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let c = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const px = x + (sx + 0.5) / SS - ext;
          const py = y + (sy + 0.5) / SS - eyt;
          // 역회전 → 마스크 좌표
          const qx = (px * cs + py * sn + hw) / s;
          const qy = (-px * sn + py * cs + hh) / s;
          const ix = Math.floor(qx);
          const iy = Math.floor(qy);
          if (ix >= 0 && iy >= 0 && ix < m.w && iy < m.h) c += m.bits[iy * m.w + ix];
        }
      }
      a[y * w + x] = c / (SS * SS) >= th ? 1 : 0;
    }
  }
  const out = { w, h, a, cx: ext, cy: eyt };
  if (rasterCache.size > 400) rasterCache.clear();
  rasterCache.set(key, out);
  return out;
}

const colorCache = new Map();
/** 마을 동물 스티커: 원래 색 그대로, 크기·각도만 바꿔 픽셀로 (가장 가까운 픽셀) */
export function rasterizeColor(k, size, rot = 0) {
  const sz = Math.max(4, Math.round(size));
  const r = ((Math.round(rot) % 360) + 360) % 360;
  const key = `${k}|${sz}|${r}`;
  if (colorCache.has(key)) return colorCache.get(key);
  const m = MASKS[k];
  if (!m.rgba) {
    const bin = atob(m.c);
    m.rgba = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) m.rgba[i] = bin.charCodeAt(i);
  }
  const s = sz / Math.max(m.w, m.h);
  const hw = (m.w * s) / 2;
  const hh = (m.h * s) / 2;
  const rad = (r * Math.PI) / 180;
  const cs = Math.cos(rad);
  const sn = Math.sin(rad);
  const ext = Math.ceil(Math.abs(hw * cs) + Math.abs(hh * sn)) + 1;
  const eyt = Math.ceil(Math.abs(hw * sn) + Math.abs(hh * cs)) + 1;
  const w = ext * 2;
  const h = eyt * 2;
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const px = x + 0.5 - ext;
      const py = y + 0.5 - eyt;
      const ix = Math.floor((px * cs + py * sn + hw) / s);
      const iy = Math.floor((-px * sn + py * cs + hh) / s);
      if (ix < 0 || iy < 0 || ix >= m.w || iy >= m.h) continue;
      const si = (iy * m.w + ix) * 4;
      if (m.rgba[si + 3] < 128) continue;
      const o = (y * w + x) * 4;
      rgba[o] = m.rgba[si];
      rgba[o + 1] = m.rgba[si + 1];
      rgba[o + 2] = m.rgba[si + 2];
      rgba[o + 3] = 255;
    }
  const out = { w, h, rgba, cx: ext, cy: eyt };
  if (colorCache.size > 200) colorCache.clear();
  colorCache.set(key, out);
  return out;
}

// ── 16비트 픽셀아트 도장 (32×32 칸을 정수배로 키운다)
export const GRID = 32;
const BAND_H = 10;
const spriteCache = new Map();
const hashP = (x, y, s) => {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};

/** 1비트 마스크에 16비트 게임 그림처럼 음영(위·왼쪽 밝게, 아래·오른쪽 어둡게, 안쪽 인주 결)을 입힌다 */
function shadeMask(w, h, a, [cr, cg, cb], seed) {
  const rgba = new Uint8ClampedArray(w * h * 4);
  const on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && a[y * w + x];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!a[y * w + x]) continue;
      let k = 1;
      let add = 0;
      const dark = !on(x, y + 1) || !on(x + 1, y);
      const lightE = !on(x, y - 1) || !on(x - 1, y);
      if (dark && !lightE) k = 0.72;
      else if (lightE && !dark) (k = 1.08), (add = 26);
      else if (hashP(x, y, seed) < 0.12) k = 0.88;
      const o = (y * w + x) * 4;
      rgba[o] = cr * k + add;
      rgba[o + 1] = cg * k + add;
      rgba[o + 2] = cb * k + add;
      rgba[o + 3] = 255;
    }
  return rgba;
}

/**
 * 도장 그림 한 장 (32칸 기준, 키우기 전).
 * 반환 { w, h, rgba, cx, cy, sticker } — sticker: 마을 동물처럼 원래 색 그림 (흰 테두리 스티커)
 */
export function motifSprite(k, rgb, rot = 0, size = GRID) {
  const key = `${k}|${rgb.join(',')}|${rot}|${size}`;
  if (spriteCache.has(key)) return spriteCache.get(key);
  let out;
  if (isSprite(k)) {
    const c = rasterizeColor(k, Math.max(3, size - (size >= 12 ? 4 : 2)), rot);
    const w = c.w + 4;
    const h = c.h + 4;
    const rgba = new Uint8ClampedArray(w * h * 4);
    const on = (x, y) => x >= 0 && y >= 0 && x < c.w && y < c.h && c.rgba[(y * c.w + x) * 4 + 3];
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const sx = x - 2;
        const sy = y - 2;
        const o = (y * w + x) * 4;
        if (on(sx, sy)) {
          const so = (sy * c.w + sx) * 4;
          rgba.set([c.rgba[so], c.rgba[so + 1], c.rgba[so + 2], 255], o);
          continue;
        }
        let near = false;
        for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++) if (on(sx + dx, sy + dy)) near = true;
        if (near) rgba.set([252, 248, 236, 255], o);
        else if (on(sx - 1, sy - 2) || on(sx - 2, sy - 1)) rgba.set([60, 40, 30, 70], o);
      }
    out = { w, h, rgba, cx: c.cx + 2, cy: c.cy + 2, sticker: true };
  } else {
    const r = rasterize(k, size, rot, size < 16 ? 0.24 : 0.3);
    out = { w: r.w, h: r.h, rgba: shadeMask(r.w, r.h, r.a, rgb, k.length * 31 + rot), cx: r.cx, cy: r.cy, sticker: false };
  }
  if (spriteCache.size > 300) spriteCache.clear();
  spriteCache.set(key, out);
  return out;
}

/** 테두리 띠 (32칸 기준 높이 약 10칸, 폭 Wb 칸) */
export function bandSprite(k, rgb, Wb, h = 0) {
  const key = `band|${k}|${rgb.join(',')}|${Wb}|${h}`;
  if (spriteCache.has(key)) return spriteCache.get(key);
  const br = bandRaster(k, h || (MOTIFS[k].line ? BAND_H : bandTile(k).h), Wb);
  const out = { w: Wb, h: br.h, rgba: shadeMask(Wb, br.h, br.a, rgb, k.length * 17), cx: Wb / 2, cy: br.h / 2, sticker: false };
  spriteCache.set(key, out);
  return out;
}

/** 버튼용 작은 그림 (캔버스) — 실제로 찍히는 32칸 그림 그대로 */
export function thumb(k, color, px = 22) {
  const c = document.createElement('canvas');
  const rgb = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  if (isPix(k)) {
    const ci = INK.findIndex((x) => x.hex.toLowerCase() === color.toLowerCase());
    const main = pixMain(k, ci < 0 ? undefined : ci);
    const sp = isBand(k) ? pixBand(k, main, 40, 1) : pixSprite(k, main, 0, 1);
    if (CUTE[k].fixed) {
      // 마을 주민 얼굴: 모두 같은 크기 칸(가장 큰 얼굴 기준)에 바닥을 맞춰 넣는다 → 버튼에서 크기가 같아 보인다
      const box = fixedBox();
      c.width = box.w;
      c.height = box.h;
      c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(sp.rgba), sp.w, sp.h), Math.floor((box.w - sp.w) / 2), box.h - sp.h);
      return c;
    }
    c.width = sp.w;
    c.height = sp.h;
    c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(sp.rgba), sp.w, sp.h), 0, 0);
    return c;
  }
  const sp = isBand(k) ? bandSprite(k, rgb, 40) : motifSprite(k, rgb, 0);
  c.width = sp.w;
  c.height = sp.h;
  c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(sp.rgba), sp.w, sp.h), 0, 0);
  void px;
  return c;
}
