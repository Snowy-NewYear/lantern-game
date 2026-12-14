// 풍등 6가지 모양 — 단면(위에서 본 모양) × 옆선(아래→꼭대기)으로 만든 3D 표면과 대나무 골조.
// 텍스처 좌표: u = 둘레 위치(0~1, 길이 기준), tv = 위에서부터 0~1 (옆선 길이 기준)
// 면(face) = 띠(band) × 칸(sector). 한지는 면마다 붙는다.

const TAU = Math.PI * 2;
const SECT_N = 1024; // 단면 표 해상도
const PROF_N = 512; // 옆선 표 해상도

/** 정N각형 단면 (꼭짓점이 u=k/N) */
function polygonSection(n, rot = 0) {
  const pts = [];
  for (let k = 0; k < n; k++) {
    const a = rot + (k / n) * TAU;
    pts.push([Math.cos(a), Math.sin(a)]);
  }
  return (u) => {
    const f = u * n;
    const k = Math.floor(f) % n;
    const t = f - Math.floor(f);
    const a = pts[k];
    const b = pts[(k + 1) % n];
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  };
}

/** 극좌표 반지름 함수 R(φ)로 정의한 단면 → 길이 기준으로 다시 고른다 */
function radialSection(R, phase = 0) {
  const M = 4096;
  const raw = [];
  for (let i = 0; i <= M; i++) {
    const a = phase + (i / M) * TAU;
    const r = R(a - phase);
    raw.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  const cum = [0];
  for (let i = 1; i <= M; i++) cum.push(cum[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
  const L = cum[M];
  return (u) => {
    const target = (((u % 1) + 1) % 1) * L;
    let lo = 0;
    let hi = M;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] <= target) lo = mid;
      else hi = mid;
    }
    const t = (target - cum[lo]) / (cum[hi] - cum[lo] || 1);
    return [raw[lo][0] + (raw[hi][0] - raw[lo][0]) * t, raw[lo][1] + (raw[hi][1] - raw[lo][1]) * t];
  };
}

/** 부드러운 곡선(캣멀롬)으로 옆선 점들을 잇는다. sharp 표시된 점은 꺾인다 */
function smoothProfile(points, steps = 24) {
  const out = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const straight = p1[2] === 'line';
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      if (straight || p1[2] === 'sharp' || p2[2] === 'sharp') {
        // 꺾이는 점 주변은 직선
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
    id: 'square',
    name: '사각등',
    desc: '직사각형 전통 등',
    section: { kind: 'poly', n: 4, rot: Math.PI / 4 },
    scaleXZ: 0.82,
    profile: [[1, 0, 'sharp'], [1, 2.25, 'sharp'], [0, 2.25, 'sharp']],
    rings: [0, 2.25],
    burnerR: 0.55,
  },
  {
    id: 'round',
    name: '둥근등',
    desc: '둥근 구형 등',
    section: { kind: 'round', n: 8 },
    scaleXZ: 1,
    profileFn: () => {
      const pts = [];
      const a0 = (-62 * Math.PI) / 180;
      for (let i = 0; i <= 40; i++) {
        const a = a0 + ((Math.PI / 2 - 0.42 - a0) * i) / 40;
        pts.push([Math.cos(a), 1.08 + Math.sin(a)]);
      }
      const top = pts[pts.length - 1];
      pts.push([top[0], top[1] + 0.08]);
      pts.push([0, top[1] + 0.08]);
      return pts;
    },
    ringYs: 'auto',
    ringAngles: [-62, -30, 0, 30],
    burnerR: 0.4,
  },
  {
    id: 'wish',
    name: '소원등',
    desc: '위가 넓은 풍등',
    section: { kind: 'poly', n: 8, rot: Math.PI / 8 },
    scaleXZ: 1,
    profile: [[0.6, 0, 'sharp'], [0.78, 0.6], [0.95, 1.25], [1, 1.62], [0.9, 2.02], [0.62, 2.22, 'sharp'], [0, 2.26, 'sharp']],
    rings: [0, 1.62, 2.22],
    burnerR: 0.5,
  },
  {
    id: 'roof',
    name: '기와등',
    desc: '한옥 지붕 육각등',
    section: { kind: 'poly', n: 6, rot: 0 },
    scaleXZ: 0.95,
    profile: [[1, 0, 'sharp'], [1, 1.32, 'sharp'], [1.24, 1.34, 'sharp'], [0.82, 1.74], [0.34, 2.06, 'sharp'], [0.34, 2.16, 'sharp'], [0, 2.16, 'sharp']],
    rings: [0, 1.32, 1.34, 2.06],
    burnerR: 0.55,
  },
  {
    id: 'diamond',
    name: '마름모등',
    desc: '다이아몬드 등',
    section: { kind: 'poly', n: 4, rot: Math.PI / 4 },
    scaleXZ: 1,
    profile: [[0.2, 0, 'sharp'], [1, 1.08, 'sharp'], [0.05, 2.36, 'sharp'], [0, 2.36, 'sharp']],
    rings: [0, 1.08],
    burnerR: 0.14,
  },
  {
    id: 'flower',
    name: '꽃잎등',
    desc: '꽃잎 곡선 등',
    section: { kind: 'flower', n: 5 },
    scaleXZ: 1.04,
    profile: [[0.9, 0, 'sharp'], [0.98, 0.55], [1, 1.0], [0.94, 1.5, 'sharp'], [0, 1.5, 'sharp']],
    rings: [0, 1.5],
    burnerR: 0.5,
  },
];

