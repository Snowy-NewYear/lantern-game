// 겨울밤 장면: 풍등 날리기(마을 마당) / 소원의 밤하늘(함께 감상)

import { npcArt, NPC_LANTERNS } from './npc-art.js';
import { drawHanok, drawHorizonGlow, drawRidge, drawSkyBand, drawSnow, drawStars, drawVillageHorizon, horizonReady, makeFlakes, makeStars, nightTint, villageHorizonWidth } from './scenes.js';
import { scenePixel } from './pixel.js';
import { loadMyBack, lookKey } from './look.js';
import { lanternSprite } from './view.js';
import { ANIMALS } from './village.js';
import { geometry } from './shapes.js';
import { rng } from './palette.js';

/** 밤하늘에서 모양별 크기 보정 */
const SKY_SHAPE_SCALE = { flower: 0.78, roof: 0.84, square: 0.86 };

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
  const key = lookKey(animal);
  if (assets && assets.key === key) return assets;
  const [ch, pine, pine2, plum, plum2] = await Promise.all([
    loadMyBack(animal), // 마을에서 입은 옷까지
    loadImg('assets/village/o_tp0.png'),
    loadImg('assets/village/o_pn4.png'),
    loadImg('assets/village/o_tm1.png'),
    loadImg('assets/village/o_tm4.png'),
  ]);
  assets = {
    key,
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
  constructor(canvas, design, others = [], hi = null, mates = []) {
    this.mateDesigns = mates; // 하늘에 먼저 떠 있는 마을 사람 풍등 디자인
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
      const K = this.hi ? Math.max(1, Math.round(this.hi.width / this.c.width)) : 1;
      return { spr: lanternSprite(o.design, { S: Math.round((6 + depth * 6) * 0.8 * K), px: 1, light: 1, pad: 6 * K }), x: r() * W, y: this.worldH - H * (1.05 + r() * 1.1), depth, p: r() * 6, v: 0.6 + r() };
    });
    // 마을 사람 풍등: 처음부터 하늘에 떠 있다 (첫 화면 하늘 곳곳, 천천히 흔들리며 아주 조금씩 올라간다)
    const rm = rng(31 + Math.floor(Math.random() * 1000));
    // 높은 하늘에 떠 있다: 내 풍등이 다 올라간 마지막 화면(월드 맨 위 한 화면)의 빈 곳 4개(손그림 노란 동그라미 자리)
    //  + 그 아래 올라가는 길(첫 화면 맨 위 ~ 마지막 화면 아래) 곳곳. 마을 지붕 높이엔 두지 않는다
    const SPOT = [
      [0.86, 0.17],
      [0.66, 0.34],
      [0.18, 0.45],
      [0.88, 0.64],
      [0.3, 0.86],
      [0.72, 0.98],
      [0.14, 1.12],
      [0.55, 1.22],
      [0.85, 1.32],
      [0.3, 1.42],
      [0.62, 0.62],
      [0.1, 0.22],
    ];
    const spots = SPOT.map((s) => s[0]);
    const yAt = (i) => H * SPOT[i][1]; // 월드 좌표 (0 = 하늘 맨 위)
    const K2 = this.hi ? Math.max(1, Math.round(this.hi.width / this.c.width)) : 1;
    this.mates = this.mateDesigns.slice(0, spots.length).map((d, i) => {
      const depth = 0.35 + rm() * 0.45; // 멀수록 작고 옅다
      return {
        spr: lanternSprite(d, { S: Math.round((4.2 + depth * 3.6) * K2), px: 1, light: 1, pad: 6 * K2 }), // 내 풍등(12.8→7.2)보다 작게
        x: W * spots[i] + (rm() - 0.5) * 8,
        // 위쪽 설명 글자(화면 위 30%쯤) 아래, 마을 지붕 위 하늘에. 양옆 것은 조금 더 높게
        y0: yAt(i) + (rm() - 0.5) * H * 0.04,
        speed: 0.3 + depth * 0.4, // 아주 천천히 올라간다 (자리가 크게 바뀌지 않게)
        depth,
        p: rm() * 6,
      };
    });
    this.lx = W / 2;
    this.ly = this.ground - 36;
    this.lvy = 0;
    this.ready = true;
  }

  buildVillage() {
    const { W, H } = this;
    // 마을 그림 높이: 키 큰 나무(소나무·매화) 꼭대기가 그림 위쪽에서 잘리지 않을 만큼 더 높게
    const base = Math.round(H * 0.62);
    const gy0 = base - Math.round(H * 0.2);
    const tall = Math.max(this.a.pine ? this.a.pine.height + Math.round(H * 0.03) : 0, this.a.plum ? this.a.plum.height + Math.round(H * 0.02) : 0);
    const h = base + Math.max(0, tall - gy0 + 2);
    const c = document.createElement('canvas');
    c.width = W;
    c.height = h;
    const g = c.getContext('2d');
    const gy = h - Math.round(H * 0.2); // 땅 높이 (이 그림 기준)
    // 마을 그림처럼 눈 덮인 산 (해가 다 진 밤 색)
    drawHorizonGlow(g, W, gy - Math.round(H * 0.08), Math.round(H * 0.22), [150, 96, 150], 0.3);
    // 눈꽃마을 배경 그림 그대로 (밤빛)
    drawVillageHorizon(g, W, gy - Math.round(H * 0.06), Math.round(H * 0.26), { dark: 0.7 });
    // 나무 (양쪽 끝, 집 뒤)
    const A = this.a;
    const r = rng(5);
    if (A.pine) g.drawImage(A.pine, -Math.round(A.pine.width * 0.3), gy - A.pine.height - Math.round(H * 0.03)); // 화면 끝에 반쯤 잘려 보이지 않게 더 들여 그린다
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
    const hop = this.phase === 'rise' && this.rise < 0.5 ? -Math.round(Math.sin((this.rise / 0.5) * Math.PI) * 3) : 0;
    if (A.ch && gy - 32 < H && lit > 0.3 && this.phase !== 'rise') scenePixel.glow(g, W / 2, gy - 14, 22, 10, '#ffbe5c', lit, [0.08, 0.08]);
    const held = this.phase !== 'rise' && this.phase !== 'done';
    drawSnow(g, this.flakes, W, H, t);
    // 내 풍등 (겹 캔버스에 두 배 해상도로)
    const K = this.hi ? Math.max(1, Math.round(this.hi.width / this.c.width)) : 1;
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
    // 하늘에 먼저 떠 있는 마을 사람 풍등 (내 풍등 뒤)
    for (const m of this.mates || []) {
      const wy = m.y0 - t * m.speed;
      const y = wy - cam + Math.sin(t * 0.7 + m.p) * 2;
      const x = m.x + Math.sin(t * 0.4 + m.p) * 5;
      if (y < -40 || y > H + 20) continue;
      hg.globalAlpha = Math.min(1, t / 0.8) * (0.6 + m.depth * 0.4);
      hg.drawImage(m.spr, Math.round(x * K - m.spr.width / 2), Math.round(y * K - m.spr.height / 2));
      hg.globalAlpha = 1;
    }
    const S = (held ? 12.8 : Math.max(7.2, 12.8 - this.rise * 0.9)) * K; // 예전의 80% 크기
    const Sq = Math.round(S);
    const key = `${Sq}|${Math.round(lit * 16)}|${lit > 0.2 ? Math.floor(t * 6) % 3 : 0}`;
    if (!this.sprites[key]) {
      if (Object.keys(this.sprites).length > 40) this.sprites = {};
      this.sprites[key] = lanternSprite(this.design, { S: Sq, px: 1, light: lit, time: t, pad: Math.round(18 * K) });
    }
    const spr = this.sprites[key];
    const lyScreen = (held ? gy - 36 : this.ly - cam) * K;
    const lx = (held ? W / 2 : this.lx) * K;
    hg.drawImage(spr, Math.round(lx - spr.width / 2), Math.round(lyScreen - spr.anchorY + 2 * K));
    // 캐릭터는 맨 위 (풍등·쪽지보다 앞): 같은 겹 캔버스에 풍등 다음에 그린다
    if (A.ch && gy - 32 < H) {
      hg.imageSmoothingEnabled = false;
      if (held) {
        hg.fillStyle = '#e9dcc0';
        hg.fillRect((W / 2 - 6) * K, (gy - 34) * K, K, 10 * K);
        hg.fillRect((W / 2 + 5) * K, (gy - 34) * K, K, 10 * K);
      }
      hg.drawImage(A.ch, (Math.round(W / 2 - 16) - A.ch.ox) * K, (gy - 30 + hop - A.ch.oy) * K, A.ch.width * K, A.ch.height * K);
    }
  }
}

