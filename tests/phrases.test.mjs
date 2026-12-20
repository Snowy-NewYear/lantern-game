import test from 'node:test';
import assert from 'node:assert/strict';
import { REFLECT, phrasesFor } from '../js/reflect.js';
import { LIMITS } from '../js/design.js';

test('2027 질문마다 맞는 추천 문구가 있고 쪽지 글자 수 안이다', () => {
  for (const c of REFLECT)
    for (const q of c.q27) {
      const p = phrasesFor(q);
      assert.ok(p.length >= 3, q);
      for (const x of p) assert.ok([...x].length <= LIMITS.PHRASE, x);
    }
});

test('2026 질문마다 이어질 2027 질문이 있고, 질문 짝이 목록 안에 있다', async () => {
  const { q27For, pickReflect, validReflect } = await import('../js/reflect.js');
  for (const c of REFLECT) {
    for (const k of Object.keys(c.link || {})) assert.ok(c.q26.includes(k), k);
    for (const q of c.q26) for (const q7 of q27For(c, q)) assert.ok(c.q27.includes(q7), q7);
  }
  for (let i = 0; i < 300; i++) assert.ok(validReflect(pickReflect(3)));
  // 내려놓기·간직하기는 2027 질문을 같이 쓰지 않는다
  const keep = REFLECT.find((c) => c.id === 'keep');
  assert.ok(!q27For(keep, '2026년에서 2027년으로 꼭 가져가고 싶은 기억은 무엇인가요?').includes('2027년에는 어떤 마음을 내려놓고 싶나요?'));
});
