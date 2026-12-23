// 마을 사람(NPC)들이 직접 만든 풍등 — 플레이어 풍등과 같은 금테·한지·매듭·술로 만들고,
// 한지에는 각자의 이야기를 그림으로 그려 넣었다. 색과 장식 조합만 봐도 누구 풍등인지 알 수 있게.
//   grad: 위→아래로 번지는 물들인 한지 (NPC만 쓰는 특별한 한지)
import { lanternSprite } from './view.js';
import { geometry } from './shapes.js';
import { MOTIFS } from './motifs.js';
import { INK } from './palette.js';

const ink = (name) => Math.max(0, INK.findIndex((c) => c.name === name));
let n = 0;
/** 그림 하나: k, 앞면 위치(x,y 0~1), 크기 단계 z(1~4), 색(먹 이름, 비우면 그림 원래 색), 회전 */
const m = (k, x, y, z = 3, c = null, r = 0) => ({ id: `n${n++}`, k, x, y, z, r, c: c == null ? MOTIFS[k]?.ink ?? 0 : ink(c) });

/** NPC별 풍등 — shape: 기존 8가지 모양 중 하나, paper: 한지 번호, grad: [위, 아래] 물들임, tassel: 술 색 */
export const NPC_LANTERNS = {
  snowman: {
    shape: 'wish',
    paper: 13,
    grad: [[150, 190, 232], [236, 244, 250]],
    tassel: [104, 146, 210],
    motifs: [m('c_snowman', 0.5, 0.6, 4), m('c_snowflake', 0.27, 0.3, 3, '흰색'), m('c_snowflake', 0.72, 0.24, 3, '흰색'), m('c_snowflake', 0.8, 0.5, 2, '흰색'), m('c_snowflake', 0.2, 0.55, 2, '흰색'), m('bd_cloud', 0.5, 0.87, 2, '남색')],
  },
  monkey: {
    shape: 'animal',
    paper: 8,
    grad: [[246, 196, 108], [255, 236, 190]],
    tassel: [214, 86, 80],
    motifs: [m('c_tal', 0.5, 0.52, 4), m('c_pouch', 0.24, 0.72, 3), m('c_pouch', 0.76, 0.72, 3), m('c_blossom', 0.3, 0.32, 3), m('c_blossom', 0.7, 0.32, 3)],
  },
  yangsun: {
    shape: 'square',
    paper: 12,
    grad: [[250, 218, 226], [246, 172, 192]],
    tassel: [232, 120, 150],
    motifs: [m('c_kite', 0.29, 0.44, 4), m('c_blossom', 0.66, 0.26, 3), m('c_blossom', 0.82, 0.42, 3), m('c_blossom', 0.66, 0.56, 2), m('c_cloud', 0.25, 0.86, 3), m('c_cloud', 0.73, 0.84, 3)],
  },
  snake: {
    shape: 'diamond',
    paper: 13,
    grad: [[214, 238, 232], [120, 178, 212]],
    tassel: [72, 150, 150],
    motifs: [m('c_goldfish', 0.4, 0.38, 3), m('c_goldfish', 0.62, 0.5, 3, null, 180), m('c_goldfish', 0.44, 0.6, 2), m('bd_wave', 0.5, 0.74, 2, '남색'), m('c_net', 0.5, 0.2, 2)],
  },
  nyang: {
    shape: 'round',
    paper: 0,
    grad: [[255, 236, 196], [250, 214, 170]],
    tassel: [232, 146, 70],
    motifs: [m('c_cat', 0.5, 0.52, 4), m('c_paw', 0.26, 0.24, 3), m('c_paw', 0.44, 0.2, 3), m('c_paw', 0.64, 0.23, 3), m('c_paw', 0.8, 0.3, 3), m('c_tteokguk', 0.5, 0.8, 3)],
  },
  rabbit: {
    shape: 'moon',
    paper: 8,
    grad: [[255, 228, 150], [255, 244, 210]],
    tassel: [120, 112, 196],
    motifs: [m('c_rabbit', 0.25, 0.56, 3), m('c_beads', 0.34, 0.22, 2), m('c_cheese', 0.24, 0.82, 2), m('daenggi', 0.4, 0.88, 2, '다홍', 20), m('c_star', 0.16, 0.36, 1), m('c_heart', 0.2, 0.7, 1)],
  },
  halmae: {
    shape: 'roof',
    paper: 7,
    grad: [[214, 234, 200], [248, 244, 222]],
    roof: [[120, 112, 176], [170, 160, 214]],
    tassel: [92, 150, 100],
    motifs: [m('c_tree', 0.5, 0.74, 3), m('ginkgo', 0.22, 0.66, 2, '황금'), m('ginkgo', 0.79, 0.7, 2, '황금', 30), m('em_maedeup', 0.5, 0.24, 2, '흰색')],
  },
  hunjang: {
    shape: 'flower',
    paper: 12,
    grad: [[204, 180, 232], [246, 226, 244]],
    tassel: [140, 104, 196],
    motifs: [m('c_book', 0.5, 0.62, 3), m('c_star', 0.5, 0.3, 3), m('c_star', 0.24, 0.52, 2), m('c_star', 0.76, 0.5, 2), m('c_star', 0.32, 0.7, 1), m('c_star', 0.68, 0.7, 1)],
  },
  horse: {
    shape: 'square',
    paper: 1,
    grad: [[244, 156, 126], [255, 220, 156]],
    tassel: [226, 128, 70],
    motifs: [m('c_letter', 0.3, 0.38, 3), m('c_tea', 0.72, 0.42, 3), m('c_hill', 0.5, 0.8, 3), m('c_star', 0.22, 0.16, 1), m('c_star', 0.8, 0.18, 1)],
  },
  dog: {
    shape: 'wish',
    paper: 0,
    grad: [[252, 206, 176], [255, 242, 218]],
    tassel: [210, 96, 80],
    motifs: [m('c_house', 0.5, 0.46, 4), m('c_tteokguk', 0.5, 0.8, 3), m('c_heart', 0.22, 0.26, 2), m('c_heart', 0.78, 0.26, 2), m('c_blossom', 0.18, 0.6, 2), m('c_blossom', 0.82, 0.62, 2)],
  },
};