// ───────────────────────── 소원의 밤하늘 (내가 날린 풍등들, 한 화면) ─────────────────────────

const hashStr = (str) => {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619) >>> 0;
  return h;
};

export const SKY_SPAN = 3; // 밤하늘은 화면 세 칸 너비 — 양옆으로 밀어서 둘러본다

export class SkyScene {
  constructor(canvas, hi = null, sky = null) {
    this.c = canvas;
    this.sky = sky; // 배경만 고해상도로 그릴 뒤쪽 캔버스 (있으면)
    this.g = canvas.getContext('2d');
    this.hi = hi;
    this.items = [];
    this.t = 0;
    this.sparks = [];
    this.camX = 0;
    this.vel = 0;
  }

  init(W, H, topPad = 30, bottomPad = 60, span = SKY_SPAN) {
    this.W = W;
    this.H = H;
    this.WW = Math.round(W * span); // 세상 너비
    this.top = topPad;
    this.bottom = bottomPad;
    this.flakes = makeFlakes(Math.round((W * H) / 520), W, H, 2);
    this.stars = makeStars(Math.round(this.WW * H * 0.004), this.WW, H * 0.75, 12);
    this.ground = H - Math.max(34, Math.round(H * 0.13)); // 눈밭 높이 (아래 버튼 위)
    this.camX = Math.round((this.WW - W) / 2); // 가운데(내 자리)에서 시작
  }

