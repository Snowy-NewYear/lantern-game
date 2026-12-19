// 소원 공방 — 화면 흐름과 조작
// 공방 입장 → 모양 → 한지 → 꾸미기 → 소원 적기 → 완성 → 날리기 → 소원의 밤하늘

import { trimPad } from './trim.js';
import { pixIcon } from './icons.js';
import { SHAPES, geometry, TEX_S } from './shapes.js';
import { HANJI, INK, PAPER_CHOICES, hexToRgb, patternAt } from './palette.js';
import { CATEGORIES, MOTIFS, isBand, isPix, isSprite, aspect, pixMain, thumb } from './motifs.js';
import { LIMITS, changeShape, hasAnyPaper, newDesign, sanitizeDesign, uid } from './design.js';
import { LanternView, lanternSprite } from './view.js';
import { drawDesk, drawWindowSnow, drawWorkshop, makeFlakes, drawSkyBand, makeStars, drawStars, drawSnow } from './scenes.js';
import { FlyScene, SkyScene } from './night.js';
import * as store from './store.js';
import { sfx, wind, setSound, startMusic, soundOn } from './audio.js';
import { askMusic, exitToVillage, playerAnimal, playerNick } from './village.js';
import { textBox } from './skin.js';
import { adminCheck, cheerLantern, fetchCheers, fetchNpc, fetchSky, LIFE_MS, saveNpc, shareLantern } from './remote.js';
import { NPC_DEFAULTS, npcList, resetLocalNpc, saveLocalNpc } from './npc.js';
import { npcArt } from './npc-art.js';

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
  npcadmin: { title: '마을 사람 풍등', guide: '관리자 · 고치면 모두에게 보여요' },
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

const DEMO = (() => {
  const d = newDesign('square');
  d.papers = d.papers.map(() => 0); // 아이보리 한지
  const g = geometry('square');
  const H = g.H;
  const tb = g.text;
  const mid = (tb.ty0 + tb.ty1) / 2 / H; // 글자 자리 (가운데 단)
  d.motifs = [
    { id: 'd1', k: 'bd_fan1', x: 0.5, y: tb.ty0 / H - 0.03, z: 1, r: 0, c: MOTIFS.bd_fan1.ink },
    { id: 'd2', k: 'bd_fan1', x: 0.5, y: tb.ty1 / H + 0.04, z: 1, r: 0, c: MOTIFS.bd_fan1.ink },
    { id: 'd3', k: 'plum', x: 0.28, y: 0.22, z: 3, r: 0, c: MOTIFS.plum.ink },
    { id: 'd4', k: 'star', x: 0.72, y: 0.22, z: 3, r: 0, c: MOTIFS.star.ink },
    { id: 'd5', k: 'z_rabbit', x: 0.3, y: 0.82, z: 3, r: 0, c: MOTIFS.z_rabbit.ink },
    { id: 'd6', k: 'plum', x: 0.72, y: 0.82, z: 3, r: 0, c: MOTIFS.plum.ink },
  ];
  d.text = { t: '우리 가족 모두 행복하게 해주세요', on: true, c: 4, size: 1, x: 0.5, y: mid, dir: 'h' };
  return sanitizeDesign({ ...d, v: 2 });
})();

// ───────────────────────── 상태 ─────────────────────────

const S = {
  screen: 'start',
  design: newDesign(),
  visited: new Set(['shape']),
  editing: null, // 보관함에서 다시 꾸미는 풍등 id
  made: Date.now(),
  paperColor: PAPER_CHOICES[2],
  paperTool: 'stick',
  cat: 'seol',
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
  const sw = Math.round(vv ? vv.width : innerWidth);
  const vh = Math.round(vv ? vv.height : innerHeight);
  // 언제나 세로 화면: PC 처럼 넓은 화면에서도 가운데 세로 판만 쓴다
  const vw = Math.min(sw, 480, Math.round(vh * 0.6));
  document.documentElement.style.setProperty('--vvh', `${vh}px`);
  document.documentElement.style.setProperty('--appw', `${vw}px`);
  app.style.width = `${vw}px`;
  app.classList.toggle('boxed', vw < sw);
  const P = Math.max(2, Math.min(4, Math.round(Math.min(vw, vh * 0.6) / 128)));
  L = { vw, vh, P };
  bgC.width = Math.ceil(vw / P);
  bgC.height = Math.ceil(vh / P);
  Object.assign(bgC.style, { width: `${bgC.width * P}px`, height: `${bgC.height * P}px` });
  // 풍등을 그리는 위 캔버스는 화면 픽셀 그대로 (날리기·밤하늘 풍등을 또렷하게)
  // (기기 화소 밀도까지 반영: 레티나 폰에서도 뭉개지지 않게, 최대 2배)
  const dpr = Math.min(2, Math.max(1, Math.round(window.devicePixelRatio || 1)));
  hiC.width = bgC.width * P * dpr;
  hiC.height = bgC.height * P * dpr;
  Object.assign(hiC.style, { width: `${bgC.width * P}px`, height: `${bgC.height * P}px` });
  placeStage();
  bgStatic = null;
  if (scene) scene.resize?.();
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

/** 한지를 모든 면에 붙여야 다음 단계로 (빈 면을 깜빡여 알려 준다) */
function readyToFinish() {
  const fo = geometry(S.design.shape).frameOnly;
  const empty = S.design.papers.map((p, i) => (p < 0 && !fo.has(i) ? i : -1)).filter((i) => i >= 0);
  if (!empty.length) return true;
  toast(`아직 한지를 안 붙인 면이 ${empty.length}개 있어요`);
  if (S.screen === 'paper') {
    view.blink = { faces: new Set(empty), until: clock + 1.6 };
    view.dirty = true;
  }
  return false;
}

function go(screen, opts = {}) {
  const prev = S.screen;
  if (prev === 'fly' || prev === 'sky' || prev === 'box' || prev === 'npcadmin') {
    scene = null;
    wind(false);
  }
  for (const id of ['#flyui', '#skyui', '#skystatus', '#boxgrid', '#npcgrid']) $(id)?.remove();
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
  view.selIdx = -1;
  view.mode = screen === 'shape' ? 'frame' : 'paper';
  // 불은 날리기 화면에서 붙인다 (그 전에는 빛나지 않는다). 시작 화면의 견본 풍등만 불이 켜져 있다
  view.lightTarget = screen === 'start' ? 1 : 0;
  view.light = screen === 'start' ? 1 : 0;
  view.liftTarget = screen === 'done' ? 1 : 0;
  if (screen !== 'done') view.lift = 0;
  // 시작 화면: 왼쪽 비움 · 오른쪽 [X](마을로) / 게임 화면: 왼쪽 ◀ 이전 · 오른쪽 톱니바퀴(설정)
  $('#back').style.visibility = screen === 'start' ? 'hidden' : 'visible';
  $('#back').setAttribute('aria-label', '이전');
  $('#back').textContent = '◀';
  setGear('gear'); // 시작 화면도 오른쪽 위는 설정 (마을로는 아래 버튼)
  closeOverlay();
  renderSteps();
  renderTray();
  if (screen === 'wish') {
    // 아직 글자를 안 썼으면 지금 정면 가운데에 쓰이게
    if (!S.design.text.t.trim()) {
      const box = textBox(geometry(S.design.shape));
      S.design.text.x = box.cx;
      S.design.text.y = box.cy;
    }
    renderWish();
  }
  else panel.replaceChildren();
  $('.start-card')?.remove();
  if (screen === 'start') renderStart();
  if (screen === 'fly') startFly();
  if (screen === 'sky') startSky(opts);
  if (screen === 'box') startBox();
  if (screen === 'npcadmin') startNpcAdmin();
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
  if (s === 'npcadmin') return go('start');
  const i = STEPS.indexOf(s);
  go(i > 0 ? STEPS[i - 1] : 'start');
}
$('#back').onclick = back;

// ───────────────────────── 오른쪽 위: 톱니바퀴(설정) / 시작 화면은 [X] ─────────────────────────

// 다른 마을 게임(연날리기·전 훔쳐먹기)과 같은 11×11 도트 톱니바퀴
const GEAR = '....ooo.... .oo.ooo.oo. .ooooooooo. ..ooooooo.. oooo...oooo oooo...oooo oooo...oooo ..ooooooo.. .ooooooooo. .oo.ooo.oo. ....ooo....'.split(' ');
const gearSvg = () => {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 11 11');
  svg.setAttribute('width', '22');
  svg.setAttribute('height', '22');
  svg.setAttribute('shape-rendering', 'crispEdges');
  GEAR.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (ch !== 'o') return;
      const r = document.createElementNS(ns, 'rect');
      r.setAttribute('x', x);
      r.setAttribute('y', y);
      r.setAttribute('width', 1);
      r.setAttribute('height', 1);
      svg.append(r);
    }),
  );
  return svg;
};
function setGear(kind) {
  const b = $('#gear');
  b.dataset.kind = kind;
  if (kind === 'close') {
    b.replaceChildren('✕');
    b.setAttribute('aria-label', '닫고 마을로 돌아가기');
  } else {
    b.replaceChildren(gearSvg());
    b.setAttribute('aria-label', '설정');
  }
}
$('#gear').onclick = () => {
  sfx.tap();
  if ($('#gear').dataset.kind === 'close') return goVillage();
  openSettings();
};
function goVillage() {
  saveNow();
  if (!exitToVillage()) toast('마을 화면에서 이용해 주세요');
}

