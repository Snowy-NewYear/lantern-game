// 풍등 보기 (2D 앞면) — 공방·소원·완성 화면이 같은 풍등을 같은 방식으로 그린다.
// 텍스처 1칸 = 그림 1픽셀, 화면에서는 마을 픽셀의 절반 크기(P/2)로 보인다.

import { geometry, maxTexSize, TEX_S } from './shapes.js';
import { LanternRenderer } from './render.js';
import { Skin } from './skin.js';
import { scenePixel } from './pixel.js';

export class LanternView {
  constructor(canvas) {
    this.canvas = canvas;
    this.g2 = canvas.getContext('2d');
    this.r = new LanternRenderer();
    this.skin = new Skin();
    this.light = 0;
    this.lightTarget = 0;
    this.lift = 0;
    this.liftTarget = 0;
    this.mode = 'paper';
    this.reveal = {};
    this.selIdx = -1;
    this.blink = null; // 비어 있는 면 깜빡이기 { faces:Set, until }
    this.design = null;
    this.dirty = true;
    this.W = 10;
    this.H = 10;
    this.P = 3;
    this.px = 1.5;
    this.ox = 0;
    this.oy = 0;
  }

  /** 화면 영역(css px)에 맞춘다 */
  place(rect, P) {
    this.P = P;
    const mt = maxTexSize();
    // 마을 픽셀의 절반 크기가 기본, 자리가 모자라면 줄인다
    const px = Math.max(0.75, Math.min(P / 2, (rect.h - 6) / (mt.h + 22), (rect.w - 8) / (mt.w + 16)));
    this.px = px;
    const W = Math.max(40, Math.floor(rect.w / px));
    const H = Math.max(40, Math.floor(rect.h / px));
    this.css = { x: Math.round(rect.x + (rect.w - W * px) / 2), y: Math.round(rect.y + (rect.h - H * px)), w: W * px, h: H * px };
    Object.assign(this.canvas.style, { left: `${this.css.x}px`, top: `${this.css.y}px`, width: `${this.css.w}px`, height: `${this.css.h}px` });
    if (W !== this.W || H !== this.H) {
      this.W = W;
      this.H = H;
      this.canvas.width = W;
      this.canvas.height = H;
    }
    this.cx = W / 2;
    this.cy = H - 8; // 바닥(작업대) 자리
    this.dirty = true;
  }

  setDesign(d) {
    this.design = d;
    this.dirty = true;
  }

  /** 매 프레임: 빛·떠오름 보간. 그릴 필요가 있으면 true */
  step(dt, t) {
    let moving = false;
    if (Math.abs(this.liftTarget - this.lift) > 0.001) {
      this.lift += (this.liftTarget - this.lift) * Math.min(1, dt * 3);
      moving = true;
    }
    if (Math.abs(this.lightTarget - this.light) > 0.001) {
      const sp = this.lightTarget > this.light ? 0.55 : 1.6;
      this.light += Math.sign(this.lightTarget - this.light) * Math.min(Math.abs(this.lightTarget - this.light), dt * sp);
      moving = true;
    }
    const anim = Object.keys(this.reveal).length > 0 || (this.blink && t < this.blink.until + 0.1);
    const fl = Math.floor(t * 12);
    const flick = (this.light > 0.001 || this.blink) && fl !== this.lastFlick;
    this.lastFlick = fl;
    if (this.blink && t > this.blink.until + 0.2) (this.blink = null), (this.dirty = true);
    return moving || anim || flick || this.dirty;
  }

