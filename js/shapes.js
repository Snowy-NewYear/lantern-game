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
    kind: 'roof',
    // 몸통(육각 벽) + 그 위를 덮는 기와지붕 (처마가 넓게 나오고 끝이 살짝 들린다)
    profile: [[1, 0, 'sharp'], [1, 1.3, 'sharp']],
    meridians: [-90, -30, 30, 90],
    faceted: true,
    rings: [0, 0.65, 1.3],
    lid: false,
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
  // 꼭대기에서 아래로 잰 옆선 길이 (표면 세로 좌표)
  const Sarr = new Float32Array(N + 1);
  for (let i = N - 1; i >= 0; i--) {
    const dy = yTop / N;
    Sarr[i] = Sarr[i + 1] + Math.hypot(dy, R[i + 1] - R[i]);
  }
  const Sat = (y) => Sarr[idx(y)];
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
  // 단면 둘레를 따라 잰 가로 좌표 (가운데 0): 각진 등은 다각형 변을 따라 잰다
  const chord = mer.slice(0, -1).map((a, k) => 2 * Math.sin((mer[k + 1] - a) / 2));
  const mid0 = (() => {
    // x=0 이 있는 변까지의 길이
    let acc = 0;
    for (let k = 0; k < pts.length - 1; k++) {
      const [x0] = pts[k];
      const [x1] = pts[k + 1];
      if (0 <= x1) return acc + chord[k] * ((0 - x0) / (x1 - x0 || 1));
      acc += chord[k];
    }
    return acc;
  })();
  const arcU = (xn, r) => {
    if (!sh.faceted) return r * Math.asin(Math.max(-1, Math.min(1, xn * silK)));
    let acc = 0;
    for (let k = 0; k < pts.length - 1; k++) {
      const [x0] = pts[k];
      const [x1] = pts[k + 1];
      if (xn <= x1 || k === pts.length - 2) return r * (acc + chord[k] * Math.max(0, Math.min(1, (xn - x0) / (x1 - x0 || 1))) - mid0);
      acc += chord[k];
    }
    return 0;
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
          if (y > yTop - a && y <= yTop + a) return { face: lidFace, shade: 1.1, su: x, sv: -(y - (yTop - a)) / ELL };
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
      // 이 점의 진짜(입체) 높이: 앞쪽이 아래로 휘어 보이는 만큼 되돌린다
      let Y = yy;
      for (let it = 0; it < 4; it++) {
        const rY = Rat(Y);
        if (rY <= 0.001) break;
        Y = Math.max(0, Math.min(yTop, y + ELL * rY * depth(Math.max(-1, Math.min(1, x / (rY * silK))))));
      }
      const rY = Math.max(0.001, Rat(Y));
      const su = arcU(Math.max(-1, Math.min(1, x / (rY * silK))), rY);
      return { face: band * cols + col, shade, su, sv: Sat(Y) + Math.max(0, -y) };
    },
    backRings: sh.lid ? [bottom, ...inner, top] : [bottom, ...inner],
    noDecor: sh.lid ? [lidFace] : [],
    helpers: { depth, pts, arcU, silK, mer, cols, lightA },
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

// ───────────────────────── 기와등 (몸통 + 지붕) ─────────────────────────

