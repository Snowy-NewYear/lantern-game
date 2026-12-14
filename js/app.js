// 소원 공방 — 화면 흐름과 조작
// 공방 입장 → 모양 → 한지 → 꾸미기 → 소원 적기 → 완성 → 날리기 → 소원의 밤하늘

import { SHAPES, geometry } from './shapes.js';
import { HANJI, INK, hexToRgb, patternAt } from './palette.js';
import { CATEGORIES, MOTIFS, isBand, isSprite, aspect, thumb } from './motifs.js';
import { LIMITS, changeShape, hasAnyPaper, newDesign, sanitizeDesign, uid } from './design.js';
import { LanternView, lanternSprite } from './view.js';
import { angleForU, frontU } from './render.js';
import { drawDesk, drawWindowSnow, drawWorkshop, makeFlakes, drawSkyBand, makeStars, drawStars, drawSnow } from './scenes.js';
import { FlyScene, SkyScene } from './night.js';
import * as store from './store.js';
import { sfx, wind, setSound, startMusic, soundOn } from './audio.js';
import { askMusic, exitToVillage, playerAnimal, playerNick } from './village.js';
import { textBox } from './skin.js';

const $ = (s, r = document) => r.querySelector(s);
const el = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') e.className = v;
    else if (k === 'on') for (const [ev, fn] of Object.entries(v)) e.addEventListener(ev, fn);
    else if (k === 'style') Object.assign(e.style, v);
    else if (v === true) e.setAttribute(k, '');
    else if (v !== false && v != null) e.setAttribute(k, v);
  }
  for (const k of kids.flat()) if (k != null && k !== false) e.append(k.nodeType ? k : document.createTextNode(String(k)));
  return e;
};

const app = $('#app');
const bgC = $('#bg');
const bg = bgC.getContext('2d');
const hiC = $('#hi');
const tray = $('#tray');
const panel = $('#panel');
const view = new LanternView($('#lantern'));

const STEPS = ['shape', 'paper', 'decor', 'wish', 'done'];
const INFO = {
  start: { title: '소원 공방', guide: '새해 소원을 하늘로' },
  shape: { title: '모양 고르기', guide: '원하는 풍등을 골라요', chip: '모양' },
  paper: { title: '한지 붙이기', guide: '풍등에 색을 입혀요', chip: '한지' },
  decor: { title: '풍등 꾸미기', guide: '나만의 문양을 더해요', chip: '꾸미기' },
  wish: { title: '소원 적기', guide: '새해 소원을 담아요', chip: '소원' },
  done: { title: '풍등 완성!', guide: '소원을 하늘로', chip: '완성' },
  fly: { title: '풍등 날리기', guide: '불꽃을 꾹 눌러요' },
  sky: { title: '소원의 밤하늘', guide: '내 소원이 빛나는 곳' },
  box: { title: '내 풍등', guide: '내가 만든 풍등을 다시 봐요' },
};
const PHRASES = [
  ['새해', '올해는 더 많이 웃자'],
  ['새해', '바라는 모든 일이 이루어지길'],
  ['가족', '우리 가족 모두 건강하자'],
  ['가족', '오래오래 함께 행복하자'],
  ['응원', '잘될 거야, 분명히'],
  ['응원', '올해는 꼭 꿈을 이루자'],
  ['감성', '작은 소원이 하늘에 닿기를'],
  ['감성', '우리의 내일은 더 빛나기를'],
  ['재미', '로또 1등 기원'],
  ['재미', '올해는 돈벼락 맞게 해주세요'],
];
const FLY_LINES = ['소원이 이루어지기를', '당신의 새해를 응원해요', '모든 소원이 하늘에 닿기를'];

// ───────────────────────── 시작 화면의 견본 풍등 (완성된 모습) ─────────────────────────

const DEMO_ANGLE = 0.5;
const DEMO = (() => {
  const d = newDesign('square');
  d.papers = d.papers.map(() => 0); // 아이보리 한지
  const fu = frontU('square', DEMO_ANGLE);
  const box = textBox(geometry('square'));
  d.motifs = [
    { id: 'd1', k: 'bd_flower', x: 0, y: box.tvTop + 0.05, s: 0.07, r: 0, c: 0, st: 'stamp' },
    { id: 'd2', k: 'bd_flower', x: 0, y: box.tvBot - 0.05, s: 0.07, r: 0, c: 0, st: 'stamp' },
    { id: 'd3', k: 'plum', x: (fu + 0.25) % 1, y: (box.tvTop + box.tvBot) / 2, s: 0.22, r: 0, c: 0, st: 'stamp' },
    { id: 'd4', k: 'plum', x: (fu + 0.75) % 1, y: (box.tvTop + box.tvBot) / 2, s: 0.22, r: 0, c: 0, st: 'stamp' },
  ];
  d.text = { t: '우리 가족 모두 행복하게 해주세요', on: true, c: 4, size: 1, x: fu, y: (box.tvTop + box.tvBot) / 2, dir: 'h' };
  return sanitizeDesign(d);
})();

// ───────────────────────── 상태 ─────────────────────────

const S = {
  screen: 'start',
  design: newDesign(),
  visited: new Set(['shape']),
  editing: null, // 보관함에서 다시 꾸미는 풍등 id
  made: Date.now(),
  paperColor: 0,
  paperTool: 'stick',
  cat: 'nature',
  style: 'stamp',
  sel: null, // 고른 문양 id
  hist: [],
  draft: null,
  settings: store.loadSettings(),
  returnTo: 'start',
};

setSound(S.settings.sound);
askMusic((on) => {
  if (!on && S.settings.sound) {
    // 마을에서 음악을 꺼 두었으면 배경음악만 쉰다 (효과음은 유지)
    S.villageMusicOff = true;
  }
});

// ───────────────────────── 저장 (작업 복구) ─────────────────────────

let saveTimer = 0;
function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, 300);
}
function saveNow() {
  if (!STEPS.includes(S.screen) && !S.draftLive) return;
  store.saveDraft({
    design: S.design,
    step: STEPS.includes(S.screen) ? S.screen : S.draftStep || 'shape',
    angle: view.angle,
    visited: [...S.visited],
    editing: S.editing,
    made: S.made,
  });
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) saveNow();
});
window.addEventListener('pagehide', saveNow);

// ───────────────────────── 기록(되돌리기) ─────────────────────────

function snapshot() {
  S.hist.push(JSON.stringify(S.design));
  if (S.hist.length > 60) S.hist.shift();
}
function commit(fn, { snap = true } = {}) {
  if (snap) snapshot();
  fn(S.design);
  S.design = sanitizeDesign(S.design);
  view.setDesign(S.design);
  S.draftLive = true;
  persist();
}
function undo() {
  const prev = S.hist.pop();
  if (!prev) return toast('되돌릴 작업이 없어요');
  S.design = sanitizeDesign(JSON.parse(prev));
  if (S.sel && !S.design.motifs.some((m) => m.id === S.sel)) S.sel = null;
  view.setDesign(S.design);
  sfx.wood();
  persist();
  renderTray();
}

// ───────────────────────── 화면 크기 ─────────────────────────

let L = { vw: 390, vh: 800, P: 3 };
function layout() {
  const vv = window.visualViewport;
  const vw = Math.round(vv ? vv.width : innerWidth);
  const vh = Math.round(vv ? vv.height : innerHeight);
  document.documentElement.style.setProperty('--vvh', `${vh}px`);
  const P = Math.max(2, Math.min(4, Math.round(Math.min(vw, vh * 0.6) / 128)));
  L = { vw, vh, P };
  bgC.width = Math.ceil(vw / P);
  bgC.height = Math.ceil(vh / P);
  Object.assign(bgC.style, { width: `${bgC.width * P}px`, height: `${bgC.height * P}px` });
  hiC.width = bgC.width * 2;
  hiC.height = bgC.height * 2;
  Object.assign(hiC.style, { width: `${bgC.width * P}px`, height: `${bgC.height * P}px` });
  placeStage();
  bgStatic = null;
  layoutSkyImage(vw, vh);
  if (scene) scene.resize?.();
}

/**
 * 밤하늘 배경(윷놀이 시작 화면의 마을 그림 761×350)을 화면 아래쪽에 깐다.
 * 세로 화면에서는 가운데만 보이면 한옥이 잘리므로, 왼쪽 한옥·오른쪽 한옥 쪽을 반씩 이어 붙인다.
 */
