#!/usr/bin/env python3
"""동화풍 도트 그림(한지에 그려 넣는 그림) — 손으로 찍은 도트를 js/cute-art.js 로 묶는다.
글자 하나 = 한 칸. 공백/점 = 투명. '*' '+' '-' 는 고른 색(보통·밝게·어둡게)이라 색 바꾸기가 된다.
실행: python3 tools/cute_art.py [미리보기.png]
"""
import json
import sys

PAL = {
    'o': (104, 72, 66), 'k': (64, 46, 48),
    'w': (253, 250, 244), 'W': (214, 222, 236),
    'r': (226, 98, 92), 'R': (176, 62, 66),
    'p': (246, 166, 182), 'P': (226, 118, 146),
    'y': (255, 216, 104), 'Y': (255, 242, 184),
    'g': (150, 198, 126), 'G': (98, 150, 96),
    'c': (176, 214, 240), 'b': (120, 158, 216), 'B': (82, 108, 168),
    'n': (178, 124, 84), 'N': (126, 86, 60),
    'e': (246, 152, 82), 'v': (172, 142, 210), 's': (244, 214, 170),
}

ART = {
    'c_snowman': ('눈사람', 'b', [
        "     oooooo     ",
        "     o*++*o     ",
        "     o****o     ",
        "   oo------oo   ",
        "    owwwwwwo    ",
        "   owwkwwkwwo   ",
        "   owwwweewwo   ",
        "   oWwwwwwwWo   ",
        "n   or+rrr-o   n",
        " n owwwrRwwwo n ",
        "  nowwwrRwwwon  ",
        "  owwwwwwwwwWo  ",
        " owwwwwkwwwwwWo ",
        " owwwwwwwwwwWWo ",
        " owwwwwkwwwwWWo ",
        " oWwwwwwwwwWWWo ",
        "  oWWwwwwwWWWo  ",
        "   oooooooooo   ",
    ]),
    'c_kite': ('가오리연', 'r', [
        "       o       ",
        "      o*o      ",
        "     o*+bo     ",
        "    o**+bbo    ",
        "   o***+bbbo   ",
        "  o****+bbbbo  ",
        "  ooooooooooo  ",
        "   oyyyyopppo  ",
        "    oyyyoppo   ",
        "     oyyopo    ",
        "      oyoo     ",
        "       o       ",
        "       p       ",
        "      p        ",
        "     pp        ",
        "      pp       ",
        "        p      ",
        "       pp      ",
        "      p        ",
    ]),
    'c_cat': ('잠자는 고양이', 'e', [
        "  oo          oo   ",
        " o*wo        ow*o  ",
        " o**wooooooooow**o ",
        "owwwwwwwwwwww***wwo",
        "owwwwwwwwwwww**wwwo",
        "owkkwwwwwwwkkwwwwwo",
        "owwwwwwppwwwwwwwwwo",
        "owwwwwwwwwwwwwwwwwo",
        "oWww***wwwwwwwwwwWo",
        " oWw****wwwwwwwwWo ",
        " oWWw**wwwwwwwwWWWo",
        "  ooooooooooooooooo",
    ]),
    'c_paw': ('발자국', 'n', [
        " * * ",
        "*   *",
        " *** ",
        "*****",
        " *** ",
    ]),
    'c_hill': ('산과 해', 'r', [
        "                oooo    ",
        "               o*++*o   ",
        "               o*+**o   ",
        "       oo      o***-o   ",
        "      ogGo      oooo    ",
        "     oggGGo             ",
        "    oggggGGo     oo     ",
        "   oggggggGGo   ocBo    ",
        "  oggggggggGGo ocbbBo   ",
        " oggggggggggGGocbbbbBo  ",
        "oggggggggggggGGcbbbbbBo ",
        "cccbbbcccbbbcccbbbcccbbb",
        "bcc bcc bcc bcc bcc bcc ",
    ]),
    'c_goldfish': ('금붕어', 'e', [
        "   ooo       ",
        "  o*++o   oo ",
        " o*+++*o o*-o",
        "o*k*+****o-o ",
        "o***+*****-o ",
        " o*****o o*-o",
        "  ooooo   oo ",
    ]),
    'c_rabbit': ('토끼', 'w', [
        " oo  oo    ",
        " owo owo   ",
        " opo opo   ",
        " owo owo   ",
        " owwwwwo   ",
        "owwkwwkwo  ",
        "owwwpwwwo  ",
        "owwwwwwwoo ",
        " owwwwwwwwo",
        "owwwwwwwwwo",
        "owwwwwwwwWo",
        " oWwwwwwWWo",
        "  ooooooooo",
    ]),
    'c_knot': ('매듭 장식', 'r', [
        "  ooooo  ",
        " o**+**o ",
        "o*+o*o+*o",
        "o*o***o*o",
        "o+*oyo*+o",
        "o*o***o*o",
        "o*+o*o+*o",
        " o**+**o ",
        "  ooooo  ",
        "    -    ",
        "   oyo   ",
        "   *+*   ",
        "   *+*   ",
        "   *+*   ",
        "   -+-   ",
        "   * *   ",
    ]),
    'c_blossom': ('꽃송이', 'p', [
        " -* *- ",
        "-*+*+*-",
        " *+y+* ",
        "-*+*+*-",
        " -* *- ",
    ]),
    'c_tal': ('원숭이 탈', 'n', [
        "    oooooo    ",
        "  oo******oo  ",
        "oo*-********oo",
        "o+o*********o+o",
        "o+o*ssss*ssso+o",
        " oo*swks*swkoo",
        "  o*ssssssss*o",
        "  o*srsssrss*o",
        "   o*sskkss*o ",
        "    o*ssss*o  ",
        "     oooooo   ",
    ]),
    'c_pouch': ('복주머니', 'P', [
        "   oo  oo   ",
        "    oyyo    ",
        "    oyyo    ",
        "   o****o   ",
        "  o*+**+*o  ",
        " o**yyyy**o ",
        "o***yrry***o",
        "o*+*yrry***o",
        "o*+*yyyy**-o",
        "o*********-o",
        " o*******-o ",
        "  oooooooo  ",
    ]),
    'c_tteokguk': ('떡국', 'b', [
        "   Y  Y  Y    ",
        "    Y  Y  Y   ",
        "  oooooooooo  ",
        " owwsgwwwswwo ",
        "owswwwywwwgwso",
        "oooooooooooooo",
        " o*++*****-o  ",
        "  o*+****-o   ",
        "   o*****o    ",
        "    ooooo     ",
    ]),
    'c_cheese': ('치즈', 'y', [
        "       ooo  ",
        "    oooYYyo ",
        "  ooYYYYyyyo",
        " oYYYYyyyyyo",
        "oyyyyyyyyyyo",
        "oyyeyyyyyyyo",
        "oyyyyyyeyyyo",
        "oyyeyyyyyyeo",
        "oooooooooooo",
    ]),
    'c_beads': ('구슬 꿰미', 'p', [
        " ooo  ooo  ooo  ooo ",
        "o*+*oob+boo+y+oo*+*o",
        "o***oobbboo yyoo***o",
        " ooo  ooo  ooo  ooo ",
    ]),
    'c_tree': ('소원나무', 'g', [
        "      oooooo      ",
        "    oo******oo    ",
        "   o**+****+**o   ",
        "  o****p*******o  ",
        " o**+*****+***-*o ",
        " o*******-**b***o ",
        "o***r*******+****o",
        "o*+******-*******o",
        "o-*****y*****+**-o",
        " o-*+*******-***o ",
        "  o-**nnn**-*-*o  ",
        "   oo-nNn-*-oo    ",
        "     ponNnob      ",
        "     p nNn b      ",
        "       nNn        ",
        "      nnNnn       ",
        "    oooooooooo    ",
    ]),
    'c_book': ('화보집', 'v', [
        "oooooooooooo",
        "o*++++++++*o",
        "o+***y****-o",
        "o+**yYy***-o",
        "o+*yyYyy**-o",
        "o+**yyy***-o",
        "o+**y*y***-o",
        "o+********-o",
        "o*--------*o",
        "owwwwwwwwwwo",
        "oooooooooooo",
    ]),
    'c_letter': ('편지', 'r', [
        "ooooooooooooo",
        "oWwwwwwwwwwWo",
        "owWwwwwwwwWwo",
        "owwWwwwwwWwwo",
        "owwwWw*wWwwwo",
        "owwwwW+*wwwwo",
        "owwwwww-wwwwo",
        "owwwwwwwwwwwo",
        "ooooooooooooo",
    ]),
    'c_tea': ('찻잔', 'g', [
        "  W  W   ",
        "   W  W  ",
        "oooooooo ",
        "o*+****ooo",
        "o*+****o o",
        "o******ooo",
        " o****o  ",
        "ooooooooo",
    ]),
    'c_house': ('고향집', 'B', [
        "        oo        ",
        "   oooooooooooo   ",
        "  o*++++++++++*o  ",
        " o**************o ",
        "oo--------------oo",
        "o oooooooooooooo o",
        "   onnnnnnnnnnno  ",
        "   onyyyonnoyyyon ",
        "   onyYyonnoyYyon ",
        "   onyyyonnoyyyon ",
        "   onnnnonnonnnon ",
        "  oooooooooooooooo",
    ]),
    'c_heart': ('하트', 'P', [
        " ** ** ",
        "*++****",
        "*+*****",
        " ***** ",
        "  ***  ",
        "   *   ",
    ]),
    'c_star': ('금빛 별', 'y', [
        "    o    ",
        "   o*o   ",
        "ooo*+*ooo",
        "o**+++**o",
        " o*+++*o ",
        " o*****o ",
        "o**o o**o",
        "oo     oo",
    ]),
    'c_net': ('어망', 'N', [
        "-   -   -   -   ",
        " - - - - - - - -",
        "  -   -   -   - ",
        " - - - - - - - -",
        "-   -   -   -   ",
        " - - - - - - - -",
        "  -   -   -   - ",
        " - - - - - - - -",
        "-   -   -   -   ",
    ]),
    'c_snowflake': ('눈꽃', 'w', [
        "   * *   ",
        "  * * *  ",
        "*  *+*  *",
        " **+++** ",
        "*  *+*  *",
        "  * * *  ",
        "   * *   ",
    ]),
    'c_cloud': ('꽃구름', 'p', [
        "    oooo        ",
        "  oo++++oo ooo  ",
        " o++++++*+o+*+o ",
        "o+++o+****o**-*o",
        "o**o*o***-o***-o",
        " o*-o***-----*o ",
        "  oooooooooooo  ",
    ]),
}

