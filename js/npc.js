// 설날 마을 NPC 8명의 풍등 — 심부름(퀘스트) 전에는 고민, 끝낸 뒤에는 달라진 마음을 담는다.
// 기본값은 여기, 관리자가 고친 내용은 서버(sv_npc_lanterns)에 저장되어 모두에게 보인다.
import { sanitizeDesign } from './design.js';
import { geometry } from './shapes.js';

// 한지 번호: 0 아이보리 1 다홍 2 남색 3 청록 4 황금 5 먹 6 잎새 7 꽃잎 8 잎맥 9 닥껍질 10 노란꽃 11 구름결 12 분홍 13 하늘
// 인주 번호: 0 다홍 1 남색 2 청록 3 황금 4 먹 5 분홍 6 보라 7 흰색

/** 면마다 한지 고르기: pick(면 번호, 그 면의 세로 위치 0 위~1 아래) */
function papersFor(shape, pick) {
  const g = geometry(shape);
  const top = Math.min(...g.faceBox.map((b) => b.ty0));
  const span = Math.max(1, g.baseTy - top);
  return g.faceBox.map((b, f) => pick(f, ((b.ty0 + b.ty1) / 2 - top) / span, g));
}

const M = (k, x, y, z = 1, c = 0, r = 0) => ({ k, x, y, z, c, r });

function make(shape, pick, motifs, textInk = 4) {
  const g = geometry(shape);
  return sanitizeDesign({
    v: 2,
    shape,
    papers: papersFor(shape, pick),
    motifs: motifs.map((m, i) => ({ id: `n${i}`, ...m })),
    text: { t: '', on: true, c: textInk, size: 1, x: (g.text.x0 + g.text.x1) / 2 / g.W, y: (g.text.ty0 + g.text.ty1) / 2 / g.H, dir: 'h' },
  });
}

/**
 * 8명: 골격 · 장식 · 색 · 소원 문구(전/후, 긴 문장) · 풍등에 쓰는 짧은 글자(전/후) · 심부름 완료 확인(마을 저장 키)
 */
