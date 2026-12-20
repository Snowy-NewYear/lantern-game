// 설날 마을 NPC 10명의 풍등 — 심부름(퀘스트) 전에는 고민, 끝낸 뒤에는 달라진 마음을 담는다.
// 기본값은 여기, 관리자가 고친 내용은 서버(sv_npc_lanterns)에 저장되어 모두에게 보인다.

/**
 * 10명: 소원 문구(전/후) · 심부름 완료 확인(마을 저장 키). 풍등 그림은 npc-art.js (직접 그린 그림)
 */
import { sanitizeDesign } from './design.js';

export const NPC_DEFAULTS = [
  {
    key: 'monkey',
    name: '원숭이',
    before: '이 탈 좀 누가 벗겨 줬으면... 앞이 하나도 안 보여!',
    after: '탈을 벗으니 다들 얼굴이 보여! 올해는 많이 웃고 많이 웃게 해 줄래.',
    done: (L) => !!L('sv_tut'),
  },
  {
    key: 'snowman',
    name: '눈사람',
    before: '내일도 녹지 않고 여기 있었으면 좋겠어.',
    after: '언젠가 녹아 사라지더라도, 우리 함께한 이 겨울은 오래 남았으면 좋겠어.',
    done: (L) => !!L('sv_qsy'),
  },
  {
    key: 'yangsun',
    name: '양순이',
    before: '엄마 공방에 손님이 많이많이 찾아왔으면 좋겠어요!',
    after: '오늘 엄마가 정말 많이 웃었어요. 내일도, 모레도 그렇게 웃었으면 좋겠어요!',
    done: (L) => !!(L('sv_kq') || {}).d,
  },
  {
    key: 'snake',
    name: '뱀 어부',
    before: '물고기 한 마리라도 잡아 봤으면 좋겠어...',
    after: '받은 만큼, 이번엔 내가 누군가에게 힘이 되어 주고 싶어.',
    done: (L) => (L('sv_snk') || 0) >= 2,
  },
  {
    key: 'nyang',
    name: '냥그네',
    before: '나도... 따뜻한 떡국 한 그릇만 먹어 봤으면 좋겠네.',
    after: '내년에도, 그다음 해에도 친구들과 둘러앉아 떡국을 먹고 싶다네.',
    done: (L) => (L('sv_nyg') || 0) >= 2,
  },
  {
    key: 'rabbit',
    name: '갈색 토끼',
    before: '그 애한테 딱 한마디만, 말을 걸 수 있으면 좋겠어...',
    after: '언젠가 그 애랑 나란히 걸으면서 같은 풍경을 보고 싶어.',
    done: (L) => (L('sv_lv') || 0) >= 7,
  },
  {
    key: 'hunjang',
    name: '기니 훈장님',
    before: '잃어버린 내 보물 1호, 화보집을 꼭 다시 찾고 싶구나.',
    after: '그 시절의 나도, 지금의 나도 오래도록 아끼며 기억하고 싶구나.',
    done: (L) => ((L('sv_wg3') || {}).st || 0) >= 5,
  },
  {
    key: 'horse',
    name: '말 사장님',
    before: '딱 하루만, 아무 걱정 없이 푹 쉬어 봤으면.',
    after: '남을 챙기듯, 나 자신도 아끼고 돌볼 줄 아는 사람이 되고 싶다.',
    done: (L) => ((L('sv_wg2') || {}).st || 0) >= 7,
  },
  {
    key: 'halmae',
    name: '소원 할매',
    before: '요즘 다리가 느려서... 소원 배달이 밀리지 않았으면 좋겠구먼. 호호.',
    after: '든든한 심부름꾼 덕에 올해 소원은 하나도 안 밀렸구먼. 호호, 고맙다.',
    done: (L) => ((L('sv_wg') || {}).st || 0) >= 8 && ((L('sv_wg2') || {}).st || 0) >= 7 && ((L('sv_wg3') || {}).st || 0) >= 5,
  },
  {
    key: 'dog',
    name: '강아지 사장님',
    before: '엄마가 끓여 준 떡국이 너무 먹고 싶어요.',
    after: '다음 설에는 제가 엄마 곁에서 떡국을 끓여 드릴래요. 멍!',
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
    const before = o.before || n.before;
    const after = o.after || n.after;
    // 관리자가 디자인을 고쳤으면 그 풍등(쪽지 없이), 아니면 직접 그린 그림(npc-art.js)
    let design = null;
    if (o.design && typeof o.design === 'object') {
      try {
        design = sanitizeDesign(o.design);
        design.text = { ...design.text, t: '' };
      } catch {
        design = null;
      }
    }
    return { key: n.key, name: n.name, before, after, done, wish: done ? after : before, design };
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
