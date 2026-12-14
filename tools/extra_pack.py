# 추가 문양 (보내 준 그림 3장에서 직접 뽑음)
#  1) 테두리 띠 4종: 반쪽 꽃 부채 띠들 → 한 주기만 잘라 이어 붙인다
#  2) 매듭 띠 5종: 가운데 매듭 + 양옆 줄 → 매듭이 줄로 이어진 띠
#  3) 원형·네모 장식 4종 (수복문·국화 원문·당초 꽃·꽃 매듭) → 도장
import json, base64, sys
import numpy as np
from PIL import Image

def load(path, thr):
    im = Image.open(path).convert('RGBA')
    a = np.asarray(im).astype(float)
    lum = a[..., 0] * .3 + a[..., 1] * .59 + a[..., 2] * .11
    return (lum < thr) & (a[..., 3] > 100)

def pack(m, band=False):
    m = np.asarray(m, bool)
    h, w = m.shape
    d = {'w': int(w), 'h': int(h), 'b': base64.b64encode(np.packbits(m.flatten().astype(np.uint8)).tobytes()).decode()}
    if band: d['band'] = 1
    return d

def rows_of(m, min_gap=4, min_h=6):
    r = m.sum(1) > 0
    out, y = [], 0
    H = len(r)
    while y < H:
        if r[y]:
            y0 = y
            while y < H and (r[y] or (y + min_gap < H and r[y:y + min_gap].any())): y += 1
            if y - y0 >= min_h: out.append((y0, y))
        y += 1
    return out

def trim(m):
    ys, xs = np.where(m)
    return m[ys.min():ys.max() + 1, xs.min():xs.max() + 1]

def dilate(m):
    o = m.copy()
    o[1:, :] |= m[:-1, :]; o[:-1, :] |= m[1:, :]; o[:, 1:] |= m[:, :-1]; o[:, :-1] |= m[:, 1:]
    return o

def period(strip):
    col = strip.astype(float)
    best, bp = -1, None
    W = col.shape[1]
    for p in range(18, W // 2):
        a, b = col[:, :-p], col[:, p:]
        s = (a * b).sum() / (np.sqrt((a * a).sum() * (b * b).sum()) + 1e-9)
        if s > best + 0.02: best, bp = s, p
    return bp

up = sys.argv[1]
out = {}
# 1) 띠
m = load(f'{up}/ba9bfac5-image.png', 120)
m[:, :8] = False
names = ['bd_fan1', 'bd_fan2', 'bd_fan3', 'bd_fan4']
rows = [r for r in rows_of(m) if r[1] - r[0] > 15][:4]
for name, (y0, y1) in zip(names, rows):
    s = trim(m[y0:y1])
    s = s[:, 4:-4]
    p = period(s[:, : s.shape[1]])
    tile = s[:, :p]
    out[name] = pack(tile, band=True)
    print(name, tile.shape, 'period', p)
# 2) 매듭 띠: 가운데 매듭 부분 + 양옆 줄 조금
m = load(f'{up}/58b49ae6-image.png', 160)
knames = ['bd_knot1', 'bd_knot2', 'bd_knot3', 'bd_knot4', 'bd_knot5']
rows = [r for r in rows_of(m, 3, 4)][:5]
for name, (y0, y1) in zip(knames, rows):
    s = m[y0:y1]
    cols = s.sum(0)
    xs = np.where(cols > 1)[0]       # 매듭(줄보다 두꺼운 곳)
    mid = s.shape[1] // 2
    core = xs[(xs > mid - 90) & (xs < mid + 90)]
    x0, x1 = core.min(), core.max() + 1
    pad = max(10, (x1 - x0) // 3)
    tile = s[:, max(0, x0 - pad):min(s.shape[1], x1 + pad)]
    tile = dilate(trim(tile) if tile.any() else tile)
    out[name] = pack(tile, band=True)
    print(name, tile.shape)
# 3) 장식 도장
m = load(f'{up}/ee14e394-image.png', 110)
H, W = m.shape
enames = [('em_su', 0, 0), ('em_guk', 0, 1), ('em_dang', 1, 0), ('em_maedeup', 1, 1)]
for name, r, c in enames:
    cell = m[r * H // 2:(r + 1) * H // 2, c * W // 2:(c + 1) * W // 2]
    t = trim(cell)
    if name == 'em_maedeup': t = dilate(t)
    out[name] = pack(t)
    print(name, t.shape)
json.dump(out, open('/tmp/extra.json', 'w'))