// 진동 (진동이 안 되는 기기에서는 아무 일도 없다)
function buzz(pattern) {
  if (!S.settings.vibration) return;
  try {
    navigator.vibrate?.(pattern);
  } catch {}
}

// ── 가운데 창 (설정 · 게임 방법)
function closeOverlay() {
  $('#ovl')?.remove();
}
function overlay(card) {
  closeOverlay();
  const o = el('div', { class: 'ovl', role: 'dialog', 'aria-modal': 'true' }, card);
  o.id = 'ovl';
  app.append(o);
  return o;
}
function switchRow(label, on, onToggle) {
  const b = el('button', { type: 'button', role: 'switch', 'aria-checked': String(on), 'aria-label': `${label} ${on ? '켜짐' : '꺼짐'}`, class: `set-switch${on ? ' is-on' : ''}` }, el('span', { class: 'set-switch__text' }, on ? 'ON' : 'OFF'), el('i', { class: 'set-switch__knob' }));
  b.onclick = onToggle;
  return el('div', { class: 'set-row' }, el('span', { class: 'set-row__label' }, label), b);
}
/** 설정 창: 소리 · 진동 켜기/끄기 → 계속하기 · 마을로 돌아가기 */
function openSettings() {
  const st = S.settings;
  const save = () => {
    store.saveSettings(st);
    openSettings();
  };
  overlay(
    el(
      'div',
      { class: 'v-card settings-card' },
      el('h2', { class: 'card-title' }, '설정'),
      el(
        'div',
        { class: 'set-rows' },
        switchRow('소리', st.sound, () => {
          st.sound = !st.sound;
          setSound(st.sound);
          if (st.sound) {
            startMusic();
            sfx.tap();
          }
          save();
        }),
        switchRow('진동', st.vibration, () => {
          st.vibration = !st.vibration;
          if (st.vibration) buzz(30);
          save();
        }),
      ),
      el(
        'div',
        { class: 'card-actions' },
        el('button', { class: 'btn go', on: { click: () => (sfx.tap(), closeOverlay()) } }, '계속하기'),
        el('button', { class: 'btn', on: { click: () => (sfx.tap(), goVillage()) } }, '마을로 돌아가기'),
      ),
      el('button', { class: 'link-btn', on: { click: () => (sfx.tap(), S.admin ? go('npcadmin') : openAdminLogin()) } }, S.admin ? '관리자: 마을 사람 풍등 고치기' : '관리자'),
    ),
  );
}
/** 게임 방법 */
function openHowTo() {
  const steps = [
    ['모양', '풍등 뼈대를 골라요. 8가지가 있어요.'],
    ['한지', '한지를 골라 면을 눌러 붙여요. 끌면 여러 면에 한 번에! 모든 면을 붙여야 해요.'],
    ['꾸미기', '도장을 눌러 찍고, 끌어서 옮겨요. 크기·돌리기·색도 바꿀 수 있어요.'],
    ['소원', '앞면에 새해 소원을 적어요.'],
    ['날리기', '불꽃 버튼을 꾹 눌러 불을 붙이면 풍등이 하늘로 올라가요.'],
    ['밤하늘', '풍등은 하루 동안 떠 있다가 내려와요. 다른 친구 풍등에 🔥응원도 보내요.'],
  ];
  overlay(
    el(
      'div',
      { class: 'v-card howto-card' },
      el('h2', { class: 'card-title' }, '게임 방법'),
      el('ol', { class: 'howto' }, ...steps.map(([t, d]) => el('li', {}, el('b', {}, t), el('span', {}, d)))),
      el('div', { class: 'card-actions' }, el('button', { class: 'btn go', on: { click: () => (sfx.tap(), closeOverlay()) } }, '알겠어요')),
    ),
  );
}

// 첫 터치에 음악 시작 (마을에서 음악을 꺼 두지 않았다면)
window.addEventListener(
  'pointerdown',
  () => {
    if (S.settings.sound && !S.villageMusicOff) startMusic();
  },
  { once: true },
);

// ───────────────────────── 시작 화면 ─────────────────────────

