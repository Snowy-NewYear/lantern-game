// 풍등 모양 (2D 앞면) — 앞에서 본 모습만 만들고 꾸민다. 뒷면은 앞면과 대칭이라 따로 다루지 않는다.
// 좌표: x 가운데 0, y 바닥 0 → 위로. 단위 1 = 텍스처 TEX_S 픽셀.
// 텍스처 한 칸(텍셀)마다 미리 계산해 둔다: 면 번호, 대나무 골조, 음영.
//
// 대칭 모양(sym): 옆선(반지름 r, 높이 y)과 앞에서 보이는 세로 뼈대 각도(meridians)로 면을 나눈다.
//   세로 뼈대 x = r·sin(각도), 가로 고리는 위에서 살짝 내려다본 곡선(앞쪽이 아래로 휜다).
// 직접 그린 모양: 꽃(세워진 꽃잎 5장), 동물(동그란 얼굴 + 귀 두 개).

export const TEX_S = 92;
const ELL = 0.16; // 고리가 휘는 정도 (위에서 내려다보는 정도)
const D2R = Math.PI / 180;

function smoothProfile(points, steps = 24) {
  const out = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      if (p1[2] === 'sharp' && p2[2] === 'sharp') {
        out.push([p1[0] + (p2[0] - p1[0]) * t, p1[1] + (p2[1] - p1[1]) * t]);
        continue;
      }
      const t2 = t * t;
      const t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  const last = points[points.length - 1];
  out.push([last[0], last[1]]);
  return out;
}

export const SHAPES = [
  {
    id: 'wish',
    name: '소원등',
    desc: '위가 넓은 풍등',
    kind: 'sym',
    profile: [[0.6, 0, 'sharp'], [0.78, 0.6], [0.95, 1.25], [1, 1.62], [0.9, 2.02], [0.64, 2.22, 'sharp']],
    meridians: [-67.5, -22.5, 22.5, 67.5],
    faceted: true,
    rings: [0, 0.85, 1.62, 2.22],
    lid: true,
  },
  {
    id: 'square',
    name: '사각등',
    desc: '네모난 전통 등',
    kind: 'sym',
    profile: [[0.95, 0, 'sharp'], [0.95, 2.1, 'sharp']],
    meridians: [-90, 0, 90],
    faceted: true,
    rings: [0, 0.7, 1.4, 2.1],
    lid: true,
  },
  {
    id: 'round',
    name: '둥근등',
    desc: '둥근 구형 등',
    kind: 'sym',
    profileFn: () => {
      const pts = [];
      const a0 = -60 * D2R;
      const a1 = 64 * D2R;
      for (let i = 0; i <= 48; i++) {
        const a = a0 + ((a1 - a0) * i) / 48;
        pts.push([Math.cos(a), Math.sin(a) - Math.sin(a0)]);
      }
      return pts;
    },
    meridians: [-90, -45, 0, 45, 90],
    faceted: false,
    ringsFn: () => {
      const b = -Math.sin(-60 * D2R);
      return [0, b - 0.45, b, b + 0.45, b + Math.sin(64 * D2R)];
    },
    lid: true,
  },
  {
    id: 'roof',
    name: '기와등',
    desc: '한옥 지붕 육각등',
    kind: 'sym',
    profile: [[1, 0, 'sharp'], [1, 1.32, 'sharp'], [1.22, 1.34, 'sharp'], [0.8, 1.74], [0.36, 2.06, 'sharp']],
    meridians: [-90, -30, 30, 90],
    faceted: true,
    rings: [0, 0.66, 1.32, 2.06],
    lid: true,
  },
  {
    id: 'diamond',
    name: '마름모등',
    desc: '다이아몬드 등',
    kind: 'sym',
    profile: [[0.2, 0, 'sharp'], [1, 1.1, 'sharp'], [0.02, 2.3, 'sharp']],
    meridians: [-90, 0, 90],
    faceted: true,
    rings: [0, 0.55, 1.1, 1.7, 2.3],
    lid: false,
  },
  { id: 'flower', name: '꽃잎등', desc: '세워진 꽃 모양 등', kind: 'flower' },
  { id: 'animal', name: '동물등', desc: '귀가 쫑긋한 동물 얼굴 등', kind: 'animal' },
];

