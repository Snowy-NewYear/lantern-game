// 풍등 모양 (2D 앞면) — 앞에서 본 모습만 만들고 꾸민다. 뒷면은 앞면과 대칭이라 따로 다루지 않는다.
// 좌표: x 가운데 0, y 바닥 0 → 위로. 단위 1 = 텍스처 TEX_S 픽셀.
// 텍스처 한 칸(텍셀)마다 미리 계산해 둔다: 면 번호, 대나무 골조, 음영.
//
// 대칭 모양(sym): 옆선(반지름 r, 높이 y)과 앞에서 보이는 세로 뼈대 각도(meridians)로 면을 나눈다.
//   세로 뼈대 x = r·sin(각도), 가로 고리는 위에서 살짝 내려다본 곡선(앞쪽이 아래로 휜다).
// 직접 그린 모양: 꽃(세워진 꽃잎 5장), 동물(동그란 얼굴 + 귀 두 개).

// 마을 그림과 같은 도트 크기: 풍등 한 단위 = 28칸 (화면에서 마을 픽셀 한 칸 = 풍등 한 칸)
export const TEX_S = 28;
const BASE_RES = 28; // 한지 칸 번호의 기준 해상도
let CUR = TEX_S; // 지금 만드는 해상도 (밤하늘처럼 작게 그릴 때는 더 성기게)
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
    rings: [0, 1.02, 1.3], // 기둥은 바닥까지 곧게, 가로 고리는 처마 바로 아래 하나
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
  { id: 'flower', name: '연꽃등', desc: '꽃잎이 겹겹이 핀 연꽃 등', kind: 'flower' },
  { id: 'moon', name: '초승달등', desc: '통통한 초승달 등', kind: 'moon' },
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
          // 표면 세로 좌표: 벽 꼭대기(0)에서 위로 갈수록 작아진다 (처마 → 용마루). 그래야 지붕 위 그림이 바로 선다
          return { face: roofFace0 + col, shade, su: arcU(xn, r), sv: -0.04 - t * 1.5 };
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

// ───────────────────────── 연꽃등 ─────────────────────────
// 참고 사진 그대로: 뒤에 넓고 끝이 뾰족한 가운데 꽃잎, 앞에서 바깥 위로 벌어지는 옆 꽃잎 두 장,
// 바닥에 양끝이 살짝 들린 납작한 테(받침). 대나무 뼈대는 꽃잎 테두리를 따라간다.