function renderStart() {
  const draft = S.draft;
  const card = el(
    'div',
    { class: 'start-card', style: { top: `calc(${$('#top').getBoundingClientRect().bottom + 6}px)` } },
    el('div', { class: 'plaque' }, el('b', {}, '소원 공방'), el('span', {}, '새해 소원을 하늘로')),
  );
  app.append(card);
  // [게임 방법] [게임 시작] / [내 풍등] [밤하늘] [마을로]  (오른쪽 위 톱니 = 설정)
  const inner = el('div', { class: 'tray-inner start-tray' });
  const startBtn = el('button', { class: 'btn go', on: { click: () => startMaking(false) } }, '게임 시작');
  inner.append(
    el('div', { class: 'start-actions' }, el('button', { class: 'btn', on: { click: () => (sfx.tap(), openHowTo()) } }, '게임 방법'), startBtn),
    draft ? el('button', { class: 'link-btn', on: { click: () => startMaking(true) } }, '만들던 풍등이 있어요 · 처음부터 새로 만들기') : el('span'),
    el(
      'div',
      { class: 'start-sub' },
      el('button', { class: 'btn navy sm', on: { click: () => ((S.returnTo = 'start'), go('box')) } }, '내 풍등'),
      el('button', { class: 'btn navy sm', on: { click: () => ((S.returnTo = 'start'), go('sky')) } }, '밤하늘'),
      el('button', { class: 'btn navy sm', on: { click: () => (sfx.tap(), goVillage()) } }, '마을로'),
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
    store.clearDraft();
    S.draft = null;
    go('shape');
  } else {
    const d = S.draft;
    S.design = d.design;
    S.visited = new Set(d.visited.length ? d.visited : ['shape']);
    S.editing = d.editing;
    S.made = d.made;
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
    if (!shapeThumbs[sh.id]) {
      // 뼈대 그림을 미리보기 칸(48×50)에 술까지 다 들어가는 해상도로 새로 그린다 (줄이지 않으니 뼈대가 빠지지 않는다)
      let res = 20;
      let spr = null;
      for (; res >= 8; res--) {
        spr = lanternSprite(newDesign(sh.id), { res, px: 1, light: 0, mode: 'frame' });
        if (spr.width <= 48 && spr.height <= 50) break;
      }
      shapeThumbs[sh.id] = spr;
    }
    const cv = el('canvas');
    const src = shapeThumbs[sh.id];
    cv.width = 48;
    cv.height = 50;
    cv.getContext('2d').drawImage(src, Math.round((48 - src.width) / 2), Math.round((50 - src.height) / 2));
    const b = el('button', { class: `shape-card ${S.design.shape === sh.id ? 'on' : ''}`, 'aria-label': `${sh.name}: ${sh.desc}` }, cv, el('span', {}, sh.name));
    b.onclick = () => {
      if (S.design.shape === sh.id) return;
      sfx.wood();
      commit((d) => Object.assign(d, changeShape(d, sh.id)));
      popLantern();
      trayShape();
    };
    grid.append(b);
  }
  tray.replaceChildren(el('div', { class: 'tray-inner' }, grid, el('div', { class: 'row nav-row' }, prevBtn('start'), el('span', { class: 'label grow', style: { textAlign: 'center' } }, geometry(S.design.shape).shape.desc), nextBtn('다음', () => go('paper')))));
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
  // 섬유 가닥 (운용지는 흰 섬유가 또렷하게)
  if (HANJI[i].fib) {
    g.fillStyle = 'rgba(255,255,255,.6)';
    for (let n = 0; n < 7; n++) {
      let x = 1 + rnd() * 19;
      let y = 1 + rnd() * 11;
      const dx = rnd() < 0.5 ? 1 : -1;
      for (let t = 0; t < 3 + rnd() * 3; t++) {
        g.fillRect(Math.round(x), Math.round(y), 1, 1);
        x += dx;
        y += rnd() < 0.4 ? (rnd() < 0.5 ? 1 : -1) : 0;
      }
    }
  } else {
    g.fillStyle = 'rgba(255,255,255,.35)';
    g.fillRect(4, 4, 5, 1);
    g.fillRect(12, 9, 4, 1);
  }
  pieceCache[i] = c;
  return c;
}

function trayPaper() {
  const rows = el('div', { class: 'hanji-rows' });
  // 한지 12장: 6장씩 두 줄 (글자·분류 없이)
  for (let r0 = 0; r0 < PAPER_CHOICES.length; r0 += 6) {
    const row = el('div', { class: 'hanji-row' });
    for (const i of PAPER_CHOICES.slice(r0, r0 + 6)) {
      const h = HANJI[i];
      const cv = el('canvas');
      cv.width = 22;
      cv.height = 14;
      cv.getContext('2d').drawImage(pieceCanvas(i), 0, 0);
      const b = el('button', { class: `piece ${S.paperColor === i && S.paperTool === 'stick' ? 'on' : ''}`, 'aria-label': `${h.name} 한지`, title: h.name }, cv);
      b.onclick = () => {
        S.paperColor = i;
        S.paperTool = 'stick';
        sfx.unfold();
        trayPaper();
      };
      row.append(b);
    }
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
  const fo = geometry(S.design.shape).frameOnly;
  const left = S.design.papers.filter((p, i) => p < 0 && !fo.has(i)).length;
  const nav = el(
    'div',
    { class: 'row nav-row' },
    prevBtn('shape'),
    el('span', { class: 'label grow', style: { textAlign: 'center', fontWeight: 500 } }, left ? `남은 면 ${left}개 · 끌어서 한 번에` : '다 붙였어요! 뒷면도 똑같이'),
    nextBtn('다음', () => readyToFinish() && go('decor')),
  );
  tray.replaceChildren(el('div', { class: 'tray-inner' }, rows, tools, nav));
}

/** 끌며 붙이기: 한 번 끄는 동안 지나간 면들 (되돌리기는 한 번에) */
function paintFace(f) {
  if (!drag || drag.kind !== 'paint' || drag.done.has(f) || geometry(S.design.shape).frameOnly.has(f)) return;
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
    requestAnimationFrame(() => tabBox.querySelector('.on')?.scrollIntoView({ inline: 'nearest', block: 'nearest' }));
    inner.append(el('div', { class: 'row' }, tabBox));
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
    const own = isSprite(m.k);
    inner.append(el('div', { class: 'row', style: { height: '32px' } }, el('span', { class: 'label' }, `${MOTIFS[m.k].name}${own ? ' · 마을 그림 그대로' : ''}`), el('span', { class: 'grow' }), own ? null : inks));
  }
  // 2줄: (평소) 문양 도장들 | (고른 문양) 크기 단계 막대 — 이미 고른 뒤엔 다른 도장을 보이지 않는다
  if (m) inner.append(el('div', { class: 'row size-row' }, sizeSteps(m, isBand(m.k))));
  const list = el('div', { class: 'stamps', style: { height: '68px' } });
  const cat = CATEGORIES.find((c) => c.id === S.cat);
  for (const k of cat.items) {
    const info = MOTIFS[k];
    const cv = thumb(k, INK[info.ink].hex);
    const b = el('button', { class: 'stamp', 'aria-label': `${info.name} 도장` }, el('div', { class: 'face' }, cv), el('span', {}, info.name));
    b.onclick = () => placeMotif(k, b);
    list.append(b);
  }
  // 좌우로 넘기기: 스크롤 막대는 숨기고, 더 넘길 수 있는 쪽에만 < > 버튼
  const arrowL = el('button', { class: 'stamps-arrow l', 'aria-label': '앞 도장 보기' }, '‹');
  const arrowR = el('button', { class: 'stamps-arrow r', 'aria-label': '뒤 도장 보기' }, '›');
  const syncArrows = () => {
    const max = list.scrollWidth - list.clientWidth;
    arrowL.hidden = list.scrollLeft <= 2;
    arrowR.hidden = list.scrollLeft >= max - 2;
  };
  const page = (dir) => {
    sfx.tap();
    list.scrollBy({ left: dir * Math.max(80, list.clientWidth - 70), behavior: 'smooth' });
  };
  arrowL.onclick = () => page(-1);
  arrowR.onclick = () => page(1);
  list.addEventListener('scroll', syncArrows, { passive: true });
  // 마우스 휠(세로)로도 옆으로 넘긴다
  list.addEventListener(
    'wheel',
    (e) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        list.scrollLeft += e.deltaY;
        e.preventDefault();
      }
    },
    { passive: false },
  );
  const wrap = el('div', { class: 'stamps-wrap', style: { display: m ? 'none' : '' } }, list, arrowL, arrowR);
  inner.append(wrap);
  requestAnimationFrame(syncArrows);
  // 3줄: (고른 문양) 크기·회전·복제·삭제 | (평소) 취소·초기화
  if (m) {
    const edit = (fn) => () => {
      commit((d) => fn(d.motifs.find((x) => x.id === m.id), d));
      sfx.tap();
      trayDecor();
    };
    const band = isBand(m.k);
    // 아이콘 버튼 한 줄 (칸을 고르게 나눠 꽉 채운다). 띠는 돌리기·뒤집기가 없다
    const ib = (ico, label, fn, on = false) => el('button', { class: `btn ed ${on ? 'go' : ''}`, 'aria-label': label, title: label, on: { click: fn } }, pixIcon(ico));
    const del = () => (commit((d) => (d.motifs = d.motifs.filter((x) => x.id !== m.id))), (S.sel = null), sfx.paper(), trayDecor());
    inner.append(
      el(
        'div',
        { class: 'row ico-row' },
        band ? null : ib('flipV', '상하 반전', edit((x) => ((x.f = x.f ? 0 : 1), (x.r = (x.r + 180) % 360)))),
        band ? null : ib('flipH', '좌우 반전', edit((x) => (x.f = x.f ? 0 : 1))),
        band ? null : ib('rotL', '왼쪽으로 90도 돌리기', edit((x) => (x.r = (x.r + 270) % 360))),
        band ? null : ib('rotR', '오른쪽으로 90도 돌리기', edit((x) => (x.r = (x.r + 90) % 360))),
        ib('copy', '복사', () => duplicateMotif(m)),
        ib('trash', '삭제', del),
        ib('undo', '되돌리기', undo),
        ib('check', '완료', () => ((S.sel = null), sfx.tap(), trayDecor()), true),
      ),
    );
  } else {
    inner.append(
      el(
        'div',
        { class: 'row' },
        el('button', { class: 'mini', 'aria-label': '실행 취소', on: { click: undo } }, '↶ 취소'),
        el('button', { class: 'mini', on: { click: () => S.design.motifs.length && (commit((d) => (d.motifs = [])), sfx.paper(), trayDecor()) } }, '전체 초기화'),
      ),
    );
  }
  inner.append(el('div', { class: 'row nav-row' }, prevBtn('paper'), el('span', { class: 'label grow', style: { textAlign: 'center' } }, m ? '문양을 끌어서 옮겨요' : '도장을 눌러 찍어요'), nextBtn('다음', () => go('wish'))));
  tray.replaceChildren(inner);
  view.selIdx = m ? S.design.motifs.indexOf(m) : -1;
  view.dirty = true;
}