export const SHAPE_BY_ID = Object.fromEntries(SHAPES.map((s) => [s.id, s]));
export const DEFAULT_SHAPE = 'wish';

// ───────────────────────── 대칭 모양 ─────────────────────────

function symGeometry(sh) {
  const raw = sh.profileFn ? sh.profileFn() : smoothProfile(sh.profile);
  const rings = sh.ringsFn ? sh.ringsFn() : sh.rings;
  const yTop = rings[rings.length - 1];
  const N = 800;
  const R = new Float32Array(N + 1);
  for (let i = 0; i <= N; i++) {
    const y = (i / N) * yTop;
    let best = 0;
    for (let k = 0; k < raw.length - 1; k++) {
      const [r0, y0] = raw[k];
      const [r1, y1] = raw[k + 1];
      if (y < Math.min(y0, y1) - 1e-9 || y > Math.max(y0, y1) + 1e-9) continue;
      const r = Math.abs(y1 - y0) < 1e-9 ? Math.max(r0, r1) : r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
      if (r > best) best = r;
    }
    R[i] = best;
  }
  const idx = (y) => Math.max(0, Math.min(N, Math.round((y / yTop) * N)));
  const Rat = (y) => R[idx(y)];
  const slopeAt = (y) => {
    const i = idx(y);
    return (R[Math.min(N, i + 3)] - R[Math.max(0, i - 3)]) / ((6 * yTop) / N);
  };
  const mer = sh.meridians.map((d) => d * D2R);
  const silK = Math.max(...mer.map((a) => Math.abs(Math.sin(a))));
  const maxR = Math.max(...R);
  // 고리 깊이 d(xn): xn = x / (반지름·silK), 앞쪽으로 얼마나 나와 있는가 (0~1)
  const pts = mer.map((a) => [Math.sin(a) / silK, Math.cos(a)]);
  const depth = (xn) => {
    if (!sh.faceted) return Math.sqrt(Math.max(0, 1 - xn * xn));
    if (xn <= pts[0][0]) return pts[0][1];
    for (let k = 0; k < pts.length - 1; k++) {
      const [x0, d0] = pts[k];
      const [x1, d1] = pts[k + 1];
      if (xn <= x1) return d0 + ((d1 - d0) * (xn - x0)) / (x1 - x0 || 1);
    }
    return pts[pts.length - 1][1];
  };
  const ring = (y) => ({ y, r: Rat(y) * silK, e: ELL * Rat(y) });
  const arc = (g, x) => (g.r > 0.001 ? g.e * depth(Math.max(-1, Math.min(1, x / g.r))) : 0);
  const inner = rings.slice(1, -1).map(ring);
  const top = ring(yTop);
  const bottom = ring(0);
  const cols = mer.length - 1;
  const bandCount = inner.length + 1;
  const lidFace = sh.lid ? bandCount * cols : -1;
  const faceCount = bandCount * cols + (sh.lid ? 1 : 0);
  const lightA = -0.55;

  return {
    yMin: -bottom.e - 0.02,
    yMax: sh.lid ? yTop + top.e + 0.02 : yTop + 0.02,
    xMax: maxR * silK + 0.04,
    faceCount,
    at(x, y) {
      if (sh.lid && top.r > 0.01) {
        if (Math.abs(x) <= top.r) {
          const a = arc(top, x);
          if (y > yTop - a && y <= yTop + a) return { face: lidFace, shade: 1.1 };
          if (y > yTop + a) return null;
        } else if (y > yTop) return null;
      } else if (y > yTop) return null;
      if (y < 0) {
        if (Math.abs(x) > bottom.r || y < -arc(bottom, x)) return null;
      }
      const yy = Math.max(0, Math.min(yTop, y));
      const r = Rat(yy);
      if (r <= 0.001 || Math.abs(x) > r * silK) return null;
      // 세로 뼈대: 그 높이의 단면에서 x 가 어느 각도 구간에 있는가
      const xn = x / (r * silK);
      let col = 0;
      for (let k = 1; k < pts.length - 1; k++) if (xn > pts[k][0]) col = k;
      let band = 0;
      for (const g of inner) if (y > g.y - arc(g, x)) band++;
      const a = sh.faceted ? (mer[col] + mer[col + 1]) / 2 : Math.asin(Math.max(-1, Math.min(1, xn * silK)));
      const shade = 0.68 + 0.38 * Math.cos(a - lightA) - Math.max(-0.14, Math.min(0.14, slopeAt(yy) * 0.16));
      return { face: band * cols + col, shade };
    },
    backRings: [bottom, ...inner, top],
    burnerY: 0.05,
    textArea() {
      const ys = [0, ...inner.map((g) => g.y), yTop];
      // 넓고 가운데에 가까운 단
      const score = (i) => ys[i + 1] - ys[i] - 0.25 * Math.abs((ys[i] + ys[i + 1]) / 2 - yTop * 0.5);
      let bi = 0;
      for (let i = 1; i < ys.length - 1; i++) if (score(i) > score(bi)) bi = i;
      let y0 = ys[bi];
      let y1 = ys[bi + 1];
      if (y1 - y0 < 0.6) {
        const c = yTop / 2;
        y0 = c - 0.45;
        y1 = c + 0.45;
      }
      const rMid = Math.min(Rat(y0 + 0.05), Rat(y1 - 0.05), Rat((y0 + y1) / 2)) * silK;
      return { x0: -rMid * 0.86, x1: rMid * 0.86, y0: y0 + 0.08, y1: y1 - 0.04 };
    },
  };
}

