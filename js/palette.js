// 한지 색과 문양(인주·물감) 색

export const HANJI = [
  { id: 'ivory', name: '아이보리', hex: '#f4e7c9', group: '단색' },
  { id: 'dahong', name: '다홍색', hex: '#d64a3a', group: '단색' },
  { id: 'nam', name: '남색', hex: '#2d4178', group: '단색' },
  { id: 'cheongrok', name: '청록색', hex: '#2e8a7f', group: '단색' },
  { id: 'gold', name: '황금색', hex: '#e3b23e', group: '단색' },
  { id: 'meok', name: '먹색', hex: '#3d3a3c', group: '단색' },
  // 문양 한지 (바탕색 + 무늬). 무늬는 텍스처 픽셀 단위로 그린다 (pattern 함수)
  { id: 'saekdong', name: '색동', hex: '#f4e7c9', group: '문양', pattern: 'saekdong' },
  { id: 'changsal', name: '창살', hex: '#f4e7c9', group: '문양', pattern: 'lattice' },
  { id: 'maehwa', name: '매화', hex: '#f6dde0', group: '문양', pattern: 'plum' },
  { id: 'mulgyeol', name: '물결', hex: '#bfe0f1', group: '문양', pattern: 'wave' },
  { id: 'marmo', name: '마름모', hex: '#d64a3a', group: '문양', pattern: 'diamond' },
  { id: 'dot', name: '물방울', hex: '#2d4178', group: '문양', pattern: 'dots' },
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

const SAEKDONG = [[214, 74, 58], [244, 231, 201], [227, 178, 62], [46, 138, 127], [246, 197, 207], [45, 65, 120]];

/**
 * 문양 한지의 픽셀 색. x,y = 텍스처 픽셀, s = 크기 배율(텍스처 1단위 px / 46).
 * 반환: [r,g,b] 또는 null(바탕색)
 */
export function patternAt(kind, x, y, s = 2) {
  const X = x / s;
  const Y = y / s;
  switch (kind) {
    case 'saekdong': {
      // 색동: 가로 줄무늬가 번갈아
      const i = Math.floor(Y / 5) % SAEKDONG.length;
      return SAEKDONG[(i + SAEKDONG.length) % SAEKDONG.length];
    }
    case 'lattice': {
      // 띠살 창살: 가는 세로줄 + 띄엄띄엄 가로줄
      const vx = ((X % 6) + 6) % 6;
      const hy = ((Y % 18) + 18) % 18;
      if (vx < 1) return [170, 120, 74];
      if (hy < 1 || (hy >= 3 && hy < 4)) return [170, 120, 74];
      return null;
    }
    case 'plum': {
      // 작은 매화 꽃이 엇갈려 흩어진다
      const cy = Math.floor(Y / 12);
      const ox = (cy % 2) * 6;
      const lx = (((X + ox) % 12) + 12) % 12 - 6;
      const ly = (((Y % 12) + 12) % 12) - 6;
      const d = lx * lx + ly * ly;
      if (d < 1.2) return [255, 236, 160];
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
        const px = lx - Math.cos(a) * 2.2;
        const py = ly - Math.sin(a) * 2.2;
        if (px * px + py * py < 2.1) return [214, 74, 92];
      }
      return null;
    }
    case 'wave': {
      // 물결 (흰 물결선)
      const row = ((Y % 9) + 9) % 9;
      const w = 2 * Math.sin((X / 9) * Math.PI * 2 + Math.floor(Y / 9) * 1.6);
      return Math.abs(row - 4.5 - w) < 0.8 ? [250, 252, 255] : null;
    }
    case 'diamond': {
      // 마름모: 금빛 마름모가 줄지어
      const lx = (((X % 10) + 10) % 10) - 5;
      const ly = (((Y % 10) + 10) % 10) - 5;
      const d = Math.abs(lx) + Math.abs(ly);
      if (d < 2) return [252, 222, 130];
      if (d >= 3 && d < 3.8) return [227, 178, 62];
      return null;
    }
    case 'dots': {
      const cy = Math.floor(Y / 8);
      const lx = (((X + (cy % 2) * 4) % 8) + 8) % 8 - 4;
      const ly = (((Y % 8) + 8) % 8) - 4;
      return lx * lx + ly * ly < 2.6 ? [246, 238, 220] : null;
    }
  }
  return null;
}
