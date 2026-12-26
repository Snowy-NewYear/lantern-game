// 풍등 만들기 (예전 이름: 소원 공방) — 화면 흐름과 조작
// 공방 입장 → 모양 → 한지 → 꾸미기 → 한마디 남기기 → 완성 → 날리기 → 소원의 밤하늘

import { trimPad } from './trim.js';
import { pixIcon } from './icons.js';
import { SHAPES, geometry, TEX_S } from './shapes.js';
import { HANJI, INK, PAPER_CHOICES, hexToRgb, patternAt } from './palette.js';
import { CATEGORIES, MOTIFS, isBand, isPix, isSprite, isColorless, aspect, pixMain, thumb } from './motifs.js';
import { LIMITS, changeShape, hasAnyPaper, newDesign, sanitizeDesign, uid } from './design.js';
import { LanternView, lanternSprite } from './view.js';
import { onHorizon, drawDesk, drawPrep, drawPrepChar, drawPrepDoors, drawPrepLights, drawPrepRack, drawWindowSnow, drawWorkshop, makeFlakes, drawSkyBand, makeStars, drawStars, drawSnow, outsideView, prepSky, PREP_T } from './scenes.js';
import { tagFont } from './tag.js';
import { checkText, checkMessage } from './filter.js';
import { pickReflect, validReflect, phrasesFor } from './reflect.js';
import { TAG, drawTagBody, tagTextCanvas } from './tag.js';
import { FlyScene, SkyScene } from './night.js';
import * as store from './store.js';
import { sfx, wind, setSound, startMusic, soundOn } from './audio.js';
import { loadMyBack, lookKey } from './look.js';
import { askMusic, exitToVillage, playerAnimal, playerNick } from './village.js';
import { textBox } from './skin.js';
import { adminCheck, adminLantern, cheerLantern, cheerNpc, fetchCheers, fetchNpc, fetchNpcCheers, fetchReported, fetchSky, isLoggedIn, LIFE_MS, reportLantern, saveNpc, shareLantern } from './remote.js';
import { NPC_DEFAULTS, npcList, resetLocalNpc, saveLocalNpc } from './npc.js';
import { npcArt, npcDesign } from './npc-art.js';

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
// 창밖 풍경만 따로 고해상도로 (방 그림 뒤, 창 구멍으로 보인다)
const skyC = $('#sky');
const skyG = skyC.getContext('2d');
let skyKey = '';
let hzReady = 0;
onHorizon(() => (hzReady = 1));
const hiC = $('#hi');
const tray = $('#tray');
const panel = $('#panel');
const view = new LanternView($('#lantern'));

// 순서: (준비 연출) → 한마디 남기기 → 모양 → 한지 → 꾸미기 → 완성 → 날리기
const STEPS = ['wish', 'shape', 'paper', 'decor', 'done'];
const INFO = {
  start: { title: '풍등 만들기', guide: '새해 소원을 하늘로' },
  prep: { title: '풍등 만들 준비', guide: '올해의 마지막 해가 져요' },
  shape: { title: '모양 고르기', guide: '원하는 풍등을 골라요', chip: '모양' },
  paper: { title: '한지 붙이기', guide: '풍등에 색을 입혀요', chip: '한지' },
  decor: { title: '풍등 꾸미기', guide: '나만의 문양을 더해요', chip: '꾸미기' },
  wish: { title: '한마디 남기기', guide: '2027년의 소원이나 응원을 쪽지에 남겨요', chip: '한마디' },
  done: { title: '풍등 완성!', guide: '소원을 하늘로', chip: '완성' },
  fly: { title: '풍등 날리기', guide: '불꽃을 꾹 눌러요' },
  sky: { title: '소원의 밤하늘', guide: '내 소원이 빛나는 곳' },
  box: { title: '내 풍등', guide: '내가 만든 풍등을 다시 봐요' },
  npcadmin: { title: '마을 사람 풍등', guide: '관리자 · 고치면 모두에게 보여요' },
};
const FLY_LINES = ['소원이 이루어지기를', '당신의 2027년을 응원합니다.', '모든 소원이 하늘에 닿기를'];
// 하늘에 뜨는 풍등은 최대 30개, 풍등은 하루 3개까지
const SKY_MAX = 30;
const DAILY_MAX = 3;
const DAILY_KEY = 'sv_lamp_daily';
const today = () => new Date().toLocaleDateString('sv-SE'); // YYYY-MM-DD (기기 시간대)
function dailyCount() {
  try {
    const d = JSON.parse(localStorage.getItem(DAILY_KEY) || 'null');
    return d && d.d === today() ? Number(d.n) || 0 : 0;
  } catch {
    return 0;
  }
}
function addDaily() {
  try {
    localStorage.setItem(DAILY_KEY, JSON.stringify({ d: today(), n: dailyCount() + 1 }));
  } catch {}
}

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
  d.text = { t: '우리 가족 모두 행복하게', on: true, c: 4, size: 1, x: 0.5, y: mid, dir: 'h', mode: 'tag' };
  return sanitizeDesign({ ...d, v: 2 });
})();

// ───────────────────────── 상태 ─────────────────────────

const REFLECT_KEY = 'sv_lamp_reflect';
function loadReflect() {
  try {
    const x = JSON.parse(localStorage.getItem(REFLECT_KEY) || 'null');
    return validReflect(x) ? x : null;
  } catch {
    return null;
  }
}
function saveReflect(x) {
  try {
    localStorage.setItem(REFLECT_KEY, JSON.stringify(x));
  } catch {}
}

const S = {
  screen: 'start',
  design: newDesign(),
  visited: new Set(['wish']),
  reflect: loadReflect(), // 이번 풍등의 2026·2027 질문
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
    step: STEPS.includes(S.screen) ? S.screen : S.draftStep || 'wish',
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
  if (S.hist.length > 60) {
    S.hist.shift();
    if (selMark != null) selMark = Math.max(0, selMark - 1);
  }
}

// 문양 하나를 고른 동안(놓기·옮기기·크기·돌리기·색…)의 기록은 [완료]하면 한 칸으로 합친다.
// → 완료 뒤 [↶ 취소]는 그 문양을 놓기(고르기) 전으로 한 번에 돌아간다 (지나온 자리를 하나씩 거치지 않게)
let selMark = null; // 문양을 고르기 시작했을 때의 기록 길이
function endSel() {
  if (S.sel && selMark != null && S.hist.length > selMark + 1) S.hist.length = selMark + 1;
  selMark = null;
  S.sel = null;
  $('#sizepad')?.remove();
}
/** [✕] 취소: 이 문양을 고른(놓은) 뒤 바꾼 것을 모두 버리고 고르기 전으로 (새로 놓은 문양이면 사라진다) */
function cancelSel() {
  if (S.sel && selMark != null && S.hist.length > selMark) {
    S.design = sanitizeDesign(JSON.parse(S.hist[selMark]));
    S.hist.length = selMark;
    view.setDesign(S.design);
    persist();
  }
  selMark = null;
  S.sel = null;
  $('#sizepad')?.remove();
}
/** 문양 고르기 시작. mark = 그 전 기록 길이 (새로 놓을 땐 놓기 전 길이) */
function beginSel(id, mark = S.hist.length) {
  S.sel = id;
  selMark = mark;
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
  if (selMark != null && S.hist.length < selMark) selMark = null; // 고르기 전까지 되돌아갔다
  if (S.sel && !S.design.motifs.some((m) => m.id === S.sel)) (S.sel = null), (selMark = null);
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
  const fullH = Math.round(vv ? vv.height : innerHeight);
  // 언제나 세로 화면: PC 처럼 넓은 화면에서도 가운데 세로 판만 쓴다
  const vw = Math.min(sw, 480, Math.round(fullH * 0.6));
  // 가운데 판(PC·넓은 창)은 폰 비율(390×844 ≈ 1:2.16)보다 길어지지 않게: 아주 긴 창에선 위아래를 비우고 가운데에
  // (폰처럼 판이 화면을 꽉 채울 땐 그대로 전체 높이). 판 안 자리는 모두 판 기준(appY)으로 잰다
  const vh = vw < sw ? Math.min(fullH, Math.round(vw * 2.16)) : fullH;
  document.documentElement.style.setProperty('--vvh', `${vh}px`);
  document.documentElement.style.setProperty('--appt', `${Math.max(0, Math.round((fullH - vh) / 2))}px`);
  document.documentElement.style.setProperty('--appw', `${vw}px`);
  app.style.width = `${vw}px`;
  app.classList.toggle('boxed', vw < sw);
  const P = Math.max(2, Math.min(4, Math.round(Math.min(vw, vh * 0.6) / 128)));
  L = { vw, vh, P };
  app.classList.toggle('narrow', vw < 280); // 아주 좁은 상자(가로로 돌린 폰): [나가기]는 아이콘만
  bgC.width = Math.ceil(vw / P);
  bgC.height = Math.ceil(vh / P);
  Object.assign(bgC.style, { width: `${bgC.width * P}px`, height: `${bgC.height * P}px` });
  // 풍등을 그리는 위 캔버스는 화면 픽셀 그대로 (날리기·밤하늘 풍등을 또렷하게)
  // (기기 화소 밀도까지 반영: 레티나 폰에서도 뭉개지지 않게, 최대 2배)
  const dpr = Math.min(2, Math.max(1, Math.round(window.devicePixelRatio || 1)));
  hiC.width = bgC.width * P * dpr;
  hiC.height = bgC.height * P * dpr;
  Object.assign(hiC.style, { width: `${bgC.width * P}px`, height: `${bgC.height * P}px` });
  skyC.width = bgC.width * P * dpr;
  skyC.height = bgC.height * P * dpr;
  Object.assign(skyC.style, { width: `${bgC.width * P}px`, height: `${bgC.height * P}px` });
  skyKey = '';
  placeStage();
  bgStatic = null;
  if (scene) scene.resize?.();
}