/** 크기 단계 막대: 크기는 이어지지 않고 단계(도장 5단계·띠 4단계)로만 바뀌니 단계마다 점을 찍어 보여 준다. 누르거나 끌어서 고른다 */
function sizeSteps(m, band) {
  const max = band ? 4 : 5;
  const set = (z) => {
    z = Math.max(1, Math.min(max, z));
    if (z === m.z) return;
    commit((d) => (d.motifs.find((x) => x.id === m.id).z = z), { snap: false });
    m = selMotif() || m;
    paint();
    sfx.tap();
  };
  const bar = el('div', { class: 'steps', role: 'slider', 'aria-label': '크기', 'aria-valuemin': '1', 'aria-valuemax': String(max), tabindex: '0' });
  const fill = el('i', { class: 'steps-fill' });
  bar.append(el('i', { class: 'steps-track' }), fill);
  const dots = [];
  const nums = [];
  for (let z = 1; z <= max; z++) {
    const left = `${((z - 1) / (max - 1)) * 100}%`;
    const d = el('b', { class: 'step', style: { left } });
    d.style.setProperty('--d', `${10 + z * 3}px`); // 단계가 클수록 점도 크게
    dots.push(d);
    // 숫자는 점 크기와 상관없이 한 줄(아래)에 맞춘다
    const n = el('span', { class: 'step-n', style: { left } }, String(z));
    nums.push(n);
    bar.append(d, n);
  }
  function paint() {
    bar.setAttribute('aria-valuenow', String(m.z));
    fill.style.width = `${((m.z - 1) / (max - 1)) * 100}%`;
    dots.forEach((d, i) => {
      d.classList.toggle('on', i + 1 === m.z);
      d.classList.toggle('past', i + 1 < m.z);
      nums[i].classList.toggle('on', i + 1 === m.z);
    });
  }
  const pick = (e) => {
    const r = bar.getBoundingClientRect();
    set(1 + Math.round(((e.clientX - r.left) / r.width) * (max - 1)));
  };
  bar.addEventListener('pointerdown', (e) => {
    snapshot();
    bar.setPointerCapture(e.pointerId);
    pick(e);
  });
  bar.addEventListener('pointermove', (e) => bar.hasPointerCapture(e.pointerId) && pick(e));
  bar.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') (snapshot(), set(m.z + 1));
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') (snapshot(), set(m.z - 1));
  });
  paint();
  return el('div', { class: 'steps-wrap' }, el('span', { class: 'steps-ico' }, '작게'), bar, el('span', { class: 'steps-ico' }, '크게'));
}

