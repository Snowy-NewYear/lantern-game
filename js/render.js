// 풍등 2D 픽셀 렌더러 — 앞면 텍스처(한지·문양·글자)에 모양 음영·대나무 골조·불빛을 입힌다.
// 결과는 텍스처와 같은 크기의 ImageData (텍셀 1칸 = 그림 1픽셀).

import { geometry, TEX_S } from './shapes.js';
import { drawTrim, GOLD, tasselFrom, trimPad } from './trim.js';

// 금빛 대나무 골조 (참고 그림처럼 황동·금테 느낌)
const BAMBOO = { base: GOLD.base, hi: GOLD.hi, lo: GOLD.mid, lash: [170, 92, 70], lash2: [206, 120, 92] };
// 4×4 순서 디더 (16비트 게임처럼 단계 사이를 점으로 섞는다)
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const dq = (v, tx, ty, steps) => Math.floor(v * steps + BAYER[(ty & 3) * 4 + (tx & 3)]) / steps;

export class LanternRenderer {
  constructor() {
    this.id = null;
  }

  /**
   * o: { shape, skin, mode:'frame'|'paper', light(0~1), time, reveal:{face:progress}, outline:true }
   */
  render(o) {
    const res = o.res || TEX_S;
    const g = geometry(o.shape, res);
    const { W, H } = g;
    const pad = o.trim === false ? { x: 0, t: 0, b: 0 } : trimPad(res, !!o.tag);
    const W2 = W + pad.x * 2;
    const H2 = H + pad.t + pad.b;
    if (!this.img || this.img.width !== W2 || this.img.height !== H2) this.img = new ImageData(W2, H2);
    this.img.pad = pad;
    const out = this.img.data;
    out.fill(0);
    const OFF = (ty, tx) => ((ty + pad.t) * W2 + tx + pad.x) * 4;
    const skin = o.mode === 'frame' ? null : o.skin;
    const rgba = skin ? skin.rgba : null;
    const ink = skin ? skin.ink : null;
    const light = o.light || 0;
    const time = o.time || 0;
    const flick = 1 + 0.035 * Math.sin(time * 11.3) + 0.025 * Math.sin(time * 23.7 + 1.3);
    const reveal = o.reveal && Object.keys(o.reveal).length ? o.reveal : null;
    const topTy = Math.min(...g.faceBox.map((b) => b.ty0));
    const spanY = Math.max(1, g.baseTy - topTy);
    const cx = W / 2;
    const midY = topTy + spanY * 0.55;
    const radius = spanY * 0.62;
    const face = g.face;
    const rib = g.rib;
    const shadeA = g.shade;
    // 술 색: 한지 평균색에서
    let tas = o.tassel || null;
    if (!tas && skin) {
      if (this.tasKey !== skin.paperKey) {
        let n = 0;
        const acc = [0, 0, 0];
        const P = skin.paperL;
        for (let i = 0; i < W * H; i += 2)
          if (P[i * 4 + 3]) {
            acc[0] += P[i * 4];
            acc[1] += P[i * 4 + 1];
            acc[2] += P[i * 4 + 2];
            n++;
          }
        this.tasKey = skin.paperKey;
        this.tasC = tasselFrom(n ? acc.map((v) => v / n) : null);
      }
      tas = this.tasC;
    }
    if (pad.x || pad.t || pad.b) drawTrim(out, W2, H2, g, { res, light, tassel: tas, ox: pad.x, oy: pad.t, under: true });

    for (let ty = 0; ty < H; ty++) {
      for (let tx = 0; tx < W; tx++) {
        const i = ty * W + tx;
        const f = face[i];
        if (f < 0) continue;
        const o4 = i * 4;
        const q4 = OFF(ty, tx);
        const sh = shadeA[i];
        let has = rgba && rgba[o4 + 3] > 0 && !g.frameOnly.has(f); // 뼈대만 있는 곳(고리)엔 한지가 없다
        let edge = false;
        if (has && reveal && reveal[f] !== undefined) {
          const b = g.faceBox[f];
          const p = (ty - b.ty0) / Math.max(1, b.ty1 - b.ty0);
          if (p > reveal[f]) has = false;
          else if (p > reveal[f] - 0.08) edge = true;
        }
        let r = 0;
        let gg = 0;
        let b = 0;
        let a = 0;
        if (has) {
          const pr = rgba[o4];
          const pg = rgba[o4 + 1];
          const pb = rgba[o4 + 2];
          r = pr * sh;
          gg = pg * sh;
          b = pb * sh;
          {
            // 안에서 은은하게 비치는 불빛 (낮에도) — 아래 가운데가 밝고 위로 갈수록 한지 색이 짙다
            const v = (g.baseTy - ty) / spanY;
            const d = Math.hypot((tx - cx) / (radius * 1.05), (ty - (topTy + spanY * 0.68)) / (radius * 0.95));
            const wv = dq(Math.max(0, Math.min(1, 1.1 - d)) * (1 - light), tx, ty, 3) * 0.4;
            const kk = ink ? ink[i] : 0;
            const wk = kk ? wv * 0.45 : wv;
            if (wk > 0) {
              r += (255 - r) * wk;
              gg += (240 - gg) * wk;
              b += (206 - b) * wk * 0.8;
            }
            if (!kk && v > 0.72) {
              const top = dq((v - 0.72) / 0.28, tx, ty, 2) * 0.08;
              r *= 1 - top;
              gg *= 1 - top;
              b *= 1 - top * 0.6;
            }
          }
          if (edge) {
            r = r * 1.18 + 10;
            gg = gg * 1.18 + 10;
            b = b * 1.18 + 10;
          }
          if (light > 0) {
            const dist = Math.hypot((tx - cx) / radius, (ty - midY) / radius);
            const Le = Math.max(0, Math.min(1, (light * 1.7 - dist) / 0.55));
            if (Le > 0) {
              const k = ink ? ink[i] : 0;
              const v = (g.baseTy - ty) / spanY; // 0 바닥 ~ 1 꼭대기
              const G = (0.84 + 0.48 * (1 - v)) * flick * (0.82 + 0.22 * sh);
              const t = Math.max(0, Math.min(1, (G - 0.78) / 0.5));
              const B = (0.74 + 0.3 * G) * (k === 2 ? 0.9 : 1);
              let lr;
              let lg;
              let lb;
              if (k === 1 || k === 2) {
                // 한지에 그린 그림: 불빛을 받으면 같은 색 그대로 따뜻하게 밝아진다
                const kb = 0.74 + 0.34 * G;
                lr = Math.min(255, pr * kb * 1.02 + 10);
                lg = pg * kb * 0.94 + 4;
                lb = pb * kb * 0.78;
              } else {
                // 한지 색은 그대로 두고 따뜻하게 밝힌다 (가운데는 촛불빛이 배어 나온다)
                const Bp = 0.8 + 0.3 * G;
                lr = Math.min(255, pr * Bp + 26 * t);
                lg = Math.min(255, pg * Bp * 0.97 + 14 * t);
                lb = pb * Bp * 0.86 + 2 * t;
                const cw = (res < 16 ? 0.14 : 0.26) * t;
                lr += (255 - lr) * cw;
                lg += (238 - lg) * cw;
                lb += (196 - lb) * cw * 0.85;
              }
              r += (lr - r) * Le;
              gg += (lg - gg) * Le;
              b += (lb - b) * Le;
            }
          }
          a = 255;
        }
        // 스티커(ink 2)는 뼈대보다 위에 붙어 있다 → 그 자리엔 뼈대를 그리지 않는다
        const rk = has && ink && ink[i] === 2 ? 0 : rib[i];
        if (rk === 1 || rk === 2) {
          // 대나무 골조 (왼쪽 위가 밝다)
          let c = BAMBOO.base;
          if (rk === 2) c = (tx + ty) % 3 ? BAMBOO.lash : BAMBOO.lash2;
          else if (sh >= 1) c = BAMBOO.hi;
          else if (sh < 0.75) c = BAMBOO.lo;
          let cr = c[0];
          let cg = c[1];
          let cb = c[2];
          if (has) {
            if (light > 0) {
              const m = Math.min(1, light * 1.4);
              cr += (142 - cr) * m;
              cg += (86 - cg) * m;
              cb += (40 - cb) * m;
            }
            const inked = ink && ink[i] === 1;
            let m = inked ? 0.25 : light > 0 ? 0.72 : 0.86;
            // 작은 그림(밤하늘)에서는 안쪽 뼈대를 옅게: 한지 색과 그림이 보이게
            if (res < 16 && tx > 0 && ty > 0 && tx < W - 1 && ty < H - 1 && face[i - 1] >= 0 && face[i + 1] >= 0 && face[i - W] >= 0 && face[i + W] >= 0) m *= 0.4;
            r += (cr - r) * m;
            gg += (cg - gg) * m;
            b += (cb - b) * m;
          } else {
            r = cr;
            gg = cg;
            b = cb;
            a = 255;
          }
        } else if (rk === 3) {
          if (has) {
            // 한지 너머 반대편 골조가 은은하게 비친다
            const m = light > 0 ? 0.8 : 0.9;
            r *= m;
            gg *= m * 0.97;
            b *= m * 0.94;
          } else {
            r = BAMBOO.lo[0] * 0.62;
            gg = BAMBOO.lo[1] * 0.62;
            b = BAMBOO.lo[2] * 0.62;
            a = 255;
          }
        }
        if (!a) continue;
        out[q4] = r;
        out[q4 + 1] = gg;
        out[q4 + 2] = b;
        out[q4 + 3] = 255;
      }
    }

    // ── 심지와 불꽃
    {
      const sx = g.burner.tx;
      const sy = g.burner.ty;
      const lit = light > 0.2;
      const fl = (Math.sin(time * 17) > 0.2 ? 1 : 0) + (Math.sin(time * 7.1) > 0.6 ? 1 : 0);
      const cells = lit
        ? [[0, 0, [255, 244, 200]], [-1, 0, [255, 200, 90]], [1, 0, [255, 200, 90]], [0, -1, [255, 230, 140]], [-1, -1, [255, 190, 80]], [1, -1, [255, 190, 80]], [0, -2, [255, 210, 110]], [0, -3 - fl, [255, 160, 60]], [0, 1, [180, 110, 60]], [-1, 1, [150, 90, 50]], [1, 1, [150, 90, 50]], [-2, 1, [120, 110, 104]], [2, 1, [120, 110, 104]]]
        : [[0, 0, [236, 228, 210]], [-1, 0, [214, 204, 186]], [1, 0, [214, 204, 186]], [0, 1, [160, 150, 140]], [-2, 1, [120, 110, 104]], [2, 1, [120, 110, 104]]];
      const has = rgba && face[sy * W + sx] >= 0 && rgba[(sy * W + sx) * 4 + 3];
      // 앞에 한지가 붙어 있으면 불빛만 비친다
      if (!has || lit)
        for (const [dx, dy, c] of cells) {
          const px = sx + dx;
          const py = sy + dy;
          if (px < 0 || py < 0 || px >= W || py >= H) continue;
          const p = OFF(py, px);
          const m = has ? 0.55 : 1;
          out[p] += (c[0] - out[p]) * m;
          out[p + 1] += (c[1] - out[p + 1]) * m;
          out[p + 2] += (c[2] - out[p + 2]) * m;
          out[p + 3] = 255;
        }
    }

    this.img.tagRect = null;
    if (pad.x || pad.t || pad.b) {
      const to = { res, light, tassel: tas, ox: pad.x, oy: pad.t, tag: !!o.tag };
      drawTrim(out, W2, H2, g, to);
      this.img.tagRect = to.tagRect || null;
    }

    // ── 바깥 테두리선
    if (o.outline !== false) {
      const W = W2;
      const H = H2;
      // 부드러운 테두리: 바로 안쪽 색을 어둡게 (검은 선 대신, 그림 속 색과 어울리게)
      const mark = [];
      for (let ty = 0; ty < H; ty++)
        for (let tx = 0; tx < W; tx++) {
          const p = ty * W + tx;
          if (out[p * 4 + 3] === 255) continue;
          let q = -1;
          if (tx > 0 && out[(p - 1) * 4 + 3] === 255) q = p - 1;
          else if (tx < W - 1 && out[(p + 1) * 4 + 3] === 255) q = p + 1;
          else if (ty > 0 && out[(p - W) * 4 + 3] === 255) q = p - W;
          else if (ty < H - 1 && out[(p + W) * 4 + 3] === 255) q = p + W;
          if (q >= 0) mark.push([p, q]);
        }
      const k = light > 0.3 ? 0.6 : 0.55;
      for (const [p, q] of mark) {
        out[p * 4] = out[q * 4] * k + (light > 0.3 ? 20 : 4);
        out[p * 4 + 1] = out[q * 4 + 1] * k;
        out[p * 4 + 2] = out[q * 4 + 2] * k + 4;
        out[p * 4 + 3] = 255;
      }
    }
    return this.img;
  }
}
