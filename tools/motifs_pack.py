import numpy as np, json, base64, math
from PIL import Image, ImageDraw, ImageFont
src='tools/ref_motifs.png'
im=np.asarray(Image.open(src).convert('RGB')).astype(float)
bg=np.median(im.reshape(-1,3),axis=0)
mask=(np.abs(im-bg).sum(2)>90)
B=json.load(open('/tmp/boxes.json'))
R=72
def fit(m):
  m=np.asarray(m,bool); h,w=m.shape; s=R/max(h,w)
  img=Image.fromarray((m*255).astype('uint8')).resize((max(1,round(w*s)),max(1,round(h*s))),Image.BOX)
  return np.asarray(img)>110
M={}
for k,(y0,y1,x0,x1) in B.items():
  if k.startswith('bd_'):continue
  M[k]=fit(mask[y0:y1,x0:x1])
S=288 # draw custom at 4x then fit
def canvas(): 
  c=Image.new('L',(S,S),0); return c,ImageDraw.Draw(c)
def crop(c):
  a=np.asarray(c)>127; ys,xs=np.where(a); return a[ys.min():ys.max()+1,xs.min():xs.max()+1]
# 달: 보름달 + 구름 결 (해와 짝)
c,d=canvas(); d.ellipse((24,24,264,264),255); d.ellipse((92,0,300,214),0)
d.rectangle((150,230,280,242),255); d.rectangle((120,252,250,262),255)
M['moon']=fit(crop(c))
# 초승달 대신 위 보름달(토끼 자국). 
# 토끼 (앉은 옆모습)
c,d=canvas()
d.ellipse((60,140,230,270),255)          # 몸
d.ellipse((150,95,250,185),255)          # 머리
d.polygon([(175,110),(150,10),(178,8),(205,100)],255)  # 귀1
d.polygon([(200,105),(205,20),(232,26),(225,110)],255) # 귀2
d.ellipse((40,175,85,215),255)           # 꼬리
d.ellipse((205,125,222,142),0)           # 눈
d.line([(120,230),(150,262)],0,8)        # 다리 선
d.ellipse((160,240,230,272),255)
M['rabbit']=fit(crop(c))
# 학 (날아가는 옆모습)
c,d=canvas()
d.ellipse((85,142,200,200),255)                       # 몸
d.polygon([(105,160),(40,40),(70,45),(150,150)],255)   # 뒤날개
d.polygon([(120,158),(170,20),(205,25),(185,90),(175,160)],255) # 앞날개
for i in range(4): d.line([(178-i*14,30+i*30),(200-i*10,16+i*30)],0,5)   # 깃 결
d.line([(180,170),(230,160),(272,150)],255,20)        # 목
d.ellipse((258,138,284,162),255)                       # 머리
d.polygon([(280,146),(288,152),(282,158),(298,152)],255)
d.polygon([(95,170),(30,180),(40,165),(95,160)],255)   # 꼬리
d.line([(100,185),(20,215)],255,12)                     # 다리
d.ellipse((265,142,273,150),0)
M['crane']=fit(crop(c))
# 나비
c,d=canvas()
for sx in (1,-1):
  cx=144
  def P(x,y):return (cx+sx*x,y)
  d.polygon([P(8,130),P(60,40),P(120,30),P(130,70),P(95,125),P(10,145)],255)
  d.polygon([P(8,150),P(90,150),P(115,205),P(80,250),P(40,235),P(10,175)],255)
  d.ellipse((cx+sx*70-16,70,cx+sx*70+16,102),0)
  d.ellipse((cx+sx*60-11,180,cx+sx*60+11,202),0)
  d.line([P(4,80),P(40,20)],255,6)
d.ellipse((132,70,156,240),255)
d.line([(126,80),(126,250)],0,4);d.line([(162,80),(162,250)],0,4)
M['butterfly']=fit(crop(c))
# 福 (둥근 도장: 글자를 비워 찍힘)
c,d=canvas(); d.rounded_rectangle((8,8,280,280),60,255)
f=ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc',190,index=1)
bb=d.textbbox((0,0),'福',font=f); d.text((144-(bb[0]+bb[2])/2,144-(bb[1]+bb[3])/2),'福',0,font=f)
M['bok']=fit(crop(c))
# 원형 福 도장 (테두리 원 + 글자)
def pack(m):
  h,w=m.shape; bits=np.packbits(m.flatten().astype(np.uint8))
  return {'w':int(w),'h':int(h),'b':base64.b64encode(bits.tobytes()).decode()}
json.dump({k:pack(v) for k,v in M.items()},open('/tmp/motif_masks.json','w'))
np.save('/tmp/M.npy',M,allow_pickle=True)
print({k:v.shape for k,v in M.items()})