function duplicateMotif(m) {
  if (S.design.motifs.length >= LIMITS.MOTIFS) return toast(`문양은 ${LIMITS.MOTIFS}개까지 붙일 수 있어요`);
  const id = uid();
  commit((d) => {
    const src = d.motifs.find((x) => x.id === m.id);
    const band = isBand(src.k);
    d.motifs.push({ ...src, id, x: band ? src.x : Math.min(0.92, src.x + 0.08), y: Math.min(0.95, src.y + (band ? 0.08 : 0.06)) });
  });
  S.sel = id;
  sfx.stamp();
  buzz(18);
  trayDecor();
}

// 한지 번호 → 어울리는 문양 색(INK 번호): 아이보리엔 다홍, 남색엔 황금, 하늘색엔 남색 …
const HARMONY = [0, 7, 3, 7, 0, 3, 2, 5, 1, 0, 0, 1, 5, 1, /* 운용지 18색 */ 0, 1, 0, 6, 0, 0, 7, 0, 7, 3, 7, 3, 2, 3, 1, 6, 3, 0];

/** 정면 가운데에 문양 찍기 (도장: 인주 → 쿵 / 종이: 팔랑 → 착) */
function placeMotif(k, btn) {
  if (!hasAnyPaper(S.design)) return toast('먼저 한지를 붙여 주세요');
  if (S.design.motifs.length >= LIMITS.MOTIFS) return toast(`문양은 ${LIMITS.MOTIFS}개까지 붙일 수 있어요`);
  const g = geometry(S.design.shape);
  const band = isBand(k);
  // 풍등 앞면 전체에 고루: 위·가운데·아래 단을 돌아가며 (띠는 위아래로 쌓인다)
  const tops = g.faceBox.map((b) => b.ty0);
  const top = Math.min(...tops);
  const span = g.baseTy - top;
  const bands = S.design.motifs.filter((x) => isBand(x.k)).length;
  const idxCount = S.design.motifs.filter((x) => !isBand(x.k)).length;
  let u = 0.5;
  let v;
  if (band) v = (top + span * [0.2, 0.8, 0.5, 0.35, 0.65][bands % 5]) / g.H;
  else {
    const spots = [[0.5, 0.5], [0.32, 0.3], [0.68, 0.3], [0.32, 0.72], [0.68, 0.72], [0.5, 0.2], [0.5, 0.84]];
    const [su, sv] = spots[idxCount % spots.length];
    u = su;
    v = (top + span * sv) / g.H;
    // 풍등 밖이면 가운데 쪽으로 당긴다
    const bad = (uu, vv) => { const f = g.face[Math.round(vv * g.H) * g.W + Math.round(uu * g.W)]; return f < 0 || g.noDecor.has(f); };
    for (let k2 = 0; k2 < 8 && bad(u, v); k2++) (u += (0.5 - u) * 0.35), (v += ((top + span * 0.5) / g.H - v) * 0.35);
  }
  // 문양 색: 그림 원래 파스텔 색. 다만 그 자리 한지와 색이 너무 비슷하면 어울리는 먹색으로
  let c0 = MOTIFS[k].ink;
  if (!MOTIFS[k].fixed && !isSprite(k)) {
    const f = g.face[Math.round(Math.max(0.04, Math.min(0.96, v)) * g.H) * g.W + Math.round(u * g.W)];
    const p = f >= 0 ? S.design.papers[f] : -1;
    if (p >= 0 && HARMONY[p] !== undefined) {
      const pc = hexToRgb(HANJI[p].hex);
      const mc = pixMain(k, c0);
      if (Math.hypot(pc[0] - mc[0], pc[1] - mc[1], pc[2] - mc[2]) < 70) c0 = HARMONY[p];
    }
  }
  const m = { id: uid(), k, x: u, y: Math.max(0.04, Math.min(0.96, v)), z: band ? 1 : 3, r: 0, c: c0 };
  const target = view.projectUV(u, m.y);
  const [tx, ty] = view.toClient(target.x, target.y);
  const finish = () => {
    commit((d) => d.motifs.push(m));
    S.sel = m.id;
    trayDecor();
  };
  if (isSprite(k)) paperFx(k, m.c, tx, ty, btn, finish);
  else stampFx(k, m.c, tx, ty, btn, finish);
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
  x -= app.getBoundingClientRect().left; // 넓은 화면에서는 가운데 세로 판 기준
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
        buzz(18);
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
  const appL = app.getBoundingClientRect().left;
  x -= appL;
  const cv = thumb(k, INK[ci].hex);
  cv.className = 'fx-paper';
  const sc = L.P;
  const r = btn?.getBoundingClientRect() || { left: x, top: y + 100, width: 0, height: 0 };
  const sx = r.left + r.width / 2 - appL;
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
  // [다시 날리기]로 온 풍등은 같은 풍등으로 다시 하늘에 올린다
  const keep = prev && (!prev.flown || S.refly === prev.id);
  return { ...(keep ? prev : {}), id: keep ? prev.id : uid(), design: S.design, made: S.made, flown, sid: 0 };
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
        el('button', { class: 'chip', on: { click: centerText } }, '가운데로'),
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
  const box = textBox(geometry(S.design.shape));
  commit((d) => ((d.text.x = box.cx), (d.text.y = box.cy)));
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
  if (pointers.size === 2 && S.screen === 'decor' && selMotif()) {
    // 두 손가락: 크기·회전
    const [a, b] = [...pointers.values()];
    const m = selMotif();
    if (drag?.kind !== 'pinch') snapshot();
    drag = { kind: 'pinch', d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, a0: Math.atan2(b.y - a.y, b.x - a.x), s0: m.z, r0: m.r };
    return;
  }
  if (pointers.size > 1) return;
  drag = { kind: 'pending', x0: e.clientX, y0: e.clientY, lastX: e.clientX, t: performance.now(), ax, ay, moved: false };
  // 한지: 면 위에서 누르면 바로 붙이고, 끌면 지나가는 면마다 붙인다
  if (S.screen === 'paper') {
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
      const tx = hit.tx;
      if (tx >= b.x0 - 2 && tx <= b.x1 + 2 && hit.ty >= b.y0 - 2 && hit.ty <= b.y1 + 2) {
        drag = { kind: 'text', dx: tx / W - S.design.text.x, dy: hit.ty / view.skin.H - S.design.text.y, snapped: false };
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
        x.z = Math.max(1, Math.min(band ? 4 : 5, Math.round(drag.s0 * (d / drag.d0))));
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
    if (!hit) return;
    const nx = Math.max(0.03, Math.min(0.97, hit.tx / view.skin.W - drag.dx));
    const ny = Math.max(0.03, Math.min(0.97, hit.ty / view.skin.H - drag.dy));
    if (!drag.snapped) {
      snapshot();
      drag.snapped = true;
    }
    if (drag.kind === 'motif') commit((dd) => Object.assign(dd.motifs.find((q) => q.id === drag.id), { x: nx, y: ny }), { snap: false });
    else commit((dd) => Object.assign(dd.text, { x: nx, y: ny }), { snap: false });
    return;
  }
  if (drag.kind === 'pending' && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 7) drag.kind = 'none';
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
  buzz([40, 60, 80]);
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
  // 모두의 밤하늘에 올린다 (서버가 없으면 이 기기에만)
  shareLantern({ uid: deviceId(), design: rec.design, nick: playerNick(), animal: playerAnimal() }).then((sid) => {
    if (!sid) return;
    const mine = store.loadMine().find((x) => x.id === rec.id);
    if (mine) store.upsertMine({ ...mine, shared: 1, sid });
  });
  S.refly = null;
  store.clearDraft();
  S.draft = null;
  S.draftLive = false;
  S.editing = null;
  S.justFlown = rec.id;
}

// ───────────────────────── 소원의 밤하늘 (모두의 풍등 + 마을 사람들 풍등) ─────────────────────────

function deviceId() {
  try {
    let id = localStorage.getItem('sv_lamp_uid');
    if (!id) localStorage.setItem('sv_lamp_uid', (id = uid()));
    return id;
  } catch {
    return 'anon';
  }
}

function startSky() {
  tray.replaceChildren();
  const sk = new SkyScene(bgC, hiC);
  scene = sk;
  const topPad = Math.round(($('#top').getBoundingClientRect().bottom + 30) / L.P);
  sk.init(bgC.width, bgC.height, topPad, Math.round(bgC.height * 0.42));
  sk.setBackdrop(playerAnimal());
  wind(true);
  // 풍등은 하루(24시간) 동안 하늘에 떠 있다가 내려온다
  const flown = store.loadMine().filter((r) => r.flown && Date.now() - r.flown < LIFE_MS);
  const status = el('div', { class: 'status', style: { top: `calc(${$('#top').getBoundingClientRect().bottom + 4}px)` } }, '');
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
  // 내 풍등(가운데) → 다른 사람들 (넓은 하늘에 양옆으로 퍼진다)
  const nick = playerNick() || '나';
  const mineItems = flown.slice(0, 20).map((r) => ({ key: r.id, design: r.design, mine: r.id === S.justFlown, local: { ...r, nick, me: true } }));
  // 마을 사람(NPC) 풍등은 늘 떠 있다 (심부름 전/후에 따라 소원이 바뀐다)
  let npcItems = [];
  const setNpc = (ov) => (npcItems = npcList(ov).map((n) => ({ key: `npc_${n.key}`, art: n.key, design: DEMO, local: { npc: true, art: n.key, nick: n.name, key: n.key, design: DEMO, wish: n.wish, done: n.done } })));
  setNpc({});
  let othersNow = [];
  const show = (others) => {
    othersNow = others;
    const items = [...mineItems, ...npcItems, ...others.map((r) => ({ key: r.key, design: r.design, local: r }))];
    sk.setItems(items);
    status.textContent = items.length ? `${items.length}개의 소원이 떠 있어요 · 옆으로 밀어 둘러보기` : '지금 떠 있는 풍등이 없어요 · 옆으로 밀어 둘러보기';
  };
  show([]);
  const me = deviceId();
  fetchNpc().then((ov) => {
    if (scene !== sk || !Object.keys(ov).length) return;
    setNpc(ov);
    show(othersNow);
  });
  fetchSky(120).then((rows) => {
    if (scene !== sk) return;
    const others = rows.filter((r) => r.uid !== me);
    if (others.length) show(others);
  });
  S.justFlown = null;
}

// 밤하늘: 양옆으로 끌어서 둘러보고, 풍등을 누르면 소원을 본다
let skyDrag = null;
bgC.addEventListener('pointerdown', (e) => {
  if (!(scene instanceof SkyScene)) return;
  try {
    bgC.setPointerCapture(e.pointerId);
  } catch {}
  scene.fling(0);
  skyDrag = { id: e.pointerId, x0: e.clientX, x: e.clientX, t: performance.now(), v: 0, moved: false };
});
bgC.addEventListener('pointermove', (e) => {
  if (!skyDrag || e.pointerId !== skyDrag.id || !(scene instanceof SkyScene)) return;
  const k = bgC.width / bgC.getBoundingClientRect().width;
  const dx = (e.clientX - skyDrag.x) * k;
  const now = performance.now();
  if (Math.abs(e.clientX - skyDrag.x0) > 6) skyDrag.moved = true;
  scene.pan(dx);
  skyDrag.v = (dx / Math.max(1, now - skyDrag.t)) * 1000;
  skyDrag.x = e.clientX;
  skyDrag.t = now;
});
const endSky = (e) => {
  if (!skyDrag || e.pointerId !== skyDrag.id) return;
  const d = skyDrag;
  skyDrag = null;
  if (!(scene instanceof SkyScene)) return;
  if (d.moved) {
    if (performance.now() - d.t < 80) scene.fling(d.v);
    return;
  }
  if (e.type !== 'pointerup') return;
  const r = bgC.getBoundingClientRect();
  const it = scene.hit(((e.clientX - r.left) / r.width) * bgC.width, ((e.clientY - r.top) / r.height) * bgC.height);
  if (it) {
    sfx.tap();
    openSheet(it.rec.local);
  }
};
bgC.addEventListener('pointerup', endSky);
bgC.addEventListener('pointercancel', endSky);

// ───────────────────────── 풍등 보기 창 ─────────────────────────

/** 상자(W×H)에 정수 배율 그대로 들어가는 가장 큰 풍등 그림 (줄여서 도트를 뭉개지 않는다) */
function fitSprite(make, W, H, px) {
  for (let S = Math.floor(H / 3); S >= 6; S--) {
    const s = make(S * px, px);
    if (s.width <= W && s.height <= H) return s;
  }
  return make(6, 1);
}

function openSheet(r) {
  fiberBg();
  const sheet = $('#sheet');
  const d = r.design;
  const spr = fitSprite((S0, px) => (r.art ? npcArt(r.art, Math.round(S0 * 2.3), { light: 1, px }) : lanternSprite(d, { S: S0, px, light: r.flown ? 1 : 0, pad: 0 })), 124, 146, 2);
  const cv = el('canvas');
  cv.width = 128;
  cv.height = 150;
  const g = cv.getContext('2d');
  const sc = Math.min(1, 124 / spr.width, 146 / spr.height);
  g.imageSmoothingEnabled = false;
  g.drawImage(spr, Math.round((128 - spr.width * sc) / 2), Math.round((150 - spr.height * sc) / 2), spr.width * sc, spr.height * sc);
  const phrase = r.npc ? `“${r.wish}”` : d.text.on && d.text.t ? `“${d.text.t}”` : '이름 없는 소원';
  const close = () => ((sheet.hidden = true), sheet.replaceChildren());
  const letter = el('div', { class: 'letter' });
  const who = r.npc ? el('span', { class: 'who' }, r.nick, el('em', { class: 'npc-tag' }, 'NPC')) : r.nick ? el('span', { class: 'who' }, r.me ? `${r.nick} (나)` : r.nick) : null;
  const info2 = r.npc ? [el('span', { class: 'life' }, r.done ? '심부름을 도와준 뒤의 소원' : '지금 품고 있는 소원')] : [shapeNameOf(d.shape), el('br'), r.flown ? dateText(r.flown) : '보관 중', r.flown ? el('br') : '', r.flown ? el('span', { class: 'life' }, lifeText(r.flown)) : ''];
  letter.append(el('div', { class: 'sheet-top' }, cv, el('div', {}, who, el('h3', {}, phrase), el('p', {}, ...info2))));
  if (r.npc && S.admin) letter.append(el('div', { class: 'cheer-row' }, el('button', { class: 'btn sm', on: { click: () => (close(), go('npcadmin')) } }, '관리자: 이 풍등 고치기')));
  // 응원(불꽃): 다른 사람 풍등에는 보내기, 내 풍등에는 받은 수
  if (r.flown && !r.npc && (r.sid || !r.me)) letter.append(cheerRow(r));
  const foot = el('div', { class: 'sheet-foot' }, el('button', { class: 'btn navy sm', on: { click: close } }, '닫기'));
  letter.append(foot, plumMark());
  sheet.replaceChildren(letter);
  sheet.hidden = false;
  sheet.onclick = (e) => e.target === sheet && close();
  return foot;
}
const shapeNameOf = (id) => SHAPES.find((s) => s.id === id)?.name ?? '풍등';

/** 남은 시간: 하루 동안 떠 있다가 내려온다 */
function lifeText(flown) {
  const left = flown + LIFE_MS - Date.now();
  if (left <= 0) return '하늘에서 내려왔어요';
  const h = Math.floor(left / 3600000);
  const m = Math.floor((left % 3600000) / 60000);
  return h ? `${h}시간 ${m}분 뒤에 내려와요` : `${m}분 뒤에 내려와요`;
}

// ── 응원(불꽃)
const FLAME = '....o.... ...oo.... ...ooo... ..ooooo.. .oooooo.. .oooyooo. oooyyyooo oooyyyyoo .ooyyyoo. ..ooooo.. ...ooo...'.split(' ');
function flameIcon() {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 9 11');
  svg.setAttribute('width', '18');
  svg.setAttribute('height', '22');
  svg.setAttribute('shape-rendering', 'crispEdges');
  svg.classList.add('flame-ico');
  FLAME.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (ch === '.') return;
      const r = document.createElementNS(ns, 'rect');
      r.setAttribute('x', x);
      r.setAttribute('y', y);
      r.setAttribute('width', 1);
      r.setAttribute('height', 1);
      r.setAttribute('fill', ch === 'y' ? '#ffe27a' : '#ff7a2e');
      svg.append(r);
    }),
  );
  return svg;
}
const cheeredSet = () => {
  try {
    return new Set(JSON.parse(localStorage.getItem('sv_lamp_cheered') || '[]'));
  } catch {
    return new Set();
  }
};
function markCheered(key) {
  const set = cheeredSet();
  set.add(key);
  try {
    localStorage.setItem('sv_lamp_cheered', JSON.stringify([...set].slice(-500)));
  } catch {}
}
function cheerRow(r) {
  const key = r.sid ? `s${r.sid}` : r.key || r.id;
  const count = el('b', { class: 'cheer-n' }, '…');
  let n = 0;
  const setN = (v) => ((n = v), (count.textContent = String(v)));
  if (r.sid) fetchCheers([r.sid]).then((m) => setN(m[r.sid] || 0));
  else setN(0);
  if (r.me) return el('div', { class: 'cheer-row mine' }, flameIcon(), el('span', {}, '받은 응원'), count);
  const done = cheeredSet().has(key);
  const btn = el('button', { class: `btn cheer-btn${done ? ' on' : ''}` }, flameIcon(), el('span', {}, done ? '응원했어요' : '응원하기'), count);
  btn.disabled = done;
  btn.onclick = async () => {
    btn.disabled = true;
    sfx.sparkle();
    buzz(25);
    markCheered(key);
    btn.classList.add('on');
    btn.querySelector('span').textContent = '응원했어요';
    setN(n + 1);
    const b = btn.getBoundingClientRect();
    const a = app.getBoundingClientRect();
    for (let k = 0; k < 6; k++) {
      const sp = el('i', { class: 'cheer-spark', style: { left: `${b.left - a.left + 24 + k * 7}px`, top: `${b.top - a.top}px`, animationDelay: `${k * 60}ms` } });
      app.append(sp);
      setTimeout(() => sp.remove(), 1200);
    }
    if (r.sid) cheerLantern(r.sid, deviceId());
  };
  return el('div', { class: 'cheer-row' }, btn);
}