function layoutSkyImage(vw, vh) {
  const box = $('#skyimg');
  const [l, r] = box.querySelectorAll('i');
  const h = Math.round(Math.min(vh * 0.46, Math.max(vh * 0.36, (vw / 2 / 230) * 350)));
  const w = (761 * h) / 350;
  box.style.setProperty('--skyh', `${h}px`);
  if (w <= vw * 1.15) {
    // 넓은 화면: 그림 한 장을 화면 가득 (윷놀이 시작 화면처럼)
    box.style.setProperty('--skyh', `${vh}px`);
    l.className = 'c';
    l.style.width = '';
    r.style.display = 'none';
  } else {
    l.className = 'l';
    r.style.display = '';
    l.style.width = r.style.width = `${Math.ceil(vw / 2) + 1}px`;
  }
}

/** 풍등이 놓일 자리 = 위 제목 아래 ~ 아래 쟁반 위 */
function placeStage() {
  const top = $('#top').getBoundingClientRect().bottom + (S.screen === 'start' ? 0 : 34);
  let bottom;
  if (S.screen === 'wish') bottom = panel.getBoundingClientRect().top - 4;
  else bottom = tray.offsetHeight ? tray.getBoundingClientRect().top + 2 : L.vh;
  if (S.screen === 'start') {
    const card = $('.start-card');
    const cardBottom = card ? card.getBoundingClientRect().bottom : top;
    view.place({ x: 0, y: cardBottom + 4, w: L.vw, h: Math.max(80, bottom - cardBottom - 4) }, L.P);
  } else {
    const h = Math.max(S.screen === 'wish' ? 90 : 140, bottom - top);
    view.place({ x: 0, y: bottom - h, w: L.vw, h }, L.P);
  }
  const r = view.css;
  const rb = r.y + r.h * 0.55;
  for (const [id, x] of [['#rotL', 6], ['#rotR', L.vw - 40]]) Object.assign($(id).style, { left: `${x}px`, top: `${Math.round(rb - 26)}px` });
  bgStatic = null;
}

// ───────────────────────── 배경 ─────────────────────────

let bgStatic = null;
let winRect = null;
let flakes = null;
let nightStars = null;
function bgKind() {
  if (S.screen === 'wish') return 'desk';
  if (S.screen === 'done') return 'night';
  if (S.screen === 'fly' || S.screen === 'sky' || S.screen === 'box') return 'scene';
  return 'workshop';
}
function drawBg(t) {
  const kind = bgKind();
  if (kind === 'scene') return;
  const W = bgC.width;
  const H = bgC.height;
  if (!bgStatic || bgStatic.kind !== kind || bgStatic.W !== W || bgStatic.H !== H) {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d');
    if (kind === 'workshop') {
      // 작업대 윗면 = 풍등 바닥
      const benchY = Math.round((view.css.y + view.cy * view.px) / L.P);
      const info = drawWorkshop(g, W, H, benchY);
      winRect = info.win;
      flakes = makeFlakes(Math.round(winRect.w * winRect.h * 0.03), winRect.w, winRect.h, 3);
    } else if (kind === 'desk') drawDesk(g, W, H);
    else {
      drawSkyBand(g, W, H, 0, H * 1.05);
      nightStars = makeStars(Math.round(W * H * 0.004), W, H, 21);
      flakes = makeFlakes(Math.round((W * H) / 380), W, H, 6);
    }
    bgStatic = { kind, W, H, c };
  }
  bg.drawImage(bgStatic.c, 0, 0);
  if (kind === 'workshop' && winRect) drawWindowSnow(bg, winRect, t, flakes);
  if (kind === 'night') {
    drawStars(bg, nightStars, 0, H, t, W);
    drawSnow(bg, flakes, W, H, t);
  }
}

// ───────────────────────── 화면 전환 ─────────────────────────

let scene = null; // FlyScene / SkyScene

function setHeader(title, guide) {
  $('#title').textContent = title;
  $('#guide').textContent = guide;
}

function renderSteps() {
  const nav = $('#steps');
  nav.replaceChildren(
    ...STEPS.map((s, i) => {
      const idx = STEPS.indexOf(S.screen);
      const b = el('button', { class: `${s === S.screen ? 'on' : ''} ${i < idx || (S.visited.has(s) && s !== S.screen) ? 'done' : ''}` }, INFO[s].chip);
      b.disabled = !S.visited.has(s) && i > idx;
      b.onclick = () => {
        if (s === S.screen) return;
        if (STEPS.indexOf(s) > STEPS.indexOf('paper') && !readyToFinish()) return;
        sfx.tap();
        go(s);
      };
      return b;
    }),
  );
}

/** 한지를 모든 면에 붙여야 다음 단계로 (빈 면이 정면에 오게 돌려 보여 준다) */
function readyToFinish() {
  const empty = S.design.papers.findIndex((p) => p < 0);
  if (empty < 0) return true;
  const left = S.design.papers.filter((p) => p < 0).length;
  toast(`아직 한지를 안 붙인 면이 ${left}개 있어요`);
  const g = geometry(S.design.shape);
  const u = ((empty % g.n) + 0.5) / g.n;
  if (S.screen === 'paper') {
    let a = angleForU(S.design.shape, u);
    const cur = view.angle;
    while (a - cur > Math.PI) a -= Math.PI * 2;
    while (cur - a > Math.PI) a += Math.PI * 2;
    view.target = a;
  }
  return false;
}

function go(screen, opts = {}) {
  const prev = S.screen;
  if (prev === 'fly' || prev === 'sky' || prev === 'box') {
    scene = null;
    wind(false);
  }
  for (const id of ['#flyui', '#skyui', '#skystatus', '#boxgrid']) $(id)?.remove();
  $('#sheet').hidden = true;
  S.screen = screen;
  app.dataset.screen = screen;
  if (STEPS.includes(screen)) {
    S.visited.add(screen);
    S.draftStep = screen;
  }
  const info = INFO[screen];
  setHeader(info.title, info.guide);
  S.sel = null;
  view.selHit = 0;
  view.selIdx = -1;
  view.mode = screen === 'shape' ? 'frame' : 'paper';
  // 불은 날리기 화면에서 붙인다 (그 전에는 빛나지 않는다). 시작 화면의 견본 풍등만 불이 켜져 있다
  view.lightTarget = screen === 'start' ? 1 : 0;
  view.light = screen === 'start' ? 1 : 0;
  if (screen === 'start') view.angle = DEMO_ANGLE;
  view.elevTarget = screen === 'done' ? 0.17 : screen === 'wish' ? -0.08 : -0.2;
  view.float = screen === 'done' ? 0.1 : 0;
  $('#back').setAttribute('aria-label', screen === 'start' ? '마을로 돌아가기' : '이전');
  $('#back').textContent = screen === 'start' ? '⌂' : '◀';
  const showRot = ['shape', 'paper', 'decor', 'done'].includes(screen);
  $('#rotL').style.display = $('#rotR').style.display = showRot ? 'block' : 'none';
  renderSteps();
  renderTray();
  if (screen === 'wish') {
    // 아직 글자를 안 썼으면 지금 정면 가운데에 쓰이게
    if (!S.design.text.t.trim()) {
      const u = frontU(S.design.shape, view.angle);
      const box = textBox(geometry(S.design.shape));
      S.design.text.x = u;
      S.design.text.y = (box.tvTop + box.tvBot) / 2;
    }
    renderWish();
  }
  else panel.replaceChildren();
  $('.start-card')?.remove();
  if (screen === 'start') renderStart();
  if (screen === 'fly') startFly();
  if (screen === 'sky') startSky(opts);
  if (screen === 'box') startBox();
  view.setDesign(screen === 'start' ? DEMO : S.design);
  requestAnimationFrame(() => {
    placeStage();
    view.dirty = true;
  });
  if (STEPS.includes(screen)) persist();
}

function back() {
  sfx.tap();
  const s = S.screen;
  if (s === 'start') {
    saveNow();
    if (!exitToVillage()) toast('마을 화면에서 이용해 주세요');
    return;
  }
  if (s === 'fly') {
    if (scene?.phase === 'hold') go('done');
    return;
  }
  if (s === 'sky' || s === 'box') return go(S.returnTo === s ? 'start' : S.returnTo || 'start');
  const i = STEPS.indexOf(s);
  go(i > 0 ? STEPS[i - 1] : 'start');
}
$('#back').onclick = back;

