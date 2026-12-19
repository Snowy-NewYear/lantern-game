#!/usr/bin/env python3
"""풍등 문양·스티커 도트 그림 → js/cute-art.js

참고 스티커 시트 느낌: 파스텔 색 면 + 같은 색 계열의 진한 테두리(1칸) + 흰 속무늬.
- 손으로 찍은 칸(글자 하나 = 한 칸)에 테두리는 자동으로 두른다 (outlined=True 인 그림은 이미 테두리가 있음)
- '*' '+' '-' = 고른 색(보통·밝게·어둡게) → 게임에서 색을 바꿀 수 있다
- 동물 12지: 마을 캐릭터(snow-village world/chars) 정면 그림에서 얼굴만 잘라 원래 비율 그대로
- 띠(band): 가로로 이어 붙는 타일
실행: python3 tools/sticker_art.py [미리보기.png]
"""
import json
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from cute_art import ART as CUTE_ART, PAL  # noqa: E402

PAL = dict(PAL)
PAL.update({
    'E': (214, 112, 60),     # 진한 귤색
    'V': (130, 104, 176),    # 진한 보라
    'S': (206, 170, 120),    # 진한 살구
    'm': (250, 236, 214),    # 미색(크림)
    'h': (255, 252, 246),    # 흰 하이라이트
})
CHARS_DIR = os.environ.get('SV_CHARS', '/home/claude/snow-village/world/chars/characters')


# ───────────── 격자 도우미 ─────────────
def grid(w, h):
    return [[' '] * w for _ in range(h)]


def rows_of(g):
    return [''.join(r) for r in g]