  draw(t) {
    if (!this.design) return;
    const g = geometry(this.design.shape);
    this.ox = Math.round(this.cx - g.W / 2);
    this.oy = Math.round(this.cy - g.baseTy - this.lift * this.H * 0.12);
    this.skin.build(this.design);
    const img = this.r.render({ shape: this.design.shape, skin: this.skin, mode: this.mode, light: this.light, time: t, reveal: this.reveal });
    const c = this.g2;
    c.clearRect(0, 0, this.W, this.H);
    if (this.light > 0.02) this.drawGlow(c, t, g);
    // 그림자 (바닥)
    if (!this.lift) {
      c.fillStyle = this.light > 0.05 ? `rgba(255,190,90,${0.2 * this.light})` : 'rgba(40,20,10,.22)';
      const w = Math.round(g.W * 0.36);
      for (let yy = -2; yy <= 2; yy++) {
        const half = Math.round(w * Math.sqrt(1 - (yy * yy) / 6));
        c.fillRect(Math.round(this.cx - half), Math.round(this.cy + 2 + yy), half * 2, 1);
      }
    }
    if (!this.tmp || this.tmp.width !== g.W || this.tmp.height !== g.H) {
      this.tmp = document.createElement('canvas');
      this.tmp.width = g.W;
      this.tmp.height = g.H;
    }
    const tg = this.tmp.getContext('2d');
    tg.putImageData(img, 0, 0);
    // 한지를 안 붙인 면: 깜빡이며 알려 준다
    if (this.blink && Math.floor(t * 4) % 2 === 0) {
      tg.fillStyle = 'rgba(255,236,170,.55)';
      for (let ty = 0; ty < g.H; ty++)
        for (let tx = 0; tx < g.W; tx++) {
          const f = g.face[ty * g.W + tx];
          if (f >= 0 && this.blink.faces.has(f) && !g.rib[ty * g.W + tx]) tg.fillRect(tx, ty, 1, 1);
        }
    }
    c.drawImage(this.tmp, this.ox, this.oy);
    // 고른 문양: 연한 회색 네모 테두리
    const sm = this.selIdx >= 0 ? this.design.motifs[this.selIdx] : null;
    if (sm) {
      const b = this.motifBox(sm);
      if (b) {
        c.save();
        c.strokeStyle = 'rgba(225,225,225,.95)';
        c.lineWidth = 1;
        c.strokeRect(Math.round(b.x0) + 0.5, Math.round(b.y0) + 0.5, Math.round(b.x1 - b.x0), Math.round(b.y1 - b.y0));
        c.fillStyle = 'rgba(225,225,225,.95)';
        for (const [x, y] of [[b.x0, b.y0], [b.x1, b.y0], [b.x0, b.y1], [b.x1, b.y1]]) c.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3);
        c.restore();
      }
    }
    this.dirty = false;
  }

  drawGlow(c, t, g) {
    const S = TEX_S;
    const midY = this.oy + g.baseTy - S * 1.05;
    const flick = 1 + 0.05 * Math.sin(t * 9.7);
    scenePixel.glow(c, this.cx, midY, S * 1.9 * flick, S * 1.75 * flick, '#ffb54d', this.light, [0.05, 0.06, 0.07, 0.08, 0.09]);
    scenePixel.glow(c, this.cx, this.oy + g.baseTy, S * 1.2, S * 0.35, '#ffd27a', this.light, [0.1, 0.12]);
  }

  // ── 좌표 변환
  toArt(clientX, clientY) {
    const r = this.canvas.getBoundingClientRect();
    return [((clientX - r.left) / r.width) * this.W, ((clientY - r.top) / r.height) * this.H];
  }
  toClient(ax, ay) {
    const r = this.canvas.getBoundingClientRect();
    return [r.left + (ax / this.W) * r.width, r.top + (ay / this.H) * r.height];
  }
  /** 텍스처 비율 위치(u, v) → 화면 아트 좌표 */
  projectUV(u, v) {
    const g = geometry(this.design.shape);
    return { x: this.ox + u * g.W, y: this.oy + v * g.H, front: true };
  }
  /** 아트 좌표의 텍스처 칸 (풍등 밖이면 face = -1, 텍스처 밖이면 null) */
  texelAt(ax, ay) {
    const g = geometry(this.design.shape);
    const tx = Math.floor(ax - this.ox);
    const ty = Math.floor(ay - this.oy);
    if (tx < 0 || ty < 0 || tx >= g.W || ty >= g.H) return null;
    return { tx, ty, face: g.face[ty * g.W + tx], front: true };
  }
  /** 이 자리의 면 번호 (손가락 주변도 살펴서 골조 위를 눌러도 잡히게) */
  facePick(ax, ay) {
    const g = geometry(this.design.shape);
    const tx = Math.floor(ax - this.ox);
    const ty = Math.floor(ay - this.oy);
    for (const [dx, dy] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2], [4, 0], [-4, 0], [0, 4], [0, -4]]) {
      const x = tx + dx;
      const y = ty + dy;
      if (x < 0 || y < 0 || x >= g.W || y >= g.H) continue;
      const f = g.face[y * g.W + x];
      if (f >= 0) return f;
    }
    return -1;
  }
  preparePick() {}

  /** 문양이 화면에서 차지하는 네모 영역 (아트 좌표) — 실제로 찍힌 픽셀 기준 */
  motifBox(m) {
    this.skin.build(this.design);
    const idx = this.design.motifs.indexOf(m);
    const b = idx >= 0 ? this.skin.motifBounds?.[idx] : null;
    if (!b) return null;
    return { x0: this.ox + b.x0 - 2, y0: this.oy + b.y0 - 2, x1: this.ox + b.x1 + 2, y1: this.oy + b.y1 + 2 };
  }
}