$('#snd').onclick = () => {
  S.settings.sound = !S.settings.sound;
  store.saveSettings(S.settings);
  setSound(S.settings.sound);
  $('#snd').classList.toggle('off', !S.settings.sound);
  $('#snd').setAttribute('aria-label', S.settings.sound ? '소리 끄기' : '소리 켜기');
  if (S.settings.sound) {
    startMusic();
    sfx.tap();
  }
};
$('#snd').classList.toggle('off', !S.settings.sound);

// 첫 터치에 음악 시작 (마을에서 음악을 꺼 두지 않았다면)
window.addEventListener(
  'pointerdown',
  () => {
    if (S.settings.sound && !S.villageMusicOff) startMusic();
  },
  { once: true },
);

// 돌리기 버튼: 다음 면이 정면으로
function rotateBy(dir) {
  const g = geometry(S.design.shape);
  const step = (Math.PI * 2) / (g.shape.section.kind === 'round' ? 8 : g.n);
  const cur = view.target ?? view.angle;
  view.target = cur + dir * step;
  view.vel = 0;
  sfx.wood();
}
$('#rotL').onclick = () => rotateBy(-1);
$('#rotR').onclick = () => rotateBy(1);

// ───────────────────────── 시작 화면 ─────────────────────────

function renderStart() {
  const draft = S.draft;
  const card = el(
    'div',
    { class: 'start-card', style: { top: `calc(${$('#top').getBoundingClientRect().bottom + 6}px)` } },
    el('div', { class: 'plaque' }, el('b', {}, '소원 공방'), el('span', {}, '새해 소원을 하늘로')),
  );
  app.append(card);
  const inner = el('div', { class: 'tray-inner' });
  const make = el('button', { class: 'btn go grow', on: { click: () => startMaking(false) } }, draft ? '이어서 만들기' : '만들기');
  const row1 = el('div', { class: 'row' }, make);
  if (draft) row1.append(el('button', { class: 'btn', on: { click: () => startMaking(true) } }, '새로 만들기'));
  inner.append(
    row1,
    el(
      'div',
      { class: 'row' },
      el('button', { class: 'btn navy sm grow', on: { click: () => ((S.returnTo = 'start'), go('box')) } }, '내 풍등'),
      el('button', { class: 'btn navy sm grow', on: { click: () => ((S.returnTo = 'start'), go('sky')) } }, '소원의 밤하늘'),
    ),
  );
  tray.replaceChildren(inner);
}

function startMaking(fresh) {
  sfx.wood();
  if (fresh || !S.draft) {
    S.design = newDesign();
    S.visited = new Set(['shape']);
    S.hist = [];
    S.editing = null;
    S.made = Date.now();
    view.angle = 0.45;
    store.clearDraft();
    S.draft = null;
    go('shape');
  } else {
    const d = S.draft;
    S.design = d.design;
    S.visited = new Set(d.visited.length ? d.visited : ['shape']);
    S.editing = d.editing;
    S.made = d.made;
    view.angle = d.angle;
    S.hist = [];
    go(d.step === 'done' ? 'done' : d.step);
  }
}

// ───────────────────────── 쟁반 (단계별 도구) ─────────────────────────

function renderTray() {
  const s = S.screen;
  tray.className = 'tray';
  if (s === 'shape') trayShape();
  else if (s === 'paper') trayPaper();
  else if (s === 'decor') trayDecor();
  else if (s === 'done') trayDone();
  else if (s === 'start') return; // renderStart
  else tray.replaceChildren();
  requestAnimationFrame(placeStage);
}

function prevBtn(to) {
  return el('button', { class: 'btn', on: { click: () => (sfx.tap(), go(to)) } }, '이전');
}
function nextBtn(label, fn) {
  return el('button', { class: 'btn go', on: { click: fn } }, label);
}

const shapeThumbs = {};
function trayShape() {
  const grid = el('div', { class: 'shapes' });
  for (const sh of SHAPES) {
    if (!shapeThumbs[sh.id]) shapeThumbs[sh.id] = lanternSprite(newDesign(sh.id), { S: 13, light: 0, mode: 'frame', elev: -0.2, angle: 0.45 });
    const cv = el('canvas');
    const src = shapeThumbs[sh.id];
    cv.width = 40;
    cv.height = 46;
    cv.getContext('2d').drawImage(src, Math.round((40 - src.width) / 2), Math.round(46 - src.height));
    const b = el('button', { class: `shape-card ${S.design.shape === sh.id ? 'on' : ''}`, 'aria-label': `${sh.name}: ${sh.desc}` }, cv, el('span', {}, sh.name));
    b.onclick = () => {
      if (S.design.shape === sh.id) return;
      sfx.wood();
      commit((d) => Object.assign(d, changeShape(d, sh.id)));
      view.target = null;
      view.angle = angleForU(sh.id, 0.5 / geometry(sh.id).n) + 0.42;
      popLantern();
      trayShape();
    };
    grid.append(b);
  }
  tray.replaceChildren(el('div', { class: 'tray-inner' }, grid, el('div', { class: 'row' }, prevBtn('start'), el('span', { class: 'label grow', style: { textAlign: 'center' } }, geometry(S.design.shape).shape.desc), nextBtn('다음', () => go('paper')))));
}
function popLantern() {
  const c = view.canvas;
  c.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.06)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' });
}

// 한지 조각 그림
const pieceCache = {};
function pieceCanvas(i) {
  if (pieceCache[i]) return pieceCache[i];
  const c = el('canvas');
  c.width = 22;
  c.height = 14;
  const g = c.getContext('2d');
  const [r, gg, b] = hexToRgb(HANJI[i].hex);
  const seed = (i + 1) * 99;
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let y = 0; y < 14; y++)
    for (let x = 0; x < 22; x++) {
      // 찢은 가장자리
      const edge = (x === 0 || x === 21 ? rnd() < 0.4 : false) || (y === 0 && rnd() < 0.25) || (y === 13 && rnd() < 0.35);
      if (edge) continue;
      const k = rnd() < 0.08 ? 1.08 : rnd() < 0.04 ? 0.92 : 1;
      const shade = y > 10 ? 0.93 : 1;
      const pc = HANJI[i].pattern && patternAt(HANJI[i].pattern, x * 1.6 + 2, y * 1.6 + 2, 1);
      const [pr, pg, pb] = pc || [r, gg, b];
      g.fillStyle = `rgb(${Math.min(255, pr * k * shade)},${Math.min(255, pg * k * shade)},${Math.min(255, pb * k * shade)})`;
      g.fillRect(x, y, 1, 1);
    }
  // 섬유 한 가닥
  g.fillStyle = 'rgba(255,255,255,.35)';
  g.fillRect(4, 4, 5, 1);
  g.fillRect(12, 9, 4, 1);
  pieceCache[i] = c;
  return c;
}

function trayPaper() {
  const rows = el('div', { class: 'hanji-rows' });
  for (const group of ['단색', '문양']) {
    const row = el('div', { class: 'hanji-row' }, el('i', {}, group));
    HANJI.forEach((h, i) => {
      if (h.group !== group) return;
      const cv = el('canvas');
      cv.width = 22;
      cv.height = 14;
      cv.getContext('2d').drawImage(pieceCanvas(i), 0, 0);
      const b = el('button', { class: `piece ${S.paperColor === i && S.paperTool === 'stick' ? 'on' : ''}`, 'aria-label': `${h.name} 한지` }, cv);
      b.onclick = () => {
        S.paperColor = i;
        S.paperTool = 'stick';
        sfx.unfold();
        trayPaper();
      };
      row.append(b);
    });
    rows.append(row);
  }
  const tools = el(
    'div',
    { class: 'row' },
    el('button', { class: `mini ${S.paperTool === 'stick' ? 'on' : ''}`, on: { click: () => ((S.paperTool = 'stick'), sfx.tap(), trayPaper()) } }, '붙이기'),
    el('button', { class: `mini ${S.paperTool === 'peel' ? 'on' : ''}`, on: { click: () => ((S.paperTool = 'peel'), sfx.tap(), trayPaper()) } }, '떼기'),
    el('button', { class: 'mini', on: { click: applyAll } }, '전체 적용'),
    el('button', { class: 'mini', 'aria-label': '실행 취소', on: { click: undo } }, '↶'),
    el('button', { class: 'mini', on: { click: resetPapers } }, '초기화'),
  );
  const left = S.design.papers.filter((p) => p < 0).length;
  const nav = el(
    'div',
    { class: 'row' },
    prevBtn('shape'),
    el('span', { class: 'label grow', style: { textAlign: 'center', fontWeight: 500 } }, left ? `남은 면 ${left}개 · 끌어서 한 번에` : '모든 면을 다 붙였어요!'),
    nextBtn('다음', () => readyToFinish() && go('decor')),
  );
  tray.replaceChildren(el('div', { class: 'tray-inner' }, rows, tools, nav));
}

