// 마을 사람(NPC) 풍등 그림 — 같은 소원등 모양에 NPC마다 고운 파스텔 한지와 이야기 그림.
// 게임의 만들기 기능(도장·한지)과 따로, 직접 그린 풍등이다. 좌표는 가로 100 × 세로 140 기준.

const TAU = Math.PI * 2;

/** 풍등 몸 윤곽 (위가 넓고 아래로 갈수록 좁아지는 소원등) */
function bodyPath(g) {
  g.beginPath();
  g.moveTo(16, 12);
  g.bezierCurveTo(6, 30, 3, 50, 5, 64);
  g.bezierCurveTo(7, 86, 14, 110, 20, 126);
  g.quadraticCurveTo(50, 134, 80, 126);
  g.bezierCurveTo(86, 110, 93, 86, 95, 64);
  g.bezierCurveTo(97, 50, 94, 30, 84, 12);
  g.quadraticCurveTo(50, 18, 16, 12);
  g.closePath();
}

const PAL = {
  snowman: { paper: '#d3e6f7', edge: '#7fa4c9', rim: '#eef6fd', deep: '#a9c8e6' },
  monkey: { paper: '#f1d39b', edge: '#b68a4b', rim: '#fbeccc', deep: '#e2bb78' },
  yangsun: { paper: '#f6cdd7', edge: '#c78a9b', rim: '#fde9ee', deep: '#eab3c2' },
  snake: { paper: '#d3e8c6', edge: '#83a86c', rim: '#eef7e6', deep: '#b9d6a6' },
  nyang: { paper: '#ecd9b8', edge: '#a7875c', rim: '#f8eedb', deep: '#dcc49a' },
  rabbit: { paper: '#f4d0db', edge: '#c58799', rim: '#fde9ef', deep: '#e8b5c5' },
  hunjang: { paper: '#e5ddf3', edge: '#9a88b9', rim: '#f4f0fb', deep: '#cfc2e8' },
  horse: { paper: '#f7e3c8', edge: '#bf966a', rim: '#fdf3e4', deep: '#ecceA6' },
  dog: { paper: '#f7e6a8', edge: '#c3a050', rim: '#fdf5d6', deep: '#ecd283' },
};

function lantern(g, key, light) {
  const p = PAL[key];
  // 끈
  g.strokeStyle = '#8c7a6a';
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(50, -2);
  g.lineTo(50, 12);
  g.stroke();
  // 몸 (안에서 비치는 불빛: 아래 가운데가 밝다)
  bodyPath(g);
  const gr = g.createRadialGradient(50, 104, 4, 50, 78, 72);
  gr.addColorStop(0, light > 0.5 ? '#fff6dc' : p.rim);
  gr.addColorStop(0.45, p.paper);
  gr.addColorStop(1, p.deep);
  g.fillStyle = gr;
  g.fill();
  // 세로 살 (은은하게)
  g.save();
  bodyPath(g);
  g.clip();
  g.strokeStyle = p.edge;
  g.globalAlpha = 0.22;
  g.lineWidth = 1.2;
  for (const x of [28, 72]) {
    g.beginPath();
    g.moveTo(x + (x < 50 ? -8 : 8), 12);
    g.quadraticCurveTo(x + (x < 50 ? -12 : 12), 70, x + (x < 50 ? 2 : -2), 130);
    g.stroke();
  }
  g.restore();
}

function finish(g, key, light) {
  const p = PAL[key];
  // 윗테
  g.beginPath();
  g.ellipse(50, 12, 34.5, 5.5, 0, 0, TAU);
  g.fillStyle = p.rim;
  g.fill();
  g.lineWidth = 2;
  g.strokeStyle = p.edge;
  g.stroke();
  // 몸 테두리
  bodyPath(g);
  g.lineWidth = 2.4;
  g.strokeStyle = p.edge;
  g.stroke();
  // 아래 받침과 불꽃
  g.beginPath();
  g.ellipse(50, 127.5, 22, 4.5, 0, 0, TAU);
  g.fillStyle = p.deep;
  g.fill();
  g.strokeStyle = p.edge;
  g.lineWidth = 1.6;
  g.stroke();
  const f = light > 0.5 ? 1 : 0.8;
  g.beginPath();
  g.moveTo(50, 112 - 6 * f);
  g.bezierCurveTo(56, 118, 56, 126, 50, 126);
  g.bezierCurveTo(44, 126, 44, 118, 50, 112 - 6 * f);
  g.fillStyle = '#ffc94a';
  g.fill();
  g.beginPath();
  g.ellipse(50, 122, 2.6, 3.6, 0, 0, TAU);
  g.fillStyle = '#fff3c2';
  g.fill();
}

