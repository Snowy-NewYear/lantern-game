// 소리: 효과음은 Web Audio로 직접 만들고, 배경음악은 마을의 game_lamp.mp3 (잔잔한 국악풍)
// 마을 안에서 열리면 마을 음악 설정(켜짐/꺼짐)을 따른다.

let ctx = null;
let master = null;
let windNode = null;
let enabled = true;
const bgm = new Audio('assets/game_lamp.mp3');
bgm.loop = true;
bgm.volume = 0.42;
let bgmWanted = false;

function ac() {
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    ctx = new C();
    master = ctx.createGain();
    master.gain.value = 0.7;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function noiseBuf(sec = 1) {
  const c = ac();
  const b = c.createBuffer(1, Math.floor(c.sampleRate * sec), c.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}
let NB = null;

function noise({ dur = 0.2, f0 = 1200, f1 = f0, q = 1, gain = 0.3, type = 'bandpass', attack = 0.005, at = 0 }) {
  const c = ac();
  if (!c || !enabled) return;
  NB ??= noiseBuf(1.5);
  const t = c.currentTime + at;
  const s = c.createBufferSource();
  s.buffer = NB;
  const f = c.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(f0, t);
  f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(master);
  s.start(t, Math.random() * 0.5);
  s.stop(t + dur + 0.05);
}

function tone({ f = 440, dur = 0.3, gain = 0.2, type = 'sine', at = 0, f1 = f, attack = 0.005 }) {
  const c = ac();
  if (!c || !enabled) return;
  const t = c.currentTime + at;
  const o = c.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (f1 !== f) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
}

export const sfx = {
  /** 한지 펼치기: 사락 */
  unfold() {
    noise({ dur: 0.22, f0: 2400, f1: 5200, q: 0.8, gain: 0.16, attack: 0.03 });
    noise({ dur: 0.12, f0: 3800, q: 1.2, gain: 0.07, at: 0.08 });
  },
  /** 한지 붙이기: 톡 + 쓱 */
  stick() {
    tone({ f: 210, f1: 120, dur: 0.09, gain: 0.16, type: 'triangle' });
    noise({ dur: 0.16, f0: 1600, f1: 900, q: 0.9, gain: 0.12, at: 0.02 });
  },
  /** 종이 문양 붙이기 */
  paper() {
    noise({ dur: 0.14, f0: 3000, f1: 1800, q: 1, gain: 0.12 });
    tone({ f: 320, f1: 200, dur: 0.06, gain: 0.08, type: 'triangle', at: 0.08 });
  },
  /** 인주 묻히기 */
  ink() {
    noise({ dur: 0.08, f0: 900, q: 2, gain: 0.1 });
  },
  /** 도장 찍기: 쿵 */
  stamp() {
    tone({ f: 150, f1: 70, dur: 0.16, gain: 0.32, type: 'sine' });
    noise({ dur: 0.05, f0: 1800, q: 1.5, gain: 0.14 });
  },
  /** 나무 도구 소리 (버튼·고르기) */
  wood() {
    tone({ f: 740, f1: 520, dur: 0.07, gain: 0.12, type: 'triangle' });
    noise({ dur: 0.04, f0: 1400, q: 6, gain: 0.08 });
  },
  tap() {
    tone({ f: 900, f1: 700, dur: 0.04, gain: 0.06, type: 'triangle' });
  },
  /** 불 켜기: 화르륵 + 맑은 소리 */
  light() {
    noise({ dur: 0.7, f0: 300, f1: 1400, q: 0.7, gain: 0.12, attack: 0.25, type: 'lowpass' });
    [784, 1175, 1568].forEach((f, i) => tone({ f, dur: 1.4, gain: 0.05, at: 0.25 + i * 0.12, attack: 0.02 }));
  },
  /** 은은한 종소리 */
  bell(at = 0) {
    const base = 523.25;
    [[1, 0.16], [2.76, 0.06], [5.4, 0.03], [1.5, 0.05]].forEach(([k, g]) => tone({ f: base * k, dur: 3.2 / Math.sqrt(k), gain: g, at, attack: 0.004 }));
  },
  sparkle() {
    [1568, 2093, 2637].forEach((f, i) => tone({ f, dur: 0.35, gain: 0.05, at: i * 0.07 }));
  },
  charge(level) {
    tone({ f: 300 + level * 500, dur: 0.12, gain: 0.04, type: 'sine' });
  },
};

/** 겨울밤 바람 (계속) */
export function wind(on) {
  const c = ac();
  if (!c) return;
  if (on && enabled && !windNode) {
    NB ??= noiseBuf(1.5);
    const s = c.createBufferSource();
    s.buffer = NB;
    s.loop = true;
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 420;
    f.Q.value = 0.6;
    const lfo = c.createOscillator();
    lfo.frequency.value = 0.13;
    const lg = c.createGain();
    lg.gain.value = 180;
    lfo.connect(lg).connect(f.frequency);
    const g = c.createGain();
    g.gain.value = 0.0001;
    g.gain.exponentialRampToValueAtTime(0.05, c.currentTime + 1.5);
    s.connect(f).connect(g).connect(master);
    s.start();
    lfo.start();
    windNode = { s, lfo, g };
  } else if ((!on || !enabled) && windNode) {
    const w = windNode;
    windNode = null;
    w.g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.6);
    setTimeout(() => {
      try {
        w.s.stop();
        w.lfo.stop();
      } catch {}
    }, 700);
  }
}

export function setSound(on) {
  enabled = on;
  if (!on) {
    bgm.pause();
    wind(false);
  } else if (bgmWanted) bgm.play().catch(() => {});
}
export const soundOn = () => enabled;

/** 첫 터치 때 음악 시작 (브라우저 자동재생 제한) */
export function startMusic() {
  bgmWanted = true;
  ac();
  if (enabled) bgm.play().catch(() => {});
}
export function stopMusic() {
  bgmWanted = false;
  bgm.pause();
}
