// 한지 색과 문양(인주·물감) 색

export const HANJI = [
  { id: 'ivory', name: '아이보리', hex: '#f4e7c9', group: '전통' },
  { id: 'dahong', name: '다홍색', hex: '#d64a3a', group: '전통' },
  { id: 'nam', name: '남색', hex: '#2d4178', group: '전통' },
  { id: 'cheongrok', name: '청록색', hex: '#2e8a7f', group: '전통' },
  { id: 'gold', name: '황금색', hex: '#e3b23e', group: '전통' },
  { id: 'meok', name: '먹색', hex: '#3d3a3c', group: '전통' },
  { id: 'pink', name: '연분홍', hex: '#f6c5cf', group: '파스텔' },
  { id: 'lilac', name: '연보라', hex: '#d3c4ea', group: '파스텔' },
  { id: 'sky', name: '연하늘', hex: '#bfe0f1', group: '파스텔' },
  { id: 'lime', name: '연두', hex: '#d3e8a6', group: '파스텔' },
  { id: 'lemon', name: '연노랑', hex: '#f8eaa6', group: '파스텔' },
  { id: 'apricot', name: '살구색', hex: '#f7c9a3', group: '파스텔' },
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
