import numpy as np, json, sys
from PIL import Image
im=np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(int)
H,W,_=im.shape
bg=np.median(im.reshape(-1,3),axis=0)
d=np.abs(im-bg).sum(2)
mask=d>90
# grid rows/cols: find bounding boxes per cell using projections
names=[['sun','mountain','cloud','wave'],['plum','pine','ginkgo','bamboo'],['pouch','magpie','bangpae','knot'],['bd_geo','bd_flower','bd_wave','star']]
rows=[(0,int(H*.27)),(int(H*.27),int(H*.52)),(int(H*.52),int(H*.76)),(int(H*.76),H)]
cols=[(0,int(W*.25)),(int(W*.25),int(W*.5)),(int(W*.5),int(W*.75)),(int(W*.75),W)]
out={}
for ri,(y0,y1) in enumerate(rows):
  for ci,(x0,x1) in enumerate(cols):
    m=mask[y0:y1,x0:x1]
    ys,xs=np.where(m)
    if len(ys)==0: continue
    a,b,c,e=ys.min(),ys.max()+1,xs.min(),xs.max()+1
    out[names[ri][ci]]=(y0+a,y0+b,x0+c,x0+e)
json.dump({k:[int(v) for v in vals] for k,vals in out.items()},open('/tmp/boxes.json','w'))
print(out)