def clean(rows):
    w = max(len(r) for r in rows)
    return [r.ljust(w).replace('.', ' ') for r in rows]

out = {}
for k, (name, main, rows) in ART.items():
    rows = clean(rows)
    for r in rows:
        for ch in r:
            assert ch == ' ' or ch in PAL or ch in '*+-', (k, ch)
    out[k] = {'name': name, 'main': PAL[main] if main in PAL else main, 'rows': rows}

js = ('// 자동 생성: tools/cute_art.py — 동화풍 도트 그림 (한지에 그려 넣는 그림)\n'
      '// rows: 한 글자 = 한 칸, PAL 색. * + - = 고른 색(보통·밝게·어둡게)\n'
      f'export const CUTE_PAL = {json.dumps({k: list(v) for k, v in PAL.items()})};\n'
      f'export const CUTE = {json.dumps(out, ensure_ascii=False, indent=0)};\n')
open('js/cute-art.js', 'w').write(js)
print('ok', len(out))

if len(sys.argv) > 1:
    from PIL import Image
    S = 8
    W = 1400
    x = y = 10
    rowh = 0
    img = Image.new('RGB', (W, 700), (246, 238, 220))
    for k, v in out.items():
        rows = v['rows']
        m = v['main']
        lt = tuple(min(255, int(c + (255 - c) * 0.45)) for c in m)
        dk = tuple(int(c * 0.72) for c in m)
        w, h = len(rows[0]), len(rows)
        if x + w * S > W:
            x = 10
            y += rowh + 12
            rowh = 0
        for j, r in enumerate(rows):
            for i, ch in enumerate(r):
                if ch == ' ':
                    continue
                c = m if ch == '*' else lt if ch == '+' else dk if ch == '-' else PAL[ch]
                for a in range(S):
                    for b in range(S):
                        img.putpixel((x + i * S + a, y + j * S + b), tuple(int(t) for t in c))
        x += w * S + 14
        rowh = max(rowh, h * S)
    img.crop((0, 0, W, y + rowh + 10)).save(sys.argv[1])
