# Լուսանկարից՝ կազմի գույն, բարձրություն, եզրի դիմակ
import numpy as np;from PIL import Image,ImageDraw
from scipy import ndimage as nd
def cover(src,out,poly=None):
  a=np.asarray(Image.open(src).convert('RGB')).astype(float)/255
  w=(a.min(-1)>.86);lab,n=nd.label(w);sz=nd.sum(w,lab,range(1,n+1));bg=np.isin(lab,[i+1 for i,s in enumerate(sz) if s>250]);bg=nd.binary_dilation(bg,iterations=4);m=nd.gaussian_filter((~bg).astype(float),1.2)
  if poly:# հին տախտակից կտրել միայն կազմը. եզրագիծը՝ կետերով
    k=Image.new('L',(a.shape[1],a.shape[0]),0);ImageDraw.Draw(k).polygon(poly,fill=255);bg=np.asarray(k)<128;x0,y0=map(int,np.min(poly,0)-20);x1,y1=map(int,np.max(poly,0)+20);a=a[y0:y1,x0:x1];bg=bg[y0:y1,x0:x1];m=nd.gaussian_filter((~bg).astype(float),1.2);a=nd.gaussian_filter(a,(.7,.7,0));a=a.mean(-1,keepdims=True).repeat(3,2)
  # լցնել եզրերը մոտակա գույնով
  idx=nd.distance_transform_edt(bg,return_distances=False,return_indices=True);a=a[idx[0],idx[1]]
  lin=a**2.2;Y=lin@[.3,.59,.11];
  L=a@[.3,.59,.11];g=lambda s:nd.gaussian_filter(L,s,mode='nearest');lo=g(150)
  h=.40*(g(16)-lo)+.36*(g(6)-lo)+.24*(g(2)-lo)+.10*(L-g(2));h=(h-np.percentile(h,1))/(np.percentile(h,99.5)-np.percentile(h,1));h=np.clip(h,0,1)
  # գույն. կանաչավուն դեղինը դեպի հին փղոսկր, ստվերի կեսը հանած
  sh=np.clip(g(5)/ (g(60)+1e-3),.25,1.6);c=lin/np.clip(sh[...,None]**1.15,.2,2)
  y=(c@[.3,.59,.11])[...,None];r=c/(y+1e-4);r=np.stack([nd.gaussian_filter(r[...,k],5,mode='nearest') for k in range(3)],-1);c=y*(1+(r-1)*.6);mean=c[m>.9].mean(0);T=np.array([.63,.435,.225]);c=c*(T/mean);cav=np.clip((.46-h)/.46,0,1)[...,None];c=c*(1-cav*np.array([.45,.58,.70]))
  bb=np.argwhere(m>.5);y0,x0=bb.min(0);y1,x1=bb.max(0)+1;c,h,m=[q[y0:y1,x0:x1] for q in(c,h,m)]
  Image.fromarray((np.clip(c,0,1)**(1/2.2)*255).astype('uint8')).save(f'blend/tx/{out}_c.png');Image.fromarray((h*65535).astype('uint16')).save(f'blend/tx/{out}_h.png');Image.fromarray((m*255).astype('uint8')).save(f'blend/tx/{out}_m.png');print(out,c.shape)
S=3352/1500
cover('sz/t1.png','iv',[(x*S,y*S) for x,y in[(781,120),(1384,130),(1384,306),(1379,318),(1367,694),(1379,703),(1376,850),(776,846),(783,694),(784,303)]])
