// 풍등 보기 (캔버스 + 렌더러 + 텍스처) — 공방·소원·완성 화면이 같은 풍등을 같은 방식으로 그린다.

import { geometry, PROF_N, SECT_N, TEX_S } from './shapes.js';
import { LanternRenderer, FacePicker } from './render.js';
import { Skin, motifRect } from './skin.js';
import { scenePixel } from './pixel.js';

export class LanternView {
  constructor(canvas) {
    this.canvas = canvas;
    this.g2 = canvas.getContext('2d');
    this.r = new LanternRenderer();
    this.skin = new Skin();
    this.picker = new FacePicker();
    this.angle = 0.45;
    this.vel = 0;
    this.target = null; // 버튼으로 돌릴 때 목표 각도
    this.elev = -0.2;
    this.elevTarget = -0.2;
    this.light = 0;
    this.lightTarget = 0;
    this.mode = 'paper';
    this.reveal = {};
    this.selHit = 0;
    this.selIdx = -1;
    this.design = null;
    this.dirty = true;
    this.W = 10;
    this.H = 10;
    this.P = 3;
  }

  /** 화면 영역(css px)에 맞춘다 */
  place(rect, P) {
    this.P = P;
    // 풍등은 배경보다 두 배 촘촘한 픽셀로 (글자·문양이 또렷하게)
    const px = Math.max(1, P / 2);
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
      this.r.resize(W, H);
    }
    // 모든 모양이 같은 크기로 보이게 가장 큰 풍등 기준
    this.S = Math.min((H - 16) / 2.62, (W - 14) / 2.75, TEX_S * 1.15);
    this.cx = W / 2;
    this.cy = H - 10;
    this.dirty = true;
  }

  setDesign(d) {
    this.design = d;
    this.dirty = true;
  }

  /** 매 프레임: 회전 관성·빛·각도 보간. 그릴 필요가 있으면 true */
  step(dt, t) {
    let moving = false;
    if (this.target !== null) {
      const d = this.target - this.angle;
      this.angle += d * Math.min(1, dt * 9);
      if (Math.abs(d) < 0.002) {
        this.angle = this.target;
        this.target = null;
      }
      moving = true;
    } else if (Math.abs(this.vel) > 0.01) {
      this.angle += this.vel * dt;
      this.vel *= Math.pow(0.04, dt);
      moving = true;
    }
    if (Math.abs(this.elevTarget - this.elev) > 0.001) {
      this.elev += (this.elevTarget - this.elev) * Math.min(1, dt * 3);
      moving = true;
    }
    if (Math.abs(this.lightTarget - this.light) > 0.001) {
      const sp = this.lightTarget > this.light ? 0.55 : 1.6;
      this.light += Math.sign(this.lightTarget - this.light) * Math.min(Math.abs(this.lightTarget - this.light), dt * sp);
      moving = true;
    }
    const anim = Object.keys(this.reveal).length > 0;
    // 불빛 흔들림은 초당 12번만 다시 그린다 (휴대폰 배터리)
    const fl = Math.floor(t * 12);
    const flick = this.light > 0.001 && fl !== this.lastFlick;
    this.lastFlick = fl;
    return moving || anim || flick || this.dirty;
  }

  draw(t) {
    if (!this.design) return;
    this.cy = this.H - 10 - Math.max(0, this.elev) * 36 - (this.float || 0) * this.H;
    this.skin.build(this.design);
    const img = this.r.render({
      shape: this.design.shape,
      skin: this.skin,
      angle: this.angle,
      elev: this.elev,
      S: this.S,
      cx: this.cx,
      cy: this.cy,
      mode: this.mode,
      light: this.light,
      time: t,
      reveal: this.reveal,
      selHit: this.selHit,
    });
    const g = this.g2;
    g.clearRect(0, 0, this.W, this.H);
    if (this.light > 0.02) this.drawGlow(g, t);
    // 그림자 (바닥)
    if (this.mode !== 'none' && !this.float) {
      g.fillStyle = this.light > 0.05 ? `rgba(255,190,90,${0.2 * this.light})` : 'rgba(40,20,10,.22)';
      const gg = geometry(this.design.shape);
      const w = Math.round(this.S * gg.maxR * 1.05);
      for (let yy = -2; yy <= 2; yy++) {
        const half = Math.round(w * Math.sqrt(1 - (yy * yy) / 6));
        g.fillRect(Math.round(this.cx - half), Math.round(this.cy + 2 + yy), half * 2, 1);
      }
    }
    // 렌더 결과를 임시 캔버스로 옮겨 합성 (putImageData는 투명을 덮어쓰므로)
    if (!this.tmp || this.tmp.width !== this.W || this.tmp.height !== this.H) {
      this.tmp = document.createElement('canvas');
      this.tmp.width = this.W;
      this.tmp.height = this.H;
    }
    this.tmp.getContext('2d').putImageData(img, 0, 0);
    g.drawImage(this.tmp, 0, 0);
    // 고른 문양: 연한 회색 네모 테두리
    const sm = this.selIdx >= 0 ? this.design.motifs[this.selIdx] : null;
    if (sm) {
      const b = this.motifBox(sm);
      if (b) {
        g.save();
        g.strokeStyle = 'rgba(225,225,225,.95)';
        g.lineWidth = 1;
        g.strokeRect(Math.round(b.x0) + 0.5, Math.round(b.y0) + 0.5, Math.round(b.x1 - b.x0), Math.round(b.y1 - b.y0));
        g.fillStyle = 'rgba(225,225,225,.95)';
        for (const [x, y] of [[b.x0, b.y0], [b.x1, b.y0], [b.x0, b.y1], [b.x1, b.y1]]) g.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3);
        g.restore();
      }
    }
    this.dirty = false;
  }

  drawGlow(g, t) {
    const gg = geometry(this.design.shape);
    const midY = this.cy - gg.height * 0.48 * this.S;
    const flick = 1 + 0.05 * Math.sin(t * 9.7);
    scenePixel.glow(g, this.cx, midY, this.S * 1.9 * flick, this.S * 1.75 * flick, '#ffb54d', this.light, [0.05, 0.06, 0.07, 0.08, 0.09]);
    scenePixel.glow(g, this.cx, this.cy, this.S * 1.2, this.S * 0.35, '#ffd27a', this.light, [0.1, 0.12]);
  }

  // ── 좌표 변환
  /** 화면(client) → 캔버스 아트 픽셀 */
  toArt(clientX, clientY) {
    const r = this.canvas.getBoundingClientRect();
    return [((clientX - r.left) / r.width) * this.W, ((clientY - r.top) / r.height) * this.H];
  }
  /** 아트 픽셀 → client */
  toClient(ax, ay) {
    const r = this.canvas.getBoundingClientRect();
    return [r.left + (ax / this.W) * r.width, r.top + (ay / this.H) * r.height];
  }

  /** 텍스처 위치(u, tv) → 화면 아트 좌표 (+앞쪽인지) */
  projectUV(u, tv) {
    const g = geometry(this.design.shape);
    const ui = Math.floor((((u % 1) + 1) % 1) * SECT_N) % SECT_N;
    const pi = Math.max(0, Math.min(PROF_N - 1, Math.round((1 - tv) * (PROF_N - 1))));
    const X0 = g.SX[ui] * g.PR[pi];
    const Z0 = g.SZ[ui] * g.PR[pi];
    const Y = g.PY[pi];
    const ca = Math.cos(this.angle);
    const sa = Math.sin(this.angle);
    const X = X0 * ca + Z0 * sa;
    const Z = -X0 * sa + Z0 * ca;
    const ce = Math.cos(this.elev);
    const se = Math.sin(this.elev);
    return { x: this.cx + X * this.S, y: this.cy - (Y * ce + Z * se) * this.S, front: Z > 0 };
  }

  /** 아트 좌표의 텍스처 픽셀 (없으면 null) */
  texelAt(ax, ay) {
    const hit = this.r.pick(Math.floor(ax), Math.floor(ay));
    if (!hit) return null;
    const W = this.skin.W;
    return { tx: hit.ti % W, ty: Math.floor(hit.ti / W), face: hit.face, front: hit.facing >= 0 };
  }

  /** 끌며 붙이기: 지금 각도로 면 지도를 한 번 그려 둔다 → facePick으로 여러 번 고른다 */
  preparePick() {
    this.picker.prepare({ shape: this.design.shape, angle: this.angle, elev: this.elev, S: this.S, cx: this.cx, cy: this.cy, W: this.W, H: this.H });
  }
  facePick(ax, ay) {
    return this.picker.pick(ax, ay);
  }

  /**
   * 문양이 화면에서 차지하는 네모 영역 (아트 좌표). 앞에서 안 보이면 null.
   * 텍스처 위 문양 네모의 점들을 풍등 표면에 올려 화면으로 옮긴 뒤 감싼다.
   */
  motifBox(m) {
    const r = motifRect(m, this.skin.W, this.skin.H);
    if (!r) return null;
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    const N = 9;
    for (let i = 0; i <= N; i++)
      for (let j = 0; j <= N; j++) {
        const tx = r.x0 + ((r.x1 - r.x0) * i) / N;
        const ty = r.y0 + ((r.y1 - r.y0) * j) / N;
        const p = this.projectUV(tx / this.skin.W, Math.max(0, Math.min(1, ty / this.skin.H)));
        if (!p.front) continue;
        x0 = Math.min(x0, p.x);
        y0 = Math.min(y0, p.y);
        x1 = Math.max(x1, p.x);
        y1 = Math.max(y1, p.y);
      }
    if (x0 === Infinity) return null;
    return { x0: x0 - 2, y0: y0 - 2, x1: x1 + 2, y1: y1 + 2 };
  }

  /** 한지가 없어도 면 번호 찾기 */
  faceAt(ax, ay) {
    return this.picker.faceAt(
      { shape: this.design.shape, angle: this.angle, elev: this.elev, S: this.S, cx: this.cx, cy: this.cy, W: this.W, H: this.H },
      Math.floor(ax),
      Math.floor(ay),
    );
  }

  /** 선택한 문양이 화면에서 차지하는 영역의 가운데 (client 좌표) */
  motifCenter(idx) {
    const hitArr = this.skin.motifHit;
    let sx = 0;
    let sy = 0;
    let n = 0;
    const tex = this.r.tex;
    for (let p = 0; p < tex.length; p++) {
      const ti = tex[p];
      if (ti >= 0 && hitArr[ti] === idx + 1) {
        sx += p % this.W;
        sy += Math.floor(p / this.W);
        n++;
      }
    }
    if (!n) return null;
    return this.toClient(sx / n, sy / n);
  }
}