export const NPC_ART_KEYS = Object.keys(NPC_LANTERNS);

/** NPC 풍등을 디자인 데이터로 (플레이어 풍등과 같은 그림 방식) */
export function npcDesign(key) {
  const L = NPC_LANTERNS[key] || NPC_LANTERNS.snowman;
  const g = geometry(L.shape);
  return {
    v: 2,
    shape: L.shape,
    pv: 4, // 지금 면 번호로 만든다 (gradFaces도 지금 면 번호)
    papers: new Array(g.faceCount).fill(L.paper),
    grad: L.grad,
    gradPaper: L.paper,
    gradFaces: L.roof ? Object.fromEntries(g.faceBox.map((b, f) => [f, (b.ty0 + b.ty1) / 2 < g.H * 0.36 ? L.roof : null]).filter((e) => e[1])) : undefined,
    tassel: L.tassel,
    motifs: L.motifs,
    text: { t: '', on: false, c: 4, size: 1, x: 0.5, y: 0.5, dir: 'h' },
  };
}

const cache = new Map();

/**
 * NPC 풍등 그림. h = 풍등 높이(px, 몸통 약 2.3단위). 반환 캔버스 (anchorY = 풍등 바닥 줄)
 * pad > 0 이면 둘레에 불빛 번짐을 그린다.
 */
export function npcArt(key, h, { light = 1, pad = 0, px = 1 } = {}) {
  const ck = `${key}|${h}|${light}|${pad}|${px}`;
  if (cache.has(ck)) return cache.get(ck);
  px = Math.max(1, Math.round(px));
  const c = lanternSprite(npcDesign(key), { S: Math.max(6, h / 2.3), px, light, pad, time: 0.3 });
  if (cache.size > 200) cache.clear();
  cache.set(ck, c);
  return c;
}
