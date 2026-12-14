# 테두리 띠 3종 (선 그림 그대로) — 보내 준 전통 문양 모음을 참고해 다시 그림
#   bd_vine: 덩굴 띠 / bd_cloud: 구름 이음 띠 / bd_lattice: 꽃 격자 무늬
# 한 칸(가로로 반복되는 한 조각)을 크게 그린 뒤 1비트로 저장 → 게임에서 띠 높이에 맞춰 다시 픽셀로 찍는다
import json, base64, math
import numpy as np
from PIL import Image, ImageDraw

def pack(img):
    a = np.asarray(img) > 127
    h, w = a.shape
    return {'w': int(w), 'h': int(h), 'b': base64.b64encode(np.packbits(a.flatten().astype(np.uint8)).tobytes()).decode(), 'band': 1}

LW = 7
out = {}

# ── 덩굴 띠: 위아래 테두리선 + 물결 줄기 + 말린 덩굴손 + 잎
W, H = 240, 90
im = Image.new('L', (W, H), 0); d = ImageDraw.Draw(im)
d.rectangle((0, 2, W, 2 + LW - 2), 255); d.rectangle((0, H - LW, W, H - 3), 255)
pts = [(x, H / 2 + 16 * math.sin(x / W * 2 * math.pi)) for x in range(0, W + 1, 3)]
d.line(pts, 255, LW, joint='curve')
stem = lambda x: H / 2 + 16 * math.sin(x / W * 2 * math.pi)
def tendril(x0, up):
    # 줄기에서 뻗어 나와 동그랗게 말리는 덩굴손
    s = -1 if up else 1
    p = []
    cx, cy = x0 + 14, stem(x0) + s * 22
    r0 = 16
    a0 = math.atan2(stem(x0) - cy, x0 - cx)
    for i in range(70):
        t = i / 69
        a = a0 - s * t * 1.6 * 2 * math.pi
        r = r0 * (1 - 0.8 * t)
        p.append((cx + math.cos(a) * r, cy + math.sin(a) * r))
    d.line([(x0, stem(x0))] + p, 255, LW - 2, joint='curve')
def leaf(x0, up, ang):
    s = -1 if up else 1
    bx, by = x0, stem(x0)
    tipx, tipy = bx + 30 * math.cos(ang), by + s * 30 * abs(math.sin(ang))
    mx, my = (bx + tipx) / 2, (by + tipy) / 2
    nx, ny = -(tipy - by), (tipx - bx)
    l = math.hypot(nx, ny) or 1
    nx, ny = nx / l * 10, ny / l * 10
    d.line([(bx, by), (mx + nx, my + ny), (tipx, tipy), (mx - nx, my - ny), (bx, by)], 255, LW - 3, joint='curve')
    d.line([(bx, by), (tipx, tipy)], 255, 2)
tendril(40, True)
tendril(160, False)
leaf(95, True, 0.7)
leaf(10, False, 0.8)
leaf(130, False, 0.6)
leaf(215, True, 0.7)
out['bd_vine'] = pack(im)

# ── 구름 이음 띠: 하트 모양 여의두 구름 머리(안쪽 소용돌이)가 덩굴선으로 이어진다
W, H = 160, 90
im = Image.new('L', (W, H), 0); d = ImageDraw.Draw(im)
cx, cy = W / 2, H / 2 + 4
def heart(scale, w):
    p = []
    for i in range(80):
        t = i / 79 * 2 * math.pi
        x = 16 * math.sin(t) ** 3
        y = -(13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))
        p.append((cx + x * scale, cy - 4 + y * scale * 0.9))
    d.line(p + [p[0]], 255, w)
heart(2.3, LW)
heart(1.35, LW - 2)
# 가운데 소용돌이 두 개
for s in (-1, 1):
    p = []
    for i in range(40):
        t = i / 39
        a = (math.pi if s < 0 else 0) + s * t * 1.6 * math.pi
        r = 9 * (1 - 0.7 * t)
        p.append((cx + s * 7 + math.cos(a) * r, cy - 8 + math.sin(a) * r))
    d.line(p, 255, LW - 3)
# 옆 구름과 잇는 말린 선
for s in (-1, 1):
    p = [(cx + s * (34 + i), cy + 6 - 10 * math.sin(i / 46 * math.pi)) for i in range(0, 47, 2)]
    d.line(p, 255, LW - 2)
out['bd_cloud'] = pack(im)

# ── 꽃 격자: 네잎꽃을 품은 원 + 네 방향 십자 살 (가로세로로 이어진다)
W, H = 90, 90
im = Image.new('L', (W, H), 0); d = ImageDraw.Draw(im)
c = W / 2
d.ellipse((c - 26, c - 26, c + 26, c + 26), outline=255, width=LW - 2)
for k in range(4):
    a = k * math.pi / 2 + math.pi / 4
    px, py = c + math.cos(a) * 11, c + math.sin(a) * 11
    d.ellipse((px - 9, py - 9, px + 9, py + 9), outline=255, width=LW - 3)
d.ellipse((c - 4, c - 4, c + 4, c + 4), 255)
for (x0, y0, x1, y1) in [(c, 0, c, c - 26), (c, c + 26, c, H), (0, c, c - 26, c), (c + 26, c, W, c)]:
    d.line([(x0, y0), (x1, y1)], 255, LW - 1)
# 원과 원 사이 빈자리의 작은 마름모
for (qx, qy) in [(0, 0), (W, 0), (0, H), (W, H)]:
    d.polygon([(qx, qy - 12), (qx + 12, qy), (qx, qy + 12), (qx - 12, qy)], outline=255, width=LW - 3)
d.rectangle((0, 0, W, 3), 255); d.rectangle((0, H - 4, W, H), 255)
out['bd_lattice'] = pack(im)

json.dump(out, open('/tmp/bands.json', 'w'))
# 미리보기
prev = Image.new('L', (720, 330), 0)
y = 0
for k in out:
    m = out[k]
    a = np.unpackbits(np.frombuffer(base64.b64decode(m['b']), np.uint8))[: m['w'] * m['h']].reshape(m['h'], m['w']) * 255
    t = Image.fromarray(a.astype('uint8'))
    for x in range(0, 720, m['w']): prev.paste(t, (x, y))
    y += m['h'] + 20
prev.save('/tmp/bands_prev.png')