const dateText = (t) => {
  const d = new Date(t);
  return `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()} 날림`;
};

// ───────────────────────── 내 풍등 (보관함) ─────────────────────────

function startBox() {
  tray.replaceChildren();
  const sk = new SkyScene(bgC);
  sk.init(bgC.width, bgC.height);
  sk.setBackdrop(playerAnimal());
  sk.setItems([]);
  scene = sk;
  const top = $('#top').getBoundingClientRect().bottom + 4;
  const grid = el('div', { class: 'box-list', style: { top: `${top}px`, bottom: '0px' } });
  grid.id = 'boxgrid';
  const list = store.loadMine();
  if (!list.length) grid.append(el('div', { class: 'empty' }, '아직 만든 풍등이 없어요.', el('br'), '소원 공방에서 첫 풍등을 만들어 보세요!', el('br'), el('br'), el('button', { class: 'btn go', on: { click: () => startMaking(true) } }, '만들기')));
  else grid.append(el('div', { class: 'box-count' }, `내 풍등 ${list.length}개`));
  const day = (t) => {
    const d = new Date(t);
    return `${d.getMonth() + 1}월 ${d.getDate()}일`;
  };
  // 한 줄에 하나씩: [그림] 소원 글 / 만든 날 · 상태 [›]
  let i = 0;
  const bakeNext = () => {
    if (scene !== sk || i >= list.length) return;
    const r = list[i++];
    const spr = fitSprite((S0, px) => lanternSprite(r.design, { S: S0, px, light: r.flown ? 1 : 0, pad: 0 }), 44, 52, 1);
    const cv = el('canvas');
    cv.width = 44;
    cv.height = 52;
    const g = cv.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(spr, Math.round((44 - spr.width) / 2), Math.round((52 - spr.height) / 2));
    const left = r.flown ? LIFE_MS - (Date.now() - r.flown) : 0;
    const alive = r.flown && left > 0;
    const st = r.flown ? (alive ? `하늘에 떠 있어요 · ${Math.max(1, Math.ceil(left / 3600000))}시간 남음` : '내려왔어요') : '보관 중';
    const item = el(
      'button',
      { class: `box-row ${alive ? 'alive' : ''}` },
      el('span', { class: 'box-thumb' }, cv),
      el('span', { class: 'box-txt' }, el('b', {}, r.design.text.on && r.design.text.t ? r.design.text.t : '이름 없는 소원'), el('span', {}, `${day(r.made)} 만듦 · ${st}`)),
      el('span', { class: 'box-go' }, '›'),
    );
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
          S.refly = r.flown ? r.id : null; // 같은 풍등을 다시 하늘에 (하루 더)
          S.made = r.made;
          S.visited = new Set(STEPS);
          go('done');
        },
      },
    },
    r.flown ? '다시 날리기' : '날리러 가기',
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