/** 끌며 붙이기: 한 번 끄는 동안 지나간 면들 (되돌리기는 한 번에) */
function paintFace(f) {
  if (!drag || drag.kind !== 'paint' || drag.done.has(f)) return;
  drag.done.add(f);
  const cur = S.design.papers[f];
  const peel = S.paperTool === 'peel';
  if (peel ? cur < 0 : cur === S.paperColor) return;
  commit((d) => (d.papers[f] = peel ? -1 : S.paperColor), { snap: !drag.snapped });
  drag.snapped = true;
  if (peel) sfx.paper();
  else animateReveal([f], 0, drag.done.size > 1);
}
function applyAll() {
  const faces = S.design.papers.map((_, i) => i);
  commit((d) => (d.papers = d.papers.map(() => S.paperColor)));
  animateReveal(faces, 40);
  toast(`${HANJI[S.paperColor].name} 한지를 모든 면에 붙였어요`);
  trayPaper();
}
function resetPapers() {
  if (!hasAnyPaper(S.design)) return;
  commit((d) => (d.papers = d.papers.map(() => -1)));
  sfx.paper();
  trayPaper();
}
/** 한지가 위에서 아래로 펼쳐지며 붙는다 */
function animateReveal(faces, stagger = 0, quiet = false) {
  if (!quiet) sfx.unfold();
  const t0 = performance.now();
  faces.forEach((f) => (view.reveal[f] = 0));
  const dur = 300;
  const tick = () => {
    const now = performance.now();
    let alive = false;
    faces.forEach((f, i) => {
      const p = Math.max(0, Math.min(1.1, (now - t0 - i * stagger) / dur));
      if (p >= 1.1) delete view.reveal[f];
      else {
        view.reveal[f] = 1 - Math.pow(1 - Math.min(1, p), 2) + (p > 1 ? 0.1 : 0);
        alive = true;
      }
    });
    view.dirty = true;
    if (alive) requestAnimationFrame(tick);
    else if (!quiet) sfx.stick();
  };
  requestAnimationFrame(tick);
}

// ── 꾸미기
const selMotif = () => S.design.motifs.find((m) => m.id === S.sel) || null;

function trayDecor() {
  const m = selMotif();
  const inner = el('div', { class: 'tray-inner' });
  // 1줄: (고르기) 분류 탭 + 도장/종이  |  (고른 문양) 이름 + 색
  if (!m) {
    const tabBox = el('div', { class: 'tabs grow' });
    for (const c of CATEGORIES)
      tabBox.append(el('button', { class: `mini ${S.cat === c.id ? 'on' : ''}`, on: { click: () => ((S.cat = c.id), sfx.tap(), trayDecor()) } }, c.name));
    inner.append(
      el(
        'div',
        { class: 'row' },
        tabBox,
        el(
          'div',
          { class: 'row', style: { gap: '2px' } },
          el('button', { class: `mini ${S.style === 'stamp' ? 'on' : ''}`, on: { click: () => ((S.style = 'stamp'), sfx.tap(), trayDecor()) } }, '도장'),
          el('button', { class: `mini ${S.style === 'paper' ? 'on' : ''}`, on: { click: () => ((S.style = 'paper'), sfx.tap(), trayDecor()) } }, '종이'),
        ),
      ),
    );
  } else {
    const inks = el('div', { class: 'inks', style: { flexWrap: 'nowrap', gap: '4px' } });
    INK.forEach((c, i) =>
      inks.append(
        el('button', {
          class: `ink ${m.c === i ? 'on' : ''}`,
          style: { background: c.hex },
          'aria-label': `${c.name} 색`,
          on: { click: () => (commit((d) => (d.motifs.find((x) => x.id === m.id).c = i)), sfx.ink(), trayDecor()) },
        }),
      ),
    );
    const own = isSprite(m.k) && m.st === 'paper';
    inner.append(el('div', { class: 'row', style: { height: '32px' } }, el('span', { class: 'label' }, `${MOTIFS[m.k].name}${own ? ' · 마을 그림 그대로' : ''}`), el('span', { class: 'grow' }), own ? null : inks));
  }
  // 2줄: 문양 도장들 (늘 보인다 → 빠르게 여러 개 찍기)
  const list = el('div', { class: 'stamps', style: { height: '68px' } });
  const cat = CATEGORIES.find((c) => c.id === S.cat);
  for (const k of cat.items) {
    const info = MOTIFS[k];
    const cv = thumb(k, INK[info.ink].hex, isBand(k) ? 30 : 24, S.style);
    const b = el('button', { class: `stamp ${S.style === 'paper' ? 'paper' : ''}`, 'aria-label': `${info.name} ${S.style === 'stamp' ? '도장' : '종이 문양'}` }, el('div', { class: 'face' }, cv), el('span', {}, info.name));
    b.onclick = () => placeMotif(k, b);
    list.append(b);
  }
  inner.append(list);
  // 3줄: (고른 문양) 크기·회전·복제·삭제 | (평소) 취소·초기화
  if (m) {
    const edit = (fn) => () => {
      commit((d) => fn(d.motifs.find((x) => x.id === m.id), d));
      sfx.tap();
      trayDecor();
    };
    const band = isBand(m.k);
    inner.append(
      el(
        'div',
        { class: 'row', style: { gap: '4px' } },
        sizeSlider(m, band),
        band ? null : el('button', { class: 'mini', 'aria-label': '왼쪽으로 돌리기', on: { click: edit((x) => (x.r = (x.r - 15 + 360) % 360)) } }, '⟲'),
        band ? null : el('button', { class: 'mini', 'aria-label': '오른쪽으로 돌리기', on: { click: edit((x) => (x.r = (x.r + 15) % 360)) } }, '⟳'),
        el('button', { class: 'mini', on: { click: () => duplicateMotif(m) } }, '복제'),
        el('button', { class: 'mini', on: { click: () => (commit((d) => (d.motifs = d.motifs.filter((x) => x.id !== m.id))), (S.sel = null), sfx.paper(), trayDecor()) } }, '삭제'),
        el('button', { class: 'mini', 'aria-label': '실행 취소', on: { click: undo } }, '↶'),
        el('button', { class: 'mini on', on: { click: () => ((S.sel = null), sfx.tap(), trayDecor()) } }, '완료'),
      ),
    );
  } else {
    inner.append(
      el(
        'div',
        { class: 'row' },
        el('button', { class: 'mini', 'aria-label': '실행 취소', on: { click: undo } }, '↶ 취소'),
        el('button', { class: 'mini', on: { click: () => S.design.motifs.length && (commit((d) => (d.motifs = [])), sfx.paper(), trayDecor()) } }, '전체 초기화'),
        el('span', { class: 'grow' }),
        prevBtn('paper'),
        nextBtn('다음', () => go('wish')),
      ),
    );
  }
  tray.replaceChildren(inner);
  view.selIdx = m ? S.design.motifs.indexOf(m) : -1;
  view.dirty = true;
}

/** 크기 조절 막대 (끌면 바로 바뀐다) + 두 손가락으로도 */
function sizeSlider(m, band) {
  const max = band ? 20 : 80;
  const r = el('input', { type: 'range', class: 'size-range', min: '5', max: String(max), step: '1', value: String(Math.round(m.s * 100)), 'aria-label': '크기' });
  r.addEventListener('pointerdown', snapshot);
  r.addEventListener('keydown', snapshot, { once: true });
  r.addEventListener('input', () => commit((d) => (d.motifs.find((x) => x.id === m.id).s = Math.max(0.05, Math.min(max / 100, +r.value / 100))), { snap: false }));
  return el('span', { class: 'row grow', style: { gap: '3px', minWidth: '70px' } }, el('span', { class: 'label' }, '크기'), r);
}

