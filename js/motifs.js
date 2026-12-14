// 전통 문양: 도장(인주 결) / 종이(오린 한지) 두 가지로 찍는다.
// 실루엣은 참고 문양 이미지에서 뽑은 72px 1비트 마스크(motif-data.js)를 원하는 크기·각도로 다시 픽셀화한다.
// 테두리 문양은 둘레를 따라 한 바퀴 이어지는 띠.

import { MASKS } from './motif-data.js';

export const CATEGORIES = [
  { id: 'nature', name: '자연', items: ['sun', 'moon', 'star', 'mountain', 'cloud', 'wave'] },
  { id: 'plant', name: '식물', items: ['plum', 'orchid', 'chrysanthemum', 'bamboo', 'mugunghwa', 'lotus', 'pine', 'ginkgo'] },
  { id: 'animal', name: '동물', items: ['z_mouse', 'z_cow', 'z_tiger', 'z_rabbit', 'z_dragon', 'z_snake', 'z_horse', 'z_sheep', 'z_monkey', 'z_chicken', 'z_dog', 'z_pig'] },
  { id: 'trad', name: '전통', items: ['pouch', 'bangpae', 'knot', 'bok', 'em_su', 'em_guk', 'em_dang', 'em_maedeup'] },
  { id: 'border', name: '테두리', items: ['bd_fan1', 'bd_fan2', 'bd_fan3', 'bd_fan4', 'bd_vine', 'bd_cloud', 'bd_lattice', 'bd_geo', 'bd_flower', 'bd_wave'] },
  { id: 'knotband', name: '매듭', items: ['bd_knot1', 'bd_knot2', 'bd_knot3', 'bd_knot4', 'bd_knot5'] },
];

/** 이름과 기본 색 — 모든 문양은 인주 다홍(INK 0)으로 통일. 찍은 뒤 색 바꾸기는 그대로 된다 */
export const MOTIFS = {
  sun: { name: '해', ink: 0 },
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

export const isBand = (k) => !!MOTIFS[k]?.band;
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
export function rasterize(k, size, rot = 0) {
  const sz = Math.max(4, Math.round(size));
  const r = ((Math.round(rot) % 360) + 360) % 360;
  const key = `${k}|${sz}|${r}`;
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
      a[y * w + x] = c / (SS * SS) >= 0.45 ? 1 : 0;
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

/** 버튼용 작은 그림 (캔버스) */
export function thumb(k, color, px = 22, style = 'stamp') {
  const c = document.createElement('canvas');
  if (isSprite(k) && style === 'paper') {
    const r = rasterizeColor(k, px, 0);
    c.width = r.w;
    c.height = r.h;
    c.getContext('2d').putImageData(new ImageData(r.rgba, r.w, r.h), 0, 0);
    return c;
  }
  if (isBand(k)) {
    const W = px * 2;
    const r = bandRaster(k, MOTIFS[k].line ? Math.round(px * 0.6) : 10, W);
    c.width = W;
    c.height = r.h + 2;
    const g = c.getContext('2d');
    g.fillStyle = color;
    for (let y = 0; y < r.h; y++) for (let x = 0; x < W; x++) if (r.a[y * W + x]) g.fillRect(x, y + 1, 1, 1);
    return c;
  }
  const r = rasterize(k, px, 0);
  c.width = r.w;
  c.height = r.h;
  const g = c.getContext('2d');
  g.fillStyle = color;
  for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) if (r.a[y * r.w + x]) g.fillRect(x, y, 1, 1);
  return c;
}
