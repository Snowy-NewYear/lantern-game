// 풍등 3D 픽셀 렌더러.
// 표면 점을 촘촘히 찍어(z-버퍼) 저해상도 픽셀 그림을 만든다. 레이어: 골조 / 한지 / 문양·글자(텍스처) / 조명.
// 화면 픽셀마다 텍스처 좌표·면 번호를 남겨서 터치(면 고르기·문양 잡기)에 쓴다.

import { geometry, PROF_N, SECT_N } from './shapes.js';

const BAMBOO = { base: [214, 160, 88], hi: [242, 199, 128], lo: [164, 112, 54], node: [128, 82, 40], lash: [104, 66, 36], lash2: [150, 104, 60] };

/** 골조 선(3D 점 목록) — 모양마다 한 번 계산 */
const ribCache = new Map();
function ribLines(g) {
  if (ribCache.has(g.id)) return ribCache.get(g.id);
  const lines = [];
  const out = 1.02;
  const at = (uIdx, pi) => [g.SX[uIdx] * g.PR[pi] * out, g.PY[pi], g.SZ[uIdx] * g.PR[pi] * out];
  const topPi = Math.round(g.ribTopV * (PROF_N - 1));
  // 세로 골조
  for (const u of g.ribUs) {
    const ui = Math.round(u * SECT_N) % SECT_N;
    const pts = [];
    for (let pi = 0; pi <= topPi; pi += 2) pts.push(at(ui, pi));
    lines.push({ pts, kind: 'rib', ui });
  }
  // 가로 고리
  for (const v of g.ringVs) {
    const pi = Math.min(PROF_N - 1, Math.round(v * (PROF_N - 1)));
    const pts = [];
    for (let i = 0; i <= SECT_N; i += 4) pts.push(at(i % SECT_N, pi));
    lines.push({ pts, kind: 'ring', v });
  }
  // 바닥 심지 걸이 (십자 철사) + 연료
  const r0 = g.shape.burnerR;
  const y0 = g.PY[0] + 0.02;
  lines.push({ pts: [[-r0, y0, 0], [r0, y0, 0]], kind: 'wire' });
  lines.push({ pts: [[0, y0, -r0], [0, y0, r0]], kind: 'wire' });
  ribCache.set(g.id, lines);
  return lines;
}

export class LanternRenderer {
  constructor() {
    this.W = 0;
    this.H = 0;
  }

  resize(W, H) {
    if (W === this.W && H === this.H) return;
    this.W = W;
    this.H = H;
    const N = W * H;
    this.z = new Float32Array(N);
    this.tex = new Int32Array(N); // ty*texW+tx, -1 = 비어 있음
    this.face = new Int16Array(N);
    this.facing = new Float32Array(N);
    this.shade = new Float32Array(N);
    this.vv = new Float32Array(N);
    this.rz = new Float32Array(N);
    this.rc = new Uint8ClampedArray(N * 3);
    this.rf = new Float32Array(N); // 골조 앞뒤 (1 앞)
    this.img = new ImageData(W, H);
  }

