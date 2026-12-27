import sys, numpy as np
from PIL import Image
from scipy import ndimage as ndi
C = {'5': dict(holes=[(610,671,1455),(879,943,1455)], tongues=[(391,610),(671,879),(943,1145)], yb=1932),
     '7': dict(holes=[(576,652,1350),(827,908,1345)], tongues=[(391,576),(652,827,1742),(908,1099)], yb=1778)}
IMGDIR = sys.argv[2] if len(sys.argv) > 2 else '../design/vessels/sources'
f=sys.argv[1]; c=C[f]
im=np.asarray(Image.open(f'{IMGDIR}/{f}.jpg').convert('RGB')).astype(float)
m=np.asarray(Image.open(f'masks/{f}.png').convert('L')).astype(float)/255
H,W=m.shape; yy,xx=np.mgrid[0:H,0:W]
shape=np.ones((H,W),bool)
for (a,b,top) in c['holes']:
    r=(b-a)/2; cx=(a+b)/2
    inside=(xx>a)&(xx<b)&(yy>top+r-np.sqrt(np.clip(r*r-(xx-cx)**2,0,None)))
    shape&=~inside
low=np.ones((H,W),bool)  # нижняя граница языков со скруглением
keep=np.zeros((H,W),bool)
for tg in c['tongues']:
    a,b=tg[0],tg[1]
    r=min(90,(b-a)/2.4); yb=tg[2] if len(tg)>2 else c['yb']
    t=(xx>=a)&(xx<=b)&(yy<=yb)
    for cx in (a+r,b-r):
        side=(xx<a+r) if cx==a+r else (xx>b-r)
        t&=~(side&(yy>yb-r)&((xx-cx)**2+(yy-(yb-r))**2>r*r))
    keep|=t
top_lim=min(h[2] for h in c['holes'])
shape&=(yy<top_lim)|keep
alpha=m*shape
alpha=ndi.gaussian_filter(alpha,1.2)
Image.fromarray((alpha*255).astype(np.uint8)).save(f'masks/{f}b.png')
prev=(im*alpha[...,None]+np.array([40,160,60])*(1-alpha[...,None])).astype(np.uint8)
Image.fromarray(prev).resize((W//4,H//4)).save(f'bprev{f}.png')
