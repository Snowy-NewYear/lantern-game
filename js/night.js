// 겨울밤 장면: 풍등 날리기(마을 마당) / 소원의 밤하늘(함께 감상)

import { drawHanok, drawRidge, drawSkyBand, drawSnow, drawStars, makeFlakes, makeStars, nightTint } from './scenes.js';
import { scenePixel } from './pixel.js';
import { lanternSprite } from './view.js';
import { ANIMALS } from './village.js';
import { geometry } from './shapes.js';
import { rng } from './palette.js';

/** 밤하늘 아래 뒷모습: 어둡게 + 머리 위쪽에 풍등 불빛이 닿은 따뜻한 테두리 */
function backlit(img, k) {
  const c = nightTint(img, k, '#141a38');
  const g = c.getContext('2d');
  const d = g.getImageData(0, 0, c.width, c.height);
  const a = (x, y) => (y < 0 ? 0 : d.data[(y * c.width + x) * 4 + 3]);
  const rim = [];
  for (let x = 0; x < c.width; x++)
    for (let y = 0; y < c.height; y++) {
      if (a(x, y) > 100) {
        if (a(x, y - 1) < 100) rim.push([x, y]);
        break;
      }
    }
  g.fillStyle = 'rgba(255,196,120,.75)';
  for (const [x, y] of rim) g.fillRect(x, y, 1, 1);
  return c;
}

const loadImg = (src) =>
  new Promise((ok) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => ok(null);
    i.src = src;
  });

let assets = null;
export async function loadNightAssets(animal) {
  if (assets && assets.animal === animal) return assets;
  const [ch, pine, pine2, plum, plum2] = await Promise.all([
    loadImg(`assets/chars/${animal}_idle_up.png`),
    loadImg('assets/village/o_tp0.png'),
    loadImg('assets/village/o_pn4.png'),
    loadImg('assets/village/o_tm1.png'),
    loadImg('assets/village/o_tm4.png'),
  ]);
  assets = {
    animal,
    ch,
    pine: pine && nightTint(pine, 0.62),
    pine2: pine2 && nightTint(pine2, 0.5),
    plum: plum && nightTint(plum, 0.66, '#2a2350'),
    plum2: plum2 && nightTint(plum2, 0.55, '#2a2350'),
  };
  return assets;
}

/** 하늘 아래쪽 마을 (산·지붕) 한 번 그려 둔 그림 */
function villageStrip(W, h, seed, near) {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = h;
  const g = c.getContext('2d');
  drawRidge(g, W, h - 26, 34, '#1f2a4c', '#c9d3ee', seed);
  drawRidge(g, W, h - 12, 20, '#26335a', '#dfe6f8', seed + 3);
  const r = rng(seed + 9);
  let x = 6;
  while (x < W) {
    const w = 26 + Math.floor(r() * 18);
    drawHanok(g, x + w / 2, h - 2 + Math.floor(r() * 2), w, { dim: near ? 0.78 : 0.62, litSeed: Math.floor(r() * 10), glow: false });
    x += w + 4 + Math.floor(r() * 14);
  }
  g.fillStyle = '#d8e0f4';
  g.fillRect(0, h - 3, W, 3);
  return c;
}

// ───────────────────────── 풍등 날리기 ─────────────────────────

export class FlyScene {
  constructor(canvas, design, others = [], hi = null) {
    this.c = canvas;
    this.g = canvas.getContext('2d');
    this.hi = hi; // 풍등만 두 배 촘촘하게 그리는 겹 캔버스
    this.light = 0;
    this.design = design;
    this.others = others; // [{ design }] 먼저 날린 풍등 (진짜 기록만)
    this.phase = 'hold';
    this.charge = 0;
    this.t = 0;
    this.rise = 0;
    this.camY = 0;
    this.sprites = {};
  }