export const NPC_DEFAULTS = [
  {
    key: 'snowman',
    name: '눈사람',
    animal: '',
    // 둥근등 = 동그란 눈사람 몸. 하얀 한지에 눈송이, 가운데 빨간 목도리 매듭 띠
    design: () => make('round', (f, v) => (v < 0.12 ? 0 : v > 0.55 && v < 0.75 ? 13 : 0), [M('bd_knot2', 0.5, 0.56, 1, 0), M('snowflake', 0.3, 0.32, 1, 1), M('snowflake', 0.72, 0.36, 1, 1), M('snowflake', 0.5, 0.82, 1, 1)], 1),
    before: '내일도 녹지 않고 여기 있었으면 좋겠어.',
    after: '언젠가 녹아 사라지더라도, 우리 함께한 이 겨울은 오래 남았으면 좋겠어.',
    shortBefore: '녹지 않게 해 주세요',
    shortAfter: '함께한 겨울 오래오래',
    done: (L) => !!L('sv_qsy'),
  },
  {
    key: 'yangsun',
    name: '양순이',
    animal: 'sheep',
    // 동물등 = 양 귀. 몽글몽글 아이보리 털에 분홍 귀, 엄마 공방의 방패연과 꽃 띠
    design: () => make('animal', (f, v, g) => (g.faceBox[f].ty1 < g.faceBox[f].ty0 + 0 || v < 0.18 ? 12 : 9), [M('bangpae', 0.3, 0.66, 1, 5), M('bangpae', 0.7, 0.66, 1, 5), M('bd_flower', 0.5, 0.86, 1, 5)], 5),
    before: '엄마 공방에 손님이 많이많이 찾아왔으면 좋겠어요!',
    after: '오늘 엄마가 정말 많이 웃었어요. 내일도, 모레도 그렇게 웃었으면 좋겠어요!',
    shortBefore: '엄마 공방에 손님 가득!',
    shortAfter: '엄마가 매일 웃기를',
    done: (L) => !!(L('sv_kq') || {}).d,
  },
  {
    key: 'snake',
    name: '뱀 어부',
    animal: 'snake',
    // 초승달등 = 밤 낚시의 달. 청록·남색 물빛에 황금 물고기, 어망 격자 띠
    design: () => make('moon', (f) => (f % 2 ? 2 : 3), [M('fish', 0.3, 0.32, 1, 3), M('fish', 0.36, 0.7, 1, 3, 20), M('bd_lattice', 0.5, 0.5, 1, 7)], 7),
    before: '물고기 한 마리라도 잡아 봤으면 좋겠어...',
    after: '받은 만큼, 이번엔 내가 누군가에게 힘이 되어 주고 싶어.',
    shortBefore: '한 마리만 잡히게',
    shortAfter: '나도 누군가의 힘이 되길',
    done: (L) => (L('sv_snk') || 0) >= 2,
  },
  {
    key: 'nyang',
    name: '냥그네',
    animal: '',
    // 기와등 = 들어가 앉을 따뜻한 집. 먹빛 지붕, 황금빛 벽, 떡국 한 그릇과 구름 띠
    design: () => make('roof', (f, v) => (v < 0.42 ? 5 : 4), [M('tteokguk', 0.5, 0.74, 1, 0), M('bd_cloud', 0.5, 0.9, 1, 0)], 4),
    before: '나도... 따뜻한 떡국 한 그릇만 먹어 봤으면 좋겠네.',
    after: '내년에도, 그다음 해에도 친구들과 둘러앉아 떡국을 먹고 싶다네.',
    shortBefore: '떡국 한 그릇만',
    shortAfter: '내년에도 친구들과 함께',
    done: (L) => (L('sv_nyg') || 0) >= 2,
  },
  {
    key: 'rabbit',
    name: '갈색 토끼',
    animal: 'rabbit',
    // 연꽃등 = 조심스럽게 피어나는 마음. 분홍 꽃잎에 선물한 댕기와 매화 머리핀
    design: () => make('flower', (f, v) => (v > 0.85 ? 4 : 12), [M('daenggi', 0.5, 0.42, 1, 0), M('plum', 0.2, 0.42, 1, 0), M('plum', 0.8, 0.42, 1, 0)], 0),
    before: '그 애한테 딱 한마디만, 말을 걸 수 있으면 좋겠어...',
    after: '언젠가 그 애랑 나란히 걸으면서 같은 풍경을 보고 싶어.',
    shortBefore: '용기 내서 말 걸기',
    shortAfter: '나란히 같은 풍경을',
    done: (L) => (L('sv_lv') || 0) >= 7,
  },
  {
    key: 'hunjang',
    name: '기니 훈장님',
    animal: '',
    // 사각등 = 책과 화보. 젖소 무늬처럼 아이보리·먹 칸, 화보집과 '수(壽)' 문양, 대나무
    design: () => make('square', (f, v) => (v < 0.1 ? 0 : (f * 7) % 3 === 0 ? 5 : 0), [M('book', 0.3, 0.5, 1, 0), M('em_su', 0.72, 0.5, 1, 0), M('bamboo', 0.3, 0.8, 1, 2)], 4),
    before: '잃어버린 내 보물 1호, 화보집을 꼭 다시 찾고 싶구나.',
    after: '그 시절의 나도, 지금의 나도 오래도록 아끼며 기억하고 싶구나.',
    shortBefore: '내 화보집아 돌아오렴',
    shortAfter: '그때의 나도 지금의 나도',
    done: (L) => ((L('sv_wg3') || {}).st || 0) >= 5,
  },
  {
    key: 'horse',
    name: '말 사장님',
    animal: 'horse',
    // 마름모등 = 반듯하게 균형 잡힌 쉼. 다홍·황금 칸에 구름(쉼)과 방울
    design: () => make('diamond', (f, v) => (v < 0.5 ? 1 : 4), [M('cloud', 0.5, 0.36, 1, 7), M('bell', 0.5, 0.68, 1, 0), M('bd_geo', 0.5, 0.5, 1, 7)], 7),
    before: '딱 하루만, 아무 걱정 없이 푹 쉬어 봤으면.',
    after: '남을 챙기듯, 나 자신도 아끼고 돌볼 줄 아는 사람이 되고 싶다.',
    shortBefore: '딱 하루만 쉬고 싶다',
    shortAfter: '나도 나를 돌보기',
    done: (L) => ((L('sv_wg2') || {}).st || 0) >= 7,
  },
  {
    key: 'dog',
    name: '강아지 사장님',
    animal: 'dog',
    // 소원등 = 가장 기본의 소원, 집에 계신 엄마. 따뜻한 황금·아이보리에 떡국, 보따리(복주머니), 복
    design: () => make('wish', (f, v) => (v < 0.1 ? 0 : v < 0.45 ? 4 : 0), [M('tteokguk', 0.32, 0.72, 1, 0), M('pouch', 0.68, 0.72, 1, 0), M('bok', 0.5, 0.2, 1, 0)], 0),
    before: '엄마가 끓여 준 떡국이 너무 먹고 싶어요.',
    after: '다음 설에는 제가 엄마 곁에서 떡국을 끓여 드릴래요. 멍!',
    shortBefore: '엄마 떡국이 그리워요',
    shortAfter: '다음 설엔 엄마 곁에서',
    done: (L) => ((L('sv_wg') || {}).st || 0) >= 8,
  },
];