/** 화면 좌표(clientY) → 가운데 판 안 좌표 (긴 PC 창에선 판이 위아래 가운데에 놓인다) */
function appY(y) {
  return y - app.getBoundingClientRect().top;
}
/** 요소의 위·아래 끝을 판 안 좌표로 */
function relTop(e) {
  return appY(e.getBoundingClientRect().top);
}
function relBottom(e) {
  return appY(e.getBoundingClientRect().bottom);
}

/** 풍등이 놓일 자리 = 위 제목 아래 ~ 아래 쟁반 위 */
function placeStage() {
  const top = relBottom($('#top')) + 34;
  let bottom;
  if (S.screen === 'wish') bottom = relTop(panel) - 4;
  else if (S.screen === 'start' || S.screen === 'prep') bottom = L.vh - 72; // 시작·준비: 아래 판 없이 버튼만 떠 있으니 공방 높이를 고정
  else bottom = tray.offsetHeight ? relTop(tray) + 2 : L.vh;
  {
    const h = Math.max(S.screen === 'wish' ? 90 : 140, bottom - top);
    view.place({ x: 0, y: bottom - h, w: L.vw, h }, L.P);
  }
  bgStatic = null;
}

// ───────────────────────── 배경 ─────────────────────────

let bgStatic = null;
let prepBench = 0;
let prepFront = null;
let prepInfo = null;
// 내 캐릭터 뒷모습 — 마을에서 입은 옷까지 (준비 화면에서 창문을 연다)
const myChar = { key: '', im: null };
let myCharDirty = true;
addEventListener('storage', () => (myCharDirty = true)); // 마을이 내 모습을 새로 넣으면
function charImg() {
  if (myCharDirty) {
    myCharDirty = false;
    const a = playerAnimal();
    const key = lookKey(a);
    if (key !== myChar.key) {
      myChar.key = key;
      loadMyBack(a).then((im) => key === myChar.key && (myChar.im = im));
    }
  }
  return myChar.im;
}
let prepTimer = 0;
let prepTimers = [];
let winRect = null;
let flakes = null;
let nightStars = null;
function bgKind() {
  if (S.screen === 'prep') return 'prep';
  if (S.screen === 'wish') return 'desk';
  if (S.screen === 'done') return 'night';
  if (S.screen === 'fly' || S.screen === 'sky' || S.screen === 'box') return 'scene';
  if (S.screen === 'start') return 'day'; // 시작 화면: 준비 전 공방 (창문 닫힘, 불 꺼짐)
  return 'workshop';
}
function drawBg(t) {
  const kind = bgKind();
  if (kind === 'scene') {
    if (skyKey !== 'none') {
      skyKey = 'none';
      skyG.setTransform(1, 0, 0, 1, 0, 0);
      skyG.clearRect(0, 0, skyC.width, skyC.height);
    }
    return;
  }
  const W = bgC.width;
  const H = bgC.height;
  if (!bgStatic || bgStatic.kind !== kind || bgStatic.W !== W || bgStatic.H !== H) {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d');
    if (kind === 'workshop' || kind === 'prep' || kind === 'day') {
      // 작업대 윗면 = 풍등 바닥
      const benchY = Math.round((view.css.y + view.cy * view.px) / L.P);
      // 시작(낮)·만들기(밤) / 준비: 창밖은 매 프레임(해가 진다), 걸이대·도구는 들여오는 그림으로
      // 만들기 화면(모양·한지·꾸미기)은 해가 막 진 뒤, 날리기는 완전한 밤
      const info = drawWorkshop(g, W, H, benchY, kind === 'prep' ? { hole: true, rack: false, layer: 'back', lit: false } : kind === 'day' ? { hole: true, rack: false, lit: false, noTools: true } : { sky: 1.75, skyHole: true });
      prepInfo = info;
      if (kind === 'prep') {
        // 작업대는 따로 (걸이대가 그 뒤로 지나간다)
        const c2 = document.createElement('canvas');
        c2.width = W;
        c2.height = H;
        drawWorkshop(c2.getContext('2d'), W, H, benchY, { noTools: true, layer: 'front', lit: false });
        prepFront = c2;
      }
      info.benchY = benchY;
      prepBench = benchY;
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
  const pt = t - S.prepT0;
  const room = kind === 'workshop' || kind === 'prep' || kind === 'day';
  // 창밖: 고해상도 캔버스 (준비 화면은 해가 지니 매 프레임, 나머지는 바뀔 때만)
  const sv = !room || !winRect ? null : kind === 'prep' ? prepSky(pt) : kind === 'day' ? 0 : 1.75;
  const key = room && winRect ? `${kind}|${W}|${H}|${winRect.y},${winRect.h},${winRect.x},${winRect.w}|${kind === 'prep' ? sv.toFixed(3) : ''}|${hzReady}` : 'none';
  if (key !== skyKey) {
    skyKey = key;
    skyG.setTransform(1, 0, 0, 1, 0, 0);
    skyG.clearRect(0, 0, skyC.width, skyC.height);
    if (room && winRect) {
      const F = skyC.width / W;
      skyG.setTransform(F, 0, 0, F, 0, 0);
      outsideView(skyG, winRect.x, winRect.y, winRect.w, winRect.h, 5, sv);
    }
  }
  if (room) bg.clearRect(0, 0, W, H); // 창 구멍은 비워 두어 뒤의 창밖이 보이게
  if (kind === 'prep' && winRect) drawPrepDoors(bg, prepInfo.frame, pt); // 창문 두 짝(열린다)
  if (kind === 'day' && winRect) drawPrepDoors(bg, prepInfo.frame, 0); // 시작 화면: 닫힌 창문
  bg.drawImage(bgStatic.c, 0, 0);
  if (kind === 'workshop' && winRect) drawWindowSnow(bg, winRect, t, flakes);
  if (kind === 'prep') {
    // 걸이대 → 캐릭터 → 작업대(맨 앞) → 작업대 위 도구
    drawPrepRack(bg, W, prepBench, pt);
    drawPrepChar(bg, charImg(), W, prepBench, pt);
    if (prepFront) bg.drawImage(prepFront, 0, 0);
    drawPrep(bg, W, prepBench, pt);
    drawPrepLights(bg, W, H, prepInfo.lights, pt, winRect);
  }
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
/** 아직 붙여야 하는 면 (뼈대만 있는 곳·정면에서 거의 안 보이는 칸은 빼고) */
function emptyFaces() {
  const g = geometry(S.design.shape);
  return S.design.papers.map((p, i) => (p < 0 && !g.frameOnly.has(i) && !g.optional.has(i) ? i : -1)).filter((i) => i >= 0);
}
/** 안 붙인 '거의 안 보이는 칸'은 옆 칸 한지로 채운다 (구멍 난 것처럼 안 보이게) */
function fillOptional() {
  const g = geometry(S.design.shape);
  const miss = [...g.optional].filter((f) => S.design.papers[f] < 0);
  if (!miss.length) return;
  const used = S.design.papers.filter((p) => p >= 0);
  const common = used.sort((a, b) => used.filter((x) => x === b).length - used.filter((x) => x === a).length)[0] ?? -1;
  commit(
    (d) => {
      for (const f of miss) {
        const n = g.nearFace[f];
        d.papers[f] = n >= 0 && d.papers[n] >= 0 ? d.papers[n] : common;
      }
    },
    { snap: false },
  );
}
function readyToFinish() {
  const empty = emptyFaces();
  if (!empty.length) return fillOptional(), true;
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
  for (const id of ['#flyui', '#skyui', '#skystatus', '#guestnote', '#boxgrid', '#boxbar', '#npcgrid', '#reflect', '#tagprev', '#sizepad', '#flymsg']) $(id)?.remove();
  clearTimeout(prepTimer);
  prepTimers.forEach(clearTimeout);
  prepTimers = [];
  $('#prepmsg')?.remove();
  $('#sheet').hidden = true;
  if (S.npcEdit && !['shape', 'paper', 'decor', 'done', 'wish'].includes(screen)) S.npcEdit = null;
  S.screen = screen;
  app.dataset.screen = screen;
  if (STEPS.includes(screen)) {
    S.visited.add(screen);
    S.draftStep = screen;
  }
  const info = INFO[screen];
  setHeader(info.title, info.guide);
  endSel();
  view.selIdx = -1;
  view.mode = screen === 'shape' ? 'frame' : 'paper';
  // 준비·소원 화면엔 아직 풍등이 없다. 소원 쪽지는 완성부터 풍등 밑에 단다
  view.hidden = screen === 'prep' || screen === 'wish' || screen === 'start'; // 시작 화면은 준비 전 공방 그림만
  view.showTag = screen === 'done'; // 시작 화면엔 쪽지 없이
  if (screen === 'prep') S.prepT0 = clock;
  // 불은 날리기 화면에서 붙인다 (그 전에는 빛나지 않는다). 시작 화면의 견본 풍등만 불이 켜져 있다
  view.lightTarget = screen === 'start' ? 1 : 0;
  view.light = screen === 'start' ? 1 : 0;
  view.liftTarget = screen === 'done' ? 1 : 0;
  if (screen !== 'done') view.lift = 0;
  // 위 줄: 왼쪽 정렬 제목 · 오른쪽 설정. (이전은 아래 버튼으로만)
  setGear();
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
function setGear() {
  const b = $('#gear');
  b.dataset.kind = 'gear';
  b.replaceChildren(pixIcon('gear', 22));
  b.setAttribute('aria-label', '설정');
}
$('#gear').onclick = () => {
  sfx.tap();
  openSettings();
};
// 위 줄 오른쪽 [나가기]: 어느 화면에서든 마을로 (만들던 풍등은 저장해 둔다)
$('#exit').replaceChildren(pixIcon('exit', 16), el('span', {}, '나가기'));
$('#exit').onclick = () => (sfx.tap(), goVillage());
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
/** 설정 창: 소리 · 진동 켜기/끄기 → 계속하기 (마을로 가기는 위 줄 [나가기]) */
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
      ),
      resetMineBtn(),
      el('button', { class: 'link-btn', on: { click: () => (sfx.tap(), S.admin ? go('npcadmin') : openAdminLogin()) } }, S.admin ? '관리자: 마을 사람 풍등 고치기' : '관리자'),
    ),
  );
}
/** 내 풍등 모두 지우기 (마을 사람 풍등은 그대로). 한 번 더 눌러야 지워진다 */
function resetMineBtn() {
  let armed = false;
  const b = el('button', { class: 'link-btn' }, '내 풍등 모두 지우기');
  b.addEventListener('click', () => {
    sfx.tap();
    if (!armed) {
      armed = true;
      b.textContent = '정말 지울까요? 한 번 더 누르면 지워져요';
      return;
    }
    store.saveMine([]);
    store.clearDraft();
    try {
      localStorage.removeItem('sv_lamp_reflect');
    } catch {}
    S.draft = null;
    S.editing = null;
    S.reflect = null;
    b.textContent = '내 풍등을 모두 지웠어요';
    b.disabled = true;
    toast('내 풍등을 모두 지웠어요');
  });
  return b;
}
/** 게임 방법 */
function openHowTo() {
  const steps = [
    ['모양', '풍등 뼈대를 골라요. 8가지가 있어요.'],
    ['한지', '한지를 골라 면을 눌러 붙여요. 끌면 여러 면에 한 번에! 모든 면을 붙여야 해요.'],
    ['꾸미기', '도장을 눌러 찍고, 끌어서 옮겨요. 크기·돌리기·색도 바꿀 수 있어요.'],
    ['한마디', '쪽지에 새해 소원이나 응원 한마디를 남겨요.'],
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
  // 아래쪽에 세로로 세 개 (얼음 썰매 메뉴와 같은 크기·간격): [게임 시작](주 버튼, 빨강) [내 풍등] [밤하늘](보조, 크림)
  // 마을로 가기는 위 줄 오른쪽 [나가기]. 시작 화면에서는 늘 처음부터 새로 만든다
  const item = (cls, icon, label, fn) => el('button', { class: `btn ${cls}`, on: { click: fn } }, pixIcon(icon, 20), el('span', {}, label));
  const inner = el(
    'div',
    { class: 'tray-inner start-menu' },
    item('go', 'hammer', '게임 시작', () => startMaking(true)),
    item('sub', 'lantern', '내 풍등', () => ((S.returnTo = 'start'), go('box'))),
    item('sub', 'sparkle', '밤하늘', () => ((S.returnTo = 'start'), go('sky'))),
  );
  tray.replaceChildren(inner);
}

function startMaking(fresh) {
  if (dailyCount() >= DAILY_MAX) {
    sfx.tap();
    toast(`풍등은 하루 ${DAILY_MAX}개까지 만들 수 있어요. 내일 또 만들어요!`);
    return;
  }
  sfx.wood();
  if (fresh || !S.draft) {
    S.design = newDesign();
    S.visited = new Set(['wish']);
    S.hist = [];
    S.editing = null;
    S.made = Date.now();
    store.clearDraft();
    S.draft = null;
    // 이번 풍등의 질문 (두 번째 풍등부터 아쉬움·내려놓기 질문도)
    S.reflect = pickReflect(store.loadMine().length);
    saveReflect(S.reflect);
    S.afterPrep = 'wish';
    go('prep');
  } else {
    const d = S.draft;
    S.design = d.design;
    S.visited = new Set(d.visited.length ? d.visited : ['wish']);
    S.editing = d.editing;
    S.made = d.made;
    S.hist = [];
    if (!S.reflect) {
      S.reflect = pickReflect(store.loadMine().length);
      saveReflect(S.reflect);
    }
    // 이어 만들 때도 준비 연출부터 (끝나면 만들던 단계로)
    S.afterPrep = d.step === 'done' ? 'done' : d.step;
    go('prep');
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
  else if (s === 'prep') trayPrep();
  else if (s === 'start') return; // renderStart
  else tray.replaceChildren();
  requestAnimationFrame(placeStage);
}

/** 준비: 한지를 꺼내 먼지를 털고 정리하는 동안, 가운데에 2026년을 돌아보는 질문 (답은 받지 않는다) */
function trayPrep() {
  const label = el('span', { class: 'label grow', style: { textAlign: 'center' } }, '한지 걸이대를 밀어 들여와요');
  const to = S.afterPrep || 'wish';
  const nextLabel = to === 'wish' ? '한마디 남기기' : '이어서 만들기';
  const next = nextBtn(nextLabel, () => go(to));
  // 준비가 끝나기 전엔 [건너뛰기]: 연출을 건너뛰고 바로 다음으로. 아래 판 없이 버튼 하나만 오른쪽 아래에
  next.textContent = '건너뛰기';
  next.classList.remove('go');
  next.classList.add('skip');
  tray.className = 'tray prep-only';
  tray.replaceChildren(el('div', { class: 'tray-inner' }, el('div', { class: 'row nav-row' }, next)));
  const q = S.reflect || pickReflect(store.loadMine().length);
  const done = () => {
    if (S.screen !== 'prep') return;
    next.textContent = nextLabel;
    next.classList.remove('skip');
    next.classList.add('go');
    sfx.paper();
  };
  // 가운데 한마디 (해가 저무는 말 → 2026 질문 → 2027 질문, 모두 같은 효과로)
  const say = (text, kicker) => {
    if (S.screen !== 'prep') return;
    $('#prepmsg')?.remove();
    // 창 하늘 안에 (창 위에서 22% 내려온 곳부터, 양옆은 창 폭 안쪽). 창을 모르면 예전처럼 제목줄 아래
    const br = bgC.getBoundingClientRect();
    const ar = app.getBoundingClientRect();
    const w = winRect && { x: br.left - ar.left + winRect.x * L.P, y: br.top - ar.top + winRect.y * L.P, w: winRect.w * L.P, h: winRect.h * L.P };
    const top = w ? w.y + w.h * 0.22 : relBottom($('#top')) + 70;
    const side = w ? { left: `${w.x + 6}px`, right: `${ar.width - (w.x + w.w) + 6}px` } : {};
    app.append(el('div', { class: `prep-msg${kicker ? ' q' : ''}`, id: 'prepmsg', style: { top: `${top}px`, ...side } }, kicker ? el('span', { class: 'pm-kicker' }, kicker) : null, text));
  };
  const fade = () => $('#prepmsg')?.classList.add('out');
  const at = (sec, fn) => setTimeout(() => S.screen === 'prep' && fn(), sec * 1000);
  label.textContent = ''; // 준비 중엔 비워 두고, 끝나면 '준비가 끝났어요'만
  prepTimers = [
    at(PREP_T.msg[0], () => say('2026년의 해가 저물어가요')),
    at(PREP_T.msg[1], fade),
    at(PREP_T.q26[0], () => say(q.q26, '2026년을 돌아보며')),
    at(PREP_T.q26[1], fade), // 등불이 켜지기 전에 살며시 사라진다
    at(PREP_T.q27, () => say(q.q27, '2027년을 생각하며')), // 등불이 다 켜지면 새해 질문 (한마디 남기기 전까지 그대로)
    at(PREP_T.done, done),
  ];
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
  tray.replaceChildren(el('div', { class: 'tray-inner' }, grid, el('div', { class: 'row nav-row' }, prevBtn('wish'), el('span', { class: 'grow' }), nextBtn('다음', () => go('paper')))));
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
  const left = emptyFaces().length;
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
    const fixedColor = isColorless(m.k); // 색을 바꿀 수 없는 그림은 색 고르기를 숨긴다
    inner.append(el('div', { class: 'row', style: { height: '32px' } }, el('span', { class: 'label' }, `${MOTIFS[m.k].name}${own ? ' · 마을 그림 그대로' : fixedColor ? ' · 원래 색 그대로' : ''}`), el('span', { class: 'grow' }), fixedColor ? null : inks));
  }
  // 2줄: (평소) 문양 도장들 | (고른 문양) 크기 단계 막대 — 이미 고른 뒤엔 다른 도장을 보이지 않는다
  // 크기는 풍등 오른쪽 옆에 [+][−] (아래 판에는 편집 버튼만)
  if (m) requestAnimationFrame(() => S.screen === 'decor' && selMotif() && sizePad(selMotif()));
  else $('#sizepad')?.remove();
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
    list.scrollBy({ left: dir * (list.clientWidth - 4 + 6), behavior: 'smooth' }); // 칸 수만큼 한 쪽씩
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
  // 도장 칸 너비: 한 줄에 들어가는 만큼(최소 58px) 칸을 나눠 가로로 꽉 채운다. 넘기면 한 쪽씩
  const fitStamps = () => {
    const cw = list.clientWidth - 4; // 좌우 안쪽 여백 2px씩
    if (cw <= 0) return;
    const GAP = 6;
    const per = Math.max(1, Math.floor((cw + GAP) / (58 + GAP)));
    list.style.setProperty('--stw', `${Math.floor(((cw - GAP * (per - 1)) / per) * 10) / 10}px`);
    syncArrows();
  };
  requestAnimationFrame(fitStamps);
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
    const del = () => (commit((d) => (d.motifs = d.motifs.filter((x) => x.id !== m.id))), endSel(), sfx.paper(), trayDecor());
    // 한 칸 앞으로 (보는 쪽으로): 그리는 순서에서 바로 뒤 문양과 자리를 바꾼다
    const idx = S.design.motifs.findIndex((x) => x.id === m.id);
    const frontBtn = ib(
      'front',
      '한 칸 앞으로',
      edit((x, d) => {
        const i = d.motifs.findIndex((y) => y.id === x.id);
        if (i >= 0 && i < d.motifs.length - 1) [d.motifs[i], d.motifs[i + 1]] = [d.motifs[i + 1], d.motifs[i]];
      }),
    );
    if (idx < 0 || idx >= S.design.motifs.length - 1) frontBtn.disabled = true; // 이미 맨 앞
    // 5칸 × 2줄: 꾸미기 버튼 4개 + [✕ 취소] / 꾸미기 버튼 4개 + [✓ 완료]. 꾸미기 버튼은 흰색, ✕·✓는 빨강
    // 띠는 돌리기·뒤집기가 없어서 그 칸은 비활성으로 자리만 둔다 (배치가 흔들리지 않게)
    const off = (b) => ((b.disabled = true), b);
    const flipV = ib('flipV', '상하 반전', edit((x) => ((x.f = x.f ? 0 : 1), (x.r = (x.r + 180) % 360))));
    const flipH = ib('flipH', '좌우 반전', edit((x) => (x.f = x.f ? 0 : 1)));
    const rotL = ib('rotL', '왼쪽으로 90도 돌리기', edit((x) => (x.r = (x.r + 270) % 360)));
    const rotR = ib('rotR', '오른쪽으로 90도 돌리기', edit((x) => (x.r = (x.r + 90) % 360)));
    if (band) [flipV, flipH, rotL, rotR].forEach(off);
    inner.append(
      el(
        'div',
        { class: 'ed-grid' },
        flipV,
        flipH,
        rotL,
        rotR,
        ib('close', '취소 (이 문양을 고르기 전으로)', () => (cancelSel(), sfx.tap(), trayDecor()), true),
        ib('copy', '복사', () => duplicateMotif(m)),
        frontBtn,
        ib('trash', '삭제', del),
        ib('undo', '되돌리기', undo),
        ib('check', '완료', () => (endSel(), sfx.tap(), trayDecor()), true),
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
  inner.append(el('div', { class: 'row nav-row' }, prevBtn('paper'), el('span', { class: 'label grow', style: { textAlign: 'center' } }, m ? '문양을 끌어서 옮겨요' : '도장을 눌러 찍어요'), nextBtn('완성', () => readyToFinish() && go('done'))));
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

/** 고른 문양 크기: 풍등 오른쪽 옆에 세로로 [+] 단계 [−] */
function sizePad(m) {
  $('#sizepad')?.remove();
  const max = isBand(m.k) ? 4 : 5;
  const set = (dz) => {
    const cur = selMotif();
    if (!cur) return;
    const z = Math.max(1, Math.min(max, cur.z + dz));
    if (z === cur.z) return;
    commit((d) => (d.motifs.find((x) => x.id === cur.id).z = z));
    sfx.tap();
    sizePad(selMotif());
  };
  const up = el('button', { class: 'size-btn', 'aria-label': '크게', on: { click: () => set(1) } }, '+');
  const down = el('button', { class: 'size-btn', 'aria-label': '작게', on: { click: () => set(-1) } }, '−');
  up.disabled = m.z >= max;
  down.disabled = m.z <= 1;
  const pad = el('div', { class: 'size-pad', id: 'sizepad', role: 'group', 'aria-label': '크기' }, up, el('span', { class: 'size-n' }, `${m.z}/${max}`), down);
  // 풍등 오른쪽 끝 바로 옆 (화면 밖으로 나가지 않게), 높이는 풍등 가운데
  const ar = app.getBoundingClientRect();
  const [rx, cy] = view.toClient(view.projectUV(1, 0.5).x, view.projectUV(1, 0.45).y);
  pad.style.left = `${Math.min(rx - ar.left + 10, ar.width - 58)}px`;
  pad.style.top = `${cy - ar.top - 70}px`;
  app.append(pad);
}

function duplicateMotif(m) {
  if (S.design.motifs.length >= LIMITS.MOTIFS) return toast(`문양은 ${LIMITS.MOTIFS}개까지 붙일 수 있어요`);
  const id = uid();
  endSel(); // 복사 전 문양의 기록은 합치고, 복사한 문양은 새 문양으로 고른다
  const mark = S.hist.length;
  commit((d) => {
    const src = d.motifs.find((x) => x.id === m.id);
    const band = isBand(src.k);
    d.motifs.push({ ...src, id, x: band ? src.x : Math.min(0.92, src.x + 0.08), y: Math.min(0.95, src.y + (band ? 0.08 : 0.06)) });
  });
  beginSel(id, mark);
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
    endSel(); // 고르던 문양이 있으면 그 기록부터 합친다
    const mark = S.hist.length; // 놓기 전
    commit((d) => d.motifs.push(m));
    beginSel(m.id, mark);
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
  y = appY(y);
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
  y = appY(y);
  const cv = thumb(k, INK[ci].hex);
  cv.className = 'fx-paper';
  const sc = L.P;
  const r = btn?.getBoundingClientRect() || { left: x, top: y + 100, width: 0, height: 0 };
  const sx = r.left + r.width / 2 - appL;
  const sy = appY(r.top + r.height / 2);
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
  if (S.npcEdit) {
    const key = S.npcEdit;
    const n = currentNpc(key);
    tray.replaceChildren(
      el(
        'div',
        { class: 'tray-inner' },
        el('div', { class: 'label', style: { textAlign: 'center' } }, `${n?.name || '마을 사람'}의 풍등을 고치는 중이에요`),
        el(
          'div',
          { class: 'row' },
          el('button', { class: 'btn grow', on: { click: () => go('decor') } }, '다시 꾸미기'),
          el(
            'button',
            {
              class: 'btn go grow',
              on: {
                click: async () => {
                  const d = sanitizeDesign(JSON.parse(JSON.stringify(S.design)));
                  d.text = { ...d.text, t: '' };
                  await storeNpc(key, { design: d });
                  S.npcEdit = null;
                  go('npcadmin');
                },
              },
            },
            'NPC 풍등으로 저장',
          ),
        ),
      ),
    );
    return;
  }
  tray.replaceChildren(
    el(
      'div',
      { class: 'tray-inner' },
      el(
        'div',
        { class: 'row' },
        el('button', { class: 'btn grow', on: { click: () => go('decor') } }, '다시 꾸미기'),
        el('button', { class: 'btn go grow', on: { click: () => go('fly') } }, '풍등 날리기'),
      ),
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

// ───────────────────────── 한마디 남기기 (소원·응원 쪽지) ─────────────────────────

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
  const t = d.text;
  if (t.mode !== 'tag') commit((dd) => (dd.text.mode = 'tag'), { snap: false });
  const letter = el('div', { class: 'letter' });
  const body = el('div', { class: 'lbody' });
  // 맨 위: 2026 질문과 이어지는 2027 질문
  const q = S.reflect;
  if (q)
    body.append(
      el(
        'div',
        { class: 'q27 both' },
        el('div', { class: 'qline' }, el('span', {}, '2026'), el('i', {}, q.q26)),
        el('div', { class: 'qline now' }, el('span', {}, '2027'), el('b', {}, q.q27)),
      ),
    );
  const count = el('span', { class: 'count' }, `${[...t.t].length}/${LIMITS.PHRASE}`);
  // 욕설·개인정보는 적는 동안 바로 알려 준다
  const warn = el('div', { class: 'filter-warn', role: 'alert' });
  const showWarn = (v) => {
    const msg = checkMessage(checkText(v));
    warn.textContent = msg;
    warn.hidden = !msg;
    input.classList.toggle('bad', !!msg);
  };
  const input = el('input', { class: 'write', type: 'text', maxlength: String(LIMITS.PHRASE), value: t.t, enterkeyhint: 'done', placeholder: '풍등에 적을 글자를 입력하세요.', 'aria-label': '쪽지에 남길 한마디' });
  let snapT = 0;
  const setText = (v, snap) => {
    commit((dd) => ((dd.text.t = v), (dd.text.on = true), (dd.text.mode = 'tag')), { snap });
    count.textContent = `${[...v].length}/${LIMITS.PHRASE}`;
    showWarn(v);
    drawTagPreview();
  };
  input.addEventListener('input', () => {
    const v = [...input.value].slice(0, LIMITS.PHRASE).join('');
    if (v !== input.value) input.value = v;
    const now = performance.now();
    setText(v, now - snapT > 1500);
    snapT = now;
  });
  input.addEventListener('keydown', (e) => e.key === 'Enter' && input.blur());
  input.addEventListener('focus', () => setTimeout(() => input.scrollIntoView({ block: 'nearest' }), 300));
  const chips = el('div', { class: 'chips' });
  for (const p of phrasesFor(S.reflect?.q27))
    chips.append(
      el(
        'button',
        {
          class: 'chip',
          on: {
            click: () => {
              input.value = p;
              setText(p, true);
              sfx.paper();
            },
          },
        },
        p,
      ),
    );
  body.append(
    el('div', { class: 'field' }, input),
    warn,
    count,
    el('div', { class: 'label with-plum', style: { color: '#6d5a44' } }, '추천 문구', plumMark()),
    chips,
  );
  letter.classList.add('notab');
  letter.append(body);
  const foot = el(
    'div',
    { class: 'panel-foot' },
    el('button', { class: 'btn', on: { click: () => go('start') } }, '이전'),
    el(
      'button',
      {
        class: 'btn go',
        on: {
          click: () => {
            const v = S.design.text.t.trim();
            if (!v) return toast('쪽지에 한마디를 남겨 주세요');
            const r = checkText(v);
            if (!r.ok) return (toast(checkMessage(r)), buzz([30, 40, 30]), input.focus());
            go('shape');
          },
        },
      },
      '풍등 만들기',
    ),
  );
  showWarn(t.t);
  const keepScroll = panel.querySelector('.lbody')?.scrollTop || 0;
  panel.replaceChildren(letter, foot);
  body.scrollTop = keepScroll;
  sizeWishPanel();
}

/** 한마디 남기기 화면 위쪽: 끈에 매달린 쪽지 미리보기 */
function drawTagPreview() {
  if (S.screen !== 'wish') return;
  const top = relBottom($('#steps')) + 2;
  const bottom = relTop(panel) - 6;
  const avail = Math.max(60, bottom - top);
  // 마을 도트 크기(L.P)로, 쪽지가 빈 높이를 거의 채우게 키운다 (쪽지 16×36 + 끈 4 칸 기준)
  //  폭은 가운데에서 왼쪽 문방구 끝(x 37)·오른쪽 붓통(x 104)까지 2칸씩 띄운 만큼 (scenes.js drawDeskProps)
  const SW = L.vw / L.P; // 배경 폭(칸)
  const half = Math.max(8, Math.min(SW / 2 - 39, 102 - SW / 2));
  const sH = (avail / L.P - 6) / (TAG.h + TAG.cord);
  const sW = (half * 2 - 2) / TAG.w;
  const res = Math.max(20, Math.floor(Math.min(sH, sW) * 28));
  const s = res / 28;
  const u = (n) => Math.max(1, Math.round(n * s));
  const W = u(TAG.w) + 2;
  const H = 3 + u(TAG.cord) + u(TAG.h) + 2;
  const img = new ImageData(W, H);
  const put = (x, y, c) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const o = (y * W + x) * 4;
    img.data[o] = c[0];
    img.data[o + 1] = c[1];
    img.data[o + 2] = c[2];
    img.data[o + 3] = 255;
  };
  // 위에서 내려오는 끈
  for (let y = 0; y < 3; y++) put(Math.floor(W / 2), y, [150, 104, 62]);
  const r = drawTagBody(put, Math.floor(W / 2), 3, res);
  let box = $('#tagprev');
  if (!box) {
    box = el('div', { id: 'tagprev', class: 'tagprev' });
    app.append(box);
  }
  const k = L.P;
  const cv = el('canvas');
  cv.width = W * k;
  cv.height = H * k;
  const g = cv.getContext('2d');
  const sm = document.createElement('canvas');
  sm.width = W;
  sm.height = H;
  sm.getContext('2d').putImageData(img, 0, 0);
  g.imageSmoothingEnabled = false;
  g.drawImage(sm, 0, 0, W * k, H * k);
  const tc = tagTextCanvas(S.design.text.t || ' ', r.w * k * 2, r.h * k * 2);
  if (tc) {
    g.imageSmoothingEnabled = true;
    g.drawImage(tc, r.x * k, r.y * k, tc.width / 2, tc.height / 2);
  }
  box.style.top = `${top}px`;
  box.style.height = `${bottom - top}px`;
  box.replaceChildren(cv);
}

function centerText() {
  const box = textBox(geometry(S.design.shape));
  commit((d) => ((d.text.x = box.cx), (d.text.y = box.cy)));
  sfx.tap();
}

function sizeWishPanel() {
  if (S.screen !== 'wish') return;
  const top = relBottom($('#steps')) + 4;
  const avail = L.vh - top;
  const kb = window.visualViewport && window.visualViewport.height < window.innerHeight * 0.8;
  // 키보드가 올라오면 풍등 미리보기를 줄이고 입력칸을 살린다
  const preview = kb ? Math.max(84, Math.min(130, avail * 0.3)) : Math.max(150, Math.min(avail * 0.42, 300));
  panel.style.top = `${top + preview}px`;
  panel.style.bottom = '0px';
  requestAnimationFrame(() => (placeStage(), drawTagPreview()));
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
        endSel();
        beginSel(m.id);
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
    endSel();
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
  // 마을 사람 풍등이 하늘 곳곳에 이미 떠 있다 (관리자가 고친 디자인이 있으면 그것, 없으면 기본 그림)
  const mates = npcList(npcOverrides)
    .map((n) => n.design || npcDesign(n.key))
    .sort(() => Math.random() - 0.5)
    .slice(0, 12);
  const fs = new FlyScene(bgC, S.design, others, hiC, mates);
  scene = fs;
  await fs.init(bgC.width, bgC.height, playerAnimal());
  if (scene !== fs) return;
  wind(true);
  // 불꽃을 꾹 누르면 게이지가 차오르며 불이 붙는다. 가득 차면 저절로 날아간다 (떼면 천천히 줄어들 뿐, 실패는 없다)
  const fill = el('i');
  const gauge = el('div', { class: 'gauge', 'aria-hidden': 'true' }, fill);
  const btn = el('button', { class: 'fire-btn', 'aria-label': '꾹 눌러서 풍등에 불 붙이기' }, fireIcon());
  const flyBack = el('button', { class: 'btn sm fly-back', on: { click: back } }, '이전');
  const ui = el('div', { class: 'sky-ui fly-ui' }, gauge, btn, flyBack);
  ui.id = 'flyui';
  app.append(ui);
  // 가운데 안내 (준비 화면 질문과 같은 글꼴·효과): 불이 다 붙으면 사라진다
  const guide = el('div', { class: 'prep-msg q fly-msg', id: 'flymsg', style: { top: `${relBottom($('#top')) + Math.round(L.vh * 0.14)}px` } }, '불꽃을 꾹 눌러서', el('br'), '풍등을 띄워보세요!');
  app.append(guide);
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
      guide.classList.add('out');
      setTimeout(() => guide.remove(), 900);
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

/** 불꽃 그림: 촘촘한 도트(20×26)로 겹겹이 — 바깥 빨강 → 주황 → 노랑 → 흰 심지, 진한 테두리 */
function fireIcon() {
  // 단순한 불꽃: 바깥 새빨강 + 가운데 주황 (매끈한 선으로, 화면 화소 그대로)
  const W = 40;
  const H = 52;
  const K = 3; // 레티나에서도 또렷하게
  const c = el('canvas');
  c.width = W * K;
  c.height = H * K;
  const g = c.getContext('2d');
  g.scale(K, K);
  // 바깥 불꽃 (아래는 둥글고, 위로 휘어 올라간 끝 + 왼쪽 작은 불길)
  g.beginPath();
  g.moveTo(20, 50);
  g.bezierCurveTo(9, 50, 3, 42, 4, 33);
  g.bezierCurveTo(5, 25, 10, 21, 12, 14);
  g.bezierCurveTo(15, 18, 15, 22, 15, 24);
  g.bezierCurveTo(18, 17, 22, 10, 21, 2);
  g.bezierCurveTo(30, 8, 37, 19, 36, 32);
  g.bezierCurveTo(36, 43, 29, 50, 20, 50);
  g.closePath();
  g.fillStyle = '#e8231c';
  g.fill();
  // 가운데 불꽃 (주황)
  g.beginPath();
  g.moveTo(20, 45);
  g.bezierCurveTo(14, 45, 11, 40, 12, 35);
  g.bezierCurveTo(13, 30, 17, 28, 19, 22);
  g.bezierCurveTo(24, 27, 28, 31, 28, 36);
  g.bezierCurveTo(28, 41, 25, 45, 20, 45);
  g.closePath();
  g.fillStyle = '#ff8a1f';
  g.fill();
  c.style.width = `${W}px`;
  c.style.height = `${H}px`;
  c.style.imageRendering = 'auto';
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
  if (!S.refly) addDaily(); // 새로 만든 풍등만 센다 ([다시 날리기]는 빼고)
  const rec = currentRecord(Date.now());
  store.upsertMine(rec);
  // 모두의 밤하늘에 올린다 — 마을에 로그인한 사람만. 손님 풍등은 이 기기에만 (그 손님만 본다).
  // 욕설·개인정보가 든 쪽지는 올리지 않는다
  if (checkText(rec.design?.text?.t || '').ok) uploadMine(rec);
  S.refly = null;
  store.clearDraft();
  S.draft = null;
  S.draftLive = false;
  S.editing = null;
  S.justFlown = rec.id;
}

// ───────────────────────── 소원의 밤하늘 (모두의 풍등 + 마을 사람들 풍등) ─────────────────────────

/** 내 풍등 하나를 모두의 밤하늘에 올린다. 손님이면 guest 표시만 남기고 올리지 않는다 */
async function uploadMine(rec) {
  if (!(await isLoggedIn())) {
    const m = store.loadMine().find((x) => x.id === rec.id);
    if (m && !m.shared) store.upsertMine({ ...m, guest: 1 });
    return 0;
  }
  const sid = await shareLantern({ uid: deviceId(), design: rec.design, nick: playerNick(), animal: playerAnimal() });
  if (!sid) return 0;
  const mine = store.loadMine().find((x) => x.id === rec.id);
  if (mine) store.upsertMine({ ...mine, shared: 1, sid, guest: 0 });
  return sid;
}

/** 로그인한 사람: 아직 못 올라간 오늘 풍등(서버 권한 문제 등으로 실패한 것)을 다시 올린다. 손님일 때 날린 풍등은 빼고 */
async function retryUploads() {
  if (!(await isLoggedIn())) return 0;
  const todo = store.loadMine().filter((r) => r.flown && Date.now() - r.flown < LIFE_MS && !r.shared && !r.guest && checkText(r.design?.text?.t || '').ok);
  let n = 0;
  for (const r of todo.slice(0, 10)) if (await uploadMine(r)) n++;
  return n;
}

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
  const sk = new SkyScene(bgC, hiC, skyC);
  scene = sk;
  const topPad = Math.round((relBottom($('#top')) + 30) / L.P);
  sk.init(bgC.width, bgC.height, topPad, Math.round(bgC.height * 0.42));
  sk.setBackdrop(playerAnimal());
  wind(true);
  // 풍등은 하루(24시간) 동안 하늘에 떠 있다가 내려온다
  const flown = store.loadMine().filter((r) => r.flown && Date.now() - r.flown < LIFE_MS);
  // 위쪽 안내 줄('N개의 소원이 떠 있어요 · 옆으로 밀어 둘러보기')은 뺐다. 자리 표시로만 둔다 (손님 안내가 그 뒤에 붙는다)
  const status = el('div', { class: 'status', style: { display: 'none' } }, '');
  status.id = 'skystatus';
  const ui = el(
    'div',
    { class: 'sky-ui' },
    el('button', { class: 'btn', on: { click: back } }, '이전'),
    el('button', { class: 'btn go', on: { click: () => ((S.returnTo = 'start'), startMaking(true)) } }, '새 풍등 만들기'),
    el('button', { class: 'btn', on: { click: () => ((S.returnTo = 'sky'), go('box')) } }, '내 풍등'),
  ); // 마을로 가기는 위 줄 [나가기] (아래 [마을로]는 겹쳐서 뺐다)
  ui.id = 'skyui';
  app.append(status, ui);
  // 내 풍등(가운데) → 다른 사람들 (넓은 하늘에 양옆으로 퍼진다)
  const nick = playerNick() || '나';
  // 방금 날린 풍등, 없으면 가장 최근에 날린 내 풍등이 한가운데에 온다
  const centerId = S.justFlown || flown.reduce((a, r) => (!a || r.flown > a.flown ? r : a), null)?.id;
  const mineItems = flown.slice(0, 20).map((r) => ({ key: r.id, design: r.design, mine: r.id === S.justFlown, center: r.id === centerId, local: { ...r, nick, me: true } }));
  // 마을 사람(NPC) 풍등은 늘 떠 있다 (심부름 전/후에 따라 소원이 바뀐다)
  let npcItems = [];
  const setNpc = (ov) => (npcItems = npcList(ov).map((n) => ({ key: `npc_${n.key}`, art: n.design ? null : n.key, design: n.design || DEMO, local: { npc: true, art: n.design ? null : n.key, nick: n.name, key: n.key, design: n.design || DEMO, wish: n.wish, done: n.done } })));
  setNpc({});
  let othersNow = [];
  const show = (others) => {
    const reported = reportedSet();
    others = others.filter((r) => !reported.has(r.key));
    othersNow = others;
    // 방금 날린 내 풍등 → 마을 사람 풍등 → 나머지(내 풍등·다른 사람) 순으로 최대 30개
    const just = mineItems.filter((x) => x.center);
    const rest = [...mineItems.filter((x) => !x.center), ...others.map((r) => ({ key: r.key, design: r.design, local: r }))];
    const items = [...just, ...npcItems, ...rest].slice(0, SKY_MAX);
    sk.setItems(items);
  };
  show([]);
  S.onReported = (key) => show(othersNow.filter((r) => r.key !== key));
  const me = deviceId();
  fetchNpc().then((ov) => {
    if (scene !== sk || !Object.keys(ov).length) return;
    setNpc(ov);
    show(othersNow);
  });
  // 로그인했으면 못 올라간 내 풍등을 먼저 다시 올린 뒤 모두의 풍등을 받아 온다. 손님이면 내 풍등은 나만 본다고 알려 준다
  retryUploads()
    .catch(() => 0)
    .then(() => fetchSky(120))
    .then((rows) => {
      if (scene !== sk) return;
      const others = rows.filter((r) => r.uid !== me);
      if (others.length) show(others);
    });
  isLoggedIn().then((on) => {
    if (on || scene !== sk || !mineItems.length) return;
    const note = el('div', { class: 'status guest-note', style: { top: `calc(${relBottom($('#top')) + 4}px)` } }, '손님 풍등은 나만 볼 수 있어요');
    note.id = 'guestnote';
    status.after(note);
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
  // 응원(불꽃): 다른 사람·마을 사람 풍등에는 보내기, 내 풍등에는 받은 수
  if (r.npc || (r.flown && (r.sid || !r.me))) letter.append(cheerRow(r));
  // 신고: 다른 사람 풍등에만
  if (!r.npc && !r.me && r.flown) letter.append(el('div', { class: 'report-row' }, el('button', { class: 'link-btn report-btn', on: { click: () => openReport(r, close) } }, '이 풍등 신고하기')));
  const foot = el('div', { class: 'sheet-foot' }, el('button', { class: 'btn navy sm', on: { click: close } }, '닫기'));
  letter.append(foot, plumMark());
  sheet.replaceChildren(letter);
  sheet.hidden = false;
  // 모바일: 손가락을 뗀 뒤 같은 자리에 따라오는 click이 바로 창을 닫지 않게 잠깐 무시
  const openedAt = performance.now();
  sheet.onclick = (e) => e.target === sheet && performance.now() - openedAt > 450 && close();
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
  const key = r.npc ? `npc_${r.key}` : r.sid ? `s${r.sid}` : r.key || r.id;
  const count = el('b', { class: 'cheer-n' }, '…');
  let n = 0;
  const setN = (v) => ((n = v), (count.textContent = String(v)));
  if (r.npc) fetchNpcCheers().then((m) => setN((m[r.key] || 0) + (cheeredSet().has(key) && !m[r.key] ? 1 : 0)));
  else if (r.sid) fetchCheers([r.sid]).then((m) => setN(m[r.sid] || 0));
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
    if (r.npc) cheerNpc(r.key, deviceId());
    else if (r.sid) cheerLantern(r.sid, deviceId());
  };
  return el('div', { class: 'cheer-row' }, btn);
}

// ── 신고
const REPORT_REASONS = ['욕설·비속어', '개인정보', '불쾌한 내용', '기타'];
const reportedSet = () => {
  try {
    return new Set(JSON.parse(localStorage.getItem('sv_lamp_reported') || '[]'));
  } catch {
    return new Set();
  }
};
function markReported(key) {
  const set = reportedSet();
  set.add(key);
  try {
    localStorage.setItem('sv_lamp_reported', JSON.stringify([...set].slice(-500)));
  } catch {}
}
function openReport(r, closeSheet) {
  const key = r.key || (r.sid ? `s${r.sid}` : '');
  let pick = '';
  const send = el('button', { class: 'btn go' }, '신고하기');
  send.disabled = true;
  const opts = REPORT_REASONS.map((t) => {
    const b = el('button', { class: 'chip report-opt' }, t);
    b.onclick = () => {
      pick = t;
      opts.forEach((x) => x.classList.toggle('on', x === b));
      send.disabled = false;
      sfx.tap();
    };
    return b;
  });
  send.onclick = async () => {
    if (!pick) return;
    send.disabled = true;
    markReported(key);
    if (r.sid) await reportLantern(r.sid, deviceId(), pick);
    closeOverlay();
    closeSheet();
    S.onReported?.(key);
    toast('신고했어요. 이 풍등은 이제 보이지 않아요');
  };
  overlay(
    el(
      'div',
      { class: 'v-card' },
      el('h2', { class: 'card-title' }, '풍등 신고하기'),
      el('p', { class: 'admin-msg' }, '어떤 점이 문제인가요? 신고한 풍등은 내 밤하늘에서 바로 사라지고, 신고가 많이 쌓이면 모두의 밤하늘에서 내려가요.'),
      el('div', { class: 'chips report-opts' }, ...opts),
      el('div', { class: 'card-actions' }, send, el('button', { class: 'btn', on: { click: () => (sfx.tap(), closeOverlay()) } }, '취소')),
    ),
  );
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
  const top = relBottom($('#top')) + 4;
  const grid = el('div', { class: 'box-list', style: { top: `${top}px`, bottom: '0px' } });
  grid.id = 'boxgrid';
  const list = store.loadMine();
  if (!list.length) grid.append(el('div', { class: 'empty' }, '아직 만든 풍등이 없어요.', el('br'), '첫 풍등을 만들어 보세요!', el('br'), el('br'), el('button', { class: 'btn go', on: { click: () => startMaking(true) } }, '만들기')));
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
  const bar = el('div', { class: 'sky-ui', id: 'boxbar' }, el('button', { class: 'btn', on: { click: back } }, '이전'), el('button', { class: 'btn go', on: { click: () => startMaking(true) } }, '새 풍등 만들기'));
  grid.style.bottom = '78px';
  app.append(grid, bar);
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
  const top = relBottom($('#top')) + 4;
  const grid = el('div', { class: 'box-grid npc-grid', style: { top: `${top}px`, bottom: '0px' } });
  grid.id = 'npcgrid';
  app.append(grid);
  const draw = () => {
    if (S.screen !== 'npcadmin') return;
    const note = el('div', { class: 'npc-note' }, S.admin?.online ? '고친 내용은 모든 사람의 밤하늘에 보여요.' : '서버에 연결되지 않았어요 · 이 기기에서만 바뀌어요.');
    const repBtn = el('button', { class: 'btn go report-admin-btn', on: { click: () => openReportedList() } }, '신고된 풍등 모아 보기 (3개 이상)');
    const cards = npcList(npcOverrides).map((n) => {
      const spr = fitSprite((S0, px) => (n.design ? lanternSprite(n.design, { S: S0, px, light: 1, pad: 0 }) : npcArt(n.key, Math.round(S0 * 2.3), { px })), 56, 60, 1);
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
        el(
          'div',
          { class: 'npc-btns' },
          el('button', { class: 'btn sm', on: { click: () => editNpcText(n.key) } }, '소원 고치기'),
          el('button', { class: 'btn sm', on: { click: () => editNpcDesign(n.key) } }, '디자인 고치기'),
          n.design ? el('button', { class: 'btn sm', on: { click: () => resetNpcDesign(n.key) } }, '처음 그림으로') : null,
        ),
      );
    });
    grid.replaceChildren(note, repBtn, ...cards);
  };
  draw();
  fetchNpc().then((ov) => {
    npcOverrides = ov;
    draw();
  });
}

/** NPC 풍등 디자인 고치기: 지금 디자인을 그대로 불러와 만들기 화면에서 고친 뒤 [NPC 풍등으로 저장] */
function editNpcDesign(key) {
  const n = currentNpc(key);
  S.npcEdit = key;
  S.editing = null;
  S.refly = null;
  // 고친 적 있으면 그 디자인, 없으면 지금 하늘에 뜬 기본 그림(npc-art.js)에서 시작해 일부만 고친다
  S.design = sanitizeDesign(JSON.parse(JSON.stringify(n.design || npcDesign(key))));
  S.design.text = { ...S.design.text, t: '' };
  toast(`${n.name}의 풍등을 고쳐요 · 완성에서 저장`);
  go('shape');
}
async function resetNpcDesign(key) {
  await storeNpc(key, { design: null });
  go('npcadmin');
}

/** 관리자: 신고 3개 이상 풍등 모아 보기 → 내리기 / 문제없음 */
async function openReportedList() {
  const list = el('div', { class: 'reported-list' }, el('p', { class: 'admin-msg' }, '불러오는 중…'));
  overlay(el('div', { class: 'v-card reported-card' }, el('h2', { class: 'card-title' }, '신고된 풍등'), list, el('div', { class: 'card-actions' }, el('button', { class: 'btn', on: { click: () => (sfx.tap(), closeOverlay()) } }, '닫기'))));
  const rows = S.admin?.online ? await fetchReported(S.admin.code) : null;
  if (!rows) return list.replaceChildren(el('p', { class: 'admin-msg' }, '서버에 연결되어 있어야 볼 수 있어요. (서버 설정 SQL과 docs/supabase_reports.sql을 실행했는지 확인해 주세요)'));
  if (!rows.length) return list.replaceChildren(el('p', { class: 'admin-msg' }, '신고가 3개 이상 쌓인 풍등이 없어요.'));
  const item = (r) => {
    const spr = fitSprite((S0, px) => lanternSprite(r.design, { S: S0, px, light: 1, pad: 0 }), 48, 54, 1);
    const cv = el('canvas');
    cv.width = 48;
    cv.height = 54;
    const g = cv.getContext('2d');
    const sc = Math.min(1, 48 / spr.width, 54 / spr.height);
    g.imageSmoothingEnabled = false;
    g.drawImage(spr, Math.round((48 - spr.width * sc) / 2), Math.round((54 - spr.height * sc) / 2), spr.width * sc, spr.height * sc);
    const row = el('div', { class: 'reported-item' });
    const act = async (action) => {
      const ok = await adminLantern(S.admin.code, r.sid, action);
      toast(ok ? (action === 'delete' ? '풍등을 내렸어요' : '신고를 지웠어요') : '처리하지 못했어요');
      if (ok) row.remove();
    };
    row.append(
      cv,
      el(
        'div',
        { class: 'npc-info' },
        el('b', {}, r.nick, el('em', { class: `npc-tag${r.reports >= 10 ? ' down' : ''}` }, r.reports >= 10 ? `신고 ${r.reports} · 내려감` : `신고 ${r.reports}`)),
        el('span', {}, r.design.text?.t ? `“${r.design.text.t}”` : '(쪽지 없음)'),
        el('span', { class: 'reasons' }, r.reasons),
      ),
      el('div', { class: 'npc-btns' }, el('button', { class: 'btn sm go', on: { click: () => act('delete') } }, '내리기'), el('button', { class: 'btn sm', on: { click: () => act('clear') } }, '문제없음')),
    );
    return row;
  };
  list.replaceChildren(...rows.map(item));
}

async function storeNpc(key, patch) {
  const cur = currentNpc(key);
  const data = { before: cur.before, after: cur.after, design: cur.design || null, ...patch };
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
    await Promise.race([Promise.all([document.fonts.load('700 12px SnowText'), document.fonts.load('400 16px Kkokkoma', '소원')]), new Promise((r) => setTimeout(r, 1500))]);
  } catch {}
  // 손글씨 글꼴이 늦게 도착하면 쪽지 글씨를 다시 그린다
  document.fonts
    .load('400 16px Kkokkoma', '소원')
    .then((f) => {
      if (!f.length) return;
      tagFont.ver++;
      view.draw(clock);
      drawTagPreview();
    })
    .catch(() => {});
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