function duplicateMotif(m) {
  if (S.design.motifs.length >= LIMITS.MOTIFS) return toast(`문양은 ${LIMITS.MOTIFS}개까지 붙일 수 있어요`);
  const id = uid();
  commit((d) => {
    const src = d.motifs.find((x) => x.id === m.id);
    const band = isBand(src.k);
    d.motifs.push({ ...src, id, x: (src.x + (band ? 0 : 0.05)) % 1, y: Math.min(0.95, src.y + (band ? 0.08 : 0.06)) });
  });
  S.sel = id;
  sfx.stamp();
  trayDecor();
}

/** 정면 가운데에 문양 찍기 (도장: 인주 → 쿵 / 종이: 팔랑 → 착) */
function placeMotif(k, btn) {
  if (!hasAnyPaper(S.design)) return toast('먼저 한지를 붙여 주세요');
  if (S.design.motifs.length >= LIMITS.MOTIFS) return toast(`문양은 ${LIMITS.MOTIFS}개까지 붙일 수 있어요`);
  const g = geometry(S.design.shape);
  const band = isBand(k);
  let u = frontU(S.design.shape, view.angle);
  // 정면에 한지가 없으면 한지가 있는 면 쪽으로
  const box = textBox(g);
  let tv = band ? box.tvBot - 0.08 : box.tvTop + (box.tvBot - box.tvTop) * 0.4;
  const idxCount = S.design.motifs.filter((x) => !isBand(x.k)).length;
  if (!band) {
    const spots = [[0, 0], [-0.05, -0.2], [0.05, 0.18], [0.05, -0.2], [-0.05, 0.18], [0, 0.32], [0, -0.3]];
    const [du, dv] = spots[idxCount % spots.length];
    u = (u + du + 1) % 1;
    tv += dv * (box.tvBot - box.tvTop);
  }
  const s = band ? 0.07 : 0.2 * (aspect(k).h < 0.7 ? 1.15 : 1);
  const m = { id: uid(), k, x: u, y: Math.max(0.08, Math.min(0.92, tv)), s, r: 0, c: MOTIFS[k].ink, st: S.style };
  const target = view.projectUV(u, m.y);
  const [tx, ty] = view.toClient(target.x, target.y);
  const finish = () => {
    commit((d) => d.motifs.push(m));
    S.sel = m.id;
    trayDecor();
  };
  if (S.style === 'stamp') stampFx(k, m.c, tx, ty, btn, finish);
  else paperFx(k, m.c, tx, ty, btn, finish);
}

function stampBlock(k, color) {
  const c = el('canvas');
  c.width = 20;
  c.height = 24;
  const g = c.getContext('2d');
  // 손잡이
  g.fillStyle = '#9a6a3f';
  g.fillRect(7, 0, 6, 8);
  g.fillStyle = '#c48b55';
  g.fillRect(8, 1, 3, 6);
  // 몸통
  g.fillStyle = '#c48b55';
  g.fillRect(2, 8, 16, 12);
  g.fillStyle = '#e1ad75';
  g.fillRect(2, 8, 16, 2);
  g.fillStyle = '#80522c';
  g.fillRect(16, 10, 2, 10);
  // 인주 묻은 바닥
  g.fillStyle = color;
  g.fillRect(2, 20, 16, 3);
  return c;
}

function stampFx(k, ci, x, y, btn, done) {
  const fx = $('#fx');
  btn?.classList.remove('dip');
  void btn?.offsetWidth;
  btn?.classList.add('dip');
  sfx.ink();
  const blk = stampBlock(k, INK[ci].hex);
  blk.className = 'fx-stamp';
  const sc = L.P * 1.6;
  Object.assign(blk.style, { width: `${20 * sc}px`, height: `${24 * sc}px`, left: `${x - 10 * sc}px`, top: `${y - 24 * sc}px`, transform: 'translateY(-70px)', opacity: '0' });
  fx.append(blk);
  requestAnimationFrame(() => {
    blk.style.opacity = '1';
    blk.style.transform = 'translateY(-30px)';
    setTimeout(() => {
      blk.style.transform = 'translateY(0) scaleY(0.9)';
      setTimeout(() => {
        sfx.stamp();
        done();
        sparks(x, y, 6);
        blk.style.transform = 'translateY(-50px)';
        blk.style.opacity = '0';
        setTimeout(() => blk.remove(), 260);
      }, 150);
    }, 190);
  });
}

function paperFx(k, ci, x, y, btn, done) {
  const fx = $('#fx');
  const cv = thumb(k, INK[ci].hex, 26, 'paper');
  cv.className = 'fx-paper';
  const sc = L.P;
  const r = btn?.getBoundingClientRect() || { left: x, top: y + 100, width: 0, height: 0 };
  const sx = r.left + r.width / 2;
  const sy = r.top + r.height / 2;
  Object.assign(cv.style, { width: `${cv.width * sc}px`, height: `${cv.height * sc}px`, left: `${x - (cv.width * sc) / 2}px`, top: `${y - (cv.height * sc) / 2}px`, transform: `translate(${sx - x}px, ${sy - y}px) rotate(-25deg) scale(.6)` });
  fx.append(cv);
  sfx.unfold();
  requestAnimationFrame(() => {
    cv.style.transform = 'translate(0,0) rotate(6deg) scale(1.08)';
    setTimeout(() => {
      cv.style.transform = 'rotate(0) scale(1)';
      setTimeout(() => {
        sfx.paper();
        done();
        cv.style.opacity = '0';
        setTimeout(() => cv.remove(), 200);
      }, 110);
    }, 320);
  });
}

function sparks(x, y, n = 8) {
  const fx = $('#fx');
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.5;
    const d = 20 + Math.random() * 18;
    const s = el('i', { class: 'fx-spark', style: { left: `${x - 3}px`, top: `${y - 3}px`, '--dx': `${Math.cos(a) * d}px`, '--dy': `${Math.sin(a) * d}px` } });
    s.style.setProperty('--dx', `${Math.cos(a) * d}px`);
    s.style.setProperty('--dy', `${Math.sin(a) * d}px`);
    fx.append(s);
    setTimeout(() => s.remove(), 950);
  }
}

// ── 완성
function trayDone() {
  tray.className = 'tray';
  tray.replaceChildren(
    el(
      'div',
      { class: 'tray-inner' },
      el(
        'div',
        { class: 'row' },
        el('button', { class: 'btn sm grow', on: { click: () => go('decor') } }, '다시 꾸미기'),
        el('button', { class: 'btn sm grow', on: { click: saveToBox } }, '저장하기'),
      ),
      el('button', { class: 'btn go', on: { click: () => go('fly') } }, '풍등 날리기'),
    ),
  );
}

function currentRecord(flown = 0) {
  const prev = S.editing ? store.loadMine().find((r) => r.id === S.editing) : null;
  // 이미 날린 풍등을 고쳤으면 새 풍등으로 남긴다
  const keep = prev && !prev.flown;
  return { id: keep ? prev.id : uid(), design: S.design, made: S.made, flown };
}
function saveToBox() {
  const rec = currentRecord(0);
  const res = store.upsertMine(rec);
  S.editing = rec.id;
  persist();
  sfx.wood();
  toast(res.ok ? '내 풍등에 저장했어요' : '저장 공간이 부족해요');
}

// ───────────────────────── 소원 적기 ─────────────────────────

let fiberUrl = null;
function fiberBg() {
  if (fiberUrl) return fiberUrl;
  const c = el('canvas');
  c.width = 48;
  c.height = 48;
  const g = c.getContext('2d');
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 60; i++) {
    g.fillStyle = rnd() < 0.7 ? 'rgba(255,255,255,.55)' : 'rgba(150,120,80,.14)';
    let x = rnd() * 48;
    let y = rnd() * 48;
    let a = rnd() * 6;
    for (let k = 0; k < 4 + rnd() * 6; k++) {
      g.fillRect(Math.floor(x), Math.floor(y), 1, 1);
      a += (rnd() - 0.5) * 0.8;
      x = (x + Math.cos(a) + 48) % 48;
      y = (y + Math.sin(a) * 0.6 + 48) % 48;
    }
  }
  fiberUrl = `url(${c.toDataURL()})`;
  document.documentElement.style.setProperty('--fiber', fiberUrl);
  return fiberUrl;
}

