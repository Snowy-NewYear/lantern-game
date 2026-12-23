// 풍등 보기 (2D 앞면) — 공방·소원·완성 화면이 같은 풍등을 같은 방식으로 그린다.
// 텍스처 1칸 = 그림 1픽셀, 화면에서는 마을 픽셀의 절반 크기(P/2)로 보인다.

import { geometry, maxTexSize, TEX_S } from './shapes.js';
import { LanternRenderer } from './render.js';
import { Skin, TEXT_TS, textCanvas, textLayer } from './skin.js';
// 기기 화소 밀도만큼 더 촘촘하게 (쪽지 글씨가 폰에서도 또렷하게, 최대 3배)
const DPR = typeof window === 'undefined' ? 1 : Math.min(3, Math.max(1, Math.round(window.devicePixelRatio || 1)));
const RS = TEXT_TS * DPR;
import { scenePixel } from './pixel.js';
import { trimPad } from './trim.js';
import { tagExtra, tagTextCanvas, tagFont } from './tag.js';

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
    const mt0 = maxTexSize();
    const tp = trimPad(TEX_S, !!this.showTag); // 쪽지를 다는 화면이면 그만큼 자리를 더 잡는다
    const mt = { w: mt0.w + tp.x * 2, h: mt0.h + tp.t + tp.b };
    // 마을 픽셀과 같은 크기가 기본 (풍등 한 칸 = 마을 한 칸), 자리가 모자라면 줄인다
    const px = Math.max(1, Math.min(P, (rect.h - 6) / (mt.h + 14), (rect.w - 8) / (mt.w + 8)));
    this.px = px;
    const W = Math.max(40, Math.floor(rect.w / px));
    const H = Math.max(40, Math.floor(rect.h / px));
    this.css = { x: Math.round(rect.x + (rect.w - W * px) / 2), y: Math.round(rect.y + (rect.h - H * px)), w: W * px, h: H * px };
    Object.assign(this.canvas.style, { left: `${this.css.x}px`, top: `${this.css.y}px`, width: `${this.css.w}px`, height: `${this.css.h}px` });
    // 캔버스 속 해상도는 도트의 TEXT_TS배: 풍등 도트는 크게 늘려 그리고, 글자는 그 해상도 그대로 또렷하게
    if (W !== this.W || H !== this.H) {
      this.W = W;
      this.H = H;
      this.canvas.width = W * RS;
      this.canvas.height = H * RS;
    }
    this.cx = W / 2;
    this.cy = H - 8 - (this.showTag ? tagExtra(TEX_S) + 4 : 0); // 바닥(작업대) 자리 — 쪽지를 달면 그만큼 위로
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
    if (this.hidden) {
      // 준비·소원 적기 화면: 아직 풍등이 없다
      this.g2.setTransform(1, 0, 0, 1, 0, 0);
      this.g2.clearRect(0, 0, this.canvas.width, this.canvas.height);
      this.dirty = false;
      return;
    }
    const g = geometry(this.design.shape);
    this.ox = Math.round(this.cx - g.W / 2);
    this.oy = Math.round(this.cy - g.baseTy - this.lift * this.H * 0.12);
    this.skin.build(this.design);
    const tagOn = !!this.showTag && this.mode !== 'frame' && isTagged(this.design);
    const img = this.r.render({ shape: this.design.shape, skin: this.skin, mode: this.mode, light: this.light, time: t, reveal: this.reveal, tag: tagOn });
    const c = this.g2;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.canvas.width, this.canvas.height);
    c.setTransform(RS, 0, 0, RS, 0, 0);
    c.imageSmoothingEnabled = false;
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
    const pd = img.pad;
    if (!this.tmp || this.tmp.width !== img.width || this.tmp.height !== img.height) {
      this.tmp = document.createElement('canvas');
      this.tmp.width = img.width;
      this.tmp.height = img.height;
    }
    const tg = this.tmp.getContext('2d');
    tg.putImageData(img, 0, 0);
    // 한지를 안 붙인 면: 깜빡이며 알려 준다
    if (this.blink && Math.floor(t * 4) % 2 === 0) {
      tg.fillStyle = 'rgba(255,236,170,.55)';
      for (let ty = 0; ty < g.H; ty++)
        for (let tx = 0; tx < g.W; tx++) {
          const f = g.face[ty * g.W + tx];
          if (f >= 0 && this.blink.faces.has(f) && !g.rib[ty * g.W + tx]) tg.fillRect(tx + pd.x, ty + pd.t, 1, 1);
        }
    }
    c.drawImage(this.tmp, this.ox - pd.x, this.oy - pd.t);
    // 소원 쪽지 글씨 (따로 촘촘하게)
    if (tagOn && img.tagRect) {
      const r = img.tagRect;
      const key = `${this.design.text.t}|${r.w}|${r.h}|${tagFont.ver}`;
      if (this.tagCv?.key !== key) this.tagCv = { key, c: tagTextCanvas(this.design.text.t, r.w * RS * 2, r.h * RS * 2) };
      if (this.tagCv.c) {
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.imageSmoothingEnabled = true;
        c.drawImage(this.tagCv.c, Math.round((this.ox - pd.x + r.x) * RS), Math.round((this.oy - pd.t + r.y) * RS), this.tagCv.c.width / 2, this.tagCv.c.height / 2);
        c.imageSmoothingEnabled = false;
        c.setTransform(RS, 0, 0, RS, 0, 0);
      }
    }
    // 소원 글자 (따로 촘촘하게)
    const L = this.design.text.on && this.design.text.t ? this.skin.textLayer : null;
    if (L) {
      const lk = this.light > 0.3 ? 1 : 0;
      if (this.textCv?.L !== L || this.textCv.lk !== lk) this.textCv = { L, lk, c: textCanvas(L, this.light) };
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.drawImage(this.textCv.c, Math.round((this.ox + L.x) * RS), Math.round((this.oy + L.y) * RS), this.textCv.c.width * DPR, this.textCv.c.height * DPR);
      c.setTransform(RS, 0, 0, RS, 0, 0);
    }
    // 고른 문양: 흰 선 + 바깥 검은 테두리 (밝은 한지·어두운 한지 어디서나 잘 보이게), 네 귀퉁이 손잡이도 같은 색
    const sm = this.selIdx >= 0 ? this.design.motifs[this.selIdx] : null;
    if (sm) {
      const b = this.motifBox(sm);
      if (b) {
        const u = 1 / TEXT_TS; // 화면 1px
        const x = Math.round(b.x0);
        const y = Math.round(b.y0);
        const w = Math.round(b.x1 - b.x0);
        const h = Math.round(b.y1 - b.y0);
        c.save();
        c.strokeStyle = '#1b1416';
        c.lineWidth = 4 * u;
        c.strokeRect(x, y, w, h);
        c.strokeStyle = '#ffffff';
        c.lineWidth = 2 * u;
        c.strokeRect(x, y, w, h);
        for (const [hx, hy] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) {
          c.fillStyle = '#1b1416';
          c.fillRect(hx - 5 * u, hy - 5 * u, 10 * u, 10 * u);
          c.fillStyle = '#ffffff';
          c.fillRect(hx - 3 * u, hy - 3 * u, 6 * u, 6 * u);
        }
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

/**
 * 작은 풍등 그림 (밤하늘·보관함·모양 고르기용).
 * S = 결과 캔버스에서 풍등 한 단위의 픽셀 수, px = 풍등 도트 한 칸이 결과에서 몇 픽셀인지.
 * 풍등은 (S/px) 해상도의 도트 그림으로 새로 그리고(줄여서 뭉개지 않는다), px배로 키운다.
 */
const spriteR = new LanternRenderer();
const spriteSkin = new Skin();
export function lanternSprite(design, { S = 16, px = 1, light = 1, mode = 'paper', time = 0.3, pad = 0, glow = true, res: fixedRes = 0, tag = 'auto' } = {}) {
  // 소원 쪽지: 쪽지에 쓴 소원이 있으면 밑에 단다 (tag:false 면 안 단다)
  const hasTag = mode !== 'frame' && (tag === 'auto' ? isTagged(design) : !!tag);
  px = Math.max(1, Math.round(px));
  const res = fixedRes || Math.max(6, Math.round(S / px));
  const g = geometry(design.shape, res);
  spriteSkin.build(design, res);
  const img = spriteR.render({ shape: design.shape, res, skin: spriteSkin, mode, light, time, tassel: design.tassel, tag: hasTag });
  const pd = img.pad;
  const small = document.createElement('canvas');
  small.width = img.width;
  small.height = img.height;
  small.getContext('2d').putImageData(img, 0, 0);
  const c = document.createElement('canvas');
  c.width = img.width * px + pad * 2;
  c.height = img.height * px + pad * 2;
  const ctx = c.getContext('2d');
  const baseY = pad + (g.baseTy + pd.t) * px;
  const U = res * px;
  if (light > 0.1 && glow && pad > 0) scenePixel.glow(ctx, c.width / 2, baseY - 1.05 * U, U * 1.7, U * 1.6, '#ffb54d', light, [0.06, 0.07, 0.08]);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(small, pad, pad, img.width * px, img.height * px);
  // 소원 글자: 결과 해상도 그대로
  if (hasTag && img.tagRect) drawTagText(ctx, design.text.t, img.tagRect, pad, pad, px);
  if (mode !== 'frame' && design.text.mode !== 'tag' && design.text.on && design.text.t && res * px >= 20) {
    const ts = Math.max(2, px);
    const L = textLayer(design.text, g, res, ts);
    if (L) {
      const tc = textCanvas(L, light);
      ctx.imageSmoothingEnabled = ts !== px;
      ctx.drawImage(tc, Math.round(pad + (L.x + pd.x) * px), Math.round(pad + (L.y + pd.t) * px), (tc.width * px) / ts, (tc.height * px) / ts);
      ctx.imageSmoothingEnabled = false;
    }
  }
  c.anchorY = baseY;
  return c;
}

export const isTagged = (d) => d?.text?.mode === 'tag' && !!d.text.t?.trim();

/** 쪽지 글씨를 쪽지 칸(rect, 텍셀)에 촘촘하게 얹는다 */
function drawTagText(ctx, text, r, ox, oy, px) {
  const k = 2; // 두 배로 그려 부드럽게 줄인다
  const tc = tagTextCanvas(text, r.w * px * k, r.h * px * k);
  if (!tc) return;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(tc, Math.round(ox + (r.x - 0) * px), Math.round(oy + r.y * px), tc.width / k, tc.height / k);
  ctx.restore();
}