// ── 작은 그림 도구
const circle = (g, x, y, r, fill, stroke, lw = 1.6) => {
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  if (fill) (g.fillStyle = fill), g.fill();
  if (stroke) (g.strokeStyle = stroke), (g.lineWidth = lw), g.stroke();
};
const ell = (g, x, y, rx, ry, fill, stroke, lw = 1.6, rot = 0) => {
  g.beginPath();
  g.ellipse(x, y, rx, ry, rot, 0, TAU);
  if (fill) (g.fillStyle = fill), g.fill();
  if (stroke) (g.strokeStyle = stroke), (g.lineWidth = lw), g.stroke();
};
const line = (g, pts, stroke, lw = 1.6) => {
  g.beginPath();
  g.moveTo(...pts[0]);
  for (const q of pts.slice(1)) g.lineTo(...q);
  g.strokeStyle = stroke;
  g.lineWidth = lw;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.stroke();
};
const eyes = (g, x1, x2, y, r = 1.8, c = '#3a2a24') => {
  circle(g, x1, y, r, c);
  circle(g, x2, y, r, c);
};
const closedEyes = (g, x1, x2, y, c = '#3a2a24') => {
  for (const x of [x1, x2]) {
    g.beginPath();
    g.arc(x, y - 1, 2.6, 0.15 * Math.PI, 0.85 * Math.PI);
    g.strokeStyle = c;
    g.lineWidth = 1.6;
    g.stroke();
  }
};
const blush = (g, x1, x2, y) => {
  ell(g, x1, y, 2.8, 1.7, 'rgba(240,130,140,.55)');
  ell(g, x2, y, 2.8, 1.7, 'rgba(240,130,140,.55)');
};
function snowflake(g, x, y, r, c) {
  for (let k = 0; k < 3; k++) {
    const a = (k * Math.PI) / 3;
    line(g, [[x - Math.cos(a) * r, y - Math.sin(a) * r], [x + Math.cos(a) * r, y + Math.sin(a) * r]], c, 1.4);
  }
}
function heart(g, x, y, s, fill) {
  g.beginPath();
  g.moveTo(x, y + s * 0.9);
  g.bezierCurveTo(x - s * 1.3, y, x - s * 0.9, y - s * 0.9, x, y - s * 0.35);
  g.bezierCurveTo(x + s * 0.9, y - s * 0.9, x + s * 1.3, y, x, y + s * 0.9);
  g.fillStyle = fill;
  g.fill();
}
function bowl(g, x, y, w, color = '#dfeaf2', band = '#9fbcd2', edge = '#6f8fa8') {
  // 떡국 그릇: 위 국물(타원) + 아래 그릇
  g.beginPath();
  g.moveTo(x - w, y);
  g.quadraticCurveTo(x, y + w * 1.05, x + w, y);
  g.closePath();
  g.fillStyle = color;
  g.fill();
  g.strokeStyle = edge;
  g.lineWidth = 1.5;
  g.stroke();
  line(g, [[x - w * 0.8, y + w * 0.22], [x + w * 0.8, y + w * 0.22]], band, 1.6);
  ell(g, x, y, w, w * 0.22, '#fbf4e2', edge, 1.4);
  ell(g, x - w * 0.35, y, w * 0.22, w * 0.1, '#ffffff');
  ell(g, x + w * 0.25, y - 0.5, w * 0.2, w * 0.09, '#ffffff');
  ell(g, x + w * 0.05, y + 1, w * 0.12, w * 0.07, '#f2c94c');
  line(g, [[x + w * 0.45, y], [x + w * 0.62, y - 1]], '#6aa84f', 1.4);
}
function steam(g, x, y, c = 'rgba(150,150,150,.6)') {
  for (const dx of [-5, 0, 5]) {
    g.beginPath();
    g.moveTo(x + dx, y);
    g.bezierCurveTo(x + dx - 3, y - 4, x + dx + 3, y - 7, x + dx, y - 11);
    g.strokeStyle = c;
    g.lineWidth = 1.3;
    g.stroke();
  }
}

