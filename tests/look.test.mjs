// 마을에서 넘겨받는 내 모습(svlook): 지금 옷과 맞을 때만 쓰는지
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseLook } from '../js/look.js';

const wear = '{"top":"top_pirate"}';
const good = { v: 1, a: 'tiger', w: wear, cw: 56, ch: 48, ox: 12, oy: 14, img: 'data:image/png;base64,AAAA' };

test('지금 옷과 같으면 쓴다', () => {
  assert.equal(parseLook(JSON.stringify(good), wear)?.a, 'tiger');
  assert.equal(parseLook(JSON.stringify({ ...good, w: '' }), null)?.a, 'tiger');
});
test('옷이 다르거나 없거나 깨졌으면 안 쓴다(기본 동물로)', () => {
  assert.equal(parseLook(JSON.stringify(good), '{}'), null);
  assert.equal(parseLook(null, wear), null);
  assert.equal(parseLook('{깨짐', wear), null);
  assert.equal(parseLook(JSON.stringify({ ...good, img: 'https://x/y.png' }), wear), null);
});