  async init(W, H, animal) {
    this.W = W;
    this.H = H;
    this.worldH = Math.round(H * 2.3);
    this.camY = this.worldH - H;
    this.ground = this.worldH - Math.round(H * 0.2);
    this.a = await loadNightAssets(animal);
    this.stars = makeStars(Math.round(W * this.worldH * 0.0028), W, this.worldH, 4);
    this.flakes = makeFlakes(Math.round((W * H) / 260), W, H, 8);
    this.buildVillage();
    // 먼저 날아오른 풍등 (내 예전 풍등·다른 사람 풍등 — 있을 때만)
    const r = rng(77);
    this.bgLanterns = this.others.slice(0, 14).map((o, i) => {
      const depth = 0.4 + r() * 0.5;
      const K = this.hi ? 2 : 1;
      return { spr: lanternSprite(o.design, { S: Math.round((6 + depth * 6) * K), light: 1, angle: r() * 6, pad: 6 * K }), x: r() * W, y: this.worldH - H * (1.05 + r() * 1.1), depth, p: r() * 6, v: 0.6 + r() };
    });
    this.lx = W / 2;
    this.ly = this.ground - 36;
    this.lvy = 0;
    this.ready = true;
  }

  buildVillage() {
    const { W, H } = this;
    const h = Math.round(H * 0.62);
    const c = document.createElement('canvas');
    c.width = W;
    c.height = h;
    const g = c.getContext('2d');
    const gy = h - Math.round(H * 0.2); // 땅 높이 (이 그림 기준)
    drawRidge(g, W, gy - Math.round(H * 0.17), 40, '#1c2647', '#c3cdea', 3);
    drawRidge(g, W, gy - Math.round(H * 0.09), 26, '#222e55', '#d7def3', 8);
    // 나무 (양쪽 끝, 집 뒤)
    const A = this.a;
    const r = rng(5);
    if (A.pine) g.drawImage(A.pine, -Math.round(A.pine.width * 0.55), gy - A.pine.height - Math.round(H * 0.03));
    if (A.plum) g.drawImage(A.plum, W - Math.round(A.plum.width * 0.42), gy - A.plum.height - Math.round(H * 0.02));
    // 먼 지붕들
    for (let x = -10; x < W + 20; ) {
      const w = 26 + Math.floor(r() * 12);
      drawHanok(g, x + w / 2, gy - Math.round(H * 0.07), w, { dim: 0.58, litSeed: Math.floor(r() * 10), glow: true });
      x += w + 10 + Math.floor(r() * 14);
    }
    // 눈 덮인 마당
    const yard = gy - Math.round(H * 0.07);
    g.fillStyle = '#dfe6f7';
    g.fillRect(0, yard, W, h);
    g.fillStyle = '#c8d2ec';
    for (let i = 0; i < W * 0.8; i++) g.fillRect(Math.floor(r() * W), yard + 2 + Math.floor(r() * H * 0.3), 2 + Math.floor(r() * 4), 1);
    // 앞 한옥 두 채 (양쪽 가장자리, 반쯤 보인다)
    drawHanok(g, Math.round(W * 0.06), gy - 2, Math.round(Math.max(56, W * 0.5)), { dim: 0.95, litSeed: 1 });
    drawHanok(g, Math.round(W * 0.96), gy + 4, Math.round(Math.max(52, W * 0.46)), { dim: 0.95, litSeed: 2 });
    if (A.plum2) g.drawImage(A.plum2, -Math.round(A.plum2.width * 0.5), gy - A.plum2.height + 26);
    // 앞쪽 눈 둔덕
    g.fillStyle = '#eef2fd';
    for (let x = 0; x < W; x++) {
      const yy = Math.round(gy + 16 + Math.sin(x * 0.08) * 2 + Math.sin(x * 0.21) * 1);
      g.fillRect(x, yy, 1, h);
    }
    this.village = c;
    this.villageTop = this.worldH - h;
    this.ground = this.villageTop + gy + 8;
  }

  /** 불 붙이기 게이지 (0~1): 풍등 안이 그만큼 밝아진다 */
  setLight(v) {
    if (this.phase === 'hold') this.light = v;
  }
  setLit() {
    this.light = 1;
    this.phase = 'lit';
  }

  release() {
    if (this.phase !== 'lit') return;
    this.phase = 'rise';
    this.rise = 0;
    this.lvy = -4;
  }

