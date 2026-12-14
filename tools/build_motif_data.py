# 순서: python3 tools/motifs_pack.py && python3 tools/animals_pack.py && python3 tools/bands_pack.py && python3 tools/build_motif_data.py
import json
m=json.load(open('/tmp/motif_masks.json'))
for k in ['magpie','rabbit','crane','butterfly']: m.pop(k,None)  # 동물은 마을 12지로 바꿈
m.update(json.load(open('/tmp/animals.json')))
m.update(json.load(open('/tmp/bands.json')))  # tools/bands_pack.py
m.update(json.load(open('/tmp/extra.json')))  # tools/extra_pack.py <보내 준 그림 폴더>
open('js/motif-data.js','w').write('// 자동 생성: tools/motifs_pack.py + tools/animals_pack.py\n// 문양 실루엣(1비트, b) · 마을 12지 동물은 원래 색(c, RGBA)도 함께\nexport const MASKS = '+json.dumps(m,separators=(',',':'))+';\n')