// ── NPC마다 그림
const ART = {
  snowman(g) {
    for (const [x, y] of [[20, 30], [80, 30], [22, 100], [78, 100]]) snowflake(g, x, y, 5, '#86afd8');
    circle(g, 50, 86, 17, '#ffffff', '#9db7cf', 1.4);
    circle(g, 50, 58, 12, '#ffffff', '#9db7cf', 1.4);
    // 빨간 목도리
    g.beginPath();
    g.moveTo(39, 67);
    g.quadraticCurveTo(50, 73, 61, 67);
    g.lineTo(61, 71);
    g.quadraticCurveTo(50, 77, 39, 71);
    g.closePath();
    g.fillStyle = '#e05a4f';
    g.fill();
    g.fillRect(55, 70, 4, 9);
    eyes(g, 45.5, 54.5, 55, 1.6);
    g.beginPath();
    g.moveTo(50, 58);
    g.lineTo(57, 60);
    g.lineTo(50, 60.5);
    g.fillStyle = '#f08a3c';
    g.fill();
    for (const y of [82, 89, 96]) circle(g, 50, y, 1.6, '#3a2a24');
    line(g, [[33, 80], [24, 72]], '#8a6a4a', 1.6);
    line(g, [[67, 80], [76, 72]], '#8a6a4a', 1.6);
  },
  monkey(g) {
    // 원숭이 얼굴 (탈을 벗은 환한 얼굴)
    circle(g, 32, 64, 8, '#a56d45', '#7d4f30');
    circle(g, 68, 64, 8, '#a56d45', '#7d4f30');
    circle(g, 32, 64, 4.5, '#e8b98e');
    circle(g, 68, 64, 4.5, '#e8b98e');
    ell(g, 50, 64, 18, 20, '#a56d45', '#7d4f30', 1.5);
    ell(g, 50, 69, 13, 13, '#f0c99f');
    eyes(g, 44.5, 55.5, 64, 1.8);
    blush(g, 41, 59, 70);
    g.beginPath();
    g.arc(50, 71, 4, 0.15 * Math.PI, 0.85 * Math.PI);
    g.strokeStyle = '#7d4f30';
    g.lineWidth = 1.5;
    g.stroke();
    // 벗겨 낸 탈 자국 (빗금)
    for (const [x, y] of [[74, 92], [80, 100]]) line(g, [[x, y], [x + 7, y - 7]], '#b68a4b', 1.5);
  },
  yangsun(g) {
    // 엄마 공방의 연 (방패연처럼 마름모 연) + 꼬리 리본
    g.beginPath();
    g.moveTo(50, 32);
    g.lineTo(71, 58);
    g.lineTo(50, 84);
    g.lineTo(29, 58);
    g.closePath();
    g.fillStyle = '#e46d6a';
    g.fill();
    g.strokeStyle = '#b2433f';
    g.lineWidth = 1.6;
    g.stroke();
    line(g, [[50, 32], [50, 84]], '#fbe3d6', 1.5);
    line(g, [[29, 58], [71, 58]], '#fbe3d6', 1.5);
    circle(g, 50, 58, 5, '#f6cdd7', '#fbe3d6', 1.4);
    line(g, [[50, 84], [47, 92], [53, 100], [50, 108]], '#8a7a6a', 1.2);
    for (const [x, y, c] of [[47, 92, '#6fb3c7'], [53, 100, '#e46d6a']]) {
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x - 5, y - 3);
      g.lineTo(x - 5, y + 3);
      g.closePath();
      g.moveTo(x, y);
      g.lineTo(x + 5, y - 3);
      g.lineTo(x + 5, y + 3);
      g.closePath();
      g.fillStyle = c;
      g.fill();
    }
  },
  snake(g) {
    // 물결 + 물고기 + 어망
    for (const y of [36, 100]) {
      g.beginPath();
      g.moveTo(16, y);
      for (let x = 16; x <= 84; x += 8) g.quadraticCurveTo(x + 2, y - 4, x + 4, y), g.quadraticCurveTo(x + 6, y + 4, x + 8, y);
      g.strokeStyle = '#7fb7a6';
      g.lineWidth = 1.5;
      g.stroke();
    }
    ell(g, 46, 56, 18, 9.5, '#5f9fa8', '#3f7a82', 1.5);
    g.beginPath();
    g.moveTo(62, 56);
    g.lineTo(74, 47);
    g.lineTo(74, 65);
    g.closePath();
    g.fillStyle = '#5f9fa8';
    g.fill();
    g.strokeStyle = '#3f7a82';
    g.stroke();
    circle(g, 34, 54, 1.8, '#1f3236');
    for (const [x, y] of [[44, 54], [50, 58], [44, 60], [52, 52]]) {
      g.beginPath();
      g.arc(x, y, 2.6, -0.5 * Math.PI, 0.5 * Math.PI);
      g.strokeStyle = '#a6d3d0';
      g.lineWidth = 1.1;
      g.stroke();
    }
    // 어망 (반원 그물)
    g.save();
    g.beginPath();
    g.moveTo(34, 74);
    g.quadraticCurveTo(50, 98, 66, 74);
    g.closePath();
    g.clip();
    g.fillStyle = 'rgba(196,160,96,.25)';
    g.fillRect(30, 70, 40, 30);
    for (let k = -30; k <= 40; k += 5) {
      line(g, [[34 + k, 74], [54 + k, 98]], '#b08a4c', 1.1);
      line(g, [[66 - k, 74], [46 - k, 98]], '#b08a4c', 1.1);
    }
    g.restore();
    line(g, [[32, 74], [68, 74]], '#8a6a3a', 2);
  },
  nyang(g) {
    // 삿갓 쓴 고양이 얼굴 (눈 감고 흐뭇) + 떡국 한 그릇
    g.beginPath();
    g.moveTo(32, 46);
    g.lineTo(36, 30);
    g.lineTo(43, 40);
    g.lineTo(57, 40);
    g.lineTo(64, 30);
    g.lineTo(68, 46);
    g.quadraticCurveTo(72, 70, 50, 72);
    g.quadraticCurveTo(28, 70, 32, 46);
    g.closePath();
    g.fillStyle = '#d9a36a';
    g.fill();
    g.strokeStyle = '#9c6b3c';
    g.lineWidth = 1.5;
    g.stroke();
    for (const x of [44, 50, 56]) line(g, [[x, 41], [x, 46]], '#b77d47', 1.4);
    closedEyes(g, 43, 57, 56);
    blush(g, 40, 60, 62);
    g.beginPath();
    g.moveTo(48, 61);
    g.lineTo(52, 61);
    g.lineTo(50, 63);
    g.closePath();
    g.fillStyle = '#d77a76';
    g.fill();
    line(g, [[30, 60], [38, 61]], '#9c6b3c', 1);
    line(g, [[62, 61], [70, 60]], '#9c6b3c', 1);
    bowl(g, 50, 86, 17);
    steam(g, 50, 80);
  },
  rabbit(g) {
    // 쥐 사장님께 전한 마음: 하트, 치즈, 댕기 리본
    heart(g, 50, 44, 13, '#e3708e');
    g.beginPath();
    g.moveTo(34, 82);
    g.lineTo(66, 70);
    g.lineTo(66, 82);
    g.closePath();
    g.fillStyle = '#f4c64e';
    g.fill();
    g.beginPath();
    g.moveTo(34, 82);
    g.lineTo(66, 82);
    g.lineTo(66, 88);
    g.lineTo(34, 88);
    g.closePath();
    g.fillStyle = '#e8b23b';
    g.fill();
    g.strokeStyle = '#c28a2a';
    g.lineWidth = 1.3;
    g.stroke();
    for (const [x, y, r] of [[48, 80, 2], [58, 84, 1.6], [41, 85, 1.4]]) circle(g, x, y, r, '#d69a2a');
    // 댕기 리본
    g.beginPath();
    g.moveTo(50, 99);
    g.lineTo(39, 92);
    g.lineTo(39, 106);
    g.closePath();
    g.moveTo(50, 99);
    g.lineTo(61, 92);
    g.lineTo(61, 106);
    g.closePath();
    g.fillStyle = '#c94a6a';
    g.fill();
    circle(g, 50, 99, 2.6, '#a8344f');
    line(g, [[48, 101], [42, 109]], '#c94a6a', 2);
    line(g, [[52, 101], [58, 109]], '#c94a6a', 2);
  },
  hunjang(g) {
    // 되찾은 화보집: 펼친 책에 젖소 무늬 기니피그 사진 + 반짝이
    g.beginPath();
    g.moveTo(50, 44);
    g.lineTo(24, 38);
    g.lineTo(24, 86);
    g.lineTo(50, 92);
    g.lineTo(76, 86);
    g.lineTo(76, 38);
    g.closePath();
    g.fillStyle = '#fffaf0';
    g.fill();
    g.strokeStyle = '#8c7aa8';
    g.lineWidth = 1.5;
    g.stroke();
    line(g, [[50, 44], [50, 92]], '#8c7aa8', 1.4);
    // 왼쪽 쪽: 기니피그 얼굴
    ell(g, 37, 64, 10, 9, '#ffffff', '#6f6380', 1.2);
    g.save();
    g.beginPath();
    g.ellipse(37, 64, 10, 9, 0, 0, TAU);
    g.clip();
    ell(g, 31, 59, 6, 6, '#2f2a33');
    ell(g, 44, 70, 5, 4, '#2f2a33');
    g.restore();
    eyes(g, 34, 40, 63, 1.3);
    ell(g, 37, 67, 1.6, 1.1, '#f0a0a8');
    // 오른쪽 쪽: 글줄
    for (const y of [54, 60, 66, 72]) line(g, [[56, y], [70, y - 1]], '#c3b6d8', 1.4);
    // 반짝
    for (const [x, y, r] of [[78, 32, 4], [22, 98, 3.2]]) {
      line(g, [[x - r, y], [x + r, y]], '#f2c14e', 1.6);
      line(g, [[x, y - r], [x, y + r]], '#f2c14e', 1.6);
    }
    heart(g, 63, 82, 3.4, '#e3708e');
  },
  horse(g) {
    // 드디어 쉬는 말 사장님: 눈 감은 얼굴 + Zz + 따뜻한 차 한 잔
    ell(g, 50, 60, 15, 19, '#b9824f', '#8a5a34', 1.5);
    g.beginPath();
    g.moveTo(38, 46);
    g.lineTo(36, 34);
    g.lineTo(44, 43);
    g.closePath();
    g.moveTo(62, 46);
    g.lineTo(64, 34);
    g.lineTo(56, 43);
    g.closePath();
    g.fillStyle = '#b9824f';
    g.fill();
    g.strokeStyle = '#8a5a34';
    g.stroke();
    // 갈기
    g.beginPath();
    g.moveTo(43, 42);
    g.quadraticCurveTo(50, 36, 57, 42);
    g.quadraticCurveTo(52, 50, 47, 46);
    g.closePath();
    g.fillStyle = '#5b3a24';
    g.fill();
    ell(g, 50, 70, 10, 8, '#e8c79e');
    closedEyes(g, 44, 56, 58);
    ell(g, 46.5, 71, 1.3, 1.6, '#8a5a34');
    ell(g, 53.5, 71, 1.3, 1.6, '#8a5a34');
    blush(g, 39, 61, 64);
    g.font = 'bold 11px sans-serif';
    g.fillStyle = '#9c7ab8';
    g.fillText('Z', 68, 44);
    g.font = 'bold 8px sans-serif';
    g.fillText('z', 76, 36);
    // 찻잔
    g.beginPath();
    g.moveTo(40, 92);
    g.lineTo(60, 92);
    g.quadraticCurveTo(59, 106, 50, 106);
    g.quadraticCurveTo(41, 106, 40, 92);
    g.closePath();
    g.fillStyle = '#ffffff';
    g.fill();
    g.strokeStyle = '#a7866a';
    g.lineWidth = 1.4;
    g.stroke();
    g.beginPath();
    g.arc(62, 97, 3.4, -0.5 * Math.PI, 0.5 * Math.PI);
    g.stroke();
    ell(g, 50, 92, 10, 2, '#c99a5c');
    steam(g, 50, 89, 'rgba(160,130,110,.55)');
  },
  dog(g) {
    // 엄마의 떡국: 김 나는 떡국 한 그릇 + 엄마 마음(하트) + 보따리
    heart(g, 50, 34, 7, '#ef8a8a');
    bowl(g, 50, 60, 22);
    steam(g, 50, 52, 'rgba(140,140,140,.55)');
    // 보따리
    g.beginPath();
    g.moveTo(40, 104);
    g.quadraticCurveTo(38, 88, 50, 88);
    g.quadraticCurveTo(62, 88, 60, 104);
    g.closePath();
    g.fillStyle = '#6f8fd0';
    g.fill();
    g.strokeStyle = '#4d6aa8';
    g.lineWidth = 1.4;
    g.stroke();
    for (const [x, y] of [[44, 96], [52, 93], [56, 99]]) circle(g, x, y, 1.3, '#ffffff');
    g.beginPath();
    g.moveTo(50, 88);
    g.lineTo(44, 82);
    g.lineTo(46, 88);
    g.moveTo(50, 88);
    g.lineTo(56, 82);
    g.lineTo(54, 88);
    g.fillStyle = '#4d6aa8';
    g.fill();
  },
};