// ───────────────────────── 세워진 꽃 (앞에서 본 꽃잎 5장) ─────────────────────────

function flowerGeometry() {
  const C = { x: 0, y: 1.12 };
  const petals = Array.from({ length: 5 }, (_, k) => {
    const a = Math.PI / 2 + (k * 2 * Math.PI) / 5;
    return { a, cx: C.x + Math.cos(a) * 0.58, cy: C.y + Math.sin(a) * 0.58 };
  });
  const local = (p, x, y) => {
    const dx = x - p.cx;
    const dy = y - p.cy;
    return [dx * Math.cos(p.a) + dy * Math.sin(p.a), -dx * Math.sin(p.a) + dy * Math.cos(p.a)];
  };
  // 꽃잎: 바깥쪽이 둥글고 살짝 오목한(하트처럼) 끝
  const inPetal = (p, x, y) => {
    const [u, v] = local(p, x, y);
    const rx = 0.6;
    const ry = 0.48 * (1 - Math.max(0, -u) * 0.35);
    if ((u * u) / (rx * rx) + (v * v) / (ry * ry) > 1) return false;
    return !(u > 0.44 && Math.abs(v) < 0.07 + (u - 0.44) * 0.2 && u > 0.5);
  };
  const RC = 0.34;
  return {
    yMin: 0.02,
    yMax: 2.28,
    xMax: 1.2,
    faceCount: 6,
    at(x, y) {
      const dx = x - C.x;
      const dy = y - C.y;
      const r = Math.hypot(dx, dy);
      if (r <= RC) return { face: 5, shade: 1.08 - (r / RC) * 0.12 + (-dx + dy) * 0.25 };
      let best = -1;
      let bd = 1e9;
      petals.forEach((p, k) => {
        if (!inPetal(p, x, y)) return;
        const d = Math.hypot(x - p.cx, y - p.cy);
        if (d < bd) (bd = d), (best = k);
      });
      if (best < 0) return null;
      const p = petals[best];
      const [u, v] = local(p, x, y);
      const dome = 1 - Math.min(1, (u / 0.6) ** 2 + (v / 0.48) ** 2);
      const shade = 0.7 + 0.26 * dome + 0.2 * (-(x - C.x) * 0.5 + (y - C.y) * 0.5) * 0.6;
      return { face: best, shade };
    },
    backRings: [],
    burnerY: 0.0,
    textArea() {
      return { x0: -0.72, x1: 0.72, y0: C.y - 0.58, y1: C.y + 0.5 };
    },
  };
}