function roofGeometry(sh) {
  const wall = symGeometry(sh);
  const { depth, pts, arcU, silK, mer, cols, lightA } = wall.helpers;
  const RE = 1.3; // 처마 반지름
  const APEX = 2.16; // 용마루 높이
  const h0 = (xn) => 1.28 + 0.15 * xn ** 4; // 처마 끝이 양옆으로 들린다
  const ht = (t, xn) => h0(xn) + (APEX - h0(xn)) * Math.pow(t, 1.7); // 처마 쪽은 완만, 위로 갈수록 가파르게
  const rt = (t) => RE * (1 - t);
  const F = (t, x) => {
    const r = rt(t);
    const xn = Math.max(-1, Math.min(1, x / (r * silK)));
    return ht(t, xn) - ELL * r * depth(xn);
  };
  const FASCIA = 0.05; // 처마 두께
  const roofFace0 = wall.faceCount;
  return {
    yMin: wall.yMin,
    yMax: APEX + 0.03,
    xMax: RE * silK + 0.04,
    faceCount: wall.faceCount + cols,
    at(x, y) {
      const tmax = 1 - Math.abs(x) / (RE * silK) - 1e-4;
      if (tmax > 0) {
        const f0 = F(0, x);
        if (y >= f0 - FASCIA && y <= F(tmax, x)) {
          let t = 0;
          let fascia = y < f0;
          if (!fascia) {
            let lo = 0;
            let hi = tmax;
            for (let k = 0; k < 20; k++) {
              const m = (lo + hi) / 2;
              if (F(m, x) < y) lo = m;
              else hi = m;
            }
            t = (lo + hi) / 2;
          }
          const r = rt(t);
          const xn = Math.max(-1, Math.min(1, x / (r * silK)));
          let col = 0;
          for (let k = 1; k < pts.length - 1; k++) if (xn > pts[k][0]) col = k;
          const a = (mer[col] + mer[col + 1]) / 2;
          let shade = 0.82 + 0.3 * Math.cos(a - lightA) + 0.12 * (1 - t);
          if (fascia) shade *= 0.62;
          return { face: roofFace0 + col, shade, su: arcU(xn, r), sv: -(1 - t) * 1.2 - (fascia ? 0 : 0) };
        }
      }
      return wall.at(x, y);
    },
    backRings: wall.backRings,
    noDecor: [],
    burnerY: wall.burnerY,
    textArea: wall.textArea,
  };
}

// ───────────────────────── 세워진 꽃 (입체 뼈대) ─────────────────────────
// 앞을 보고 선 꽃 모양 풍등. 꽃잎마다 볼록한 대나무 뼈대(가운데 살 + 가로 고리)가 있고,
// 꽃 전체가 두께를 가져 위쪽으로 옆면(두께)이 보인다. 그림은 앞에서 본 2D 처럼 그린다.

