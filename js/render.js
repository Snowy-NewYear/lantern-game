// 풍등 2D 픽셀 렌더러 — 앞면 텍스처(한지·문양·글자)에 모양 음영·대나무 골조·불빛을 입힌다.
// 결과는 텍스처와 같은 크기의 ImageData (텍셀 1칸 = 그림 1픽셀).

import { geometry, TEX_S } from './shapes.js';

const BAMBOO = { base: [214, 160, 88], hi: [242, 199, 128], lo: [164, 112, 54], lash: [104, 66, 36], lash2: [150, 104, 60] };

export class LanternRenderer {
  constructor() {
    this.id = null;
  }

  /**
   * o: { shape, skin, mode:'frame'|'paper', light(0~1), time, reveal:{face:progress}, outline:true }
   */
  render(o) {
    const g = geometry(o.shape, o.res || TEX_S);
    const { W, H } = g;
    if (!this.img || this.img.width !== W || this.img.height !== H) this.img = new ImageData(W, H);
    const out = this.img.data;
    out.fill(0);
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

    for (let ty = 0; ty < H; ty++) {
      for (let tx = 0; tx < W; tx++) {
        const i = ty * W + tx;
        const f = face[i];
        if (f < 0) continue;
        const o4 = i * 4;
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
              if (k === 1) {
                lr = pr * 0.62 * B + 12;
                lg = pg * 0.5 * B + 4;
                lb = pb * 0.42 * B;
              } else {
                lr = ((pr * 255) / 255) * B + 26 * t;
                lg = ((pg * (184 + 76 * t)) / 255) * B + 14 * t;
                lb = ((pb * (92 + 110 * t)) / 255) * B;
              }
              r += (lr - r) * Le;
              gg += (lg - gg) * Le;
              b += (lb - b) * Le;
            }
          }
          a = 255;
        }
        const rk = rib[i];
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
            const m = inked ? 0.15 : light > 0 ? 0.55 : 0.68;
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
        out[o4] = r;
        out[o4 + 1] = gg;
        out[o4 + 2] = b;
        out[o4 + 3] = 255;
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
          const p = (py * W + px) * 4;
          const m = has ? 0.55 : 1;
          out[p] += (c[0] - out[p]) * m;
          out[p + 1] += (c[1] - out[p + 1]) * m;
          out[p + 2] += (c[2] - out[p + 2]) * m;
          out[p + 3] = 255;
        }
    }

    // ── 바깥 테두리선
    if (o.outline !== false) {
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
