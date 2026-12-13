# 마을 12지 동물(assets/chars/*_idle_down.png) → 스티커(원래 색) + 도장(실루엣, 안쪽 어두운 선은 비움)
import numpy as np, json, base64
from PIL import Image
NAMES=['mouse','cow','tiger','rabbit','dragon','snake','horse','sheep','monkey','chicken','dog','pig']
out={}
for n in NAMES:
  a=np.asarray(Image.open(f'assets/chars/{n}_idle_down.png').convert('RGBA')).astype(int)
  ys,xs=np.where(a[...,3]>100); a=a[ys.min():ys.max()+1, xs.min():xs.max()+1]
  h,w,_=a.shape
  op=a[...,3]>100
  lum=a[...,0]*.3+a[...,1]*.59+a[...,2]*.11
  dark=op&(lum<95)
  inner=np.zeros_like(op)
  inner[1:-1,1:-1]=op[:-2,1:-1]&op[2:,1:-1]&op[1:-1,:-2]&op[1:-1,2:]
  m=op&~(dark&inner)
  rgba=a.astype(np.uint8).copy(); rgba[...,3]=np.where(op,255,0)
  out['z_'+n]={'w':int(w),'h':int(h),'b':base64.b64encode(np.packbits(m.flatten().astype(np.uint8)).tobytes()).decode(),'c':base64.b64encode(rgba.tobytes()).decode()}
json.dump(out,open('/tmp/animals.json','w'))
