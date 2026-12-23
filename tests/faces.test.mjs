// 면 나누기 = 대나무 뼈대 칸 (2026-12-23 손그림 기준). 그날 잠깐 쓰던 split 판(pv 2) 풍등은 지금 면으로 색이 옮겨지는지
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SHAPES, geometry, splitFaceMap } from '../js/shapes.js';
import { sanitizeDesign, newDesign } from '../js/design.js';

test('pv 없는 예전 풍등은 면 번호가 그대로다 (달 빼고)', () => {
  for (const sh of SHAPES.filter((s) => s.id !== 'moon')) {
    const g = geometry(sh.id);
    const papers = Array.from({ length: g.faceCount }, (_, i) => i % 5);
    const d = sanitizeDesign({ v: 2, shape: sh.id, papers, motifs: [], text: {} });
    assert.deepEqual(d.papers, papers);
    assert.equal(d.pv, 4);
  }
});

test('예전 달(pv 없음·3)은 바깥·안쪽 띠 둘 다 예전 칸 색을 받는다', () => {
  const old = geometry('moon', 28, 'v3');
  const papers = Array.from({ length: old.faceCount }, (_, i) => i % 7);
  const map = splitFaceMap('moon', 'v3');
  for (const pv of [undefined, 3]) {
    const d = sanitizeDesign({ v: 2, pv, shape: 'moon', papers, motifs: [], text: {} });
    assert.equal(d.papers.length, geometry('moon').faceCount);
    d.papers.forEach((p, f) => assert.equal(p, papers[map[f]] ?? -1));
  }
  assert.ok(geometry('moon').faceCount > old.faceCount);
});

test('split 판(pv 2) 풍등은 지금 면으로 색이 옮겨지고, 다시 정리해도 그대로', () => {
  for (const sh of SHAPES) {
    const s = geometry(sh.id, 28, true);
    const papers = Array.from({ length: s.faceCount }, (_, i) => i % 5);
    const d = sanitizeDesign({ v: 2, pv: 2, shape: sh.id, papers, motifs: [], text: {} });
    const map = splitFaceMap(sh.id);
    assert.equal(d.papers.length, geometry(sh.id).faceCount);
    d.papers.forEach((p, f) => assert.equal(p, papers[map[f]] ?? -1, `${sh.id} 면 ${f}`));
    assert.deepEqual(sanitizeDesign(d).papers, d.papers);
  }
});

test('뚜껑 테두리는 뼈대 색(한지 안 붙임), 새 풍등은 pv 3', () => {
  for (const id of ['wish', 'square', 'round']) {
    const g = geometry(id);
    assert.ok(g.frameOnly.has(0), id);
    for (let i = 0; i < g.W * g.H; i++) if (g.face[i] === 0) assert.ok(g.rib[i], `${id} 뚜껑 칸은 뼈대`);
  }
  for (const sh of SHAPES) assert.equal(newDesign(sh.id).pv, 4);
});
