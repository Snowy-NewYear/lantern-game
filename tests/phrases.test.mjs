import test from 'node:test';
import assert from 'node:assert/strict';
import { REFLECT, phrasesFor } from '../js/reflect.js';
import { LIMITS } from '../js/design.js';

test('2027 질문마다 맞는 추천 문구가 있고 쪽지 글자 수 안이다', () => {
  for (const c of REFLECT)
    for (const q of c.q27) {
      const p = phrasesFor(q);
      assert.ok(p.length >= 4, q);
      for (const x of p) assert.ok([...x].length <= LIMITS.PHRASE, x);
    }
});
