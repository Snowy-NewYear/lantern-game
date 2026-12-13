import numpy as np
from PIL import Image
M=np.load('/tmp/M.npy',allow_pickle=True).item()
def stamp(m,size,thr=0.45):
  h,w=m.shape; s=size/max(h,w); tw,th=max(1,round(w*s)),max(1,round(h*s))
  out=np.zeros((th,tw),bool)
  for y in range(th):
    for x in range(tw):
      c=0
      for sy in range(3):
        for sx in range(3):
          u=int((x+(sx+.5)/3)/s); v=int((y+(sy+.5)/3)/s)
          c+=m[min(v,h-1),min(u,w-1)]
      out[y,x]=c/9>=thr
  return out
keys=list(M)
sizes=[16,22,32]
cell=40
sheet=Image.new('RGB',(len(keys)*cell*1, len(sizes)*cell),(246,238,222))
for i,k in enumerate(keys):
  for j,sz in enumerate(sizes):
    o=stamp(M[k],sz); h,w=o.shape
    for y in range(h):
      for x in range(w):
        if o[y,x]: sheet.putpixel((i*cell+4+x,j*cell+4+y),(200,50,50))
sheet.resize((sheet.width*3,sheet.height*3),Image.NEAREST).save('/tmp/mprev.png')
print(keys)
