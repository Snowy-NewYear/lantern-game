// 눈꽃마을(맵)과 이야기하기 — 연날리기(kite-game/src/village.ts)와 같은 약속
// 게임은 맵의 포탈(lamp)에서 iframe으로 열린다. 나가기: { sv: 1, type: 'exit' }
import { checkText } from './filter.js';

export function isInVillage(win = window) {
  try {
    return Boolean(win.parent) && win.parent !== win;
  } catch {
    return true;
  }
}

/** 맵에 나가기 신호. 맵 안이 아니면 false */
export function exitToVillage(win = window) {
  if (!isInVillage(win)) return false;
  win.parent.postMessage({ sv: 1, type: 'exit' }, '*');
  return true;
}

/** 우리 음악을 틀 테니 마을 음악은 쉬어 달라고 알린다. 맵은 { sv:1, type:'bgm', on }으로 답한다 */
export function askMusic(onAnswer, win = window) {
  if (!isInVillage(win)) return;
  win.addEventListener('message', (e) => {
    if (e.source !== win.parent) return;
    if (e.data?.sv === 1 && e.data.type === 'bgm') onAnswer(e.data.on !== false);
  });
  win.parent.postMessage({ sv: 1, type: 'bgm' }, '*');
}

/** 보상 (마을 엽전) */
export function sendReward(coins, lines, win = window) {
  if (!isInVillage(win)) return;
  win.parent.postMessage({ sv: 1, type: 'reward', coins, lines }, '*');
}

function readJSON(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export const ANIMALS = ['rabbit', 'tiger', 'dragon', 'snake', 'horse', 'sheep', 'monkey', 'chicken', 'dog', 'pig', 'mouse', 'cow'];

/** 내 동물 (마을에서 고른 sv_char.animal, 없으면 토끼) */
export function playerAnimal() {
  const c = readJSON('sv_char');
  return c && ANIMALS.includes(c.animal) ? c.animal : 'rabbit';
}

/** 마을 닉네임 (nick) */
export function playerNick() {
  try {
    const n = localStorage.getItem('nick');
    const v = n ? n.replace(/[<>&"'`\u0000-\u001f]/g, '').slice(0, 10) : '';
    // 예전에 정한 닉네임이 지금 금지어에 걸리면 쓰지 않는다 (풍등·밤하늘에 안 보이게)
    return v && checkText(v).ok ? v : '';
  } catch {
    return '';
  }
}