function plumMark() {
  const c = thumb('plum', '#c7372d', 18);
  c.className = 'plum';
  return c;
}

function renderWish() {
  fiberBg();
  const d = S.design;
  const letter = el('div', { class: 'letter' });
  const tabs = el('div', { class: 'ltabs' }, el('button', { class: 'on' }, '풍등에 적을 한마디'));
  const body = el('div', { class: 'lbody' });
  {
    const t = d.text;
    const count = el('span', { class: 'count' }, `${[...t.t].length}/${LIMITS.PHRASE}`);
    const input = el('input', { class: 'write', type: 'text', maxlength: String(LIMITS.PHRASE), placeholder: '예) 올해도 건강하자', value: t.t, enterkeyhint: 'done', 'aria-label': '풍등에 적을 한마디' });
    let snapT = 0;
    input.addEventListener('input', () => {
      const v = [...input.value].slice(0, LIMITS.PHRASE).join('');
      if (v !== input.value) input.value = v;
      const now = performance.now();
      commit((dd) => ((dd.text.t = v), (dd.text.on = true)), { snap: now - snapT > 1500 });
      snapT = now;
      count.textContent = `${[...v].length}/${LIMITS.PHRASE}`;
      onCheck.checked = true;
    });
    input.addEventListener('keydown', (e) => e.key === 'Enter' && input.blur());
    input.addEventListener('focus', () => setTimeout(() => input.scrollIntoView({ block: 'nearest' }), 300));
    const onCheck = el('input', { type: 'checkbox', checked: t.on });
    onCheck.onchange = () => {
      commit((dd) => (dd.text.on = onCheck.checked));
      sfx.tap();
    };
    const chips = el('div', { class: 'chips' });
    for (const [cat, p] of PHRASES)
      chips.append(
        el(
          'button',
          {
            class: 'chip',
            on: {
              click: () => {
                commit((dd) => ((dd.text.t = p), (dd.text.on = true)));
                input.value = p;
                onCheck.checked = true;
                count.textContent = `${[...p].length}/${LIMITS.PHRASE}`;
                sfx.paper();
              },
            },
          },
          el('b', {}, cat),
          p,
        ),
      );
    const inks = el('div', { class: 'inks ink-row' });
    INK.forEach((c, i) =>
      inks.append(
        el('button', {
          class: `ink ${t.c === i ? 'on' : ''}`,
          style: { background: c.hex },
          'aria-label': `글자 ${c.name}`,
          on: { click: () => (commit((dd) => (dd.text.c = i)), sfx.ink(), renderWish()) },
        }),
      ),
    );
    const seg = (items, cur, fn) => el('div', { class: 'seg' }, ...items.map(([v, label]) => el('button', { class: cur === v ? 'on' : '', on: { click: () => (commit((dd) => fn(dd, v)), sfx.tap(), renderWish()) } }, label)));
    body.append(
      el('label', { class: 'switch' }, onCheck, '풍등에 적기'),
      el('div', { class: 'field' }, input),
      count,
      el('div', { class: 'note' }, '풍등에 적은 한마디는 밤하늘에서 다른 사람도 볼 수 있어요.'),
      el('div', { class: 'label', style: { color: '#6d5a44' } }, '추천 문구'),
      chips,
      el('div', { class: 'field' }, el('i', {}, '글자 색'), inks),
      el('div', { class: 'field' }, el('i', {}, '크기'), seg([[0, '작게'], [1, '보통'], [2, '크게']], t.size, (dd, v) => (dd.text.size = v))),
      el('div', { class: 'field' }, el('i', {}, '쓰기'), seg([['h', '가로'], ['v', '세로']], t.dir, (dd, v) => (dd.text.dir = v))),
      el(
        'div',
        { class: 'field' },
        el('i', {}, '위치'),
        el('span', { class: 'count', style: { textAlign: 'left', flex: 1 } }, '위 풍등의 글자를 끌어서 옮겨요'),
        el('button', { class: 'chip', on: { click: centerText } }, '정면 가운데로'),
      ),
    );
  }
  letter.append(tabs, body, plumMark());
  const foot = el('div', { class: 'panel-foot' }, el('button', { class: 'btn', on: { click: () => go('decor') } }, '이전'), el('button', { class: 'btn go', on: { click: () => readyToFinish() && go('done') } }, '완성'));
  const keepScroll = panel.querySelector('.lbody')?.scrollTop || 0;
  panel.replaceChildren(letter, foot);
  body.scrollTop = keepScroll;
  sizeWishPanel();
}

function centerText() {
  const u = frontU(S.design.shape, view.angle);
  const box = textBox(geometry(S.design.shape));
  commit((d) => ((d.text.x = u), (d.text.y = (box.tvTop + box.tvBot) / 2)));
  sfx.tap();
}

function sizeWishPanel() {
  if (S.screen !== 'wish') return;
  const top = $('#steps').getBoundingClientRect().bottom + 4;
  const avail = L.vh - top;
  const kb = window.visualViewport && window.visualViewport.height < window.innerHeight * 0.8;
  // 키보드가 올라오면 풍등 미리보기를 줄이고 입력칸을 살린다
  const preview = kb ? Math.max(84, Math.min(130, avail * 0.3)) : Math.max(150, Math.min(avail * 0.42, 300));
  panel.style.top = `${top + preview}px`;
  panel.style.bottom = '0px';
  requestAnimationFrame(placeStage);
}

// ───────────────────────── 풍등 조작 (터치) ─────────────────────────

const canvas = view.canvas;
const pointers = new Map();
let drag = null;

canvas.addEventListener('pointerdown', (e) => {
  try {
    canvas.setPointerCapture(e.pointerId);
  } catch {}
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  const [ax, ay] = view.toArt(e.clientX, e.clientY);
  view.target = null;
  if (pointers.size === 2 && S.screen === 'decor' && selMotif()) {
    // 두 손가락: 크기·회전
    const [a, b] = [...pointers.values()];
    const m = selMotif();
    if (drag?.kind !== 'pinch') snapshot();
    drag = { kind: 'pinch', d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, a0: Math.atan2(b.y - a.y, b.x - a.x), s0: m.s, r0: m.r };
    return;
  }
  if (pointers.size > 1) return;
  drag = { kind: 'pending', x0: e.clientX, y0: e.clientY, lastX: e.clientX, t: performance.now(), ax, ay, moved: false };
  // 한지: 면 위에서 누르면 바로 붙이고, 끌면 지나가는 면마다 붙인다
  if (S.screen === 'paper') {
    view.preparePick();
    const f = view.facePick(ax, ay);
    if (f >= 0) {
      drag = { kind: 'paint', done: new Set(), snapped: false };
      paintFace(f);
      return;
    }
  }
  // 문양: 문양을 감싼 네모 안을 누르면 잡힌다 (고른 문양 먼저, 그다음 위에 있는 것부터)
  if (S.screen === 'decor') {
    const list = S.design.motifs.map((m, i) => ({ m, i }));
    list.sort((a, b) => (a.m.id === S.sel ? 1 : 0) - (b.m.id === S.sel ? 1 : 0) || a.i - b.i);
    for (let k = list.length - 1; k >= 0; k--) {
      const { m } = list[k];
      const b = view.motifBox(m);
      if (!b || ax < b.x0 || ax > b.x1 || ay < b.y0 || ay > b.y1) continue;
      if (S.sel !== m.id) {
        S.sel = m.id;
        sfx.tap();
        trayDecor();
      }
      const hit = view.texelAt(ax, ay);
      let dx = 0;
      let dy = 0;
      if (hit) {
        dx = hit.tx / view.skin.W - m.x;
        if (dx > 0.5) dx -= 1;
        if (dx < -0.5) dx += 1;
        dy = hit.ty / view.skin.H - m.y;
      }
      drag = { kind: 'motif', id: m.id, dx, dy, snapped: false };
      return;
    }
  }
  if (S.screen === 'wish' && S.design.text.on && S.design.text.t.trim()) {
    const hit = view.texelAt(ax, ay);
    const b = view.skin.textBounds;
    if (hit && b) {
      const W = view.skin.W;
      let tx = hit.tx;
      if (tx < b.x0 - 6 && tx + W <= b.x1 + 6) tx += W;
      if (tx > b.x1 + 6 && tx - W >= b.x0 - 6) tx -= W;
      if (tx >= b.x0 - 6 && tx <= b.x1 + 6 && hit.ty >= b.y0 - 6 && hit.ty <= b.y1 + 6) {
        let dx = hit.tx / W - S.design.text.x;
        if (dx > 0.5) dx -= 1;
        if (dx < -0.5) dx += 1;
        drag = { kind: 'text', dx, dy: hit.ty / view.skin.H - S.design.text.y, snapped: false };
      }
    }
  }
});