function flowerGeometry() {
  const C = { x: 0, y: 1.14 };
  const DEPTH = 0.15; // 위에서 살짝 내려다볼 때 보이는 두께
  const petals = Array.from({ length: 5 }, (_, k) => {
    const a = Math.PI / 2 + (k * 2 * Math.PI) / 5;
    return { a, cx: C.x + Math.cos(a) * 0.54, cy: C.y + Math.sin(a) * 0.54, rx: 0.6, ry: 0.46 };
  });
  const local = (p, x, y) => {
    const dx = x - p.cx;
    const dy = y - p.cy;
    return [dx * Math.cos(p.a) + dy * Math.sin(p.a), -dx * Math.sin(p.a) + dy * Math.cos(p.a)];
  };
  // 꽃잎: 안쪽은 좁고 바깥은 둥글게
  const petalVal = (p, x, y) => {
    const [u, v] = local(p, x, y);
    const ry = p.ry * (1 - Math.max(0, -u / p.rx) * 0.45);
    const e = (u * u) / (p.rx * p.rx) + (v * v) / (ry * ry);
    return { e, u, v, ry };
  };
  const RC = 0.27;
  const inFront = (x, y) => Math.hypot(x - C.x, y - C.y) <= RC || petals.some((p) => petalVal(p, x, y).e <= 1);
  const lightX = -0.55;
  const lightY = 0.6;
  const RIB = 1.4 / TEX_S;
  return {
    yMin: -0.02,
    yMax: C.y + 0.54 + 0.6 + DEPTH + 0.03,
    xMax: 1.2,
    faceCount: 13,
    at(x, y) {
      const dx = x - C.x;
      const dy = y - C.y;
      const r = Math.hypot(dx, dy);
      // 꽃술 (공처럼 튀어나옴)
      if (r <= RC) {
        const nz = Math.sqrt(Math.max(0, 1 - (r / RC) ** 2));
        const shade = 0.74 + 0.4 * (nz * 0.6 + (-dx / RC) * 0.3 * -lightX + (dy / RC) * 0.3 * lightY);
        return { face: 10, shade, su: RC * Math.asin(Math.max(-1, Math.min(1, dx / RC))), sv: RC * Math.asin(Math.max(-1, Math.min(1, -dy / RC))) };
      }
      let best = null;
      petals.forEach((p, k) => {
        const q = petalVal(p, x, y);
        if (q.e <= 1 && (!best || q.e < best.q.e)) best = { k, p, q };
      });
      if (best) {
        const { p, q, k } = best;
        const un = q.u / p.rx; // -1 꽃술 쪽 ~ 1 꽃잎 끝
        const vn = q.v / q.ry; // -1 ~ 1 가로
        // 꽃잎 하나가 볼록한 베개: 가운데가 앞으로 나와 있다
        const nzv = Math.sqrt(Math.max(0, 1 - Math.min(1, un * un * 0.8 + vn * vn)));
        const tx = Math.cos(p.a);
        const ty = Math.sin(p.a);
        const gx = un * tx - vn * ty;
        const gy = un * ty + vn * tx;
        const shade = 0.66 + 0.24 * nzv + 0.26 * (-gx * lightX * -1 + gy * lightY) * (1 - nzv * 0.5);
        // 표면 좌표: 꽃잎 방향으로 볼록한 면을 따라 잰다
        const su = q.ry * Math.asin(Math.max(-1, Math.min(1, vn))) * -1;
        const sv = -p.rx * Math.asin(Math.max(-1, Math.min(1, un)));
        // 꽃잎 위 가로 고리 (볼록하게 휜 대나무 살)
        const ring = un - 0.32 * vn * vn - 0.12;
        const ribLine = Math.abs(ring) * p.rx < RIB && Math.abs(vn) < 0.97;
        return { face: k * 2 + (vn < 0 ? 0 : 1), shade, su: su + k * 4, sv, ribLine };
      }
      // 두께(옆면): 앞 꽃 바로 위로 보이는 띠
      for (let t = 0.02; t <= DEPTH; t += 0.02) {
        if (inFront(x, y - t)) {
          const shade = 0.6 + 0.2 * (t / DEPTH) + 0.1 * (-dx * lightX * -1);
          return { face: 12, shade, su: x, sv: -(t / DEPTH) * 0.3 };
        }
      }
      // 꽃받침 (아래 불씨를 담는 컵)
      if (y >= 0 && y <= 0.62) {
        const hw = 0.16 + (y / 0.62) * 0.2;
        if (Math.abs(x) <= hw) {
          const xn = x / hw;
          return { face: 11, shade: 0.78 + 0.25 * (-xn * 0.6 + Math.sqrt(1 - xn * xn) * 0.4), su: hw * Math.asin(xn), sv: 2 + (0.62 - y) };
        }
      }
      return null;
    },
    backRings: [],
    burnerY: 0.08,
    textArea() {
      return { x0: -0.7, x1: 0.7, y0: C.y - 0.5, y1: C.y + 0.46 };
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
        // 공 표면을 따라 잰 좌표
        return { face: band * 4 + col, shade, su: w * phi, sv: RH * Math.asin(Math.max(-1, Math.min(1, -(dy + ELL * nz * 0.6) / RH))) };
      }
      for (const e of ears) if (inEar(e, x, y)) return { face: e.s < 0 ? 16 : 17, shade: e.s < 0 ? 1.02 : 0.84, su: x, sv: -(y - CY) };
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
  const geo = sh.kind === 'sym' ? symGeometry(sh) : sh.kind === 'roof' ? roofGeometry(sh) : sh.kind === 'flower' ? flowerGeometry() : animalGeometry();
  const W = Math.ceil(geo.xMax * 2 * TEX_S) + 6;
  const H = Math.ceil((geo.yMax - geo.yMin) * TEX_S) + 6;
  const x0 = -W / 2 / TEX_S;
  const yTop = geo.yMax + 3 / TEX_S;
  const N = W * H;
  const face = new Int16Array(N).fill(-1);
  const shade = new Float32Array(N);
  const extraRib = []; // 면을 나누지 않는 장식 뼈대 (꽃잎 고리 등)
  const su = new Float32Array(N); // 표면 가로 좌표 (텍셀)
  const sv = new Float32Array(N); // 표면 세로 좌표 (텍셀)
  for (let ty = 0; ty < H; ty++) {
    const y = yTop - (ty + 0.5) / TEX_S;
    for (let tx = 0; tx < W; tx++) {
      const r = geo.at(x0 + (tx + 0.5) / TEX_S, y);
      if (!r) continue;
      const i = ty * W + tx;
      face[i] = r.face;
      if (r.ribLine) extraRib.push(i);
      su[i] = (r.su ?? x0 + (tx + 0.5) / TEX_S) * TEX_S;
      sv[i] = (r.sv ?? yTop - y) * TEX_S;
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
  for (const i of extraRib) if (!rib[i]) rib[i] = 1;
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
    su,
    sv,
    rib,
    faceBox,
    faceCount: geo.faceCount,
    noDecor: new Set(geo.noDecor || []),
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
