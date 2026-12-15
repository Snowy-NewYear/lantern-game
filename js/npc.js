// 마을 사람(NPC)들이 날린 풍등 — 밤하늘에 늘 떠 있다
import { sanitizeDesign } from './design.js';
import { geometry } from './shapes.js';

const mk = (shape, paper, motifs, text, extra = {}) => {
  const g = geometry(shape);
  const papers = new Array(g.faceCount).fill(0).map((_, i) => (Array.isArray(paper) ? paper[i % paper.length] : paper));
  return sanitizeDesign({
    v: 2,
    shape,
    papers,
    motifs: motifs.map(([k, x, y, z = 1, c = 0], i) => ({ id: `n${i}`, k, x, y, z, r: 0, c })),
    text: { t: text, on: true, c: extra.tc ?? 4, size: 1, x: (g.text.x0 + g.text.x1) / 2 / g.W, y: (g.text.ty0 + g.text.ty1) / 2 / g.H, dir: 'h' },
  });
};

export const NPC_LANTERNS = [
  { key: 'npc_kkachi', nick: '까치', animal: 'magpie', design: mk('wish', [0, 2], [['bd_cloud', 0.5, 0.2], ['plum', 0.3, 0.75], ['star', 0.7, 0.74, 1, 3]], '반가운 소식 가득하길') },
  { key: 'npc_halmae', nick: '소원 할매', animal: 'grandma', design: mk('square', 1, [['bd_flower', 0.5, 0.18, 1, 3], ['bok', 0.3, 0.78, 1, 3], ['pouch', 0.7, 0.78, 1, 3]], '모두 소원 이루거라', { tc: 3 }) },
  { key: 'npc_kite', nick: '강아지 사장님', animal: 'dog', design: mk('animal', 4, [['z_dog', 0.5, 0.36], ['bangpae', 0.3, 0.72], ['bangpae', 0.7, 0.72]], '연처럼 높이 날자') },
  { key: 'npc_tteok', nick: '떡국집 용', animal: 'dragon', design: mk('round', 3, [['bd_wave', 0.5, 0.26, 1, 7], ['z_dragon', 0.5, 0.78]], '떡국 먹고 한 살 더', { tc: 7 }) },
  { key: 'npc_hunjang', nick: '기니 훈장님', animal: 'guinea', design: mk('roof', 6, [['em_su', 0.5, 0.82, 1, 1], ['bamboo', 0.32, 0.6, 1, 2], ['orchid', 0.68, 0.6, 1, 2]], '배움에 끝은 없느니라', { tc: 1 }) },
  { key: 'npc_horse', nick: '말 사장님', animal: 'horse', design: mk('flower', 10, [['z_horse', 0.5, 0.78], ['mugunghwa', 0.25, 0.4, 1, 5]], '힘차게 달려요') },
].map((r) => ({ ...r, npc: true, flown: Date.UTC(2026, 11, 31, 15) }));