function lotusGeometry() {
  // 참고 옆면도 그대로: 통통한 가운데 꽃잎(가운데 살 하나) + 양옆으로 누운 꽃잎(끝까지 곧은 살 하나) + 받침 고리.
  // 뼈대는 서로 비쳐 보이므로, 가려진 곳의 대나무 선도 모두 그린다.
  const lerpY = (pts, y) => {
    for (let k = 0; k < pts.length - 1; k++) {
      const [x0, y0] = pts[k];
      const [x1, y1] = pts[k + 1];
      if ((y - y0) * (y - y1) <= 0) return x0 + ((x1 - x0) * (y - y0)) / (y1 - y0 || 1);
    }
    return null;
  };
  const smooth = (pts) => {
    let a = pts;
    for (let it = 0; it < 3; it++) {
      const b = [a[0]];
      for (let k = 0; k < a.length - 1; k++) {
        const [x0, y0] = a[k];
        const [x1, y1] = a[k + 1];
        if (k > 0) b.push([0.75 * x0 + 0.25 * x1, 0.75 * y0 + 0.25 * y1]);
        if (k < a.length - 2) b.push([0.25 * x0 + 0.75 * x1, 0.25 * y0 + 0.75 * y1]);
      }
      b.push(a[a.length - 1]);
      a = b;
    }
    return a;
  };
  const TOP = 1.9;
  const BOT = 0.08;
  // 가운데 꽃잎 반폭 (위 → 아래): 배가 둥글고, 밑동은 오므라든다
  const cw = smooth([[0, TOP], [0.3, 1.62], [0.52, 1.28], [0.62, 0.88], [0.6, 0.52], [0.46, 0.24], [0.28, BOT]]);
  // 옆 꽃잎 (왼쪽 기준): 밑동 B → 끝 T. 위 가장자리는 크게, 아래 가장자리는 조금 부푼다
  const B = { x: -0.24, y: 0.1 };
  const T = { x: -1.38, y: 1.24 };
  const AX = T.x - B.x;
  const AY = T.y - B.y;
  const AL = Math.hypot(AX, AY);
  const ux = AX / AL;
  const uy = AY / AL;
  const nx = -uy; // 위쪽(바깥 위)을 향한 법선
  const ny = ux;
  const fixN = nx * 0 + ny > 0 ? 1 : -1;
  const wUp = (u) => 0.4 * Math.pow(Math.sin(Math.PI * u), 0.85);
  const wLo = (u) => 0.3 * Math.pow(Math.sin(Math.PI * u), 0.9);
  // 옆 꽃잎 살: 끝에서 밑동까지 아래쪽으로 휘는 곡선
  const vMid = (u) => -0.1 * Math.sin(Math.PI * u);
  const sideUV = (sg, x, y) => {
    const dx = sg * x - B.x; // 왼쪽 꽃잎 좌표로 뒤집어서
    const dy = y - B.y;
    const u = (dx * ux + dy * uy) / AL;
    const v = (dx * nx + dy * ny) * fixN;
    return { u, v };
  };
  const RIB = 0.75 / CUR; // 대나무 살 굵기 (한 칸)
  const HOOP = { y: 0.13, r: 0.7, e: 0.09 }; // 꽃잎 밑동 안쪽에 들어가는 크기 (양끝이 삐져나오지 않게)
  const hoopY = (x) => HOOP.y - HOOP.e * Math.sqrt(Math.max(0, 1 - (x / HOOP.r) ** 2));

  // 대나무 선: 가운데 살, 옆 꽃잎의 휜 살 (테두리는 면 경계로 그려진다. 옆 꽃잎에 가려진 가운데 꽃잎 테두리는 그리지 않는다)
  const onFrame = (x, y) => {
    if (y >= BOT && y <= TOP && Math.abs(x) < RIB * 0.9) {
      // 가운데 살은 옆 꽃잎 앞을 지나지 않는다
      for (const sg of [-1, 1]) {
        const { u, v } = sideUV(sg, x, y);
        if (u > 0 && u < 1 && v <= wUp(u) && v >= -wLo(u)) return false;
      }
      return true;
    }
    for (const sg of [-1, 1]) {
      const { u, v } = sideUV(sg, x, y);
      if (u < 0.02 || u > 0.99) continue;
      if (Math.abs(v - vMid(u)) < RIB * 0.9) return true;
    }
    return false;
  };
  return {
    yMin: -0.04,
    yMax: TOP + 0.04,
    xMax: 1.46,
    faceCount: 4,
    at(x, y) {
      const su = 1.1 * Math.asin(Math.max(-1, Math.min(1, x / 1.1)));
      const sv = TOP - y;
      const ribLine = onFrame(x, y);
      if (Math.abs(x) <= HOOP.r && Math.abs(y - hoopY(x)) < 0.8 / CUR) return { face: 3, shade: 1, su, sv };
      // 옆 꽃잎이 앞
      for (const sg of [-1, 1]) {
        const { u, v } = sideUV(sg, x, y);
        if (u < 0 || u > 1) continue;
        if (v > wUp(u) || v < -wLo(u)) continue;
        const t = v >= 0 ? v / (wUp(u) || 1) : v / (wLo(u) || 1);
        const shade = (sg < 0 ? 0.98 : 0.86) + 0.12 * t - 0.06 * (1 - u);
        return { face: sg < 0 ? 1 : 2, shade, su, sv, ribLine };
      }
      if (y >= BOT && y <= TOP) {
        const hw = lerpY(cw, y);
        if (hw !== null && Math.abs(x) <= hw) {
          const vn = x / (hw || 1);
          return { face: 0, shade: 0.84 + 0.22 * Math.sqrt(1 - vn * vn) - 0.04 * vn, su, sv, ribLine };
        }
      }
      return null;
    },
    backRings: [HOOP],
    frameOnly: [3], // 고리는 대나무만 (한지 안 붙임)
    knots: [[0, TOP - 0.02], [T.x, T.y], [-T.x, T.y], [0, BOT - 0.02], [B.x, B.y - 0.04], [-B.x, B.y - 0.04], [-HOOP.r, HOOP.y], [HOOP.r, HOOP.y]],
    burnerY: 0.06,
    textArea() {
      return { x0: -0.36, x1: 0.36, y0: 0.55, y1: 1.3 };
    },
  };
}

