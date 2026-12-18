# 설날 NPC 풍등용 새 문양(눈송이·방울·댕기·물고기·떡국·책)을 그려 js/motif-extra.js 로 만든다
# 실행: python3 tools/npc_pack.py
import base64, json, math
from PIL import Image, ImageDraw

S = 256  # 크게 그린 뒤 64칸으로 줄인다

def pack(img):
    img = img.resize((64, 64), Image.LANCZOS).point(lambda v: 255 if v > 110 else 0)
    bbox = img.getbbox()
    img = img.crop(bbox)
    w, h = img.size
    px = img.load()
    bits = bytearray((w * h + 7) // 8)
    for i in range(w * h):
        if px[i % w, i // w]:
            bits[i >> 3] |= 1 << (7 - (i & 7))
    return {"w": w, "h": h, "b": base64.b64encode(bytes(bits)).decode()}

def canvas():
    im = Image.new("L", (S, S), 0)
    return im, ImageDraw.Draw(im)

out = {}

# 눈송이: 여섯 갈래 + 잔가지
im, d = canvas()
c = S / 2
for k in range(6):
    a = k * math.pi / 3
    ex, ey = c + math.cos(a) * 118, c + math.sin(a) * 118
    d.line([c, c, ex, ey], fill=255, width=18)
    for t, ln in ((0.5, 40), (0.78, 28)):
        bx, by = c + math.cos(a) * 118 * t, c + math.sin(a) * 118 * t
        for s in (-1, 1):
            b = a + s * math.pi / 4
            d.line([bx, by, bx + math.cos(b) * ln, by + math.sin(b) * ln], fill=255, width=14)
d.ellipse([c - 22, c - 22, c + 22, c + 22], fill=255)
out["snowflake"] = pack(im)

# 방울: 둥근 몸 + 가운데 틈 + 위 고리
im, d = canvas()
d.ellipse([40, 70, 216, 246], fill=255)
d.rectangle([60, 150, 196, 166], fill=0)
d.ellipse([112, 182, 144, 214], fill=0)
d.rectangle([122, 196, 134, 246], fill=0)
d.ellipse([100, 20, 156, 80], outline=255, width=16)
out["bell"] = pack(im)

# 댕기: 리본 매듭 + 길게 늘어진 두 끈
im, d = canvas()
d.polygon([(128, 70), (30, 20), (40, 120)], fill=255)
d.polygon([(128, 70), (226, 20), (216, 120)], fill=255)
d.ellipse([104, 46, 152, 94], fill=255)
d.polygon([(118, 86), (70, 250), (100, 250), (132, 92)], fill=255)
d.polygon([(138, 86), (186, 250), (156, 250), (124, 92)], fill=255)
out["daenggi"] = pack(im)

# 물고기
im, d = canvas()
d.ellipse([30, 70, 190, 186], fill=255)
d.polygon([(170, 128), (240, 64), (226, 128), (240, 192)], fill=255)
d.ellipse([62, 104, 84, 126], fill=0)
d.arc([90, 80, 150, 176], 290, 70, fill=0, width=10)
out["fish"] = pack(im)

# 떡국 한 그릇 (김)
im, d = canvas()
d.chord([20, 60, 236, 236], 0, 180, fill=255)
d.rectangle([20, 140, 236, 152], fill=255)
d.rectangle([92, 226, 164, 246], fill=255)
d.ellipse([60, 120, 110, 150], fill=0)
d.ellipse([140, 118, 190, 148], fill=0)
for x in (80, 128, 176):
    d.arc([x - 20, 20, x + 20, 70], 180, 0, fill=255, width=12)
    d.arc([x - 20, 60, x + 20, 110], 0, 180, fill=255, width=12)
out["tteokguk"] = pack(im)

# 펼친 책 (화보집)
im, d = canvas()
d.polygon([(128, 70), (20, 40), (20, 206), (128, 236)], fill=255)
d.polygon([(128, 70), (236, 40), (236, 206), (128, 236)], fill=255)
d.line([128, 70, 128, 236], fill=0, width=10)
for y in (90, 125, 160):
    d.line([40, y - 18, 108, y + 2], fill=0, width=9)
    d.line([148, y + 2, 216, y - 18], fill=0, width=9)
out["book"] = pack(im)

open("js/motif-extra.js", "w").write(
    "// 자동 생성: tools/npc_pack.py — 설날 NPC 풍등용 문양\nexport const EXTRA_MASKS = " + json.dumps(out, separators=(",", ":")) + ";\n"
)
print({k: (v["w"], v["h"]) for k, v in out.items()})