/** 작은 풍등 그림 (밤하늘·보관함·모양 고르기용) — 같은 렌더러로 */
const spriteR = new LanternRenderer();
const spriteSkin = new Skin();
export function lanternSprite(design, { S = 16, light = 1, angle = 0.5, elev = 0.16, mode = 'paper', time = 0.3, pad = 0, glow = true } = {}) {
  const g = geometry(design.shape);
  const W = Math.ceil(g.maxR * 2.4 * S + 6 + pad * 2);
  const H = Math.ceil((g.height + 0.35) * S + 8 + pad * 2);
  spriteR.resize(W, H);
  spriteSkin.build(design);
  const cy = H - 4 - pad;
  const img = spriteR.render({ shape: design.shape, skin: spriteSkin, angle, elev, S, cx: W / 2, cy, mode, light, time, outline: true });
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const tmp = document.createElement('canvas');
  tmp.width = W;
  tmp.height = H;
  tmp.getContext('2d').putImageData(img, 0, 0);
  const ctx = c.getContext('2d');
  if (light > 0.1 && glow && pad > 0) scenePixel.glow(ctx, W / 2, cy - g.height * 0.48 * S, S * 1.7, S * 1.6, '#ffb54d', light, [0.06, 0.07, 0.08]);
  ctx.drawImage(tmp, 0, 0);
  c.anchorY = cy; // 바닥 위치
  return c;
}