// ───────────────────────── 동물 얼굴 (동그라미 + 귀) ─────────────────────────

function animalGeometry() {
  const CY = 1.0;
  const RH = 1.0;
  const mer = [-90, -45, 0, 45, 90].map((d) => d * D2R);
  const ringYs = [0.48, 1.0, 1.52];
  const ears = [-1, 1].map((s) => ({ s, cx: s * 0.62, cy: 1.84, a: s * 0.4 }));
  const inEar = (e, x, y) => {
    const dx = x - e.cx;
    const dy = y - e.cy;
    // 귀 좌표: 위쪽(v>0) 은 뾰족하게 좁아진다
    const u = dx * Math.cos(e.a) + dy * Math.sin(e.a);
    const v = -dx * Math.sin(e.a) + dy * Math.cos(e.a);
    const ry = v > 0 ? 0.5 : 0.36;
    const t = Math.max(0, v) / 0.5;
    const rx = 0.32 * (1 - t * t * 0.65);
    return (u * u) / (rx * rx) + (v * v) / (ry * ry) <= 1;
  };
  return {
    yMin: -0.02,
    yMax: 2.4,
    xMax: 1.04,
    faceCount: 18,
    at(x, y) {
      const dy = y - CY;
      if (x * x + dy * dy <= RH * RH) {
        const w = Math.sqrt(Math.max(1e-6, RH * RH - dy * dy));
        const phi = Math.asin(Math.max(-1, Math.min(1, x / w)));
        let col = 0;
        for (let k = 1; k < mer.length - 1; k++) if (phi > mer[k]) col = k;
        let band = 0;
        for (const ry of ringYs) {
          const rw = Math.sqrt(Math.max(0, RH * RH - (ry - CY) ** 2));
          const a = ELL * rw * Math.sqrt(Math.max(0, 1 - (x / (rw || 1)) ** 2));
          if (y > ry - a) band++;
        }
        const nz = Math.sqrt(Math.max(0, 1 - (x * x + dy * dy) / (RH * RH)));
        const shade = 0.6 + 0.46 * (nz * 0.72 - (x / RH) * 0.32 + (dy / RH) * 0.22);
        return { face: band * 4 + col, shade };
      }
      for (const e of ears) if (inEar(e, x, y)) return { face: e.s < 0 ? 16 : 17, shade: e.s < 0 ? 1.02 : 0.84 };
      return null;
    },
    backRings: ringYs.map((y) => {
      const r = Math.sqrt(Math.max(0, RH * RH - (y - CY) ** 2));
      return { y, r, e: ELL * r, round: true };
    }),
    burnerY: 0.06,
    textArea() {
      return { x0: -0.7, x1: 0.7, y0: 0.5, y1: 1.46 };
    },
  };
}

// ───────────────────────── 텍셀 지도 ─────────────────────────

const cache = new Map();

/**
 * 모양 계산 결과 (모두 텍스처 픽셀 기준):
 *  W,H / face(Int16, -1 바깥) / shade(Float32) / rib(Uint8: 1 골조, 2 묶은 자리, 3 뒤쪽 고리)
 *  faceBox[f] = {ty0, ty1}  /  text {x0,x1,ty0,ty1}  /  baseTy 바닥 줄  /  burner {tx, ty}
 */
