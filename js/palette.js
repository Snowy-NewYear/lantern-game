// 한지 색과 문양(인주·물감) 색

export const HANJI = [
  { id: 'ivory', name: '아이보리', hex: '#f7eed8', group: '단색' },
  { id: 'dahong', name: '다홍색', hex: '#e57b6c', group: '단색' },
  { id: 'nam', name: '남색', hex: '#6b80b5', group: '단색' },
  { id: 'cheongrok', name: '청록색', hex: '#6db5a6', group: '단색' },
  { id: 'gold', name: '황금색', hex: '#efca6e', group: '단색' },
  { id: 'meok', name: '먹색', hex: '#625c5e', group: '단색' },
  // 문양 한지 (바탕색 + 무늬). 무늬는 텍스처 픽셀 단위로 그린다 (pattern 함수)
  { id: 'ipsae', name: '잎새', hex: '#dadcc2', group: '문양', pattern: 'leaves' },
  { id: 'kkotip', name: '꽃잎', hex: '#f8f4f1', group: '문양', pattern: 'petals' },
  { id: 'ipmaek', name: '잎맥', hex: '#f8f2f2', group: '문양', pattern: 'skeleton' },
  { id: 'dak', name: '닥껍질', hex: '#f4ecd9', group: '문양', pattern: 'flecks' },
  { id: 'norankkot', name: '노란꽃', hex: '#f6f0e1', group: '문양', pattern: 'yellowfloral' },
  { id: 'gureum', name: '구름결', hex: '#efe9e7', group: '문양', pattern: 'cloudfiber' },
  // 나중에 더한 단색 (앞 번호는 저장된 풍등이 쓰므로 뒤에 붙인다)
  { id: 'bunhong', name: '분홍색', hex: '#f2a7b8', group: '단색' },
  { id: 'haneul', name: '하늘색', hex: '#a9d1ec', group: '단색' },
  // 운용지(섬유 한지) 12색 — 보내 주신 한지 견본. 지금 한지 화면에는 이것만 보인다 (위 번호들은 예전 풍등용)
  { id: 'w_baek', name: '백색', hex: '#e9ebee', group: 'new', fib: true },
  { id: 'w_ok', name: '옥색', hex: '#bddfe9', group: 'new', fib: true },
  { id: 'w_mi', name: '미색', hex: '#e7e3c6', group: 'new', fib: true },
  { id: 'w_yeonbun', name: '연분홍', hex: '#e2abc9', group: 'new', fib: true },
  { id: 'w_sal', name: '살구색', hex: '#d8a67e', group: 'new', fib: true },
  { id: 'w_salgu', name: '연살구', hex: '#e8c6b8', group: 'new', fib: true },
  { id: 'w_red', name: '빨강색', hex: '#c8404d', group: 'new', fib: true },
  { id: 'w_yellow', name: '노랑색', hex: '#e2c337', group: 'new', fib: true },
  { id: 'w_green', name: '진초록', hex: '#41704f', group: 'new', fib: true },
  { id: 'w_purple', name: '진보라', hex: '#6c52c0', group: 'new', fib: true },
  { id: 'w_pink', name: '진분홍', hex: '#cf5c8b', group: 'new', fib: true },
  { id: 'w_bam', name: '밤색', hex: '#7f5d5d', group: 'new', fib: true },
  { id: 'w_yeonlime', name: '연연두', hex: '#b8bd4c', group: 'new', fib: true },
  { id: 'w_nam', name: '남색', hex: '#3e66a3', group: 'new', fib: true },
  { id: 'w_mul', name: '물색', hex: '#94bad8', group: 'new', fib: true },
  { id: 'w_yeonbora', name: '연보라', hex: '#bba7cc', group: 'new', fib: true },
  { id: 'w_black', name: '검정', hex: '#525867', group: 'new', fib: true },
  { id: 'w_hwangto', name: '황토', hex: '#c3b18f', group: 'new', fib: true },
];
/** 한지 화면에 보이는 한지 번호 (새 12색) */
export const PAPER_CHOICES = HANJI.map((h, i) => (h.group === 'new' ? i : -1)).filter((i) => i >= 0);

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

// 문양 한지 — 보내 주신 한지 견본(잎새·꽃잎·잎맥·닥껍질·노란 꽃·구름결)을 참고한 무늬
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
    case 'skeleton':
      // 흰 바탕에 분홍 잎맥만 남은 잎 (테두리·가운데 잎맥·곁맥)
      return scatter(X, Y, 20, (dx, dy, a, b) => {
        if (b > 0.75) return null;
        const ang = a * Math.PI;
        const cs = Math.cos(ang);
        const sn = Math.sin(ang);
        const u = dx * cs + dy * sn;
        const v = -dx * sn + dy * cs;
        const rx = 8;
        const ry = 3.4;
        const e = (u * u) / (rx * rx) + (v * v) / (ry * ry);
        if (e > 1) return Math.abs(v) < 0.4 && u < -rx && u > -rx - 3 ? [214, 132, 156] : null; // 잎자루
        if (e > 0.72 || Math.abs(v) < 0.38) return [214, 132, 156];
        const t = (u * 0.55 + Math.abs(v) * 0.85) % 1.6;
        if (t < 0.22 && t > -0.22) return [228, 168, 186];
        return [246, 220, 228];
      });
    case 'flecks':
      // 아이보리 바탕에 짙은 닥나무 껍질 조각과 회색 섬유가 흩어진 한지
      return scatter(X, Y, 6, (dx, dy, a, b) => {
        const ang = a * Math.PI;
        if (b < 0.4) return inEllipse(dx, dy, ang, 2.2, 0.75) ? (b < 0.2 ? [92, 38, 30] : [118, 52, 40]) : null;
        if (b < 0.6) return inEllipse(dx, dy, ang, 1.9, 1.1) ? [188, 186, 180] : null;
        if (b < 0.7) return dx * dx + dy * dy < 0.5 ? [120, 70, 50] : null;
        return null;
      });
    case 'yellowfloral':
      // 크림 바탕에 노란 작은 꽃
      return scatter(X, Y, 9, (dx, dy, a, b) => {
        const f = flower5(dx, dy, b < 0.5 ? 3 : 2.4, a * 6);
        if (f === 'c') return [214, 140, 40];
        if (f === 'p') return [244, 196, 60];
        if (b > 0.7 && inEllipse(dx + 3, dy + 3, 0.8, 1.8, 0.7)) return [170, 176, 150];
        return null;
      });
    case 'cloudfiber': {
      // 연한 바탕에 하얀 섬유결이 구름처럼 흐르는 운용지
      const v1 = Math.sin(X * 0.19 + Math.sin(Y * 0.11) * 2.4) + Math.sin(Y * 0.15 + Math.sin(X * 0.07) * 2);
      const v2 = Math.sin(X * 0.33 + Y * 0.1 + Math.sin(Y * 0.23) * 1.6);
      if (Math.abs(v1 - 0.6) < 0.09) return [255, 255, 255];
      if (Math.abs(v1 + 0.9) < 0.06) return [250, 248, 247];
      if (Math.abs(v2 - 0.2) < 0.05) return [252, 250, 249];
      return null;
    }
  }
  return null;
}