// ───────────────────────── 관리자: 마을 사람(NPC) 풍등 고치기 ─────────────────────────

// 암호는 서버 함수(sv_admin_check)가 확인한다. 서버가 없으면 이 기기에서만 고쳐 볼 수 있다.
try {
  const a = JSON.parse(sessionStorage.getItem('sv_lamp_admin') || 'null');
  if (a && a.code) S.admin = a;
} catch {}

function openAdminLogin() {
  const input = el('input', { class: 'write admin-input', type: 'password', placeholder: '관리자 암호', autocomplete: 'off', maxlength: '64' });
  const msg = el('p', { class: 'admin-msg' }, 'NPC 풍등을 고치려면 관리자 암호를 넣어 주세요.');
  const enter = async () => {
    const code = input.value.trim();
    if (!code) return;
    msg.textContent = '확인하는 중…';
    const r = await adminCheck(code);
    if (r === 'wrong') {
      msg.textContent = '암호가 맞지 않아요.';
      buzz([30, 40, 30]);
      return;
    }
    S.admin = { code, online: r === 'ok' };
    try {
      sessionStorage.setItem('sv_lamp_admin', JSON.stringify(S.admin));
    } catch {}
    closeOverlay();
    toast(r === 'ok' ? '관리자 모드예요' : '서버에 연결되지 않아 이 기기에서만 고쳐져요');
    go('npcadmin');
  };
  input.addEventListener('keydown', (e) => e.key === 'Enter' && enter());
  overlay(
    el(
      'div',
      { class: 'v-card' },
      el('h2', { class: 'card-title' }, '관리자'),
      msg,
      input,
      el('div', { class: 'card-actions' }, el('button', { class: 'btn go', on: { click: enter } }, '들어가기'), el('button', { class: 'btn', on: { click: () => (sfx.tap(), closeOverlay()) } }, '닫기')),
    ),
  );
  setTimeout(() => input.focus(), 50);
}