def disc(g, cx, cy, r, ch, only_empty=False):
    for y in range(len(g)):
        for x in range(len(g[0])):
            if (x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r:
                if not only_empty or g[y][x] == ' ':
                    g[y][x] = ch


def ring(g, cx, cy, r0, r1, ch):
    for y in range(len(g)):
        for x in range(len(g[0])):
            d = math.hypot(x + 0.5 - cx, y + 0.5 - cy)
            if r0 <= d <= r1:
                g[y][x] = ch


def stamp(g, x0, y0, rows):
    for j, r in enumerate(rows):
        for i, ch in enumerate(r):
            if ch != ' ' and 0 <= y0 + j < len(g) and 0 <= x0 + i < len(g[0]):
                g[y0 + j][x0 + i] = ch


def flower(n, petal_r, dist, size, center='w', dot='y', ch='*', hi='+', rot=-math.pi / 2):
    g = grid(size, size)
    c = size / 2
    for k in range(n):
        a = rot + 2 * math.pi * k / n
        disc(g, c + math.cos(a) * dist, c + math.sin(a) * dist, petal_r, ch)
    # 꽃잎 안쪽 밝게
    for k in range(n):
        a = rot + 2 * math.pi * k / n
        disc(g, c + math.cos(a) * dist * 0.9 - 0.4, c + math.sin(a) * dist * 0.9 - 0.4, petal_r * 0.45, hi)
    if center:
        disc(g, c, c, max(1.0, petal_r * 0.75), center)
    if dot:
        g[int(c)][int(c)] = dot
    return rows_of(g)


# ───────────── 손으로 찍은 그림 (테두리 없이 면만) ─────────────
def sun():
    g = grid(15, 15)
    for k in range(8):
        a = k * math.pi / 4
        disc(g, 7.5 + math.cos(a) * 6.3, 7.5 + math.sin(a) * 6.3, 0.9, 'y')
    disc(g, 7.5, 7.5, 4.6, '*')
    disc(g, 6.4, 6.4, 2.0, '+')
    g[5][5] = 'h'
    return rows_of(g)


def moon():
    g = grid(13, 13)
    disc(g, 6.5, 6.5, 5.8, '*')
    for y in range(13):
        for x in range(13):
            if (x + 0.5 - 9.2) ** 2 + (y + 0.5 - 4.6) ** 2 <= 4.9 ** 2:
                g[y][x] = ' '
    for y in range(13):
        for x in range(13):
            if g[y][x] == '*' and (x + 0.5 - 6.5) ** 2 + (y + 0.5 - 6.5) ** 2 > 4.6 ** 2 and x < 6:
                g[y][x] = '+'
    return rows_of(g)


def scallops(w, h, centers, r):
    """청해파: centers = [(cx, cy), ...] 뒤→앞 순서. 앞 반원이 뒤를 덮고, 안쪽은 고리 줄무늬"""
    g = grid(w, h)
    for cx, cy in centers:
        for yy in range(h):
            for xx in range(-w, 2 * w):
                d = math.hypot(xx + 0.5 - cx, yy + 0.5 - cy)
                if d <= r and yy + 0.5 <= cy + 0.01:
                    X = xx % w
                    if 0 <= xx < w or True:
                        g[yy][X] = '*' if int((r - d) / 1.2) % 2 == 0 else 'm'
    return rows_of(g)


def wave_scallops():
    return scallops(19, 8, [(5.0, 5.0), (14.0, 5.0), (9.5, 8.0), (0.5, 8.0), (18.5, 8.0)], 4.6)


def seigaiha_band():
    return scallops(10, 7, [(0.0, 4.2), (5.0, 7.0), (10.0, 4.2)], 4.4)


HAND = {
    'star': ('*', (250, 206, 100), [
        "    *    ",
        "   *+*   ",
        "   *+*   ",
        "*********",
        " **+++** ",
        "  *+++*  ",
        "  ** **  ",
        " **   ** ",
    ]),
    'mountain': ('*', (138, 186, 128), [
        "      hh          ",
        "     hhhh         ",
        "    hh**hh   hh   ",
        "   ***h****hhhhh  ",
        "  ****+*****h***  ",
        " ***+++******+*** ",
        "****++*****-***++*",
        "*****-***---******",
    ]),
    'cloud': ('*', (178, 206, 234), [
        "     ****          ",
        "   **++++**  ****  ",
        "  *++*--*+****++** ",
        " *+*-**-*++*+*--+* ",
        "*++*-*++*-***-*-+**",
        "*****-****-***-****",
        " ***************** ",
    ]),
    'bamboo': ('*', (126, 182, 116), [
        " **    *+*   ",
        "*+**   *+*   ",
        " *+**  *+* **",
        "   **  *+**+*",
        "       *+*+* ",
        "       ---   ",
        "  **   *+*   ",
        " *+**  *+*   ",
        "*+**   *+*   ",
        " *     ---   ",
        "       *+* **",
        "       *+**+*",
        "       *+*+* ",
        "       *+*   ",
    ]),
    'lotus': ('*', (240, 160, 182), [
        "      *      ",
        "     *+*     ",
        "  *  *+*  *  ",
        " *+* *+* *+* ",
        " *+**+++**+* ",
        "  *+*+++*+*  ",
        "  *+**+**+*  ",
        "   *******   ",
        " ggggggggggg ",
        "  ggGgggGgg  ",
    ]),
    'pine': ('*', (118, 172, 120), [
        "     ***      ",
        "   **+***  ** ",
        "  *+*****-*+* ",
        "   ---*  ***  ",
        "  **+*** n--  ",
        " *+*****-n    ",
        "  -----  n    ",
        "        nn    ",
        "       nnn    ",
    ]),
    'ginkgo': ('*', (248, 204, 96), [
        " ***** ***** ",
        "*+++*****+***",
        "*++*******+**",
        " *+*********",
        "  *********  ",
        "   *******   ",
        "    *****    ",
        "     ***     ",
        "      n      ",
        "      n      ",
        "     n       ",
    ]),
    'pouch': ('*', (236, 122, 142), [
        "   y  y   ",
        "    yy    ",
        "   ****   ",
        "  *+**+*  ",
        " **wwww** ",
        "*+*wppw***",
        "*+*wppw***",
        "***wwww**-",
        "*********-",
        " *******- ",
    ]),
    'bangpae': ('*', (226, 104, 98), [
        "bbbbbbbbbbb",
        "wwwwwwwwwww",
        "w*wwwwwww*w",
        "ww*wwwww*ww",
        "www*w w*www",
        "www       w",
        "wwww     ww",
        "www       w",
        "www*w w*www",
        "ww*wwwww*ww",
        "w*wwwwwww*w",
        "wwwwwwwwwww",
    ]),
    'em_maedeup': ('*', (232, 190, 104), [
        "***********",
        "*mmm*m*mmm*",
        "*m*m*m*m*m*",
        "*mmm*m*mmm*",
        "*****m*****",
        "*mmmmmmmmm*",
        "*****m*****",
        "*mmm*m*mmm*",
        "*m*m*m*m*m*",
        "*mmm*m*mmm*",
        "***********",
    ]),
    'em_su': ('*', (222, 104, 100), [
        "    *****    ",
        "  **mmmmm**  ",
        " *mmmmmmmmm* ",
        " *m*******m* ",
        "*mm*mmmmm*mm*",
        "*mm*m***m*mm*",
        "*m***m*m***m*",
        "*mm*m***m*mm*",
        "*mm*mmmmm*mm*",
        " *m*******m* ",
        " *mmmmmmmmm* ",
        "  **mmmmm**  ",
        "    *****    ",
    ]),
    'bell': ('*', (242, 198, 94), [
        "   EE   ",
        "  E  E  ",
        " ****** ",
        "*++*****",
        "*+******",
        "********",
        "*--**--*",
        "**-**-**",
        " ****** ",
        "   rr   ",
        "  r  r  ",
    ]),
    'daenggi': ('*', (232, 108, 104), [
        " **     ** ",
        "*++*   *++*",
        "*+***-***+*",
        "*++**-**++*",
        " ***---*** ",
        "   **-**   ",
        "  **   **  ",
        " **     ** ",
        " *       * ",
    ]),
    'fish': ('*', (150, 186, 226), [
        "    ****       ",
        "  **++***   ** ",
        " *k*++****-**+*",
        "****+******+*  ",
        " ****-****-**+*",
        "  ********  ** ",
        "    ****       ",
    ]),
    'tteokguk': ('*', (124, 156, 214), [
        "   Y   Y    ",
        "    Y   Y   ",
        "  wwswwwgww ",
        " wwwwwywwwww",
        "************",
        "**+**www****",
        " *+*wwyww** ",
        "  ***www**  ",
        "   ******   ",
        "    ****    ",
    ]),
    'book': ('*', (176, 150, 214), [
        "*++++++++*",
        "+***y****-",
        "+**yYy***-",
        "+*yyYyy**-",
        "+**yyy***-",
        "+**y*y***-",
        "+********-",
        "*--------*",
        "wwwwwwwwww",
    ]),
    'snowflake': ('*', (140, 180, 222), [
        "     *     ",
        "  *  *  *  ",
        "   * * *   ",
        " *  ***  * ",
        "  ** * **  ",
        "*****+*****",
        "  ** * **  ",
        " *  ***  * ",
        "   * * *   ",
        "  *  *  *  ",
        "     *     ",
    ], False),
    'knot': ('*', (226, 96, 96), [
        "     **     ",
        "    *--*    ",
        "   *-**-*   ",
        "  *-*  *-*  ",
        " *-* ** *-* ",
        "*-* *--* *-*",
        "*-* *--* *-*",
        " *-* ** *-* ",
        "  *-*  *-*  ",
        "   *-**-*   ",
        "    *--*    ",
        "     **     ",
        "     yy     ",
        "    *++*    ",
        "    *++*    ",
        "    *-+*    ",
        "    *++*    ",
        "    * * *   ",
    ], False),
}

# ───────────── 추천 소재로 더한 그림 ─────────────
HAND2 = {
    'plum_branch': ('매화 가지', (240, 150, 170), [
        "           *+*  ",
        "  *+*     *+y+* ",
        " *+y+*  nn *+*  ",
        "  *+* nnN       ",
        "    nnN   *+*   ",
        "  nnN    *+y+*  ",
        " nN  nnnn *+*   ",
        "nN       N      ",
        "N               ",
    ]),
    'willow': ('버드나무', (150, 196, 120), [
        "   *******   ",
        "  *+*****+*  ",
        " ***+***+*** ",
        " * * *n* * * ",
        " * * *n* * * ",
        " *   *n*   * ",
        " -   nNn   - ",
        "    nnNnn    ",
    ]),
    'rock': ('산과 바위', (138, 186, 128), [
        "     hh        ",
        "    *hh*       ",
        "   *+***       ",
        "  *+*****      ",
        " *+*****WWWW   ",
        "*+*****WwwwWW  ",
        "******WwwwwWWW ",
        "******WWWWWWWWW",
    ]),
    'waterfall': ('폭포', (124, 160, 214), [
        " nnn ccc nnn ",
        "nnNn cbc nNnn",
        "nNnn cbc nnNn",
        "nnn  cbc  nnn",
        "nn   cbc   nn",
        "n   ccbcc   n",
        "   cbcbcbc   ",
        "  ccccccccc  ",
    ]),
    'pavilion': ('정자', (130, 120, 190), [
        "       *       ",
        "     *****     ",
        "  ***********  ",
        " *+++++++++++* ",
        "*+++++++++++++*",
        "*-*---------*-*",
        "   rgrgrgrgr   ",
        "   n  n n  n   ",
        "   n  n n  n   ",
        "  nnnnnnnnnnn  ",
        "   n  n n  n   ",
        "   n  n n  n   ",
        " mmmmmmmmmmmmm ",
        "mmmmmmmmmmmmmmm",
    ]),
    'landscape': ('산수화', (138, 186, 128), [
        "              ee  ",
        "   gg        eyye ",
        "  gGgg   g    ee  ",
        " gGgggg gGg       ",
        "gGgggggGgggg  g   ",
        "ggggggggggggggGg  ",
        "cccbbccccbbccccbcc",
        " bcc bcc bcc bcc  ",
    ]),
    'mushroom': ('버섯', (226, 104, 96), [
        "   *****   ",
        "  *+w***** ",
        " *++***w** ",
        "*w******w**",
        "***w***w***",
        "  mmmmmmm  ",
        "   mmmmm   ",
        "   mmmmm   ",
        "    mmm    ",
    ]),
    'maple': ('단풍잎', (234, 120, 80), [
        "     *     ",
        "  *  *  *  ",
        "  ** * **  ",
        "*  *****  *",
        " *+******* ",
        "  *+*****  ",
        " ********* ",
        "*   ***   *",
        "     n     ",
        "     n     ",
    ]),
    'crane': ('학', (250, 248, 240), [
        "  rk          ",
        " kwwe         ",
        "  kw          ",
        "   kw   wwww  ",
        "    kwwwwwwWk ",
        "   wwwwwwwkkk ",
        "  wwwwwWWkk   ",
        "     k k      ",
        "     k  k     ",
    ]),
    'magpie': ('까치', (60, 60, 70), [
        "  kkk        ",
        " kkhkke      ",
        " kkkkk       ",
        "  kwwkk      ",
        "  wwwkkkB    ",
        "  wwwkkkkBB  ",
        "   wwkkkkkBBB",
        "    kk  BB   ",
        "    n n      ",
    ]),
    'butterfly': ('나비', (190, 160, 226), [
        "  k   k  ",
        "   k k   ",
        " **   ** ",
        "*+**k**+*",
        "*++*k*++*",
        " ***k*** ",
        " *+*k*+* ",
        "  ** **  ",
    ]),
    'turtle': ('거북이', (140, 190, 130), [
        "    ******     ",
        "  **+**+***    ",
        " *+*-*+*-*+*   ",
        "*-*+*-*+*-**ggg",
        "************ggk",
        " gg  gg  gg ggg",
    ]),
    'phoenix': ('봉황', (244, 196, 96), [
        "   rY          ",
        "  rrre         ",
        "  rrr          ",
        "   r**         ",
        "   r****       ",
        "    r***pp     ",
        "     **ppbb    ",
        "       ppbbg   ",
        "        bb gg  ",
        "          g  g ",
    ]),
    'sparrow': ('참새', (178, 124, 84), [
        "   nnn    ",
        "  nNknn   ",
        " enNnnnn  ",
        "  mmnnnnN ",
        "  mmmnnNN ",
        "   mmnNN  ",
        "    e e   ",
    ]),
    'dancheong': ('단청 문양', (98, 150, 96), [
        "BBBBBBBBBBBBB",
        "ggrrwwywwrrgg",
        "grrwprprpwrrg",
        "grwpyyyyypwrg",
        "grrwprprpwrrg",
        "ggrrwwywwrrgg",
        "BBBBBBBBBBBBB",
    ]),
    'cloudp': ('구름 문양', (178, 206, 234), [
        "   ***         ",
        "  *+-+*  **    ",
        " *+*-*+**+-*   ",
        " *+--*+*+*-*** ",
        "  ***+*+*-*+-+*",
        "     ***+*+---*",
        "        *****  ",
    ]),
    'sipjang': ('십장생', (138, 186, 128), [
        "            ee  ",
        "           eyye ",
        "  kwwwk     ee  ",
        "   www          ",
        "    k   ggg     ",
        "       gGggg    ",
        "      gggGggg   ",
        "     ggggnggg   ",
        "        nn      ",
        " cccccbcccccbccc",
    ]),
    'hanbok': ('한복', (240, 150, 170), [
        "  yy   yy  ",
        " yyyy yyyy ",
        "yyyyywyyyyy",
        "yy yyryy yy",
        "   yrrry   ",
        "   *****   ",
        "  *+****-  ",
        "  *+****-  ",
        " *+*****-- ",
        " *+******- ",
        "*+*******--",
        "***********",
    ]),
    'gat': ('갓', (70, 66, 80), [
        "    kkk    ",
        "    kWk    ",
        "    kkk    ",
        " BkkkkkkkB ",
        "BBBBBBBBBBB",
        "  n     n  ",
        "   n   n   ",
        "    n n    ",
    ]),
    'norigae': ('노리개', (226, 96, 96), [
        "   yyy   ",
        "  y   y  ",
        "   yyy   ",
        "    *    ",
        "   *+*   ",
        "  *+g+*  ",
        "   *+*   ",
        "    *    ",
        "   ppp   ",
        "   *+*   ",
        "   *+*   ",
        "   *+*   ",
        "   * *   ",
    ]),
    'moonjar': ('달항아리', (250, 248, 240), [
        "   wwwww   ",
        "    www    ",
        "  wwwwwww  ",
        " wwwwwwwwW ",
        "whwwwwwwwWW",
        "whwwwwwwwWW",
        "wwwwwwwwWWW",
        " wwwwwwwWW ",
        "  wwwwwWW  ",
        "   wwwww   ",
    ]),
    'corner': ('꽃잎 모서리 장식', (226, 132, 140), [
        "**********",
        "*+        ",
        "*  -*-    ",
        "* -*+*-   ",
        "*  -y-    ",
        "*         ",
        "*         ",
        "*         ",
    ]),
}
TIGER = [
    " ee      ee ",
    "eppeeEEeeppe",
    "eeeeEeeEeeee",
    "eEkeeeeeekEe",
    "eeeewwwweeee",
    "Eeewwkkwweee",
    "eeewwwwwweee",
    " eeewwwweee ",
    "  eeeeeeee  ",
]
MAGPIE_S = [
    " kkk   ",
    "kkhke  ",
    "kwwkk  ",
    "wwwkkB ",
    " wwkkBB",
    "  n n  ",
]


def magpie_tiger():
    g = grid(20, 12)
    stamp(g, 0, 0, MAGPIE_S)
    stamp(g, 7, 3, TIGER)
    return rows_of(g)


def camellia():
    g = grid(13, 13)
    stamp(g, 0, 0, ["        gg   ", "       gGgg  ", "      gGg    "])
    stamp(g, 1, 2, flower(5, 2.2, 2.8, 11, center='y', dot='e'))
    return rows_of(g)


def lotus_leaf():
    g = grid(13, 13)
    disc(g, 6.5, 6.5, 6.0, '*')
    for y in range(13):
        for x in range(13):
            if g[y][x] == '*':
                a = math.atan2(y + 0.5 - 6.5, x + 0.5 - 6.5)
                d = math.hypot(x + 0.5 - 6.5, y + 0.5 - 6.5)
                if -0.35 < a + 1.57 < 0.35 and d > 2:
                    g[y][x] = ' '  # 잎 갈라진 곳
                elif d > 1.2 and any(abs(a - b) < 0.16 for b in (0, 1.05, 2.1, -1.05, -2.1, 3.14, -3.14)):
                    g[y][x] = '-'
                elif x < 6 and y < 6 and d > 3.6:
                    g[y][x] = '+'
    return rows_of(g)


def taegeuk():
    g = grid(13, 13)
    for y in range(13):
        for x in range(13):
            X, Y = x + 0.5 - 6.5, y + 0.5 - 6.5
            if X * X + Y * Y > 36:
                continue
            up = Y < 0
            # 위 반쪽 빨강, 아래 파랑 + 작은 원 두 개로 휘감기
            if math.hypot(X + 3, Y) < 3:
                up = True
            if math.hypot(X - 3, Y) < 3:
                up = False
            g[y][x] = 'r' if up else 'b'
    return rows_of(g)


def changho():
    g = grid(13, 13)
    for y in range(13):
        for x in range(13):
            edge = x in (0, 12) or y in (0, 12)
            g[y][x] = 'n' if edge or x % 4 == 0 or y % 4 == 0 else 'm'
    for (x, y) in ((6, 6), (2, 2), (10, 10), (2, 10), (10, 2)):
        g[y][x] = 'n'
    return rows_of(g)


def yut():
    g = grid(15, 12)
    for i in range(4):
        x0 = i * 4
        for y in range(12):
            for dx in range(3):
                g[y][x0 + dx] = 'm' if dx < 2 else 'S'
        if i == 3:
            for y in (3, 6, 9):
                g[y][x0 + 1] = 'k'
    return rows_of(g)


def yeopjeon():
    g = grid(13, 13)
    disc(g, 6.5, 6.5, 6.0, '*')
    disc(g, 5.2, 5.2, 2.6, '+')
    for y in range(4, 9):
        for x in range(4, 9):
            g[y][x] = '-' if (y in (4, 8) or x in (4, 8)) else ' '
    return rows_of(g)


def fan():
    g = grid(17, 11)
    for y in range(11):
        for x in range(17):
            X, Y = x + 0.5 - 8.5, y + 0.5 - 10.0
            d = math.hypot(X, Y)
            if Y < 0 and 2.5 < d < 8.3:
                k = int((math.atan2(-Y, X)) / (math.pi / 8))
                g[y][x] = '*' if k % 2 == 0 else '+'
    for y in range(8, 11):
        g[y][8] = 'n'
    return rows_of(g)


def constellation():
    g = grid(15, 10)
    pts = [(1, 1), (5, 3), (8, 2), (11, 5), (13, 8), (7, 7)]
    for (a, b) in zip(pts, pts[1:]):
        n = max(abs(b[0] - a[0]), abs(b[1] - a[1]))
        for t in range(1, n):
            x = round(a[0] + (b[0] - a[0]) * t / n)
            y = round(a[1] + (b[1] - a[1]) * t / n)
            g[y][x] = '-'
    for (x, y) in pts:
        stamp(g, x - 1, y - 1, [" Y ", "Yy Y", " Y "][:3])
        g[y][x] = 'y'
    return rows_of(g)


# 福 인장: 빨간 네모 + 흰 글자
BOK_GLYPH = [
    " w   wwwww",
    "wwww      ",
    "  w  wwww ",
    " w   w  w ",
    "ww w wwww ",
    " w        ",
    " w  wwwww ",
    " w  w w w ",
    " w  wwwww ",
    " w  w w w ",
    " w  wwwww ",
]


def bok():
    g = grid(14, 15)
    for y in range(15):
        for x in range(14):
            g[y][x] = '*'
    for x in range(14):
        g[0][x] = '+'
    stamp(g, 2, 2, BOK_GLYPH)
    return rows_of(g)


def em_guk():
    g = grid(13, 13)
    disc(g, 6.5, 6.5, 6.2, '*')
    ring(g, 6.5, 6.5, 5.0, 5.6, '-')
    for dx, dy in ((2.3, 0), (-2.3, 0), (0, 2.3), (0, -2.3)):
        disc(g, 6.5 + dx, 6.5 + dy, 1.7, 'm')
    disc(g, 6.5, 6.5, 1.0, 'y')
    return rows_of(g)


def em_dang():
    g = grid(15, 15)
    for y in range(15):
        for x in range(15):
            d = abs(x - 7) + abs(y - 7)
            if d <= 7:
                g[y][x] = '*' if d >= 6 else 'm'
    stamp(g, 4, 4, flower(5, 1.45, 1.75, 7, center='w', dot='y', ch='p', hi='p'))
    return rows_of(g)


def orchid():
    g = grid(13, 14)
    stamp(g, 2, 0, flower(5, 1.9, 2.4, 9, center='w', dot='y'))
    stamp(g, 0, 8, [
        "     g       ",
        " gg  g   gg  ",
        "  gg g  gg   ",
        "   ggg gg    ",
        "    ggg      ",
        "     g       ",
    ])
    return rows_of(g)


ITEMS = {}  # key → (rows, main, outline?)
ITEMS['sun'] = (sun(), (242, 136, 110), True)
ITEMS['moon'] = (moon(), (250, 204, 110), True)
ITEMS['wave'] = (wave_scallops(), (124, 160, 214), True)
ITEMS['plum'] = (flower(5, 2.2, 2.9, 11), (236, 120, 132), True)
ITEMS['mugunghwa'] = (flower(5, 2.3, 2.9, 11, center='P', dot='P'), (244, 168, 190), True)
ITEMS['chrysanthemum'] = (flower(10, 1.4, 3.3, 11, center='e', dot='E'), (248, 200, 90), True)
ITEMS['orchid'] = (orchid(), (176, 150, 214), True)
ITEMS['bok'] = (bok(), (222, 96, 92), True)
ITEMS['em_guk'] = (em_guk(), (246, 168, 148), True)
ITEMS['em_dang'] = (em_dang(), (232, 126, 130), True)
for k, v in HAND.items():
    ITEMS[k] = (v[2], v[1], v[3] if len(v) > 3 else True)
for k, (nm, mc, rows) in HAND2.items():
    ITEMS[k] = (rows, mc, True)
ITEMS['camellia'] = (camellia(), (224, 84, 96), True)
ITEMS['cherry'] = (flower(5, 1.9, 2.5, 10, center='w', dot='P'), (248, 186, 204), True)
ITEMS['peach'] = (flower(5, 2.1, 2.7, 11, center='P', dot='y'), (248, 168, 160), True)
ITEMS['lotus_leaf'] = (lotus_leaf(), (126, 182, 116), True)
ITEMS['taegeuk'] = (taegeuk(), (222, 96, 92), True)
ITEMS['changho'] = (changho(), (178, 124, 84), True)
ITEMS['yut'] = (yut(), (240, 220, 180), True)
ITEMS['yeopjeon'] = (yeopjeon(), (232, 186, 100), True)
ITEMS['fan'] = (fan(), (226, 104, 98), True)
ITEMS['constellation'] = (constellation(), (250, 206, 100), False)
ITEMS['magpie_tiger'] = (magpie_tiger(), (240, 160, 80), True)

NAMES = {
    'sun': '해', 'moon': '달', 'star': '별', 'mountain': '산', 'cloud': '구름', 'wave': '물결',
    'plum': '매화', 'pine': '소나무', 'ginkgo': '은행잎', 'bamboo': '대나무', 'orchid': '난초', 'chrysanthemum': '국화',
    'mugunghwa': '무궁화', 'lotus': '연꽃', 'pouch': '복주머니', 'bangpae': '방패연', 'knot': '전통 매듭', 'bok': '福',
    'em_su': '길상문', 'em_guk': '국화 원문', 'em_dang': '당초 꽃', 'em_maedeup': '격자무늬',
    'camellia': '동백꽃', 'cherry': '벚꽃', 'peach': '복숭아꽃', 'lotus_leaf': '연잎', 'taegeuk': '태극 문양', 'changho': '창호 문양',
    'yut': '윷', 'yeopjeon': '엽전', 'fan': '부채', 'constellation': '별자리', 'magpie_tiger': '까치와 호랑이',
    **{k: v[0] for k, v in HAND2.items()},
    'snowflake': '눈꽃', 'bell': '방울', 'daenggi': '댕기', 'fish': '물고기', 'tteokguk': '떡국', 'book': '화보집',
}

# ───────────── 띠 (가로로 이어지는 타일) ─────────────
SMALL = {
    'flower': flower(5, 1.5, 1.9, 7, center='w', dot='y'),
    'mum': flower(8, 1.0, 2.2, 7, center='e', dot=None),
    'diamond': ["  *  ", " *+* ", "*+y+*", " *+* ", "  *  "],
    'leaf': ["  gg  ", " g+gG ", "g+g  g", " G  g+", "    g "],
    'cloud': ["  **   ", " *++** ", "*+*-+**", "*******"],
    'knot': ["  *  ", " *-* ", "*-*-*", " *-* ", "  *  "],
    'bow': ["*   *", "**-**", "*+-+*", "**-**", "*   *"],
    'ring': [" *** ", "*   *", "* - *", "*   *", " *** "],
    'fknot': [" * * ", "*+*+*", " *y* ", "*+*+*", " * * "],
}


def line_band(motif, tw, ch='*'):
    h = max(len(motif), 3)
    h += h % 2 == 0
    g = grid(tw, h)
    mid = h // 2
    mw = len(motif[0])
    x0 = (tw - mw) // 2
    for x in range(tw):
        if x < x0 - 1 or x > x0 + mw:
            g[mid][x] = ch
    stamp(g, x0, (h - len(motif)) // 2, motif)
    return rows_of(g)


BANDS = {
    'bd_fan1': ('꽃 테두리', line_band(SMALL['flower'], 15), (236, 132, 144)),
    'bd_fan2': ('국화 띠', line_band(SMALL['mum'], 15), (240, 190, 84)),
    'bd_fan3': ('수 띠', line_band(SMALL['diamond'], 13), (232, 184, 100)),
    'bd_fan4': ('꽃잎 띠', line_band(SMALL['flower'], 15), (176, 150, 214)),
    'bd_vine': ('덩굴 띠', line_band(SMALL['leaf'], 14), (126, 182, 116)),
    'bd_cloud': ('구름 테두리', line_band(SMALL['cloud'], 15), (168, 198, 232)),
    'bd_lattice': ('격자 테두리', ["*****", "*mmm*", "*m*m*", "*mmm*", "*****"], (232, 190, 104)),
    'bd_geo': ('기하학 문양', ["*******  ", "*     *  ", "* *** *  ", "* * * *  ", "* *   *  ", "* *****  ", "*        ", "*********"], (222, 104, 100)),
    'bd_flower': ('연속 꽃무늬', [r + ' ' for r in flower(5, 1.5, 1.9, 7, center='w', dot='y')], (240, 150, 170)),
    'bd_wave': ('물결 테두리', seigaiha_band(), (124, 160, 214)),
    'bd_bamboo': ('대나무 테두리', ["      gg    ", "     g+gG   ", "++++++-+++++", "******-*****", "------*-----"], (126, 182, 116)),
    'bd_changho': ('창호 테두리', ["******", "mm*mm*", "m***m*", "mm*mm*", "******"], (178, 124, 84)),
    'bd_dangcho': ('연속 당초무늬', ["   **      ", "  *  *     ", " *  * *    ", "*  **  *  *", "*       ** "], (110, 164, 110)),
    'bd_knot1': ('마름모 매듭', line_band(SMALL['knot'], 13), (226, 96, 96)),
    'bd_knot2': ('나비 매듭', line_band(SMALL['bow'], 13), (226, 96, 96)),
    'bd_knot3': ('고리 매듭', line_band(SMALL['ring'], 13), (226, 96, 96)),
    'bd_knot4': ('꽃 매듭', line_band(SMALL['fknot'], 13), (226, 96, 96)),
    'bd_knot5': ('긴 매듭', line_band(["*-*", "-y-", "*-*"], 7), (226, 96, 96)),
}
BAND_NO_OUTLINE = {'bd_geo', 'bd_dangcho'}


# ───────────── 테두리 두르기 + 팔레트 ─────────────
def clean(rows):
    w = max(len(r) for r in rows)
    return [r.ljust(w) for r in rows]


def dark(c, k=0.64):
    return tuple(int(v * k) for v in c)


def outline(rows, wrap=False, pad=True):
    rows = clean(rows)
    if pad and not wrap:
        w = len(rows[0])
        rows = [' ' * (w + 2)] + [' ' + r + ' ' for r in rows] + [' ' * (w + 2)]
    elif pad:
        w = len(rows[0])
        rows = [' ' * w] + rows + [' ' * w]
    h = len(rows)
    w = len(rows[0])
    out = [list(r) for r in rows]
    for y in range(h):
        for x in range(w):
            if rows[y][x] != ' ':
                continue
            nb = []
            for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                xx, yy = x + dx, y + dy
                if wrap:
                    xx %= w
                if 0 <= xx < w and 0 <= yy < h and rows[yy][xx] != ' ':
                    nb.append(rows[yy][xx])
            if nb:
                # 가장 많은 이웃의 진한 색
                ch = max(set(nb), key=nb.count)
                out[y][x] = '#' if ch in '*+-#' else '~' + ch
    return out


def pack(cells, main):
    """칸 목록 → rows(글자) + pal. '~x' 는 x 색의 진한 테두리"""
    pal = {'*': 'M', '+': 'L', '-': 'D', '#': 'O'}
    codes = {}
    pool = iter('ABCFHIJKLQTUXZ0123456789abdfijlqtuxz!@$%^&=?<>')
    rows = []
    for r in cells:
        s = ''
        for ch in r:
            if len(ch) == 2:
                base = ch[1]
                if ch not in codes:
                    c = next(pool)
                    codes[ch] = c
                    pal[c] = list(dark(PAL[base]))
                s += codes[ch]
            else:
                if ch not in pal and ch != ' ':
                    pal[ch] = list(PAL[ch])
                s += ch
        rows.append(s)
    return rows, pal


OUT = {}
for k, (rows, main, ol) in ITEMS.items():
    cells = outline(rows) if ol else [list(r) for r in clean(rows)]
    r2, pal = pack(cells, main)
    OUT[k] = {'name': NAMES[k], 'main': list(main), 'rows': r2, 'pal': pal}
for k, (name, rows, main) in BANDS.items():
    if k in BAND_NO_OUTLINE:
        cells = [list(r) for r in clean(rows)]
    else:
        cells = outline(rows, wrap=True)
    r2, pal = pack(cells, main)
    OUT[k] = {'name': name, 'main': list(main), 'rows': r2, 'pal': pal, 'band': True}

# 동화 그림(NPC 풍등용): 이미 테두리가 있는 그림
for k, (name, mainc, rows) in CUTE_ART.items():
    rows = clean(rows)
    pal = {'*': 'M', '+': 'L', '-': 'D'}
    for r in rows:
        for ch in r:
            if ch not in pal and ch != ' ':
                pal[ch] = list(PAL[ch])
    OUT[k] = {'name': {'c_house': '기와집', 'c_kite': '가오리연'}.get(k, name), 'main': list(PAL[mainc]) if mainc in PAL else list(mainc), 'rows': rows, 'pal': pal}

# ───────────── 12지 동물 얼굴 (마을 캐릭터 정면 그림, 턱선까지) ─────────────
ZOO = [('z_mouse', 'mouse', '쥐', 23), ('z_cow', 'cow', '소', 23), ('z_tiger', 'tiger', '호랑이', 23), ('z_rabbit', 'rabbit', '토끼', 23),
       ('z_dragon', 'dragon', '용', 22), ('z_snake', 'snake', '뱀', 22), ('z_horse', 'horse', '말', 23), ('z_sheep', 'sheep', '양', 23),
       ('z_monkey', 'monkey', '원숭이', 23), ('z_chicken', 'chicken', '닭', 22), ('z_dog', 'dog', '개', 23), ('z_pig', 'pig', '돼지', 23)]
try:
    from PIL import Image
    for key, an, name, cut in ZOO:
        im = Image.open(f'{CHARS_DIR}/{an}/idle/{an}_idle_down.png').convert('RGBA')
        px = im.load()
        W, H = im.size
        # 테두리 색 = 가장 많이 쓰인 어두운 색
        cnt = {}
        for y in range(H):
            for x in range(W):
                c = px[x, y]
                if c[3] > 200 and sum(c[:3]) < 330:
                    cnt[c[:3]] = cnt.get(c[:3], 0) + 1
        ol = max(cnt, key=cnt.get)
        cells = [[None] * W for _ in range(cut + 1)]
        for y in range(cut + 1):
            for x in range(W):
                c = px[x, y]
                if c[3] > 128:
                    cells[y][x] = c[:3]
        # 턱선: 마지막 줄의 칸은 모두 테두리 색으로 닫는다
        for x in range(W):
            if cells[cut][x] is not None:
                cells[cut][x] = ol
        # 잘린 몸통 쪽 옆선이 열려 있으면 닫기
        for y in range(cut + 1):
            for x in range(W):
                if cells[y][x] is not None and cells[y][x] != ol:
                    if x == 0 or x == W - 1 or cells[y][x - 1] is None or cells[y][x + 1] is None:
                        cells[y][x] = ol
        xs = [x for x in range(W) for y in range(cut + 1) if cells[y][x] is not None]
        ys = [y for y in range(cut + 1) for x in range(W) if cells[y][x] is not None]
        x0, x1, y0 = min(xs), max(xs), min(ys)
        pal = {}
        codes = {}
        pool = iter('abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789')
        rows = []
        for y in range(y0, cut + 1):
            s = ''
            for x in range(x0, x1 + 1):
                c = cells[y][x]
                if c is None:
                    s += ' '
                    continue
                if c not in codes:
                    ch = next(pool)
                    codes[c] = ch
                    pal[ch] = list(c)
                s += codes[c]
            rows.append(s)
        OUT[key] = {'name': name, 'main': list(ol), 'rows': rows, 'pal': pal, 'fixed': True}
except Exception as e:  # 마을 저장소가 없으면 예전 그림을 그대로 둔다
    print('동물 얼굴 건너뜀:', e)

# ───────────── 테두리 걷어 내기 (스티커 전체) ─────────────
# 바깥 테두리(둘레의 진한 칸)는 지우고, 안쪽의 테두리 선은 같은 색의 옅은 그늘(D)로 바꾼다.
def _rgb(p, main):
    if p == 'M':
        return main
    if p == 'L':
        return [t + (255 - t) * 0.45 for t in main]
    if p == 'D':
        return [t * 0.78 for t in main]
    if p == 'O':
        return [t * 0.64 for t in main]
    return p


def _luma(c):
    return 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]


def deoutline(v):
    band = bool(v.get('band'))
    rows = [list(r) for r in v['rows']]
    pal = v['pal']
    main = v['main']
    H, W = len(rows), len(rows[0])

    def at(y, x):
        if band:
            x %= W
        if 0 <= y < H and 0 <= x < W:
            return rows[y][x]
        return ' '

    def edge(y, x):
        return any(at(y + dy, x + dx) == ' ' for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)))

    def lum(ch):
        return _luma(_rgb(pal[ch], main))

    if v.get('fixed'):
        # 마을 캐릭터 얼굴: 테두리 색(=main)인 둘레 칸을 끝까지 걷어 낸다 (눈·입 같은 안쪽 선은 그대로)
        for _ in range(4):
            kill = [(y, x) for y in range(H) for x in range(W) if rows[y][x] != ' ' and list(pal[rows[y][x]]) == list(main) and edge(y, x)]
            if not kill:
                break
            for y, x in kill:
                rows[y][x] = ' '
    for _ in range(0 if v.get('fixed') else 2):  # 두 겹 테두리(진한 선 + 그림자)도 걷히게 두 번
        kill = set()
        for y in range(H):
            for x in range(W):
                ch = rows[y][x]
                if ch == ' ' or not edge(y, x):
                    continue
                inner = [at(y + dy, x + dx) for dx in (-1, 0, 1) for dy in (-1, 0, 1) if (dx or dy)]
                inner = [c for c in inner if c != ' ' and c != ch]
                brighter = [c for c in inner if lum(c) > lum(ch) * 1.2 + 8]
                if pal[ch] == 'O' or (brighter and lum(ch) < 150):
                    kill.add((y, x))
        if not kill:
            break
        for y, x in kill:
            rows[y][x] = ' '
    # 안쪽에 남은 테두리 선 → 옅은 그늘
    for y in range(H):
        for x in range(W):
            if rows[y][x] != ' ' and pal.get(rows[y][x]) == 'O':
                rows[y][x] = '-'
    pal.setdefault('-', 'D')
    # 홀로 남은 칸 정리
    for y in range(H):
        for x in range(W):
            if rows[y][x] != ' ' and all(at(y + dy, x + dx) == ' ' for dx in (-1, 0, 1) for dy in (-1, 0, 1) if (dx or dy)):
                rows[y][x] = ' '
    out = [''.join(r) for r in rows]
    if not band:  # 빈 둘레 잘라 내기
        while out and not out[0].strip():
            out.pop(0)
        while out and not out[-1].strip():
            out.pop()
        l = min(len(r) - len(r.lstrip()) for r in out if r.strip())
        r_ = max(len(r.rstrip()) for r in out)
        out = [r[l:r_] for r in out]
    v['rows'] = out
    used = set(''.join(out))
    v['pal'] = {k: c for k, c in pal.items() if k in used or k in 'MLD*+-'}