/** 작은 풍등 그림 (밤하늘·보관함·모양 고르기용). S = 풍등 한 단위의 픽셀 수 */
const spriteR = new LanternRenderer();
const spriteSkin = new Skin();
export function lanternSprite(design, { S = 16, light = 1, mode = 'paper', time = 0.3, pad = 0, glow = true } = {}) {
  const g = geometry(design.shape);
  spriteSkin.build(design);
  const img = spriteR.render({ shape: design.shape, skin: spriteSkin, mode, light, time });
  const full = document.createElement('canvas');
  full.width = g.W;
  full.height = g.H;
  full.getContext('2d').putImageData(img, 0, 0);
  const k = Math.min(1, S / TEX_S);
  const w = Math.max(2, Math.round(g.W * k));
  const h = Math.max(2, Math.round(g.H * k));
  // 줄인 뒤 다시 또렷한 픽셀로 (반투명 가장자리를 없앤다)
  const small = document.createElement('canvas');
  small.width = w;
  small.height = h;
  const sg = small.getContext('2d');
  if (mode === 'frame' && k < 1) {
    // 뼈대만 그릴 때: 줄여도 가는 대나무가 사라지지 않게, 칸 안에 뼈대가 하나라도 있으면 찍는다
    const src = img.data;
    const out = sg.createImageData(w, h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const sx0 = Math.floor(x / k);
        const sy0 = Math.floor(y / k);
        const sx1 = Math.min(g.W, Math.floor((x + 1) / k));
        const sy1 = Math.min(g.H, Math.floor((y + 1) / k));
        let n = 0;
        let r = 0;
        let gg = 0;
        let b = 0;
        for (let yy = sy0; yy < sy1; yy++)
          for (let xx = sx0; xx < sx1; xx++) {
            const o = (yy * g.W + xx) * 4;
            if (src[o + 3] < 255) continue;
            n++;
            r += src[o];
            gg += src[o + 1];
            b += src[o + 2];
          }
        if (!n) continue;
        const o = (y * w + x) * 4;
        out.data[o] = r / n;
        out.data[o + 1] = gg / n;
        out.data[o + 2] = b / n;
        out.data[o + 3] = 255;
      }
    sg.putImageData(out, 0, 0);
  } else {
  sg.imageSmoothingEnabled = true;
  sg.imageSmoothingQuality = 'high';
  sg.drawImage(full, 0, 0, w, h);
  if (k < 1) {
    const d = sg.getImageData(0, 0, w, h);
    for (let i = 3; i < d.data.length; i += 4) {
      const a = d.data[i];
      d.data[i] = a >= 110 ? 255 : 0;
    }
    sg.putImageData(d, 0, 0);
  }
  }
  const c = document.createElement('canvas');
  c.width = w + pad * 2;
  c.height = h + pad * 2;
  const ctx = c.getContext('2d');
  const baseY = pad + Math.round(g.baseTy * k);
  if (light > 0.1 && glow && pad > 0) scenePixel.glow(ctx, c.width / 2, baseY - 1.05 * S, S * 1.7, S * 1.6, '#ffb54d', light, [0.06, 0.07, 0.08]);
  ctx.drawImage(small, pad, pad);
  c.anchorY = baseY;
  return c;
}
