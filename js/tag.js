// 소원 쪽지: 풍등 밑에 끈으로 매다는 세로 글씨 쪽지 (보내 주신 사진처럼 위쪽 색동 띠 + 양옆 띠)
//  - 쪽지 몸통은 도트로 (풍등과 같은 칸 크기)
//  - 글씨는 따로 촘촘하게 그려 얹는다 (작은 도트로는 한글이 뭉개져서)

// 쪽지 글씨: 손글씨 '학교안심 꼬꼬마' (OFL, css/style.css의 Kkokkoma) — 못 불러오면 SnowText
const FONT = (px) => `400 ${px}px Kkokkoma, SnowText, "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
/** 글꼴이 늦게 오면 쪽지 글씨를 다시 그리게 (캐시 열쇠에 넣는다) */
export const tagFont = { ver: 0 };

/** 쪽지 크기 (풍등 한 단위 28칸 기준) */
export const TAG = { w: 16, h: 36, cord: 4, cap: 6 }; // 풍등에 비해 작게

/** 쪽지가 들어갈 아래 여백 (텍셀) */
export function tagExtra(res) {
  const s = res / 28;
  return Math.round((TAG.cord + TAG.h + 3) * s);
}

const COL = {
  paper: [252, 246, 230],
  paperD: [238, 228, 204],
  edge: [232, 168, 82],
  red: [220, 76, 72],
  green: [62, 150, 128],
  yellow: [246, 206, 84],
  blue: [84, 120, 196],
  cord: [150, 104, 62],
  white: [252, 250, 244],
  whiteD: [238, 234, 224],
  whiteEdge: [214, 206, 190],
  fiber: [255, 255, 255],
};

/**
 * 쪽지 몸통을 RGBA 버퍼에 그린다. (cx, y0) = 끈이 시작하는 곳.
 * 반환: 글씨 칸 { x, y, w, h } (텍셀)
 */
export function drawTagBody(put, cx, y0, res) {
  const s = res / 28;
  const u = (n) => Math.max(1, Math.round(n * s));
  const W = u(TAG.w);
  const H = u(TAG.h);
  cx = Math.round(cx);
  // 끈
  const cordH = u(TAG.cord);
  for (let y = 0; y < cordH; y++) put(cx, y0 + y, COL.cord);
  const top = y0 + cordH;
  const x0 = cx - Math.floor(W / 2);
  const cut = Math.max(1, u(3)); // 위 모서리를 비스듬히 자른다
  // 흰 한지: 아주 옅은 결과 섬유, 가장자리는 살짝 그늘
  const hh = (x, y) => {
    let h = (x * 374761393 + y * 668265263) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (y < cut && (x < cut - y || x >= W - (cut - y))) continue;
      const edge = x === 0 || x === W - 1 || y === H - 1 || y === 0 || (y < cut && (x === cut - y || x === W - 1 - (cut - y)));
      let c = COL.white;
      const n = hh(x, y);
      if (edge) c = COL.whiteEdge;
      else if (n < 0.05) c = COL.fiber;
      else if (n > 0.97) c = COL.whiteD;
      put(x0 + x, top + y, c);
    }
  // 끈 구멍
  put(cx, top + Math.max(1, u(2)), COL.cord);
  const m = u(3);
  return { x: x0 + m, y: top + u(5), w: W - m * 2, h: H - u(8) };
}

// 세로쓰기 (W3C 한국어 조판 요구사항 klreq 기준)
//  - 줄은 위→아래, 줄 순서는 오른쪽→왼쪽
//  - 마침표·쉼표는 세로쓰기용 고리점(。)·모점(、)으로 바꿔 칸의 오른쪽 위에 찍는다
//  - 두 자리 이하 숫자는 한 칸에 가로로 묶는다 (예: 10분), 그보다 긴 숫자는 한 자씩 세운다
//  - 줄 첫머리에 문장 부호가 오지 않게 앞줄 끝에 붙인다
const PUNCT = { '.': '。', ',': '、', '。': '。', '、': '、' };
const ROTATE = new Set(['-', '~', '(', ')', '[', ']', '…', '—', ':', ';']);

/** 글자를 세로쓰기 칸으로: [{t, kind:'ch'|'punct'|'num'|'rot'}] */
function toCells(word) {
  const cells = [];
  const chars = [...word];
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (/[0-9]/.test(ch)) {
      let j = i;
      while (j < chars.length && /[0-9]/.test(chars[j])) j++;
      const run = chars.slice(i, j).join('');
      if (run.length <= 2) cells.push({ t: run, kind: 'num' });
      else for (const d of run) cells.push({ t: d, kind: 'ch' });
      i = j - 1;
    } else if (PUNCT[ch]) cells.push({ t: PUNCT[ch], kind: 'punct' });
    else if (ROTATE.has(ch)) cells.push({ t: ch, kind: 'rot' });
    else cells.push({ t: ch, kind: 'ch' });
  }
  return cells;
}

/** 쪽지 글씨 줄 나누기: 오른쪽 줄부터 읽는 순서의 칸 배열들. 띄어쓰기에서 줄을 바꾼다 */
export function tagCells(text) {
  const t = String(text || '').trim();
  if (!t) return [];
  const words = t.split(/\s+/).filter(Boolean).map(toCells);
  const n = words.reduce((a, w) => a + w.length, 0);
  const cols = n <= 7 ? 1 : n <= 14 ? 2 : 3;
  const cap = Math.max(1, Math.ceil(n / cols) + (cols > 1 ? 1 : 0)); // 단어가 덜 잘리게 한 칸 여유
  const out = [];
  let cur = [];
  for (let w of words) {
    while (w.length) {
      const room = cap - cur.length;
      if (w.length <= room) {
        cur = cur.concat(w);
        w = [];
      } else if (cur.length && w.length <= cap) {
        out.push(cur);
        cur = [];
      } else {
        cur = cur.concat(w.slice(0, room));
        w = w.slice(room);
        out.push(cur);
        cur = [];
      }
    }
  }
  if (cur.length) out.push(cur);
  // 줄 첫머리 문장 부호는 앞줄 끝으로
  for (let i = 1; i < out.length; i++)
    while (out[i].length && out[i][0].kind === 'punct') out[i - 1].push(out[i].shift());
  return out.filter((c) => c.length);
}

/** (예전 이름) 줄마다 글자를 이은 문자열 */
export const tagColumns = (text) => tagCells(text).map((c) => c.map((x) => x.t).join(''));

/** 글씨 캔버스 (w×h 픽셀). 작으면 null */
export function tagTextCanvas(text, w, h, color = '#2f2726') {
  const cols = tagCells(text);
  if (!cols.length || w < 6 || h < 10) return null;
  const rows = Math.max(...cols.map((c) => c.length));
  const size = Math.floor(Math.min(h / rows, (w / cols.length) * 0.92));
  if (size < 5) return null;
  const c = document.createElement('canvas');
  c.width = Math.ceil(w);
  c.height = Math.ceil(h);
  const g = c.getContext('2d');
  g.fillStyle = color;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const colW = w / cols.length;
  const usedH = rows * size;
  const y0 = Math.max(0, (h - usedH) / 2);
  // 손글씨를 굵게: 같은 색 테두리를 한 번 더 그린다 (꼬꼬마체는 굵기가 하나뿐)
  g.strokeStyle = color;
  g.lineJoin = 'round';
  const draw = (t, x, y, fs) => {
    g.font = FONT(fs);
    g.lineWidth = Math.max(1, fs * 0.09);
    g.strokeText(t, x, y);
    g.fillText(t, x, y);
  };
  cols.forEach((col, ci) => {
    const x = w - colW * (ci + 0.5); // 첫 줄이 오른쪽
    col.forEach((cell, ri) => {
      const y = y0 + size * (ri + 0.5);
      if (cell.kind === 'punct') {
        // 칸의 오른쪽 위에 직접 그린다 (글꼴마다 고리점 위치가 가로쓰기용 왼쪽 아래라서)
        g.save();
        g.lineWidth = Math.max(1, size * 0.08);
        g.lineCap = 'round';
        g.beginPath();
        if (cell.t === '。') g.arc(x + size * 0.24, y - size * 0.24, size * 0.11, 0, Math.PI * 2);
        else {
          g.moveTo(x + size * 0.12, y - size * 0.36);
          g.lineTo(x + size * 0.3, y - size * 0.18);
        }
        g.stroke();
        g.restore();
      } else if (cell.kind === 'num' && cell.t.length > 1) {
        draw(cell.t, x, y, Math.floor(size * 0.72)); // 두 자리 숫자는 한 칸에 가로로
      } else if (cell.kind === 'rot') {
        g.save();
        g.translate(x, y);
        g.rotate(Math.PI / 2);
        draw(cell.t, 0, 0, size);
        g.restore();
      } else draw(cell.t, x, y, size);
    });
  });
  return c;
}