export function geometry(id) {
  if (cache.has(id)) return cache.get(id);
  const sh = SHAPE_BY_ID[id] ?? SHAPE_BY_ID[DEFAULT_SHAPE];
  const geo = sh.kind === 'sym' ? symGeometry(sh) : sh.kind === 'flower' ? flowerGeometry() : animalGeometry();
  const W = Math.ceil(geo.xMax * 2 * TEX_S) + 6;
  const H = Math.ceil((geo.yMax - geo.yMin) * TEX_S) + 6;
  const x0 = -W / 2 / TEX_S;
  const yTop = geo.yMax + 3 / TEX_S;
  const N = W * H;
  const face = new Int16Array(N).fill(-1);
  const shade = new Float32Array(N);
  for (let ty = 0; ty < H; ty++) {
    const y = yTop - (ty + 0.5) / TEX_S;
    for (let tx = 0; tx < W; tx++) {
      const r = geo.at(x0 + (tx + 0.5) / TEX_S, y);
      if (!r) continue;
      const i = ty * W + tx;
      face[i] = r.face;
      shade[i] = Math.round(Math.max(0.45, Math.min(1.2, r.shade)) * 8) / 8; // 픽셀아트처럼 단계로
    }
  }
  // 대나무 골조: 면과 면 사이(두께 3) + 바깥 테두리(두께 2)
  const rib = new Uint8Array(N);
  const F = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? -1 : face[y * W + x]);
  for (let ty = 0; ty < H; ty++)
    for (let tx = 0; tx < W; tx++) {
      const i = ty * W + tx;
      const f = face[i];
      if (f < 0) continue;
      const seen = new Set();
      let edge = false;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const g = F(tx + dx, ty + dy);
          if (g !== f) {
            edge = true;
            seen.add(g);
          }
        }
      if (!edge) {
        for (const [dx, dy] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) if (F(tx + dx, ty + dy) < 0) edge = true;
      }
      if (!edge) continue;
      let junction = false;
      if (seen.size) {
        const s2 = new Set([f]);
        for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) s2.add(F(tx + dx, ty + dy));
        junction = s2.size >= 3 + (s2.has(-1) ? 1 : 0) || (s2.has(-1) && s2.size >= 3);
      }
      rib[i] = junction ? 2 : 1;
    }
  // 뒤쪽 고리 (한지 너머로 비치는 반대편 골조)
  for (const g of geo.backRings) {
    if (g.r <= 0.02) continue;
    for (let k = 0; k <= 500; k++) {
      const xn = -1 + (2 * k) / 500;
      const x = xn * g.r;
      const y = g.y + g.e * Math.sqrt(Math.max(0, 1 - xn * xn));
      const tx = Math.round((x - x0) * TEX_S);
      const ty = Math.round((yTop - y) * TEX_S);
      for (const d of [0, 1]) {
        const yy = ty + d;
        if (tx < 0 || yy < 0 || tx >= W || yy >= H) continue;
        const i = yy * W + tx;
        if (!rib[i] && face[i] >= 0) rib[i] = 3;
      }
    }
  }
  const faceBox = Array.from({ length: geo.faceCount }, () => ({ ty0: 1e9, ty1: -1 }));
  for (let i = 0; i < N; i++) {
    const f = face[i];
    if (f < 0) continue;
    const ty = (i / W) | 0;
    const b = faceBox[f];
    if (ty < b.ty0) b.ty0 = ty;
    if (ty > b.ty1) b.ty1 = ty;
  }
  const ta = geo.textArea();
  const g = {
    id: sh.id,
    shape: sh,
    W,
    H,
    face,
    shade,
    rib,
    faceBox,
    faceCount: geo.faceCount,
    text: {
      x0: Math.round((ta.x0 - x0) * TEX_S),
      x1: Math.round((ta.x1 - x0) * TEX_S),
      ty0: Math.round((yTop - ta.y1) * TEX_S),
      ty1: Math.round((yTop - ta.y0) * TEX_S),
    },
    baseTy: Math.round(yTop * TEX_S),
    burner: { tx: Math.round(W / 2), ty: Math.round((yTop - geo.burnerY) * TEX_S) },
  };
  cache.set(id, g);
  return g;
}

/** 모든 모양 중 가장 큰 텍스처 크기 (화면 배치용) */
export function maxTexSize() {
  let w = 0;
  let h = 0;
  for (const s of SHAPES) {
    const g = geometry(s.id);
    w = Math.max(w, g.W);
    h = Math.max(h, g.H);
  }
  return { w, h };
}