  update(dt) {
    if (!this.ready) return;
    this.t += dt;
    if (this.phase === 'rise') {
      this.rise += dt;
      // 천천히 가속하다가 일정하게
      this.lvy = Math.max(-52, this.lvy - dt * 15);
      this.ly += this.lvy * dt;
      this.lx = this.W / 2 + Math.sin(this.rise * 0.9) * 7 * Math.min(1, this.rise / 2) + Math.sin(this.rise * 2.3) * 1.5;
      const targetCam = Math.max(0, Math.min(this.worldH - this.H, this.ly - this.H * 0.42));
      if (this.rise > 0.9) this.camY += (targetCam - this.camY) * Math.min(1, dt * 1.1);
      if (this.ly < this.H * 0.5 && this.camY < 4 && this.rise > 4) this.phase = 'done';
    }
  }

  draw() {
    if (!this.ready) return;
    const { g, W, H, t } = this;
    const cam = Math.round(this.camY);
    drawSkyBand(g, W, H, cam, this.worldH);
    drawStars(g, this.stars, cam, H, t, W);
    // 마을
    const vy = Math.round(this.villageTop - cam);
    if (vy < H) g.drawImage(this.village, 0, vy);
    // 캐릭터
    const gy = Math.round(this.ground - cam);
    const A = this.a;
    const lit = this.phase === 'rise' || this.phase === 'done' ? 1 : this.light;
    if (A.ch && gy - 32 < H) {
      const hop = this.phase === 'rise' && this.rise < 0.5 ? -Math.round(Math.sin((this.rise / 0.5) * Math.PI) * 3) : 0;
      g.drawImage(A.ch, Math.round(W / 2 - 16), gy - 30 + hop);
      if (lit > 0.3 && this.phase !== 'rise') scenePixel.glow(g, W / 2, gy - 14, 22, 10, '#ffbe5c', lit, [0.08, 0.08]);
    }
    const held = this.phase !== 'rise' && this.phase !== 'done';
    // 끈 (잡고 있을 때)
    if (held && A.ch) {
      g.fillStyle = '#e9dcc0';
      g.fillRect(W / 2 - 6, gy - 34, 1, 10);
      g.fillRect(W / 2 + 5, gy - 34, 1, 10);
    }
    drawSnow(g, this.flakes, W, H, t);
    // 내 풍등 (겹 캔버스에 두 배 해상도로)
    const K = this.hi ? 2 : 1;
    const hg = this.hi ? this.hi.getContext('2d') : g;
    if (this.hi) hg.clearRect(0, 0, this.hi.width, this.hi.height);
    // 먼저 날아오른 풍등 (두 배 해상도)
    for (const b of this.bgLanterns) {
      const y = b.y - cam + Math.sin(t * 0.5 + b.p) * 3 - t * b.v;
      const x = ((b.x + Math.sin(t * 0.3 + b.p) * 6) % (W + 40)) - 20;
      if (y < -60 || y > H + 10) continue;
      hg.globalAlpha = 0.55 + b.depth * 0.45;
      hg.drawImage(b.spr, Math.round(x * K - b.spr.width / 2), Math.round(y * K - b.spr.height / 2));
      hg.globalAlpha = 1;
    }
    const S = (held ? 16 : Math.max(9, 16 - this.rise * 1.1)) * K;
    const Sq = Math.round(S);
    const key = `${Sq}|${Math.round(lit * 16)}|${lit > 0.2 ? Math.floor(t * 6) % 3 : 0}`;
    if (!this.sprites[key]) {
      if (Object.keys(this.sprites).length > 40) this.sprites = {};
      this.sprites[key] = lanternSprite(this.design, { S: Sq, light: lit, angle: 0.45, elev: 0.22, time: t, pad: Math.round(18 * K) });
    }
    const spr = this.sprites[key];
    const lyScreen = (held ? gy - 36 : this.ly - cam) * K;
    const lx = (held ? W / 2 : this.lx) * K;
    hg.drawImage(spr, Math.round(lx - spr.width / 2), Math.round(lyScreen - spr.anchorY + 2 * K));
  }
}

// ───────────────────────── 소원의 밤하늘 (내가 날린 풍등들, 한 화면) ─────────────────────────

const hashStr = (str) => {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619) >>> 0;
  return h;
};

export class SkyScene {
  constructor(canvas, hi = null) {
    this.c = canvas;
    this.g = canvas.getContext('2d');
    this.hi = hi;
    this.items = [];
    this.t = 0;
    this.sparks = [];
  }