export const SHAPE_BY_ID = Object.fromEntries(SHAPES.map((s) => [s.id, s]));
export const DEFAULT_SHAPE = 'wish';

const cache = new Map();

/** 모양별 계산 결과 (단면 표·옆선 표·띠·골조) */
export function geometry(id) {
  if (cache.has(id)) return cache.get(id);
  const sh = SHAPE_BY_ID[id] ?? SHAPE_BY_ID[DEFAULT_SHAPE];
  const n = sh.section.n;
  const sx = sh.scaleXZ ?? 1;

  // ── 단면
  let sec;
  let ribUs;
  if (sh.section.kind === 'poly') {
    sec = polygonSection(n, sh.section.rot);
    ribUs = Array.from({ length: n }, (_, k) => k / n);
  } else if (sh.section.kind === 'round') {
    sec = (u) => [Math.cos(u * TAU), Math.sin(u * TAU)];
    ribUs = Array.from({ length: n }, (_, k) => k / n);
  } else {
    // 꽃잎: 5장의 둥근 꽃잎, 오목한 곳(=골조)이 u=k/5
    const R = (a) => 0.7 + 0.3 * Math.pow(Math.abs(Math.sin((a * n) / 2)), 0.65);
    sec = radialSection(R, 0);
    ribUs = Array.from({ length: n }, (_, k) => k / n);
  }
  const SX = new Float32Array(SECT_N);
  const SZ = new Float32Array(SECT_N);
  const NX = new Float32Array(SECT_N);
  const NZ = new Float32Array(SECT_N);
  for (let i = 0; i < SECT_N; i++) {
    const p = sec(i / SECT_N);
    SX[i] = p[0] * sx;
    SZ[i] = -p[1] * sx; // 시계 방향: 앞에서 볼 때 u가 왼쪽→오른쪽으로 늘어난다
  }
  let perim = 0;
  for (let i = 0; i < SECT_N; i++) {
    const j = (i + 1) % SECT_N;
    const k = (i - 1 + SECT_N) % SECT_N;
    const tx = SX[j] - SX[k];
    const tz = SZ[j] - SZ[k];
    const l = Math.hypot(tx, tz) || 1;
    // 바깥쪽 법선 (반시계 진행 기준)
    NX[i] = tz / l;
    NZ[i] = -tx / l;
    perim += Math.hypot(SX[j] - SX[i], SZ[j] - SZ[i]);
  }
  // 법선 방향 확인 (바깥을 보게)
  let dot = 0;
  for (let i = 0; i < SECT_N; i += 64) dot += NX[i] * SX[i] + NZ[i] * SZ[i];
  if (dot < 0) for (let i = 0; i < SECT_N; i++) (NX[i] = -NX[i]), (NZ[i] = -NZ[i]);

  // ── 옆선
  const rawPts = sh.profileFn ? sh.profileFn() : smoothProfile(sh.profile);
  const cum = [0];
  for (let i = 1; i < rawPts.length; i++) cum.push(cum[i - 1] + Math.hypot(rawPts[i][0] - rawPts[i - 1][0], rawPts[i][1] - rawPts[i - 1][1]));
  const L = cum[cum.length - 1];
  const PR = new Float32Array(PROF_N);
  const PY = new Float32Array(PROF_N);
  const PNR = new Float32Array(PROF_N);
  const PNY = new Float32Array(PROF_N);
  let seg = 0;
  for (let i = 0; i < PROF_N; i++) {
    const s = (i / (PROF_N - 1)) * L;
    while (seg < cum.length - 2 && cum[seg + 1] < s) seg++;
    const t = (s - cum[seg]) / (cum[seg + 1] - cum[seg] || 1);
    const a = rawPts[seg];
    const b = rawPts[seg + 1];
    PR[i] = a[0] + (b[0] - a[0]) * t;
    PY[i] = a[1] + (b[1] - a[1]) * t;
    const dr = b[0] - a[0];
    const dy = b[1] - a[1];
    const l = Math.hypot(dr, dy) || 1;
    PNR[i] = dy / l;
    PNY[i] = -dr / l;
  }
  const height = Math.max(...PY);
  const maxR = Math.max(...PR) * sx;
  const meridian = L;

  // ── 띠: 옆선 길이(v, 아래 0 → 꼭대기 1) 기준 경계
  const vAtY = (y) => {
    for (let i = 1; i < PROF_N; i++) if (PY[i] >= y - 1e-6) return i / (PROF_N - 1);
    return 1;
  };
  // ── 고리(가로 골조)의 옆선 위치
  let ringVs = [];
  if (sh.ringAngles) {
    for (const deg of sh.ringAngles) {
      const y = 1.08 + Math.sin((deg * Math.PI) / 180);
      ringVs.push(vAtY(y));
    }
    ringVs.push(vAtY(PY[PROF_N - 1] - 0.08));
  } else {
    ringVs = sh.rings.map((y) => (y <= 0 ? 0 : vAtY(y)));
  }

  // ── 띠: 뼈대(가로 고리)로 나뉜 구역. 너무 얇은 구역은 이웃과 합친다
  const cuts = [...ringVs].filter((v) => v > 0.03 && v < 0.97).sort((x, y) => x - y);
  const bandTo = [];
  let prev = 0;
  for (const v of cuts) {
    if (v - prev < 0.06) continue;
    bandTo.push(v);
    prev = v;
  }
  if (bandTo.length && 1 - bandTo[bandTo.length - 1] < 0.06) bandTo.pop();
  bandTo.push(1);
  const bandOf = (v) => {
    for (let b = 0; b < bandTo.length; b++) if (v <= bandTo[b] + 1e-6) return b;
    return bandTo.length - 1;
  };
  // 텍스처 기준(위→아래) 띠 경계 tv
  const bandsTv = bandTo.map((to, b) => {
    const from = b === 0 ? 0 : bandTo[b - 1];
    return { name: `${b + 1}단`, tvTop: 1 - to, tvBot: 1 - from };
  });
  const faceCount = n * bandTo.length;

  // 꼭대기 뚜껑(반지름이 0으로 모이는 곳)은 세로 골조를 그리지 않는다
  let ribTopV = 1;
  for (let i = PROF_N - 1; i > 0; i--) {
    if (PR[i] > 0.12) {
      ribTopV = i / (PROF_N - 1);
      break;
    }
  }

  const g = {
    id: sh.id,
    shape: sh,
    n,
    SX, SZ, NX, NZ,
    PR, PY, PNR, PNY,
    perim,
    meridian,
    height,
    maxR,
    bandTo,
    bandOf,
    bands: bandsTv,
    faceCount,
    ribUs,
    ringVs,
    ribTopV,
    // 텍스처 크기 (px). 둘레·옆선 길이에 비례
    texW: Math.round(perim * TEX_S),
    texH: Math.round(meridian * TEX_S),
  };
  cache.set(id, g);
  return g;
}

/** 텍스처 1단위 = 픽셀 수 */
export const TEX_S = 92;
export { SECT_N, PROF_N };

/** 면 번호 */
export const faceId = (g, u, v) => g.bandOf(v) * g.n + Math.min(g.n - 1, Math.floor((((u % 1) + 1) % 1) * g.n));

/** 면 이름 (안내용) */
export function faceLabel(g, f) {
  const b = Math.floor(f / g.n);
  return g.bands.length > 1 ? g.bands[b].name : '옆면';
}