const cache = new Map();

/**
 * NPC 풍등 그림. h = 풍등 높이(px). 반환 캔버스 (anchorY = 풍등 바닥 줄)
 * pad > 0 이면 둘레에 불빛 번짐을 그린다.
 */
export function npcArt(key, h, { light = 1, pad = 0, px = 1 } = {}) {
  const ck = `${key}|${h}|${light}|${pad}|${px}`;
  if (cache.has(ck)) return cache.get(ck);
  // ① 마을 도트 크기로 작게 그린다 (풍등 높이 h/px 칸)
  px = Math.max(1, Math.round(px));
  const ah = Math.max(12, Math.round(h / px));
  const s = ah / 140;
  const aw = Math.ceil(100 * s) + 2;
  const ahh = Math.ceil(ah + 6 * s) + 2;
  const sm = document.createElement('canvas');
  sm.width = aw;
  sm.height = ahh;
  const sg = sm.getContext('2d');
  sg.save();
  sg.translate(1, 1 + 2 * s);
  sg.scale(s, s);
  lantern(sg, key, light);
  sg.save();
  bodyPath(sg);
  sg.clip();
  (ART[key] || (() => {}))(sg);
  sg.restore();
  finish(sg, key, light);
  sg.restore();
  // ② 도트로: 반투명 가장자리를 없애고, 바깥에 한 칸 테두리(한지 테두리 색)
  const d = sg.getImageData(0, 0, aw, ahh);
  const A = d.data;
  const edge = PAL[key].edge;
  const er = parseInt(edge.slice(1, 3), 16);
  const eg = parseInt(edge.slice(3, 5), 16);
  const eb = parseInt(edge.slice(5, 7), 16);
  for (let i = 3; i < A.length; i += 4) A[i] = A[i] >= 120 ? 255 : 0;
  const mark = [];
  for (let y = 0; y < ahh; y++)
    for (let x = 0; x < aw; x++) {
      const p = y * aw + x;
      if (A[p * 4 + 3]) continue;
      if ((x > 0 && A[(p - 1) * 4 + 3]) || (x < aw - 1 && A[(p + 1) * 4 + 3]) || (y > 0 && A[(p - aw) * 4 + 3]) || (y < ahh - 1 && A[(p + aw) * 4 + 3])) mark.push(p);
    }
  for (const p of mark) A.set([er * 0.8, eg * 0.8, eb * 0.8, 255], p * 4);
  sg.putImageData(d, 0, 0);
  // ③ px배로 키우고 불빛 번짐
  const c = document.createElement('canvas');
  c.width = aw * px + pad * 2;
  c.height = ahh * px + pad * 2;
  const g = c.getContext('2d');
  if (pad > 0 && light > 0.1) {
    const cx = c.width / 2;
    const cy = pad + 80 * s * px;
    const R = Math.min(c.width, c.height) / 2 - 1;
    const gr = g.createRadialGradient(cx, cy, 4 * s * px, cx, Math.min(cy, c.height / 2), R);
    gr.addColorStop(0, `rgba(255,200,110,${0.42 * light})`);
    gr.addColorStop(0.55, `rgba(255,180,90,${0.12 * light})`);
    gr.addColorStop(1, 'rgba(255,180,90,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, c.width, c.height);
  }
  g.imageSmoothingEnabled = false;
  g.drawImage(sm, pad, pad, aw * px, ahh * px);
  c.anchorY = pad + Math.round((1 + 2 * s + 132 * s) * px);
  if (cache.size > 200) cache.clear();
  cache.set(ck, c);
  return c;
}

export const NPC_ART_KEYS = Object.keys(ART);
