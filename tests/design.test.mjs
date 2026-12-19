// node --test tests/   (Node 20+)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newDesign, sanitizeDesign, changeShape, LIMITS } from '../js/design.js';
import { SHAPES, geometry } from '../js/shapes.js';

test('7가지 모양 모두 면 수·텍스처 크기가 정해진다', () => {
  for (const s of SHAPES) {
    const g = geometry(s.id);
    assert.ok(g.faceCount >= 4, s.id);
    assert.ok(g.W > 50 && g.H > 50, s.id);
    assert.equal(newDesign(s.id).papers.length, g.faceCount);
  }
});

test('기본 모양은 소원등', () => {
  assert.equal(newDesign().shape, 'wish');
});

test('밖에서 온 값은 길이·범위를 정리한다', () => {
  const d = sanitizeDesign({
    shape: 'nope',
    papers: [99, -5, 2],
    motifs: [{ k: 'plum', x: 1.5, y: 9, s: 5, c: 99 }, { k: 'virus' }],
    text: { t: 'x'.repeat(100), size: 7, dir: 'z' },
  });
  assert.equal(d.shape, 'wish');
  assert.ok(d.papers.every((p) => p === -1 || (p >= 0 && p < 12)));
  assert.equal(d.motifs.length, 1);
  assert.ok(d.motifs[0].x >= 0 && d.motifs[0].x < 1 && d.motifs[0].y <= 1 && d.motifs[0].z >= 1 && d.motifs[0].z <= 5);
  assert.equal(d.text.t.length, LIMITS.PHRASE);
  assert.equal(d.wish, undefined);
});

test('모양을 바꿔도 한 가지 색으로 붙인 한지는 유지된다', () => {
  const d = newDesign('square');
  d.papers = d.papers.map(() => 3);
  const e = changeShape(d, 'roof');
  assert.equal(e.papers.length, geometry('roof').faceCount);
  assert.ok(e.papers.every((p) => p === 3));
});

test('마을 12지 동물이 문양 목록에 모두 있고, 목록의 문양은 모두 도트 그림이 있다', async () => {
  const { CATEGORIES, MOTIFS } = await import('../js/motifs.js');
  const animals = CATEGORIES.find((c) => c.id === 'villager').items;
  for (const a of ['mouse', 'cow', 'tiger', 'rabbit', 'dragon', 'snake', 'horse', 'sheep', 'monkey', 'chicken', 'dog', 'pig']) assert.ok(animals.includes(`z_${a}`), a);
  for (const c of CATEGORIES) for (const k of c.items) assert.ok(MOTIFS[k]?.pix, k);
  assert.ok(!CATEGORIES.some((c) => c.id === 'cute' || c.id === 'animal'));
  assert.deepEqual(CATEGORIES.map((c) => c.id), ['seol', 'trad', 'nature', 'plant', 'villager', 'border']);
});

test('모든 모양: 면마다 텍셀이 있고 꽃·동물 모양이 있다', () => {
  assert.ok(SHAPES.some((s) => s.id === 'animal') && SHAPES.some((s) => s.id === 'flower'));
  for (const s of SHAPES) {
    const g = geometry(s.id);
    const cnt = new Array(g.faceCount).fill(0);
    for (const f of g.face) if (f >= 0) cnt[f]++;
    assert.ok(cnt.every((c) => c > 8), `${s.id} ${cnt}`);
  }
});