  init(W, H, topPad = 30, bottomPad = 60) {
    this.W = W;
    this.H = H;
    this.top = topPad;
    this.bottom = bottomPad;
    this.flakes = makeFlakes(Math.round((W * H) / 520), W, H, 2);
    this.stars = makeStars(Math.round(W * H * 0.004), W, H * 0.75, 12);
    this.ground = H - Math.max(34, Math.round(H * 0.13)); // 눈밭 높이 (아래 버튼 위)
  }

  /**
   * 배경: 마을과 같은 겨울밤 — 먼 산, 눈 덮인 소나무·매화나무, 눈밭.
   * 그 앞에 마을 친구들(12지 동물)이 뒷모습으로 모여 하늘의 풍등을 올려다본다.
   */
  async setBackdrop(animal) {
    const { W, H } = this;
    const A = await loadNightAssets(animal);
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d');
    drawSkyBand(g, W, H, 0, H * 1.05);
    const gy = this.ground;
    drawRidge(g, W, gy - 26, 30, '#1c2647', '#b9c4e6', 7);
    drawRidge(g, W, gy - 12, 18, '#222e55', '#d2daf2', 11);
    // 나무: 양 끝은 크게, 가운데 뒤쪽은 작게
    const tree = (img, x, yOff = 0, k = 1) => {
      if (!img) return;
      g.globalAlpha = k;
      g.drawImage(img, Math.round(x), Math.round(gy - img.height + yOff));
      g.globalAlpha = 1;
    };
    tree(A.pine2, W * 0.22 - 36, 4, 0.75);
    tree(A.plum2, W * 0.62 - 48, 6, 0.75);
    tree(A.pine, -Math.round((A.pine?.width || 0) * 0.5), 8);
    tree(A.plum, W - Math.round((A.plum?.width || 0) * 0.45), 8);
    // 눈밭
    g.fillStyle = '#d9e1f4';
    g.fillRect(0, gy, W, H - gy);
    g.fillStyle = '#c4cee9';
    const r = rng(31);
    for (let i = 0; i < W * 0.7; i++) g.fillRect(Math.floor(r() * W), gy + 2 + Math.floor(r() * (H - gy)), 2 + Math.floor(r() * 5), 1);
    g.fillStyle = '#eef2fd';
    for (let x = 0; x < W; x++) g.fillRect(x, gy + Math.round(Math.sin(x * 0.07) * 1.5), 1, 2);
    this.backdrop = c;
    // 구경하는 친구들 (내 동물이 가운데)
    const others = ANIMALS.filter((a) => a !== animal);
    const rr = rng(hashStr(animal) + 5);
    // 무리 지어 함께 구경한다: 연인(2) · 내 가족(3, 내가 가운데) · 넓은 화면이면 친구(2)
    const sizes = W >= 240 ? [2, 3, 2] : [2, 3];
    const need = sizes.reduce((s, k) => s + k, 0) - 1;
    const pick = [];
    while (pick.length < need) {
      const a = others[Math.floor(rr() * others.length)];
      if (!pick.includes(a)) pick.push(a);
    }
    const groups = [];
    let pi = 0;
    for (const k of sizes) {
      if (k === 3) groups.push([pick[pi++], animal, pick[pi++]]);
      else groups.push(pick.slice(pi, (pi += k)));
    }
    const all = groups.flat();
    const imgs = await Promise.all(all.map((a) => (a === animal ? A.ch : loadImg(`assets/chars/${a}_idle_up.png`))));
    const gap = 15; // 어깨가 닿을 만큼 가깝게
    const list = [];
    let idx = 0;
    groups.forEach((grp, gi) => {
      const cx = ((gi + 0.5) / groups.length) * W + (rr() - 0.5) * 6;
      const gp = rr() * 6; // 한 무리는 같이 들썩인다
      grp.forEach((a, j) => {
        const img = imgs[idx++];
        if (!img) return;
        const mid = grp.length === 3 && j === 1;
        const back = grp.length === 3 && !mid;
        list.push({
          img: backlit(img, back ? 0.55 : 0.62),
          x: Math.round(cx + (j - (grp.length - 1) / 2) * gap),
          y: gy + (mid ? 11 : back ? 7 : 9 + (j % 2)),
          p: gp + j * 0.25,
          back,
        });
      });
    });
    this.watchers = list.sort((a, b) => (a.back === b.back ? 0 : a.back ? -1 : 1));
  }