// ───────────────────────── 초승달등 ─────────────────────────
// 통통한 초승달이 서 있다. 몸통이 둥근 관처럼 볼록하고, 위로 두께가 살짝 보인다.

// 달: 가운데 세로 뼈대로 바깥 띠·안쪽 띠를 나눠 한지를 따로 붙인다 (2026-12-23 손그림). v3: 나누기 전(가운데 뼈대는 장식)
function moonGeometry(v3 = false) {
  const O = { x: 0.12, y: 1.06, r: 1.0 };
  const I = { x: 0.62, y: 1.26, r: 0.84 };
  const inMoon = (x, y) => Math.hypot(x - O.x, y - O.y) <= O.r && Math.hypot(x - I.x, y - I.y) > I.r;
  const DEPTH = 0.12;
  const SEG = 5;
  const RIB = 0.75 / CUR;
  // 뿔 끝 각도 (바깥 원 기준)
  const tips = (() => {
    const res = [];
    for (let a = -Math.PI; a < Math.PI; a += 0.002) {
      const x = O.x + O.r * Math.cos(a);
      const y = O.y + O.r * Math.sin(a);
      const inside = Math.hypot(x - I.x, y - I.y) > I.r;
      res.push(inside);
    }
    return res;
  })();
  void tips;
  const A0 = -1.05; // 아래 뿔 (라디안, 바깥 원 중심 기준)
  const A1 = 1.4; // 위 뿔
  return {
    yMin: O.y - O.r - 0.02,
    yMax: O.y + O.r + DEPTH + 0.02,
    xMax: 1.16,
    faceCount: v3 ? SEG + 1 : SEG * 2 + 1,
    at(x, y) {
      if (inMoon(x, y)) {
        const dO = Math.hypot(x - O.x, y - O.y);
        const dI = Math.hypot(x - I.x, y - I.y);
        // 두께 방향 위치: 0 바깥 가장자리 ~ 1 안쪽 가장자리
        const thick = Math.max(0.02, O.r - dO + dI - I.r); // 이 자리의 몸통 두께
        const tw = Math.max(0, Math.min(1, (O.r - dO) / thick));
        const across = tw * 2 - 1;
        const nz = Math.sqrt(Math.max(0, 1 - across * across));
        let a = Math.atan2(y - O.y, x - O.x);
        if (a > 0 && a < A1 - 0.01 && x > O.x) a = A1;
        // 왼쪽(뒤) 둘레를 따라 아래 뿔 → 위 뿔
        let t = (a < 0 ? a + Math.PI * 2 : a) - (A1);
        t = t / (Math.PI * 2 - (A1 - A0));
        t = Math.max(0, Math.min(0.999, t));
        const seg = Math.floor(t * SEG);
        const nx = Math.cos(a) * (0.5 - tw);
        const ny = Math.sin(a) * (0.5 - tw);
        const shade = 0.72 + 0.28 * nz + 0.3 * (-nx * 0.55 + ny * 0.6);
        // 가운데 뼈대: 실제 거리로 재서 다른 뼈대와 같은 굵기 (예전엔 두꺼운 곳일수록 굵어졌다)
        // v3에선 장식 선, 지금은 면 경계(바깥 띠 / 안쪽 띠)라 경계 뼈대로 저절로 그려진다
        const ribLine = v3 && Math.abs(tw - 0.5) * thick < RIB * 0.5;
        return { face: v3 ? seg : seg * 2 + (tw > 0.5 ? 1 : 0), shade, ribLine, su: 1.2 * Math.asin(Math.max(-1, Math.min(1, x / 1.2))), sv: O.y + O.r - y };
      }
      for (let t = 0.02; t <= DEPTH; t += 0.02) {
        if (inMoon(x, y - t)) return { face: v3 ? SEG : SEG * 2, shade: 0.58 + 0.25 * (t / DEPTH), su: x, sv: -t };
      }
      return null;
    },
    backRings: [],
    burnerY: 0.18,
    textArea() {
      return { x0: -0.85, x1: -0.28, y0: 0.5, y1: 1.6 };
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

/** 모양 전체를 k배로 (바닥 y=0 기준) */
function scaled(geo, k) {
  return {
    ...geo,
    yMin: geo.yMin * k,
    yMax: geo.yMax * k,
    xMax: geo.xMax * k,
    burnerY: geo.burnerY * k,
    backRings: (geo.backRings || []).map((g) => ({ ...g, y: g.y * k, r: g.r * k, e: g.e * k })),
    knots: (geo.knots || []).map(([x, y]) => [x * k, y * k]),
    noRib: geo.noRib,
    at(x, y) {
      const r = geo.at(x / k, y / k);
      if (!r) return r;
      return { ...r, su: r.su === undefined ? undefined : r.su * k, sv: r.sv === undefined ? undefined : r.sv * k };
    },
    textArea() {
      const t = geo.textArea();
      return { x0: t.x0 * k, x1: t.x1 * k, y0: t.y0 * k, y1: t.y1 * k };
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
export function geometry(id, res = TEX_S, variant = false) {
  // variant: 예전 면 나누기 (그때 만든 풍등의 한지 번호를 옮길 때만 쓴다)
  //   true = split (pv 2, 비치는 뒤쪽 고리까지 경계) · 'v3' = pv 3 (달 가운데 뼈대가 장식)
  const split = variant === true;
  const v3 = variant === true || variant === 'v3';
  const ck = `${id}|${res}|${variant === true ? 'S' : variant || ''}`;
  if (cache.has(ck)) return cache.get(ck);
  // 한지 칸 번호는 언제나 기본 해상도(28) 칸을 따른다: 작게 그릴 때(밤하늘·날리기·내 풍등) 칸이 합쳐지거나
  // 순서가 바뀌어 한지 색이 엉뚱한 칸에 붙던 것을 막는다
  const base = res !== BASE_RES ? geometry(id, BASE_RES, variant) : null;
  const TEX_S = res; // 이 해상도로 만든다
  CUR = res;
  const sh = SHAPE_BY_ID[id] ?? SHAPE_BY_ID[DEFAULT_SHAPE];
  const geo = sh.kind === 'sym' ? symGeometry(sh) : sh.kind === 'roof' ? roofGeometry(sh) : sh.kind === 'flower' ? scaled(lotusGeometry(), 1.18) : sh.kind === 'moon' ? moonGeometry(v3) : animalGeometry();
  const W = Math.ceil(geo.xMax * 2 * TEX_S) + 4;
  const H = Math.ceil((geo.yMax - geo.yMin) * TEX_S) + 4;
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
  const noRib = new Set(geo.noRib || []);
  // 도트 한 칸 굵기: 바깥 테두리 칸 + 이웃 면과 맞닿은 칸 (오른쪽·아래 이웃과 다르면)
  for (let ty = 0; ty < H; ty++)
    for (let tx = 0; tx < W; tx++) {
      const i = ty * W + tx;
      const f = face[i];
      if (f < 0 || noRib.has(f)) continue;
      const out = F(tx - 1, ty) < 0 || F(tx + 1, ty) < 0 || F(tx, ty - 1) < 0 || F(tx, ty + 1) < 0;
      const r = F(tx + 1, ty);
      const d = F(tx, ty + 1);
      const inner = (r >= 0 && r !== f && !noRib.has(r)) || (d >= 0 && d !== f && !noRib.has(d));
      if (out || inner) rib[i] = 1;
    }
  for (const i of extraRib) if (!rib[i]) rib[i] = 1;
  // 묶은 자리 (작은 네모 매듭)
  for (const [kx, ky] of geo.knots || []) {
    const cx = Math.round((kx - x0) * TEX_S);
    const cy = Math.round((yTop - ky) * TEX_S);
    const kr = TEX_S >= 20 ? 1 : 0;
    for (let dy = -kr; dy <= kr; dy++)
      for (let dx = -kr; dx <= kr; dx++) {
        const xx = cx + dx;
        const yy = cy + dy;
        if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
        const i = yy * W + xx;
        if (face[i] >= 0) rib[i] = 2;
      }
  }
  // 뒤쪽 고리 (한지 너머로 비치는 반대편 골조): 그림은 그대로 그리되, 한지 칸 경계로는 쓰지 않는다 (split 판만 경계)
  for (const g of geo.backRings) {
    if (g.r <= 0.02) continue;
    for (let k = 0; k <= 500; k++) {
      const xn = -1 + (2 * k) / 500;
      const x = xn * g.r;
      const y = g.y + g.e * Math.sqrt(Math.max(0, 1 - xn * xn));
      const tx = Math.round((x - x0) * TEX_S);
      const ty = Math.round((yTop - y) * TEX_S);
      for (const d of [0]) {
        const yy = ty + d;
        if (tx < 0 || yy < 0 || tx >= W || yy >= H) continue;
        const i = yy * W + tx;
        if (!rib[i] && face[i] >= 0) rib[i] = 3;
      }
    }
  }
  // ── 한지 붙는 면 = 대나무 뼈대로 둘러싸인 칸 (그림판 '채우기'처럼). 뼈대가 없는 곳은 한 칸으로 이어진다
  const wall = (i) => rib[i] === 1 || rib[i] === 2 || (split && rib[i] === 3);
  const oldFace = face.slice();
  const frameOnlyOld = new Set(geo.frameOnly || []);
  const noDecorOld = new Set(geo.noDecor || []);
  const comp = new Int32Array(N).fill(-1);
  const sizes = [];
  const majority = []; // 칸마다 원래 면 번호 (뚜껑 등 성질을 이어받는다)
  const stack = new Int32Array(N);
  for (let start = 0; start < N; start++) {
    if (oldFace[start] < 0 || wall(start) || comp[start] >= 0 || frameOnlyOld.has(oldFace[start])) continue;
    const id = sizes.length;
    let sp = 0;
    stack[sp++] = start;
    comp[start] = id;
    let n = 0;
    const votes = new Map();
    while (sp) {
      const i = stack[--sp];
      n++;
      votes.set(oldFace[i], (votes.get(oldFace[i]) || 0) + 1);
      const x = i % W;
      for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) {
        if (j < 0 || j >= N || comp[j] >= 0 || oldFace[j] < 0 || wall(j) || frameOnlyOld.has(oldFace[j])) continue;
        comp[j] = id;
        stack[sp++] = j;
      }
    }
    sizes.push(n);
    majority.push([...votes.entries()].sort((a, b) => b[1] - a[1])[0][0]);
  }
  // 아주 작은 칸(뼈대 사이 틈)은 버리고, 뼈대 위 텍셀은 가장 가까운 칸을 따른다
  const keep = sizes.map((n) => n >= Math.max(3, Math.round(60 * (TEX_S / 92) ** 2)));
  const remap = [];
  let nf = 0;
  sizes.forEach((_, k) => (remap[k] = keep[k] ? nf++ : -1));
  const nFrameOnly = nf; // 뼈대만 있는 곳(받침 고리 등)의 면 번호
  const frameOnlyNew = new Set();
  let q = [];
  for (let i = 0; i < N; i++) {
    if (oldFace[i] < 0) {
      face[i] = -1;
      continue;
    }
    if (frameOnlyOld.has(oldFace[i])) {
      face[i] = nFrameOnly;
      frameOnlyNew.add(nFrameOnly);
      continue;
    }
    const c = comp[i] >= 0 ? remap[comp[i]] : -1;
    face[i] = c >= 0 ? c : -2;
    if (c >= 0) q.push(i);
    // 뼈대 사이 아주 작은 틈(버린 칸)은 뼈대 색으로 채운다 (가까운 칸 번호는 받되 한지는 안 보인다)
    else if (!split && comp[i] >= 0 && !rib[i]) rib[i] = 1;
  }
  while (q.length) {
    const nq = [];
    for (const i of q) {
      const x = i % W;
      for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) {
        if (j < 0 || j >= N || face[j] !== -2) continue;
        face[j] = face[i];
        nq.push(j);
      }
    }
    q = nq;
  }
  for (let i = 0; i < N; i++) if (face[i] === -2) face[i] = -1;
  let faceCount = nf + (frameOnlyNew.size ? 1 : 0);
  const noDecorNew = new Set([...frameOnlyNew]);
  sizes.forEach((_, k) => {
    if (remap[k] >= 0 && noDecorOld.has(majority[k])) noDecorNew.add(remap[k]);
  });
  if (base) {
    // 이 해상도의 칸마다 같은 자리 기본 칸 번호를 투표로 정한다 (텍셀 가운데의 실제 좌표로 맞춘다)
    const bx0 = -base.W / 2 / BASE_RES;
    const byTop = geo.yMax + 3 / BASE_RES;
    const votes = Array.from({ length: faceCount }, () => new Map());
    for (let i = 0; i < N; i++) {
      const f = face[i];
      if (f < 0) continue;
      const wx = x0 + ((i % W) + 0.5) / TEX_S;
      const wy = yTop - (((i / W) | 0) + 0.5) / TEX_S;
      const bx = Math.floor((wx - bx0) * BASE_RES);
      const by = Math.floor((byTop - wy) * BASE_RES);
      if (bx < 0 || by < 0 || bx >= base.W || by >= base.H) continue;
      const o = base.face[by * base.W + bx];
      if (o >= 0) votes[f].set(o, (votes[f].get(o) || 0) + 1);
    }
    const to = votes.map((m) => [...m.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? -1);
    for (let i = 0; i < N; i++) if (face[i] >= 0) face[i] = to[face[i]];
    faceCount = base.faceCount;
    frameOnlyNew.clear();
    for (const f of base.frameOnly) frameOnlyNew.add(f);
    noDecorNew.clear();
    for (const f of base.noDecor) noDecorNew.add(f);
  }

  const faceBox = Array.from({ length: faceCount }, () => ({ ty0: 1e9, ty1: -1 }));
  for (let i = 0; i < N; i++) {
    const f = face[i];
    if (f < 0) continue;
    const ty = (i / W) | 0;
    const b = faceBox[f];
    if (ty < b.ty0) b.ty0 = ty;
    if (ty > b.ty1) b.ty1 = ty;
  }
  // 뼈대로 둘러싸이지 않은 칸(뚜껑 테두리 등)은 한지를 붙이지 않고 뼈대 색으로 채운다. 면 번호는 그대로 둔다
  if (!split) {
    for (const f of CAP_FRAME[sh.id] || []) {
      if (f >= faceCount) continue;
      for (let i = 0; i < N; i++) if (face[i] === f) rib[i] = 1;
      frameOnlyNew.add(f);
      noDecorNew.add(f);
    }
  }
  // 정면에서 거의 안 보이는 칸(보이는 한지 칸 수가 아주 적다)은 안 붙여도 된다 → 완성할 때 옆 칸 한지로 채운다
  const vis = new Array(faceCount).fill(0);
  for (let i = 0; i < N; i++) if (face[i] >= 0 && !rib[i]) vis[face[i]]++;
  const visTotal = vis.reduce((a, b) => a + b, 0);
  const minVis = Math.max(Math.round(22 * (TEX_S / 28) ** 2), visTotal * 0.012);
  const optional = new Set();
  if (base) for (const f of base.optional) optional.add(f); // 안 붙여도 되는 칸도 기본 해상도 기준
  else vis.forEach((v, f) => !frameOnlyNew.has(f) && v < minVis && optional.add(f));
  // 칸마다 가장 많이 맞닿은 옆 칸 (뼈대 너머 3칸까지 본다)
  const near = Array.from({ length: faceCount }, () => new Map());
  for (let i = 0; i < N; i++) {
    const f = face[i];
    if (f < 0 || !optional.has(f)) continue;
    const x = i % W;
    const y = (i / W) | 0;
    for (const [dx, dy] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) {
      const X = x + dx;
      const Y = y + dy;
      if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      const o = face[Y * W + X];
      if (o >= 0 && o !== f && !frameOnlyNew.has(o)) near[f].set(o, (near[f].get(o) || 0) + 1);
    }
  }
  const nearFace = base ? base.nearFace : near.map((m) => [...m.entries()].sort((a, b) => b[1] - a[1]).find((e) => !optional.has(e[0]))?.[0] ?? [...m.keys()][0] ?? -1);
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
    faceCount,
    noDecor: noDecorNew,
    frameOnly: frameOnlyNew,
    optional,
    nearFace,
    text: {
      x0: Math.round((ta.x0 - x0) * TEX_S),
      x1: Math.round((ta.x1 - x0) * TEX_S),
      ty0: Math.round((yTop - ta.y1) * TEX_S),
      ty1: Math.round((yTop - ta.y0) * TEX_S),
    },
    baseTy: Math.round(yTop * TEX_S),
    burner: { tx: Math.round(W / 2), ty: Math.round((yTop - geo.burnerY) * TEX_S) },
  };
  cache.set(ck, g);
  return g;
}

// 뼈대로 둘러싸이지 않아 뼈대 색으로 채우는 칸 (면 번호). 위 뚜껑 테두리 (2026-12-23 손그림 기준)
const CAP_FRAME = { wish: [0], square: [0], round: [0] };

/** 지금 면마다 예전 판의 면 번호: 같은 자리 텍셀이 가장 많이 겹치는 것. variant: true(pv 2) · 'v3'(pv 3) */
const splitCache = new Map();
export function splitFaceMap(id, variant = true) {
  const key = `${id}|${variant}`;
  if (splitCache.has(key)) return splitCache.get(key);
  const a = geometry(id);
  const b = geometry(id, TEX_S, variant);
  const votes = Array.from({ length: a.faceCount }, () => new Map());
  for (let i = 0; i < a.W * a.H; i++) {
    const f = a.face[i];
    const o = b.face[i];
    if (f >= 0 && o >= 0) votes[f].set(o, (votes[f].get(o) || 0) + 1);
  }
  const map = votes.map((m) => [...m.entries()].sort((x, y) => y[1] - x[1])[0]?.[0] ?? -1);
  splitCache.set(key, map);
  return map;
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