  /** 끌어서 옮기기 (dx: 화면 픽셀 단위) */
  pan(dx) {
    this.camX = Math.max(0, Math.min(this.WW - this.W, this.camX - dx));
  }
  fling(v) {
    this.vel = v;
  }

  /**
   * 배경: 마을과 같은 겨울밤 — 먼 산, 눈 덮인 소나무·매화나무, 눈밭.
   * 넓은 눈밭 곳곳에 마을 친구들(12지 동물)이 무리 지어 뒷모습으로 풍등을 올려다본다. 내 가족은 가운데.
   */
  async setBackdrop(animal) {
    const { W, H, WW } = this;
    const A = await loadNightAssets(animal);
    await horizonReady;
    const gy = this.ground;
    // 먼 산(하늘·노을·마을 배경 그림)은 천천히 움직이는 뒤 판: 그림 한 장이 다 덮을 만큼만 넓게 (거울 이음매 없음)
    const hzH = Math.round(H * 0.4);
    const tw = Math.floor(villageHorizonWidth(hzH, 0.62));
    this.farP = WW > W ? Math.max(0, Math.min(0.5, (tw - W) / (WW - W))) : 0;
    const FW = Math.ceil(W + (WW - W) * this.farP);
    const paintFar = (g) => {
      g.imageSmoothingEnabled = false;
      drawSkyBand(g, FW, H, 0, H * 1.05);
      // 마을 그림처럼 눈 덮인 산 — 해가 진 뒤의 노을빛이 산 너머에 조금 남은 밤
      drawHorizonGlow(g, FW, gy - Math.round(H * 0.06), Math.round(H * 0.42), [196, 118, 158], 0.36);
      // 눈꽃마을 배경 그림 그대로 (밤빛) — 마을·공방 창밖과 같은 산
      drawVillageHorizon(g, FW, gy + 2, hzH, { dark: 0.62, single: true });
    };
    // 같은 그림을 두 벌: 도트 캔버스용(작게)과 뒤쪽 고해상도 캔버스용(K배, 마을 그림이 또렷하게)
    const paint = (g) => {
      g.imageSmoothingEnabled = false;
      const gy = this.ground;
      const tree = (img, x, yOff = 0, k = 1) => {
        if (!img) return;
        g.globalAlpha = k;
        g.drawImage(img, Math.round(x), Math.round(gy - img.height + yOff));
        g.globalAlpha = 1;
      };
      // 뒤쪽 작은 나무들을 고르게, 앞쪽 큰 나무는 무리 사이사이에
      const tr = rng(77);
      for (let x = 20; x < WW; x += 260 + tr() * 160) tree(tr() < 0.5 ? A.pine2 : A.plum2, x - 40, 5, 0.72); // 그림에 소나무가 있어 듬성듬성
      const bigs = [0, 1]; // 큰 나무는 양 끝에만 (산이 보이게)
      bigs.forEach((f, k) => {
        const img = k % 2 ? A.plum : A.pine;
        if (img) tree(img, f * WW - img.width * 0.5, 8);
      });
      g.fillStyle = '#d9e1f4';
      g.fillRect(0, gy, WW, H - gy);
      g.fillStyle = '#c4cee9';
      const r = rng(31);
      for (let i = 0; i < WW * 0.7; i++) g.fillRect(Math.floor(r() * WW), gy + 2 + Math.floor(r() * (H - gy)), 2 + Math.floor(r() * 5), 1);
      g.fillStyle = '#eef2fd';
      for (let x = 0; x < WW; x++) g.fillRect(x, gy + Math.round(Math.sin(x * 0.07) * 1.5), 1, 2);
    };
    const mk = (w, K, fn) => {
      const cv = document.createElement('canvas');
      cv.width = w * K;
      cv.height = H * K;
      const gg = cv.getContext('2d');
      gg.scale(K, K);
      fn(gg);
      return cv;
    };
    this.backdropHi = null;
    this.farHi = null;
    if (this.sky) {
      const K = Math.max(1, Math.round(this.sky.width / W));
      this.backdropHi = mk(WW, K, paint);
      this.farHi = mk(FW, K, paintFar);
      this.skyK = K;
    }
    this.backdrop = mk(WW, 1, paint);
    this.far = mk(FW, 1, paintFar);

    // 구경하는 친구들: 화면 한 칸마다 무리 2~3개 (연인 2 · 가족 3 · 친구 2~4), 가운데 무리에 나
    const rr = rng(hashStr(animal) + 5);
    const nGroups = Math.max(5, Math.round(WW / 70));
    const mid = Math.floor(nGroups / 2);
    const groups = [];
    for (let gi = 0; gi < nGroups; gi++) {
      const k = gi === mid ? 3 : [2, 3, 2, 4, 1, 3][Math.floor(rr() * 6)];
      const grp = [];
      while (grp.length < k) {
        const a = ANIMALS[Math.floor(rr() * ANIMALS.length)];
        if (!grp.includes(a) && a !== animal) grp.push(a);
      }
      if (gi === mid) grp[1] = animal;
      groups.push({ grp, me: gi === mid });
    }
    const uniq = [...new Set(groups.flatMap((x) => x.grp))];
    const imgMap = {};
    const loaded = await Promise.all(uniq.map((a) => (a === animal ? A.ch : loadImg(`assets/chars/${a}_idle_up.png`))));
    uniq.forEach((a, k) => (imgMap[a] = loaded[k]));
    const gap = 15;
    const list = [];
    groups.forEach(({ grp, me }, gi) => {
      const cx = ((gi + 0.5) / nGroups) * WW + (me ? 0 : (rr() - 0.5) * 22);
      const gp = rr() * 6;
      const far = !me && rr() < 0.35; // 몇 무리는 조금 뒤에 (작은 높이 차이)
      grp.forEach((a, j) => {
        const img = imgMap[a];
        if (!img) return;
        const midJ = grp.length === 3 && j === 1;
        const back = far || (grp.length === 3 && !midJ);
        list.push({
          img: backlit(img, back ? 0.55 : 0.62),
          ox: img.ox || 0,
          oy: img.oy || 0,
          x: Math.round(cx + (j - (grp.length - 1) / 2) * gap),
          y: gy + (far ? 5 : midJ ? 11 : back ? 7 : 9 + (j % 2)),
          p: gp + j * 0.25,
          back,
        });
      });
    });
    this.watchers = list.sort((a, b) => (a.back === b.back ? a.y - b.y : a.back ? -1 : 1));
  }

