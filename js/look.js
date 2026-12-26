// 마을에서 지금 입은 옷까지 그대로인 "내 모습" (뒷모습 한 칸).
// 마을(snow-village world/merge/game_look.js)이 옷 입은 내 캐릭터를 한 장에 그려 localStorage 'svlook'에 둔다.
// 게임은 마을과 같은 주소라 그대로 읽는다. 없거나 지금 동물·옷과 안 맞으면 옷 없는 기본 동물(assets/chars)로 그린다.
//
// svlook = { v:1, a:동물, w:sv_wear2 원문, cw, ch, ox, oy, img }
//   칸 cw×ch, 5칸(서기, 걷기 1~4) × 4줄(앞, 왼쪽, 오른쪽, 뒤). 칸 안 (ox, oy)가 원래 32×32 몸 그림의 왼쪽 위

const loadImg = (src) =>
  new Promise((ok) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => ok(null);
    i.src = src;
  });

/** 저장된 그림 정보 검사. 옷(w)이 지금 저장된 옷과 다르면(다른 계정·예전 옷) 안 쓴다 */
export function parseLook(raw, wear) {
  if (!raw) return null;
  try {
    const l = JSON.parse(raw);
    if (!l || l.v !== 1 || typeof l.a !== 'string' || l.w !== (wear ?? '')) return null;
    if (![l.cw, l.ch].every((n) => Number.isInteger(n) && n >= 32 && n <= 128)) return null;
    if (![l.ox, l.oy].every((n) => Number.isInteger(n) && n >= 0 && n <= 64)) return null;
    if (typeof l.img !== 'string' || !l.img.startsWith('data:image/png;base64,')) return null;
    return l;
  } catch {
    return null;
  }
}

function current(animal) {
  try {
    const l = parseLook(localStorage.getItem('svlook'), localStorage.getItem('sv_wear2'));
    return l && l.a === animal ? l : null;
  } catch {
    return null;
  }
}

/** 지금 모습을 구별하는 값 (동물·옷이 바뀌면 달라진다) */
export const lookKey = (animal) => `${animal}|${current(animal)?.img || ''}`;

const cache = { key: '', p: null };
/**
 * 내 캐릭터 뒷모습 그림. 돌려주는 그림에는 ox·oy가 붙어 있다:
 * 원래 32×32 몸 그림을 (x, y)에 그리던 곳이면 (x - ox, y - oy)에 그린다 (모자·날개가 몸 밖으로 나온 만큼).
 */
export function loadMyBack(animal) {
  const key = lookKey(animal);
  if (cache.key !== key) {
    cache.key = key;
    cache.p = (async () => {
      const l = current(animal);
      const sheet = l && (await loadImg(l.img));
      if (sheet && sheet.width >= l.cw * 5 && sheet.height >= l.ch * 4) {
        const c = document.createElement('canvas');
        c.width = l.cw;
        c.height = l.ch;
        c.getContext('2d').drawImage(sheet, 0, 3 * l.ch, l.cw, l.ch, 0, 0, l.cw, l.ch);
        return Object.assign(c, { ox: l.ox, oy: l.oy });
      }
      const im = await loadImg(`assets/chars/${animal}_idle_up.png`);
      return im && Object.assign(im, { ox: 0, oy: 0 });
    })();
  }
  return cache.p;
}