  /** recs: [{ key, design, mine(=방금 날린 것), ... }] — 화면 안 칸에 겹치지 않게 놓는다 */
  setItems(recs) {
    const { W, H } = this;
    const n = Math.max(1, recs.length);
    const areaH = Math.max(40, H - this.top - this.bottom);
    const cols = Math.max(1, Math.round(Math.sqrt((n * W) / areaH)));
    const rows = Math.ceil(n / cols);
    const cw = W / cols;
    const ch = areaH / rows;
    const cell = Math.min(cw, ch);
    this.items = recs.map((rec, i) => {
      const r = rng(hashStr(rec.key));
      const cx = i % cols;
      const cy = Math.floor(i / cols);
      // 줄마다 반 칸 어긋나게 (벌집 배치)
      const shift = rows > 1 && cy % 2 ? cw * 0.25 : -cw * 0.0;
      return {
        rec,
        key: rec.key,
        x: (cx + 0.5) * cw + shift + (r() - 0.5) * cw * 0.2,
        y: this.top + (cy + 0.5) * ch + (r() - 0.5) * ch * 0.15,
        depth: 0.75 + r() * 0.25,
        p: r() * 6,
        angle: 0.3 + r() * 0.6,
        S: Math.max(6, Math.min(19, cell * 0.3)),
        spr: null,
      };
    });
    this.queue = [...this.items];
  }

  bake(budgetMs = 12) {
    const t0 = performance.now();
    const K = this.hi ? 2 : 1;
    while (this.queue?.length && performance.now() - t0 < budgetMs) {
      const it = this.queue.shift();
      const S = Math.round(it.S * it.depth * K);
      it.spr = lanternSprite(it.rec.design, { S, light: 1, angle: it.angle, elev: 0.18, pad: Math.round(S * 1.1) });
    }
  }

  pos(it) {
    const t = this.t;
    return [it.x + Math.sin(t * 0.4 + it.p) * 3, it.y + Math.sin(t * 0.6 + it.p * 2) * 2.5];
  }

  update(dt) {
    this.t += dt;
    this.bake();
    this.sparks = this.sparks.filter((s) => (s.life -= dt) > 0);
  }

  draw() {
    const { g, W, H, t } = this;
    if (this.backdrop) g.drawImage(this.backdrop, 0, 0);
    else drawSkyBand(g, W, H, 0, H * 1.05);
    drawStars(g, this.stars, 0, H, t, W);
    for (const w of this.watchers || []) {
      const bob = Math.sin(t * 1.3 + w.p) > 0.6 ? -1 : 0;
      g.drawImage(w.img, w.x - 16, w.y - 30 + bob);
    }
    drawSnow(g, this.flakes, W, H, t);
    const K = this.hi ? 2 : 1;
    const hg = this.hi ? this.hi.getContext('2d') : g;
    if (this.hi) hg.clearRect(0, 0, this.hi.width, this.hi.height);
    for (const it of this.items) {
      if (!it.spr) continue;
      const [sx, sy] = this.pos(it);
      it.sx = sx;
      it.sy = sy;
      hg.drawImage(it.spr, Math.round(sx * K - it.spr.width / 2), Math.round(sy * K - it.spr.height / 2));
      if (it.rec.mine) {
        // 방금 날린 풍등: 둘레에 반짝이는 별빛
        const rr = it.spr.width * 0.36;
        for (let k = 0; k < 4; k++) {
          const a = t * 1.2 + (k * Math.PI) / 2;
          if (Math.sin(t * 5 + k * 1.7) < -0.2) continue;
          const px = Math.round(sx * K + Math.cos(a) * rr);
          const py = Math.round(sy * K + Math.sin(a) * rr * 1.1);
          hg.fillStyle = 'rgba(255,230,140,.7)';
          hg.fillRect(px - K, py, 3 * K, K);
          hg.fillRect(px, py - K, K, 3 * K);
        }
      }
    }
  }

  hit(ax, ay) {
    const K = this.hi ? 2 : 1;
    let best = null;
    for (const it of this.items) {
      if (!it.spr || it.sx === undefined) continue;
      if (Math.abs(ax - it.sx) < (it.spr.width / K) * 0.42 && Math.abs(ay - it.sy) < (it.spr.height / K) * 0.42) best = it;
    }
    return best;
  }
}

export { geometry };