  /** recs: [{ key, design, mine, center }] — 넓은 하늘 전체에 무작위로 흩어 놓는다 (서로 너무 붙지 않게).
   *  center인 내 풍등은 처음 보이는 화면 한가운데에 먼저 놓는다 */
  setItems(recs) {
    const { WW, H } = this;
    const areaH = Math.max(40, H - this.top - this.bottom);
    const n = Math.max(1, recs.length);
    // 풍등이 많을수록 조금씩 작게, 최소 간격도 그만큼 좁게
    const per = Math.sqrt((WW * areaH) / Math.max(n, 18));
    const S = Math.max(5, Math.min(10.4, per * 0.16)); // 예전의 80% 크기
    const minD = per * 0.78;
    // 가운데 자리를 먼저 맡아 두어 다른 풍등이 겹치지 않게 한다
    const middle = { x: WW / 2, y: this.top + areaH * 0.42 };
    const placed = recs.some((r) => r.center) ? [middle] : [];
    const rnd = rng(hashStr(recs.map((r) => r.key).join('|')) + 3);
    this.items = recs.map((rec) => {
      const r = rng(hashStr(rec.key));
      let best = rec.center ? middle : null;
      let bestD = -1;
      // 여러 자리를 뽑아 보고 이웃과 가장 먼 곳 (충분히 멀면 바로)
      for (let k = 0; k < 24 && !rec.center; k++) {
        const x = S + rnd() * (WW - S * 2);
        const y = this.top + S * 0.6 + rnd() * Math.max(1, areaH - S * 1.6);
        let d = Infinity;
        for (const q of placed) d = Math.min(d, Math.hypot(q.x - x, (q.y - y) * 1.3));
        if (d > bestD) (bestD = d), (best = { x, y });
        if (d >= minD) break;
      }
      if (!rec.center) placed.push(best);
      return {
        rec,
        key: rec.key,
        x: best.x,
        y: best.y,
        depth: 0.8 + r() * 0.2,
        p: r() * 6,
        S,
        spr: null,
      };
    });
    this.queue = [...this.items].sort((a, b) => Math.abs(a.x - this.camX - this.W / 2) - Math.abs(b.x - this.camX - this.W / 2));
  }

