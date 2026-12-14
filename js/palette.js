// 한지 색과 문양(인주·물감) 색

export const HANJI = [
  { id: 'ivory', name: '아이보리', hex: '#f4e7c9', group: '단색' },
  { id: 'dahong', name: '다홍색', hex: '#d64a3a', group: '단색' },
  { id: 'nam', name: '남색', hex: '#2d4178', group: '단색' },
  { id: 'cheongrok', name: '청록색', hex: '#2e8a7f', group: '단색' },
  { id: 'gold', name: '황금색', hex: '#e3b23e', group: '단색' },
  { id: 'meok', name: '먹색', hex: '#3d3a3c', group: '단색' },
  // 문양 한지 (바탕색 + 무늬). 무늬는 텍스처 픽셀 단위로 그린다 (pattern 함수)
  { id: 'ipsae', name: '잎새', hex: '#dadcc2', group: '문양', pattern: 'leaves' },
  { id: 'kkotip', name: '꽃잎', hex: '#f8f4f1', group: '문양', pattern: 'petals' },
  { id: 'purunkkot', name: '푸른꽃', hex: '#6f8fcf', group: '문양', pattern: 'bluefloral' },
  { id: 'pulgyeol', name: '풀결', hex: '#f6f8f1', group: '문양', pattern: 'swirl' },
  { id: 'norankkot', name: '노란꽃', hex: '#f6f0e1', group: '문양', pattern: 'yellowfloral' },
  { id: 'tulip', name: '튤립', hex: '#3b2b27', group: '문양', pattern: 'tulip' },
];

export const INK = [
  { id: 'red', name: '다홍', hex: '#c7372d' },
  { id: 'navy', name: '남색', hex: '#26397a' },
  { id: 'green', name: '청록', hex: '#21766a' },
  { id: 'gold', name: '황금', hex: '#cf961f' },
  { id: 'black', name: '먹', hex: '#2a2526' },
  { id: 'pink', name: '분홍', hex: '#e2839c' },
  { id: 'purple', name: '보라', hex: '#68489a' },
  { id: 'white', name: '흰색', hex: '#fbf5e6' },
];

export const hexToRgb = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

export const HANJI_RGB = HANJI.map((h) => hexToRgb(h.hex));
export const INK_RGB = INK.map((h) => hexToRgb(h.hex));

/** 결정적 난수 (같은 씨앗이면 같은 한지 결) */
export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 100000) / 100000;
  };
}

// 문양 한지 — 보내 주신 한지 견본(잎새·꽃잎·푸른 꽃·풀결·노란 꽃·튤립)을 참고한 무늬
const h2 = (i, j, k = 0) => {
  let h = (i * 374761393 + j * 668265263 + k * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};

/** 칸마다 하나씩, 칸 안 아무 데나 놓인 무늬 (이웃 칸까지 살펴서 경계에서 잘리지 않게) */
function scatter(X, Y, cell, fn) {
  const ci = Math.floor(X / cell);
  const cj = Math.floor(Y / cell);
  for (let dj = -1; dj <= 1; dj++)
    for (let di = -1; di <= 1; di++) {
      const i = ci + di;
      const j = cj + dj;
      const ox = (i + 0.15 + h2(i, j, 1) * 0.7) * cell;
      const oy = (j + 0.15 + h2(i, j, 2) * 0.7) * cell;
      const c = fn(X - ox, Y - oy, h2(i, j, 3), h2(i, j, 4));
      if (c) return c;
    }
  return null;
}
/** 기울어진 타원 안인가 */
const inEllipse = (x, y, a, rx, ry) => {
  const cs = Math.cos(a);
  const sn = Math.sin(a);
  const u = x * cs + y * sn;
  const v = -x * sn + y * cs;
  return (u * u) / (rx * rx) + (v * v) / (ry * ry) <= 1;
};
/** 다섯 잎 꽃 */
const flower5 = (x, y, r, rot) => {
  if (x * x + y * y < (r * 0.35) ** 2) return 'c';
  for (let k = 0; k < 5; k++) {
    const a = rot + (k / 5) * Math.PI * 2;
    if (inEllipse(x - Math.cos(a) * r * 0.55, y - Math.sin(a) * r * 0.55, a, r * 0.5, r * 0.32)) return 'p';
  }
  return null;
};

/**
 * 문양 한지의 픽셀 색. x,y = 텍스처 픽셀, s = 크기 배율.
 * 반환: [r,g,b] 또는 null(바탕색)
 */
export function patternAt(kind, x, y, s = 2) {
  const X = x / s;
  const Y = y / s;
  switch (kind) {
    case 'leaves':
      // 연한 쑥색 바탕에 초록·갈색 잎이 겹겹이
      return scatter(X, Y, 9, (dx, dy, a, b) =>
        inEllipse(dx, dy, a * Math.PI, 5.5, 2.6) ? (b < 0.45 ? [104, 138, 80] : b < 0.8 ? [158, 172, 116] : [140, 110, 78]) : null,
      );
    case 'petals':
      // 흰 바탕에 분홍 꽃잎이 드문드문
      return scatter(X, Y, 14, (dx, dy, a, b) => (b < 0.7 && inEllipse(dx, dy, a * Math.PI, 2.4, 1.6) ? (b < 0.35 ? [222, 150, 176] : [196, 110, 140]) : null));
    case 'bluefloral': {
      // 파란 바탕에 남색·흰 꽃과 작은 잎
      return scatter(X, Y, 10, (dx, dy, a, b) => {
        const f = flower5(dx, dy, 4, a * 6);
        if (f === 'c') return [240, 214, 120];
        if (f === 'p') return b < 0.5 ? [36, 46, 96] : [232, 238, 248];
        if (inEllipse(dx - 4, dy + 3, 0.6, 2.2, 0.9)) return [40, 62, 70];
        return null;
      });
    }
    case 'swirl': {
      // 흰 바탕에 연두 붓결이 둥글게 휘어 지나간다
      const r1 = Math.hypot(((X % 40) + 40) % 40 - 20, ((Y % 36) + 36) % 36 - 30);
      const r2 = Math.hypot(((X + 17) % 34 + 34) % 34 - 4, ((Y + 9) % 30 + 30) % 30 - 26);
      if (Math.abs(r1 - 15) < 0.8 || Math.abs(r1 - 18) < 0.6) return [150, 200, 130];
      if (Math.abs(r2 - 13) < 0.7) return [192, 222, 160];
      return null;
    }
    case 'yellowfloral':
      // 크림 바탕에 노란 작은 꽃
      return scatter(X, Y, 9, (dx, dy, a, b) => {
        const f = flower5(dx, dy, b < 0.5 ? 3 : 2.4, a * 6);
        if (f === 'c') return [214, 140, 40];
        if (f === 'p') return [244, 196, 60];
        if (b > 0.7 && inEllipse(dx + 3, dy + 3, 0.8, 1.8, 0.7)) return [170, 176, 150];
        return null;
      });
    case 'tulip':
      // 짙은 밤색 바탕에 보라 꽃봉오리와 연두 잎
      return scatter(X, Y, 8, (dx, dy, a, b) => {
        if (inEllipse(dx, dy - 1, 0, 1.7, 2.4) && !(dy < -2 && Math.abs(dx) < 0.5)) return b < 0.5 ? [160, 140, 206] : [128, 108, 180];
        if (inEllipse(dx - 2, dy + 3, 0.9, 2.4, 0.9) || inEllipse(dx + 2, dy + 3, -0.9, 2.4, 0.9)) return [196, 218, 84];
        return null;
      });
  }
  return null;
}