  /**
   * opts: { shape, skin, angle, elev, S(px/단위), cx, cy(바닥 기준 y), mode:'frame'|'paper',
   *         light(0~1), time, reveal:{face:progress}, selRect, flameOn, outline:true }
   */
  render(o) {
    const g = geometry(o.shape);
    const { W, H } = this;
    const N = W * H;
    const z = this.z;
    z.fill(-1e9);
    this.tex.fill(-1);
    this.face.fill(-1);
    this.rz.fill(-1e9);
    const S = o.S;
    const ce = Math.cos(o.elev);
    const se = Math.sin(o.elev);
    const ca = Math.cos(o.angle);
    const sa = Math.sin(o.angle);
    const cx = o.cx;
    const cy = o.cy;
    const skin = o.skin;
    const paperMode = o.mode !== 'frame' && skin;
    const TW = skin ? skin.W : 1;
    const TH = skin ? skin.H : 1;

    // 빛 방향 (화면 기준: 왼쪽 위 앞)
    const lx = -0.48;
    const ly = 0.58;
    const lz = 0.66;

    if (paperMode) {
      const Nu = Math.max(64, Math.min(SECT_N, Math.ceil(g.perim * S * 1.8)));
      const Nv = Math.max(32, Math.min(PROF_N, Math.ceil(g.meridian * S * 1.8)));
      const ui = new Int32Array(Nu);
      const rx = new Float32Array(Nu);
      const rzA = new Float32Array(Nu);
      const nx = new Float32Array(Nu);
      const nz = new Float32Array(Nu);
      const txA = new Int32Array(Nu);
      for (let i = 0; i < Nu; i++) {
        const k = Math.floor((i / Nu) * SECT_N);
        ui[i] = k;
        const X = g.SX[k];
        const Z = g.SZ[k];
        rx[i] = X * ca + Z * sa;
        rzA[i] = -X * sa + Z * ca;
        nx[i] = g.NX[k] * ca + g.NZ[k] * sa;
        nz[i] = -g.NX[k] * sa + g.NZ[k] * ca;
        txA[i] = Math.min(TW - 1, Math.floor((k / SECT_N) * TW));
      }
      const reveal = o.reveal || null;
      const rgba = skin.rgba;
      const bandsTv = g.bands;
      for (let j = 0; j < Nv; j++) {
        const pi = Math.round((j * (PROF_N - 1)) / (Nv - 1));
        const r = g.PR[pi];
        const y = g.PY[pi];
        const nr = g.PNR[pi];
        const ny = g.PNY[pi];
        const v = pi / (PROF_N - 1);
        const tv = 1 - v;
        const ty = Math.min(TH - 1, Math.floor(tv * TH));
        const rowBase = ty * TW;
        const band = g.bandOf(v);
        const bt = bandsTv[band];
        const tvLocal = (tv - bt.tvTop) / (bt.tvBot - bt.tvTop || 1);
        const sy0 = y * ce;
        const dy0 = -y * se;
        for (let i = 0; i < Nu; i++) {
          const ti = rowBase + txA[i];
          if (!rgba[ti * 4 + 3]) continue; // 한지 없는 곳은 비어 보인다
          const fc = band * g.n + Math.min(g.n - 1, Math.floor((ui[i] / SECT_N) * g.n));
          if (reveal && reveal[fc] !== undefined && tvLocal > reveal[fc]) continue;
          const X = rx[i] * r;
          const Z = rzA[i] * r;
          const px = (cx + X * S) | 0;
          const py = (cy - (sy0 + Z * se) * S) | 0;
          if (px < 0 || py < 0 || px >= W || py >= H) continue;
          const d = Z * ce + dy0;
          const p = py * W + px;
          if (d <= z[p]) continue;
          z[p] = d;
          this.tex[p] = ti;
          this.face[p] = fc;
          // 법선 (화면 기준)
          const NX = nx[i] * nr;
          const NZ = nz[i] * nr;
          const NYs = ny * ce + NZ * se;
          const NDs = NZ * ce - ny * se;
          this.facing[p] = NDs;
          const diff = NX * lx + NYs * ly + NDs * lz;
          this.shade[p] = NDs >= 0 ? diff : -diff;
          this.vv[p] = reveal && reveal[fc] !== undefined && tvLocal > reveal[fc] - 0.08 ? -v - 1 : v; // 붙는 중인 가장자리 표시
        }
      }
    }

    // ── 골조
    const showRibs = o.ribs !== false;
    const rz = this.rz;
    const rc = this.rc;
    const rf = this.rf;
    if (showRibs) {
      const thick = S >= 70 ? 3 : S >= 26 ? 2 : 1;
      const step = 0.45 / S;
      const lines = ribLines(g);
      const ringJ = g.ribUs.map((u) => Math.round(u * SECT_N) % SECT_N);
      for (const L of lines) {
        let along = 0;
        for (let s = 0; s < L.pts.length - 1; s++) {
          const a = L.pts[s];
          const b = L.pts[s + 1];
          const segLen = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
          const n = Math.max(1, Math.ceil(segLen / step));
          for (let k = 0; k < n; k++) {
            const t = k / n;
            const X0 = a[0] + (b[0] - a[0]) * t;
            const Y0 = a[1] + (b[1] - a[1]) * t;
            const Z0 = a[2] + (b[2] - a[2]) * t;
            const X = X0 * ca + Z0 * sa;
            const Z = -X0 * sa + Z0 * ca;
            const sxp = cx + X * S - (thick > 1 ? 0.5 : 0);
            const syp = cy - (Y0 * ce + Z * se) * S - (thick > 1 ? 0.5 : 0);
            const d = Z * ce - Y0 * se;
            // 앞/뒤: 축에서 바깥으로 향한 방향이 카메라를 보는지
            const rl = Math.hypot(X, Z) || 1;
            const front = L.kind === 'wire' ? 0.3 : (Z / rl) * ce;
            // 색: 대나무 마디 / 묶은 끈
            let col = BAMBOO.base;
            const al = along + segLen * t;
            let joint = false;
            if (L.kind === 'rib') {
              for (const v of g.ringVs) {
                const pi = Math.round(v * (PROF_N - 1));
                if (Math.abs(Y0 - g.PY[pi]) < 0.055) joint = true;
              }
            } else if (L.kind === 'ring') {
              const ang = Math.atan2(Z0, X0);
              for (const j of ringJ) {
                const ja = Math.atan2(g.SZ[j], g.SX[j]);
                let dd = Math.abs(ang - ja);
                if (dd > Math.PI) dd = Math.PI * 2 - dd;
                if (dd * Math.hypot(X0, Z0) < 0.055) joint = true;
              }
            }
            const node = L.kind !== 'wire' && (al % 0.52) < 0.035;
            if (joint) col = Math.floor(al * 40) % 2 ? BAMBOO.lash : BAMBOO.lash2;
            else if (L.kind === 'wire') col = [120, 110, 104];
            else if (node) col = BAMBOO.node;
            for (let oy2 = 0; oy2 < thick; oy2++)
              for (let ox2 = 0; ox2 < thick; ox2++) {
                const px = (sxp + ox2) | 0;
                const py = (syp + oy2) | 0;
                if (px < 0 || py < 0 || px >= W || py >= H) continue;
                const p = py * W + px;
                if (d <= rz[p]) continue;
                rz[p] = d;
                let c = col;
                if (!joint && !node && L.kind !== 'wire') c = ox2 === 0 && oy2 === 0 ? BAMBOO.hi : ox2 === thick - 1 && oy2 === thick - 1 ? BAMBOO.lo : BAMBOO.base;
                rc[p * 3] = c[0];
                rc[p * 3 + 1] = c[1];
                rc[p * 3 + 2] = c[2];
                rf[p] = front;
              }
          }
          along += segLen;
        }
      }
    }

    // ── 합치기
    const out = this.img.data;
    out.fill(0);
    const light = o.light || 0;
    const time = o.time || 0;
    const flick = 1 + 0.035 * Math.sin(time * 11.3) + 0.025 * Math.sin(time * 23.7 + 1.3);
    const ink = skin ? skin.ink : null;
    const rgba = skin ? skin.rgba : null;
    // 조명 퍼짐 중심
    const midY = cy - g.height * 0.45 * S * ce;
    const radius = g.height * 0.62 * S;
    const anyPaper = paperMode;
    for (let p = 0; p < N; p++) {
      const ti = this.tex[p];
      const hasSurf = ti >= 0;
      const hasRib = rz[p] > -1e8;
      if (!hasSurf && !hasRib) continue;
      let r = 0;
      let gg = 0;
      let b = 0;
      const o4 = p * 4;
      if (hasSurf) {
        const pr = rgba[ti * 4];
        const pg = rgba[ti * 4 + 1];
        const pb = rgba[ti * 4 + 2];
        const fac = this.facing[p];
        const outside = fac >= 0;
        let v = this.vv[p];
        let edge = false;
        if (v < 0) {
          edge = true;
          v = -v - 1;
        }
        // 낮은 단계로 끊은 음영 (픽셀아트 느낌)
        let sh = 0.64 + 0.4 * Math.max(0, this.shade[p]);
        sh = Math.round(sh * 7) / 7;
        if (!outside) sh *= 0.62; // 안쪽 면
        let ur = pr * sh;
        let ug = pg * sh;
        let ub = pb * sh;
        if (edge) {
          ur = Math.min(255, ur * 1.18 + 10);
          ug = Math.min(255, ug * 1.18 + 10);
          ub = Math.min(255, ub * 1.18 + 10);
        }
        r = ur;
        gg = ug;
        b = ub;
        if (light > 0) {
          const px = p % W;
          const py = (p / W) | 0;
          const dist = Math.hypot((px - cx) / radius, (py - midY) / radius);
          const Le = Math.max(0, Math.min(1, (light * 1.7 - dist) / 0.55));
          if (Le > 0) {
            const k = ink ? ink[ti] : 0;
            // 아래쪽이 더 밝고, 가운데가 더 밝다
            const G = (0.82 + 0.5 * (1 - v)) * flick * (outside ? 0.78 + 0.22 * Math.min(1, fac * 1.4) : 1.25);
            const tt = Math.max(0, Math.min(1, (G - 0.78) / 0.5));
            const B = (0.74 + 0.3 * G) * (k === 2 ? 0.88 : 1);
            const Lr = 255;
            const Lg = 184 + 76 * tt;
            const Lb = 92 + 110 * tt;
            let lr;
            let lg;
            let lb;
            if (k === 1) {
              // 먹·인주: 빛을 덜 통과 → 또렷한 실루엣
              lr = pr * 0.62 * B + 12;
              lg = pg * 0.5 * B + 4;
              lb = pb * 0.42 * B;
            } else {
              lr = Math.min(255, ((pr * Lr) / 255) * B + 26 * tt);
              lg = Math.min(255, ((pg * Lg) / 255) * B + 14 * tt);
              lb = Math.min(255, ((pb * Lb) / 255) * B);
            }
            if (!outside) {
              lr = Math.min(255, 255 * 0.98);
              lg = Math.min(255, 214 * flick);
              lb = Math.min(255, 132 * flick);
            }
            r += (lr - r) * Le;
            gg += (lg - gg) * Le;
            b += (lb - b) * Le;
          }
        }
      }
      if (hasRib) {
        const ribFront = !hasSurf || rz[p] >= z[p] - 0.08;
        if (ribFront) {
          const fr = rf[p];
          let k = 1;
          if (!anyPaper || !hasSurf) k = fr < -0.05 ? 0.58 : 1; // 뼈대만 있을 때 뒤쪽은 어둡게
          let cr = rc[p * 3] * k;
          let cg = rc[p * 3 + 1] * k;
          let cb = rc[p * 3 + 2] * k;
          if (hasSurf && light > 0) {
            // 불 켠 풍등의 앞 골조: 어두운 갈색 실루엣
            const m = Math.min(1, light * 1.4);
            cr += (142 - cr) * m;
            cg += (86 - cg) * m;
            cb += (40 - cb) * m;
          }
          if (hasSurf) {
            // 한지 위 골조는 이음매처럼 은은하게, 문양·글자 위에서는 문양이 먼저 보인다
            const inked = ink && ink[this.tex[p]] === 1;
            const m = inked ? 0.12 : light > 0 ? 0.5 : 0.62;
            r += (cr - r) * m;
            gg += (cg - gg) * m;
            b += (cb - b) * m;
          } else {
            r = cr;
            gg = cg;
            b = cb;
          }
        } else {
          // 한지 뒤 골조가 은은하게 비친다
          const m = light > 0 ? 0.88 - 0.12 * Math.min(1, light * 1.3) : 0.88;
          r *= m;
          gg *= m * 0.97;
          b *= m * 0.94;
        }
      }
      out[o4] = r;
      out[o4 + 1] = gg;
      out[o4 + 2] = b;
      out[o4 + 3] = 255;
    }

    // ── 연료(심지)와 불꽃
    {
      const y0 = g.PY[0] + 0.03;
      const sy = Math.round(cy - y0 * ce * S);
      const sx = Math.round(cx);
      const lit = light > 0.2;
      const fl = (Math.sin(time * 17) > 0.2 ? 1 : 0) + (Math.sin(time * 7.1) > 0.6 ? 1 : 0);
      const cells = lit
        ? [[0, 0, [255, 244, 200]], [-1, 0, [255, 200, 90]], [1, 0, [255, 200, 90]], [0, -1, [255, 220, 120]], [0, -2 - fl, [255, 160, 60]], [0, 1, [180, 110, 60]], [-1, 1, [150, 90, 50]], [1, 1, [150, 90, 50]]]
        : [[0, 0, [236, 228, 210]], [-1, 0, [214, 204, 186]], [1, 0, [214, 204, 186]], [0, 1, [160, 150, 140]]];
      for (const [dx, dy, c] of cells) {
        const px = sx + dx;
        const py = sy + dy;
        if (px < 0 || py < 0 || px >= W || py >= H) continue;
        const p = py * W + px;
        // 바닥 아래쪽(가까운 쪽)의 한지에 가려지면 그리지 않는다
        if (z[p] > 0.15 && this.facing[p] >= 0) continue;
        out[p * 4] = c[0];
        out[p * 4 + 1] = c[1];
        out[p * 4 + 2] = c[2];
        out[p * 4 + 3] = 255;
      }
    }

    // ── 선택한 문양 테두리 (깜빡이는 점선)
    if (o.selHit && skin) {
      const hitArr = skin.motifHit;
      const want = o.selHit;
      const on = (p) => this.tex[p] >= 0 && hitArr[this.tex[p]] === want;
      const blink = Math.floor(time * 4) % 2;
      for (let p = 0; p < N; p++) {
        if (on(p)) continue;
        const x = p % W;
        const y = (p / W) | 0;
        if ((x > 0 && on(p - 1)) || (x < W - 1 && on(p + 1)) || (y > 0 && on(p - W)) || (y < H - 1 && on(p + W))) {
          const dash = (x + y + blink) % 2 === 0;
          out[p * 4] = dash ? 255 : 60;
          out[p * 4 + 1] = dash ? 246 : 40;
          out[p * 4 + 2] = dash ? 205 : 30;
          out[p * 4 + 3] = 255;
        }
      }
    }

    // ── 바깥 테두리선 (마을 그림처럼 살짝 어두운 외곽)
    if (o.outline !== false) {
      const oc = light > 0.3 ? [120, 54, 22, 150] : [52, 36, 34, 120];
      const filled = (p) => out[p * 4 + 3] === 255;
      const mark = [];
      for (let p = 0; p < N; p++) {
        if (filled(p)) continue;
        const x = p % W;
        const y = (p / W) | 0;
        if ((x > 0 && filled(p - 1)) || (x < W - 1 && filled(p + 1)) || (y > 0 && filled(p - W)) || (y < H - 1 && filled(p + W))) mark.push(p);
      }
      for (const p of mark) {
        out[p * 4] = oc[0];
        out[p * 4 + 1] = oc[1];
        out[p * 4 + 2] = oc[2];
        out[p * 4 + 3] = oc[3];
      }
    }
    return this.img;
  }