  bake(budgetMs = 12) {
    const t0 = performance.now();
    const K = this.hi ? Math.max(1, Math.round(this.hi.width / this.c.width)) : 1;
    while (this.queue?.length && performance.now() - t0 < budgetMs) {
      const it = this.queue.shift();
      // 연꽃등·기와등·사각등은 몸통이 넓어 커 보이므로 조금 작게
      const shp = it.rec.art ? NPC_LANTERNS[it.rec.art]?.shape : it.rec.design?.shape;
      const S = Math.round(it.S * it.depth * K * (SKY_SHAPE_SCALE[shp] || 1));
      // 마을 사람(NPC) 풍등은 직접 그린 그림
      // 화면 해상도 그대로 그린다 (마을 도트로 키우면 그림이 뭉개져서)
      it.spr = it.rec.art ? npcArt(it.rec.art, Math.round(S * 2.3), { pad: Math.round(S * 1.1), px: 1 }) : lanternSprite(it.rec.design, { S, px: 1, light: 1, pad: Math.round(S * 1.1) });
    }
  }

  pos(it) {
    const t = this.t;
    // 하루가 반쯤 지나면 천천히 내려오기 시작해서, 하루가 다 되면 눈밭 가까이까지 (그 뒤엔 하늘에서 사라진다)
    const flown = it.rec.local?.flown || it.rec.flown || 0;
    const f = flown ? (Date.now() - flown) / (24 * 3600 * 1000) : 0;
    const d = Math.max(0, Math.min(1, (f - 0.5) / 0.5));
    const fall = d * d * (this.ground - 26 - it.y);
    return [it.x + Math.sin(t * 0.4 + it.p) * 3, it.y + fall + Math.sin(t * 0.6 + it.p * 2) * 2.5];
  }