/** 마을 저장값 읽기 (같은 주소라 마을의 심부름 진행을 볼 수 있다) */
const LSget = (k) => {
  try {
    const v = localStorage.getItem(k);
    if (v == null) return null;
    try {
      return JSON.parse(v);
    } catch {
      return v;
    }
  } catch {
    return null;
  }
};

const LOCAL_KEY = 'sv_lamp_npc'; // 관리자가 이 기기에서 고친 내용 (서버가 없을 때)

/** 기본값 + 고친 내용 → 화면에 쓸 NPC 풍등 목록 */
export function npcList(overrides = {}) {
  let local = {};
  try {
    local = JSON.parse(localStorage.getItem(LOCAL_KEY) || '{}');
  } catch {}
  return NPC_DEFAULTS.map((n) => {
    const o = { ...(local[n.key] || {}), ...(overrides[n.key] || {}) };
    const done = (() => {
      try {
        return !!n.done(LSget);
      } catch {
        return false;
      }
    })();
    const base = {
      key: n.key,
      name: n.name,
      before: o.before || n.before,
      after: o.after || n.after,
      shortBefore: o.shortBefore ?? n.shortBefore,
      shortAfter: o.shortAfter ?? n.shortAfter,
      design: o.design ? sanitizeDesign(o.design) : n.design(),
      done,
    };
    // 풍등 앞면 글자: 심부름 전/후에 맞게
    const d = JSON.parse(JSON.stringify(base.design));
    d.text.t = done ? base.shortAfter : base.shortBefore;
    d.text.on = !!d.text.t;
    return { ...base, shown: d, wish: done ? base.after : base.before };
  });
}

export function saveLocalNpc(key, data) {
  let local = {};
  try {
    local = JSON.parse(localStorage.getItem(LOCAL_KEY) || '{}');
  } catch {}
  local[key] = { ...(local[key] || {}), ...data };
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(local));
  } catch {}
}
export function resetLocalNpc(key) {
  try {
    const local = JSON.parse(localStorage.getItem(LOCAL_KEY) || '{}');
    delete local[key];
    localStorage.setItem(LOCAL_KEY, JSON.stringify(local));
  } catch {}
}