canvas.addEventListener('pointermove', (e) => {
  if (!pointers.has(e.pointerId)) return;
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (!drag) return;
  if (drag.kind === 'pinch' && pointers.size >= 2) {
    const [a, b] = [...pointers.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    const m = selMotif();
    if (!m) return;
    const band = isBand(m.k);
    commit(
      (dd) => {
        const x = dd.motifs.find((q) => q.id === m.id);
        x.s = Math.max(0.05, Math.min(band ? 0.2 : 0.8, drag.s0 * (d / drag.d0)));
        if (!band) x.r = Math.round((drag.r0 + ((ang - drag.a0) * 180) / Math.PI + 360) % 360);
      },
      { snap: false },
    );
    return;
  }
  if (drag.kind === 'paint') {
    const [ax, ay] = view.toArt(e.clientX, e.clientY);
    const f = view.facePick(ax, ay);
    if (f >= 0) paintFace(f);
    return;
  }
  if (drag.kind === 'motif' || drag.kind === 'text') {
    const [ax, ay] = view.toArt(e.clientX, e.clientY);
    const hit = view.texelAt(ax, ay);
    if (!hit || !hit.front) return;
    const nx = (((hit.tx / view.skin.W - drag.dx) % 1) + 1) % 1;
    const ny = Math.max(0.03, Math.min(0.97, hit.ty / view.skin.H - drag.dy));
    if (!drag.snapped) {
      snapshot();
      drag.snapped = true;
    }
    if (drag.kind === 'motif') commit((dd) => Object.assign(dd.motifs.find((q) => q.id === drag.id), { x: nx, y: ny }), { snap: false });
    else commit((dd) => Object.assign(dd.text, { x: nx, y: ny }), { snap: false });
    return;
  }
  // 돌리기
  const dx = e.clientX - drag.lastX;
  if (drag.kind === 'pending' && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 7) drag.kind = 'rotate';
  if (drag.kind === 'rotate') {
    const now = performance.now();
    const k = 2.6 / Math.max(200, view.css.w);
    view.angle += dx * k * Math.PI;
    const dt = Math.max(1, now - drag.t) / 1000;
    view.vel = ((dx * k * Math.PI) / dt) * 0.6;
    drag.t = now;
    view.dirty = true;
  }
  drag.lastX = e.clientX;
});

const endPointer = (e) => {
  pointers.delete(e.pointerId);
  if (!drag) return;
  if (drag.kind === 'pinch') {
    if (pointers.size < 2) {
      drag = null;
      trayDecor();
    }
    return;
  }
  if (drag.kind === 'pending' && e.type === 'pointerup') tapLantern(drag.ax, drag.ay);
  if (drag.kind === 'rotate' && performance.now() - drag.t > 80) view.vel = 0;
  if (drag.kind === 'motif' || drag.kind === 'text') persist();
  if (drag.kind === 'paint') {
    if (drag.done.size) sfx.stick();
    trayPaper();
  }
  drag = null;
};
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);

function tapLantern(ax, ay) {
  if (S.screen === 'decor' && S.sel) {
    S.sel = null;
    trayDecor();
  }
}

// ───────────────────────── 날리기 ─────────────────────────

async function startFly() {
  tray.className = 'tray';
  tray.replaceChildren();
  view.light = 0;
  const others = store
    .loadMine()
    .filter((r) => r.flown)
    .slice(0, 8)
    .map((r) => ({ design: r.design }));
  const fs = new FlyScene(bgC, S.design, others, hiC);
  scene = fs;
  await fs.init(bgC.width, bgC.height, playerAnimal());
  if (scene !== fs) return;
  wind(true);
  // 불꽃을 꾹 누르면 게이지가 차오르며 불이 붙는다. 가득 차면 저절로 날아간다 (떼면 천천히 줄어들 뿐, 실패는 없다)
  const fill = el('i');
  const gauge = el('div', { class: 'gauge', 'aria-hidden': 'true' }, fill);
  const btn = el('button', { class: 'fire-btn', 'aria-label': '꾹 눌러서 풍등에 불 붙이기' }, fireIcon(L.P));
  const ui = el('div', { class: 'sky-ui fly-ui' }, gauge, btn);
  ui.id = 'flyui';
  app.append(ui);
  const HOLD = 2.2;
  let down = false;
  let v = 0;
  let lastTick = 0;
  const press = (e) => {
    e.preventDefault();
    if (fs.phase !== 'hold') return;
    try {
      btn.setPointerCapture(e.pointerId);
    } catch {}
    down = true;
    btn.classList.add('press');
    if (v === 0) sfx.light();
  };
  const lift = () => {
    down = false;
    btn.classList.remove('press');
  };
  btn.addEventListener('pointerdown', press);
  btn.addEventListener('pointerup', lift);
  btn.addEventListener('pointercancel', lift);
  btn.addEventListener('contextmenu', (e) => e.preventDefault());
  fs.uiTick = (dt) => {
    if (fs.phase !== 'hold') return;
    v = down ? Math.min(1, v + dt / HOLD) : Math.max(0, v - dt * 0.5);
    fs.setLight(v);
    fill.style.width = `${v * 100}%`;
    gauge.classList.toggle('on', v > 0);
    if (down && v - lastTick > 0.1) {
      sfx.charge(v);
      lastTick = v;
    }
    if (!down) lastTick = v;
    setHeader('풍등 날리기', v > 0 ? '따뜻한 공기가 차올라요' : '불꽃을 꾹 눌러요');
    if (v >= 1) {
      lift();
      fs.setLit();
      ui.classList.add('lit');
      sfx.bell();
      setTimeout(() => {
        if (scene !== fs) return;
        fs.release();
        launched();
      }, 600);
    }
  };
}

/** 픽셀 불꽃 그림 */
function fireIcon(P) {
  const rows = [
    '.....r......',
    '....rr......',
    '....rrr..r..',
    '...rroor.r..',
    '...rooorrr..',
    '..rrooyorr..',
    '..roooyyor..',
    '.rrooyyyorr.',
    '.rooyywyyor.',
    '.rooywwwyor.',
    '.roooywyoor.',
    '..rrooyoor..',
    '...rrrrrr...',
  ];
  const C = { r: '#c7372d', o: '#f08a2c', y: '#ffd35a', w: '#fff6d0' };
  const c = el('canvas');
  c.width = 12;
  c.height = rows.length;
  const g = c.getContext('2d');
  rows.forEach((r, y) => [...r].forEach((ch, x) => C[ch] && ((g.fillStyle = C[ch]), g.fillRect(x, y, 1, 1))));
  c.style.width = `${12 * P * 1.6}px`;
  c.style.height = `${rows.length * P * 1.6}px`;
  return c;
}

function launched() {
  $('#flyui')?.remove();
  setHeader('풍등 날리기', '');
  sfx.bell(0.2);
  sfx.bell(2.6);
  const line = FLY_LINES[Math.floor(Math.random() * FLY_LINES.length)];
  setTimeout(() => {
    const pop = el('div', { class: 'wish-pop' }, line);
    app.append(pop);
    setTimeout(() => pop.remove(), 3700);
  }, 1200);
  const rec = currentRecord(Date.now());
  store.upsertMine(rec);
  store.clearDraft();
  S.draft = null;
  S.draftLive = false;
  S.editing = null;
  S.justFlown = rec.id;
}

// ───────────────────────── 소원의 밤하늘 (내가 날린 풍등) ─────────────────────────