  /** 화면 픽셀 → { face, tx, ty } */
  pick(px, py) {
    if (px < 0 || py < 0 || px >= this.W || py >= this.H) return null;
    const p = (py | 0) * this.W + (px | 0);
    if (this.tex[p] >= 0) return { face: this.face[p], ti: this.tex[p], facing: this.facing[p] };
    return null;
  }

  /** 맨 앞 표면이 없을 때 (한지 없는 면) 고르기용: 화면 픽셀에 가장 가까운 앞쪽 면 찾기 */
}

/** 한지가 없는 면을 터치했을 때도 고를 수 있게, 모든 면을 칠한 가짜 텍스처로 면 번호만 찍는다 */
export class FacePicker {
  constructor() {
    this.r = new LanternRenderer();
    this.fakes = {};
  }
  /** 모든 면을 칠한 가짜 텍스처로 한 번 그려 둔다 (끌며 붙일 때는 한 번만) */
  prepare(o) {
    const g = geometry(o.shape);
    const key = o.shape;
    this.fakes[key] ??= { W: g.texW, H: g.texH, rgba: new Uint8ClampedArray(g.texW * g.texH * 4).fill(255), ink: null };
    this.r.resize(o.W, o.H);
    this.r.render({ ...o, skin: this.fakes[key], mode: 'paper', light: 0, ribs: false, outline: false, reveal: null, selHit: 0 });
  }
  pick(px, py) {
    const hit = this.r.pick(Math.floor(px), Math.floor(py));
    return hit ? hit.face : -1;
  }
  faceAt(o, px, py) {
    this.prepare(o);
    return this.pick(px, py);
  }
}

/** 지금 각도에서 정면(카메라 쪽)에 오는 둘레 위치 u */
export function frontU(shape, angle) {
  const g = geometry(shape);
  const ca = Math.cos(angle);
  const sa = Math.sin(angle);
  let best = 0;
  let bv = -1e9;
  for (let i = 0; i < SECT_N; i += 2) {
    const z = -g.SX[i] * sa + g.SZ[i] * ca;
    if (z > bv) (bv = z), (best = i);
  }
  return best / SECT_N;
}

/** 면 k의 가운데가 정면에 오는 각도 */
export function angleForU(shape, u) {
  const g = geometry(shape);
  const i = Math.round((((u % 1) + 1) % 1) * SECT_N) % SECT_N;
  // z' = -X sa + Z ca 가 최대 → (X,Z)·(-sa,ca) 최대 → 각도 = atan2(-X, Z)
  return Math.atan2(-g.SX[i], g.SZ[i]);
}