  update(dt) {
    this.t += dt;
    if (Math.abs(this.vel) > 2) {
      this.pan(this.vel * dt);
      this.vel *= Math.pow(0.05, dt);
    } else this.vel = 0;
    this.bake();
    this.sparks = this.sparks.filter((s) => (s.life -= dt) > 0);
  }

  draw() {
    const { g, W, H, t } = this;
    const cam = Math.round(this.camX);
    if (this.backdropHi && this.sky) {
      // 배경은 뒤 캔버스에 화면 해상도로, 도트 캔버스는 비워서 별·눈·친구들만
      const sg = this.sky.getContext('2d');
      sg.setTransform(1, 0, 0, 1, 0, 0);
      sg.imageSmoothingEnabled = false;
      sg.drawImage(this.farHi, -Math.round(this.camX * this.farP * this.skyK), 0); // 먼 산은 천천히
      sg.drawImage(this.backdropHi, -Math.round(this.camX * this.skyK), 0);
      g.clearRect(0, 0, W, H);
    } else if (this.backdrop) {
      g.drawImage(this.far, -Math.round(this.camX * this.farP), 0);
      g.drawImage(this.backdrop, -cam, 0);
    }
    else drawSkyBand(g, W, H, 0, H * 1.05);
    g.save();
    g.translate(-cam, 0);
    drawStars(g, this.stars, 0, H, t, this.WW);
    for (const w of this.watchers || []) {
      if (w.x < cam - 20 || w.x > cam + W + 20) continue;
      const bob = Math.sin(t * 1.3 + w.p) > 0.6 ? -1 : 0;
      g.drawImage(w.img, w.x - 16 - w.ox, w.y - 30 - w.oy + bob);
    }
    g.restore();
    drawSnow(g, this.flakes, W, H, t);
    const K = this.hi ? Math.max(1, Math.round(this.hi.width / this.c.width)) : 1;
    const hg = this.hi ? this.hi.getContext('2d') : g;
    if (this.hi) hg.clearRect(0, 0, this.hi.width, this.hi.height);
    for (const it of this.items) {
      const [wx, sy] = this.pos(it);
      it.sx = wx;
      it.sy = sy;
      const sx = wx - this.camX;
      if (!it.spr || sx < -30 || sx > W + 30) continue;
      hg.drawImage(it.spr, Math.round(sx * K - it.spr.width / 2), Math.round(sy * K - it.spr.height / 2));
      if (it.rec.mine) {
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
    // 양옆에 더 있다는 표시 (풍등이 있을 때만 — 내 풍등 목록 화면의 배경에서는 숨긴다)
    if (!this.items?.length) return;
    g.fillStyle = 'rgba(255,240,200,.55)';
    const ay = Math.round(H * 0.45);
    if (this.camX > 2) for (let k = 0; k < 4; k++) g.fillRect(3 + k, ay - k, 1, k * 2 + 1);
    if (this.camX < this.WW - W - 2) for (let k = 0; k < 4; k++) g.fillRect(W - 4 - k, ay - k, 1, k * 2 + 1);
  }

  /** 화면 좌표(ax, ay) → 그 자리의 풍등 */
  hit(ax, ay) {
    const K = this.hi ? Math.max(1, Math.round(this.hi.width / this.c.width)) : 1;
    const wx = ax + this.camX;
    let best = null;
    for (const it of this.items) {
      if (!it.spr || it.sx === undefined) continue;
      if (Math.abs(wx - it.sx) < (it.spr.width / K) * 0.42 && Math.abs(ay - it.sy) < (it.spr.height / K) * 0.42) best = it;
    }
    return best;
  }
}

export { geometry };