let npcOverrides = {};
function currentNpc(key) {
  return npcList(npcOverrides).find((n) => n.key === key);
}

function startNpcAdmin() {
  tray.replaceChildren();
  const sk = new SkyScene(bgC);
  sk.init(bgC.width, bgC.height);
  sk.setBackdrop(playerAnimal());
  sk.setItems([]);
  scene = sk;
  const top = $('#top').getBoundingClientRect().bottom + 4;
  const grid = el('div', { class: 'box-grid npc-grid', style: { top: `${top}px`, bottom: '0px' } });
  grid.id = 'npcgrid';
  app.append(grid);
  const draw = () => {
    if (S.screen !== 'npcadmin') return;
    const note = el('div', { class: 'npc-note' }, S.admin?.online ? '고친 내용은 모든 사람의 밤하늘에 보여요.' : '서버에 연결되지 않았어요 · 이 기기에서만 바뀌어요.');
    const cards = npcList(npcOverrides).map((n) => {
      const spr = fitSprite((S0, px) => npcArt(n.key, Math.round(S0 * 2.3), { px }), 56, 60, 1);
      const cv = el('canvas');
      cv.width = 56;
      cv.height = 60;
      const g = cv.getContext('2d');
      const sc = Math.min(1, 56 / spr.width, 60 / spr.height);
      g.imageSmoothingEnabled = false;
      g.drawImage(spr, Math.round((56 - spr.width * sc) / 2), Math.round((60 - spr.height * sc) / 2), spr.width * sc, spr.height * sc);
      return el(
        'div',
        { class: 'npc-card' },
        cv,
        el('div', { class: 'npc-info' }, el('b', {}, n.name, el('em', { class: 'npc-tag' }, n.done ? '심부름 후' : '심부름 전')), el('span', {}, n.wish)),
        el('div', { class: 'npc-btns' }, el('button', { class: 'btn sm', on: { click: () => editNpcText(n.key) } }, '소원 고치기')),
      );
    });
    grid.replaceChildren(note, ...cards);
  };
  draw();
  fetchNpc().then((ov) => {
    npcOverrides = ov;
    draw();
  });
}

async function storeNpc(key, patch) {
  const cur = currentNpc(key);
  const data = { before: cur.before, after: cur.after, ...patch };
  saveLocalNpc(key, data);
  npcOverrides = { ...npcOverrides, [key]: data };
  if (S.admin?.online) {
    const ok = await saveNpc(S.admin.code, key, data);
    toast(ok ? '저장했어요 · 모두의 밤하늘에 보여요' : '서버에 저장하지 못했어요 (이 기기에는 저장됨)');
  } else toast('이 기기에 저장했어요');
}

function editNpcText(key) {
  const n = currentNpc(key);
  const ta = (v) => el('textarea', { class: 'write npc-ta', rows: '2', maxlength: '80' }, v);
  const fBefore = ta(n.before);
  const fAfter = ta(n.after);
  const row = (label, f) => el('label', { class: 'npc-field' }, el('span', {}, label), f);
  overlay(
    el(
      'div',
      { class: 'v-card npc-text-card' },
      el('h2', { class: 'card-title' }, `${n.name}의 소원`),
      row('심부름 전 소원', fBefore),
      row('심부름 후 소원', fAfter),
      el(
        'div',
        { class: 'card-actions' },
        el(
          'button',
          {
            class: 'btn go',
            on: {
              click: async () => {
                await storeNpc(key, { before: fBefore.value.trim(), after: fAfter.value.trim() });
                closeOverlay();
                go('npcadmin');
              },
            },
          },
          '저장',
        ),
        el(
          'button',
          {
            class: 'btn',
            on: {
              click: async () => {
                const d = NPC_DEFAULTS.find((x) => x.key === key);
                resetLocalNpc(key);
                await storeNpc(key, { before: d.before, after: d.after });
                closeOverlay();
                go('npcadmin');
              },
            },
          },
          '처음 기본값으로',
        ),
        el('button', { class: 'btn', on: { click: () => (sfx.tap(), closeOverlay()) } }, '닫기'),
      ),
    ),
  );
}

// 주소에 ?admin 을 붙여 열면 바로 관리자 암호 창
if (/[?&]admin\b/.test(location.search)) setTimeout(() => (S.admin ? go('npcadmin') : openAdminLogin()), 600);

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
  if (S.draft) S.design = S.draft.design;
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
  window.__lamp = { S, view, go, store, scene: () => scene, newDesign, sanitizeDesign, openSheet };
}
boot();
