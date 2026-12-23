// 2026-12-23: 비치는 뒤쪽 고리도 면 경계 → 면 번호가 바뀌었다. 예전 풍등의 한지 색이 그대로 옮겨지는지
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SHAPES, geometry, legacyFaceMap } from '../js/shapes.js';
import { sanitizeDesign, newDesign } from '../js/design.js';

test('예전 면 번호로 저장된 풍등은 새 면 번호로 같은 색이 옮겨진다', () => {
  for (const sh of SHAPES) {
    const old = geometry(sh.id, 28, true);
    const papers = Array.from({ length: old.faceCount }, (_, i) => i % 5); // 면마다 다른 색
    const d = sanitizeDesign({ v: 2, shape: sh.id, papers, motifs: [], text: {} });
    const map = legacyFaceMap(sh.id);
    assert.equal(d.pv, 2);
    assert.equal(d.papers.length, geometry(sh.id).faceCount);
    d.papers.forEach((p, f) => assert.equal(p, papers[map[f]] ?? -1, `${sh.id} 면 ${f}`));
    // 한 번 옮긴 뒤 다시 정리해도 그대로 (두 번 옮기지 않는다)
    assert.deepEqual(sanitizeDesign(d).papers, d.papers);
  }
});

test('새 풍등은 새 면 번호, 안 보이는 칸은 필수가 아니다', () => {
  for (const sh of SHAPES) {
    const g = geometry(sh.id);
    assert.equal(newDesign(sh.id).pv, 2);
    for (const f of g.optional) assert.ok(!g.frameOnly.has(f));
    for (const f of g.optional) assert.ok(g.nearFace[f] >= -1);
  }
});