for k, v in OUT.items():
    if not k.startswith('c_'):  # NPC 풍등용 그림은 그대로
        deoutline(v)

js = ('// 자동 생성: tools/sticker_art.py — 풍등 문양·스티커 도트 그림\n'
      '// rows: 한 글자 = 한 칸, pal: 글자 → [r,g,b] 또는 M(고른 색)·L(밝게)·D(어둡게)·O(테두리)\n'
      f'export const CUTE = {json.dumps(OUT, ensure_ascii=False)};\n')
open(os.path.join(os.path.dirname(__file__), '..', 'js', 'cute-art.js'), 'w').write(js)
print('ok', len(OUT))

if len(sys.argv) > 1:
    from PIL import Image, ImageDraw
    S = 6
    keys = [k for k in OUT if not k.startswith('c_')]
    Wd = 1500
    img = Image.new('RGB', (Wd, 1200), (248, 242, 230))
    x = y = 10
    rowh = 0
    for k in keys:
        v = OUT[k]
        m = v['main']
        rows = v['rows']
        if v.get('band'):
            rows = [r * (60 // len(r) + 1) for r in rows]
            rows = [r[:60] for r in rows]
        w, h = len(rows[0]), len(rows)
        if x + w * S > Wd:
            x = 10
            y += rowh + 26
            rowh = 0
        for j, r in enumerate(rows):
            for i, ch in enumerate(r):
                if ch == ' ':
                    continue
                p = v['pal'][ch]
                c = m if p == 'M' else [t + (255 - t) * 0.45 for t in m] if p == 'L' else [t * 0.78 for t in m] if p == 'D' else [t * 0.64 for t in m] if p == 'O' else p
                ImageDraw.Draw(img).rectangle([x + i * S, y + j * S, x + i * S + S - 1, y + j * S + S - 1], fill=tuple(int(t) for t in c))
        ImageDraw.Draw(img).text((x, y + h * S + 3), k, fill=(80, 60, 60))
        x += w * S + 18
        rowh = max(rowh, h * S)
    img.crop((0, 0, Wd, y + rowh + 30)).save(sys.argv[1])