function startSky() {
  tray.replaceChildren();
  const sk = new SkyScene(bgC, hiC);
  scene = sk;
  const topPad = Math.round(($('#top').getBoundingClientRect().bottom + 30) / L.P);
  sk.init(bgC.width, bgC.height, topPad, Math.round(bgC.height * 0.5));
  wind(true);
  const flown = store.loadMine().filter((r) => r.flown);
  const status = el('div', { class: 'status', style: { top: `calc(${$('#top').getBoundingClientRect().bottom + 4}px)` } }, flown.length ? `${flown.length}개의 소원이 떠 있어요` : '아직 날린 풍등이 없어요');
  status.id = 'skystatus';
  const ui = el(
    'div',
    { class: 'sky-ui' },
    el('button', { class: 'btn go', on: { click: () => ((S.returnTo = 'start'), startMaking(true)) } }, '새 풍등 만들기'),
    el('button', { class: 'btn', on: { click: () => ((S.returnTo = 'sky'), go('box')) } }, '내 풍등'),
    el('button', { class: 'btn navy', on: { click: () => (saveNow(), exitToVillage() || go('start')) } }, '마을로'),
  );
  ui.id = 'skyui';
  app.append(status, ui);
  // 최근에 날린 것부터 한 화면에 (너무 많으면 최근 24개)
  sk.setItems(flown.slice(0, 24).map((r) => ({ key: r.id, design: r.design, mine: r.id === S.justFlown, local: r })));
  S.justFlown = null;
}

// 밤하늘의 풍등 누르기
bgC.addEventListener('pointerup', (e) => {
  if (!(scene instanceof SkyScene)) return;
  const r = bgC.getBoundingClientRect();
  const it = scene.hit(((e.clientX - r.left) / r.width) * bgC.width, ((e.clientY - r.top) / r.height) * bgC.height);
  if (it) {
    sfx.tap();
    openSheet(it.rec.local);
  }
});

// ───────────────────────── 풍등 보기 창 ─────────────────────────

function openSheet(r) {
  fiberBg();
  const sheet = $('#sheet');
  const d = r.design;
  const spr = lanternSprite(d, { S: 38, light: r.flown ? 1 : 0, angle: 0.5, elev: 0.16, pad: 0 });
  const cv = el('canvas');
  cv.width = 128;
  cv.height = 150;
  const g = cv.getContext('2d');
  const sc = Math.min(1, 124 / spr.width, 146 / spr.height);
  g.imageSmoothingEnabled = false;
  g.drawImage(spr, Math.round((128 - spr.width * sc) / 2), Math.round((150 - spr.height * sc) / 2), spr.width * sc, spr.height * sc);
  const phrase = d.text.on && d.text.t ? `“${d.text.t}”` : '이름 없는 소원';
  const close = () => ((sheet.hidden = true), sheet.replaceChildren());
  const letter = el('div', { class: 'letter' });
  letter.append(el('div', { class: 'sheet-top' }, cv, el('div', {}, el('h3', {}, phrase), el('p', {}, shapeNameOf(d.shape), el('br'), r.flown ? dateText(r.flown) : '보관 중'))));
  const foot = el('div', { class: 'sheet-foot' }, el('button', { class: 'btn navy sm', on: { click: close } }, '닫기'));
  letter.append(foot, plumMark());
  sheet.replaceChildren(letter);
  sheet.hidden = false;
  sheet.onclick = (e) => e.target === sheet && close();
  return foot;
}
const shapeNameOf = (id) => SHAPES.find((s) => s.id === id)?.name ?? '풍등';

const dateText = (t) => {
  const d = new Date(t);
  return `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()} 날림`;
};

// ───────────────────────── 내 풍등 (보관함) ─────────────────────────

function startBox() {
  tray.replaceChildren();
  const sk = new SkyScene(bgC);
  sk.init(bgC.width, bgC.height);
  sk.setItems([]);
  scene = sk;
  const top = $('#top').getBoundingClientRect().bottom + 4;
  const grid = el('div', { class: 'box-grid', style: { top: `${top}px`, bottom: '0px' } });
  grid.id = 'boxgrid';
  const list = store.loadMine();
  if (!list.length) grid.append(el('div', { class: 'empty' }, '아직 만든 풍등이 없어요.', el('br'), '소원 공방에서 첫 풍등을 만들어 보세요!', el('br'), el('br'), el('button', { class: 'btn go', on: { click: () => startMaking(true) } }, '만들기')));
  let i = 0;
  const bakeNext = () => {
    if (scene !== sk || i >= list.length) return;
    const r = list[i++];
    const spr = lanternSprite(r.design, { S: 13, light: r.flown ? 1 : 0, angle: 0.5, elev: 0.16, pad: 4 });
    const cv = el('canvas');
    cv.width = 44;
    cv.height = 52;
    const g = cv.getContext('2d');
    const sc = Math.min(1, 44 / spr.width, 52 / spr.height);
    g.imageSmoothingEnabled = false;
    g.drawImage(spr, Math.round((44 - spr.width * sc) / 2), Math.round((52 - spr.height * sc) / 2), spr.width * sc, spr.height * sc);
    const item = el('button', { class: 'box-item' }, cv, el('b', {}, r.design.text.on && r.design.text.t ? r.design.text.t : '이름 없는 소원'), el('span', {}, r.flown ? dateText(r.flown) : '보관 중'));
    item.onclick = () => openBoxSheet(r);
    grid.append(item);
    requestAnimationFrame(bakeNext);
  };
  app.append(grid);
  bakeNext();
}

function openBoxSheet(r) {
  const foot = openSheet(r);
  const closeBtn = foot.lastElementChild;
  const close = () => ($('#sheet').hidden = true);
  const editBtn = el(
    'button',
    {
      class: 'btn sm',
      on: {
        click: () => {
          close();
          S.design = sanitizeDesign(JSON.parse(JSON.stringify(r.design)));
          S.editing = r.id;
          S.made = r.flown ? Date.now() : r.made;
          S.visited = new Set(STEPS);
          S.hist = [];
          go('decor');
        },
      },
    },
    '다시 꾸미기',
  );
  const flyBtn = el(
    'button',
    {
      class: 'btn go sm',
      on: {
        click: () => {
          close();
          S.design = sanitizeDesign(JSON.parse(JSON.stringify(r.design)));
          S.editing = r.id;
          S.made = r.made;
          S.visited = new Set(STEPS);
          go('done');
        },
      },
    },
    r.flown ? '다시 보기' : '날리러 가기',
  );
  let armed = false;
  const delBtn = el(
    'button',
    {
      class: 'btn sm',
      on: {
        click: () => {
          if (!armed) {
            armed = true;
            delBtn.textContent = '한 번 더 누르면 지워요';
            return;
          }
          store.removeMine(r.id);
          close();
          $('#boxgrid')?.remove();
          startBox();
          toast('지웠어요');
        },
      },
    },
    '지우기',
  );
  foot.insertBefore(delBtn, closeBtn);
  foot.insertBefore(editBtn, closeBtn);
  foot.insertBefore(flyBtn, closeBtn);
}

// ───────────────────────── 알림 ─────────────────────────

let toastT = 0;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.hidden = false;
  t.style.animation = 'none';
  void t.offsetWidth;
  t.style.animation = '';
  clearTimeout(toastT);
  toastT = setTimeout(() => (t.hidden = true), 2000);
}

// ───────────────────────── 매 프레임 ─────────────────────────

let last = performance.now();
let clock = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  clock += dt;
  if (scene instanceof FlyScene) {
    scene.update(dt);
    scene.draw();
    if (scene.phase === 'done' && !scene.leaving) {
      scene.leaving = true;
      setTimeout(() => S.screen === 'fly' && go('sky'), 800);
    }
    scene.uiTick?.(dt);
  } else if (scene instanceof SkyScene) {
    scene.update(dt);
    scene.draw();
  } else {
    drawBg(clock);
    const busy = view.step(dt, clock);
    if (busy || drag) view.draw(clock);
  }
  requestAnimationFrame(frame);
}

// ───────────────────────── 시작 ─────────────────────────

async function boot() {
  try {
    await Promise.race([document.fonts.load('700 12px SnowText'), new Promise((r) => setTimeout(r, 1500))]);
  } catch {}
  S.draft = store.loadDraft();
  if (S.draft) {
    S.design = S.draft.design;
    view.angle = S.draft.angle;
  }
  view.setDesign(S.design);
  layout();
  go('start');
  requestAnimationFrame(frame);
  window.visualViewport?.addEventListener('resize', () => {
    layout();
    sizeWishPanel();
  });
  window.addEventListener('resize', () => {
    layout();
    sizeWishPanel();
  });
  // 개발용
  window.__lamp = { S, view, go, store, scene: () => scene, newDesign, sanitizeDesign };
}
boot();