# ───── 2차: 전통 식물 추가 (난초·국화·무궁화·연꽃) ─────
import math as _m
def petal(d, cx, cy, ang, r0, r1, w, fill=255):
  # 꽃잎: 중심에서 ang 방향으로 r0~r1, 폭 w 인 둥근 잎
  pts=[]
  for i in range(25):
    t=i/24; r=r0+(r1-r0)*t; ww=w*_m.sin(_m.pi*min(1,t*1.15))**0.8
    pts.append((r,ww))
  poly=[(cx+_m.cos(ang)*r-_m.sin(ang)*ww, cy+_m.sin(ang)*r+_m.cos(ang)*ww) for r,ww in pts]+[(cx+_m.cos(ang)*r+_m.sin(ang)*ww, cy+_m.sin(ang)*r-_m.cos(ang)*ww) for r,ww in reversed(pts)]
  d.polygon(poly,fill)
# 국화: 가는 꽃잎 두 겹
c,d=canvas()
for i in range(18): petal(d,144,144,i*2*_m.pi/18,30,132,13)
for i in range(18): petal(d,144,144,(i+.5)*2*_m.pi/18,20,96,11,0)
for i in range(18): petal(d,144,144,(i+.5)*2*_m.pi/18,24,92,8)
d.ellipse((112,112,176,176),255); d.ellipse((126,126,162,162),0); d.ellipse((136,136,152,152),255)
M['chrysanthemum']=fit(crop(c))
# 무궁화: 넓은 꽃잎 다섯 장 + 꽃잎 사이 선 + 가운데 꽃술
c,d=canvas()
for i in range(5): petal(d,144,150,-_m.pi/2+i*2*_m.pi/5,0,136,62)
for i in range(5):
  a=-_m.pi/2+(i+.5)*2*_m.pi/5; d.line([(144,150),(144+_m.cos(a)*140,150+_m.sin(a)*140)],0,12)
for i in range(5):
  a=-_m.pi/2+i*2*_m.pi/5
  for k in (-1,1): d.line([(144+_m.cos(a)*40,150+_m.sin(a)*40),(144+_m.cos(a+k*.18)*92,150+_m.sin(a+k*.18)*92)],0,4)
d.ellipse((120,126,168,174),0); d.ellipse((130,136,158,164),255)
d.line([(144,150),(170,96)],255,9); d.ellipse((162,82,182,102),255)
M['mugunghwa']=fit(crop(c))
# 난초: 휘어진 긴 잎 + 꽃 한 송이
c,d=canvas()
def leaf(pts,w0):
  n=len(pts)
  for i in range(n-1):
    w=max(2,int(w0*(1-i/(n-1))**0.7)); d.line([pts[i],pts[i+1]],255,w)
def bez(p0,p1,p2,n=30): return [((1-t)**2*p0[0]+2*(1-t)*t*p1[0]+t*t*p2[0],(1-t)**2*p0[1]+2*(1-t)*t*p1[1]+t*t*p2[1]) for t in [i/n for i in range(n+1)]]
leaf(bez((120,280),(60,140),(10,60)),30)
leaf(bez((130,280),(150,120),(270,40)),30)
leaf(bez((125,280),(110,170),(150,110)),24)
leaf(bez((135,280),(220,220),(284,200)),24)
leaf(bez((128,280),(40,240),(4,250)),20)
for a in (-2.4,-1.57,-0.7): petal(d,196,110,a,4,70,26)
d.ellipse((184,98,208,122),0); d.ellipse((190,104,202,116),255)
d.line([(150,276),(194,120)],255,10)
M['orchid']=fit(crop(c))
# 연꽃: 앞에서 본 꽃잎 층 + 잎
c,d=canvas()
petal(d,144,240,-_m.pi/2,0,200,40)
for k in (-1,1):
  petal(d,144,240,-_m.pi/2+k*.42,0,180,38)
  petal(d,144,240,-_m.pi/2+k*.95,0,140,34)
  petal(d,144,240,-_m.pi/2+k*1.35,0,110,28)
for k in (-1,1):
  for a in (.42,.95): d.line([(144,236),(144+_m.cos(-_m.pi/2+k*a)*120,240+_m.sin(-_m.pi/2+k*a)*120)],0,5)
d.line([(144,236),(144,90)],0,5)
d.ellipse((30,236,258,276),255); d.line([(60,256),(228,256)],0,5)
M['lotus']=fit(crop(c))
json.dump({k:pack(v) for k,v in M.items()},open('/tmp/motif_masks.json','w'))
np.save('/tmp/M.npy',M,allow_pickle=True)
