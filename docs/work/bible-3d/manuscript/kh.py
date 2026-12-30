# 989 թ. խորաններից՝ թանաքի շերտ. մագաղաթի գույնը հանվում է, սյուները տեղափոխվում են
import numpy as np;from PIL import Image,ImageDraw,ImageFilter;from scipy import ndimage as nd
PW,PH=1200,1488;S=.70
def ink(f):
  a=np.asarray(Image.open(f).convert('RGB')).astype(np.float32)/255;mx=a.max(-1);mn=a.min(-1);p=((mx>.70)&(mx-mn<.36)&(a[...,0]>=a[...,2]-.02)).astype(np.float32);p=nd.binary_erosion(p>0,iterations=3).astype(np.float32)
  w=nd.gaussian_filter(p,38)+1e-4;pc=np.stack([nd.gaussian_filter(a[...,k]*p,38)/w for k in range(3)],-1);pc=np.maximum(pc,.45);r=np.clip(a/pc/ .97,0,1)
  al=np.clip((.93-r.min(-1))/.20,0,1);al=al*al*(3-2*al);r=1-(1-r)*al[...,None];return r
def cut(r,k,polys,box,flip=False,shear=0.,sx=S,sy=S):
  """polys՝ 850-անոց չափով տեղեր, box՝ կտրվածքը"""
  h,w=r.shape[:2];m=Image.new('L',(w,h),0);d=ImageDraw.Draw(m)
  for q in polys:
    q=[(x*k,y*k) for x,y in q]
    if len(q)==2:d.ellipse([*q[0],*q[1]],fill=255)
    else:d.polygon(q,fill=255)
  m=np.asarray(m.filter(ImageFilter.GaussianBlur(3)))[...,None]/255.;o=1-(1-r)*m;im=Image.fromarray((o*255).astype('uint8'))
  if shear:im=im.transform(im.size,Image.AFFINE,(1,0,0,shear,1,-shear*box[0]*k),Image.BICUBIC,fillcolor=(255,)*3)
  x0,y0,x1,y1=[int(v*k) for v in box];im=im.crop((x0,y0,x1,y1));im=im.resize((max(1,int(im.width*sx)),max(1,int(im.height*sy))),Image.LANCZOS)
  return im.transpose(Image.FLIP_LEFT_RIGHT) if flip else im
class Page:
  def __init__(s):s.a=np.ones((PH,PW,3),np.float32)
  def put(s,im,x,y):
    x,y=int(x),int(y);b=np.asarray(im).astype(np.float32)/255;h,w=b.shape[:2];X0,Y0=max(0,x),max(0,y);X1,Y1=min(PW,x+w),min(PH,y+h);s.a[Y0:Y1,X0:X1]*=b[Y0-y:Y1-y,X0-x:X1-x]
  def save(s,n):Image.fromarray((np.clip(s.a,0,1)*255).astype('uint8')).save(f'bk2/img/{n}.webp',quality=90,method=6)
def rect(a,b,c,d):return[(a,b),(c,b),(c,d),(a,d)]
def shaft(im,h):
  o=Image.new('RGB',(im.width,h),'white');y=0;f=False
  while y<h:o.paste(im.transpose(Image.FLIP_TOP_BOTTOM) if f else im,(0,y));y+=im.height;f=not f
  return o
slant=lambda q,z:[(q[0]-5,q[1]-5*z),(q[2]+5,q[1]+(q[2]-q[0])*z),(q[2]+5,q[3]+(q[2]-q[0])*z),(q[0]-5,q[3])]
CX,L,R=604,72,1136;TOP=26
def column(p,r,k,cap,sh,base,cx,y0,y1):
  bb=lambda q:(min(x for x,y in q),min(y for x,y in q),max(x for x,y in q),max(y for x,y in q));cp,bp=cap,base;cap,base=bb(cap),bb(base);a=cut(r,k,[cp],cap);b=cut(r,k,[bp],base);s=cut(r,k,[rect(sh[0],sh[1]-30,sh[2],sh[3]+30)],sh);H=int(y1-y0-a.height-b.height+16)
  off=lambda q:((q[0]+q[2])/2-(sh[0]+sh[2])/2)*k*S
  p.put(shaft(s,H),cx-s.width/2,y0+a.height-8);p.put(a,cx-a.width/2+off(cap),y0);p.put(b,cx-b.width/2+off(base),y1-b.height)
def frame(name,r,k,top,topbox,center,bar,bars,acro,abox,cl,cr,bot,cols=True):
  p=Page();t=cut(r,k,top,topbox);p.put(t,CX-(center-topbox[0])*k*S,TOP)
  if name!='khB':
    q=cut(r,k,[top[-1]],(85,284,210,408),True);p.put(q,CX+(center-85)*k*S-q.width,TOP+(284-topbox[1])*k*S)
  by=TOP+t.height-3
  b=cut(r,k,[slant(bar,bars)],bar,shear=bars,sx=(R-L)/((bar[2]-bar[0])*k));p.put(b,L,by)
  for f in(0,1):
    q=cut(r,k,acro,abox,flip=bool(f),sx=.80,sy=.80);p.put(q,L-4 if not f else R+4-q.width,by-q.height+5)
  if cols:
    y0,y1=by+b.height-4,1424;column(p,r,k,*cl,L+66,y0,y1);column(p,r,k,*cr,R-66,y0,y1);bs=(0 if name!='khB' else .033);g=cut(r,k,[slant(bot,bs)],bot,shear=(0 if name!='khB' else .033),sx=(R-L)/((bot[2]-bot[0])*k));p.put(g,L,y1-8)
  p.save(name);print(name,'bar bottom',by+b.height)
A=ink('src2/hi/kh-001.png');ka=A.shape[1]/850;B=ink('src2/hi/kh-000.png');kb=B.shape[1]/850
K=1.3667
domeA=[(205,518),(214,440),(243,358),(294,286),(366,233),(448,206),(560,204),(643,229),(715,280),(771,346),(807,428),(824,560)]
topA=[domeA,rect(463,76,602,218),[(300,215),(365,118),(410,122),(412,190),(400,222),(330,262),(302,250)],[(618,212),(632,128),(668,128),(700,190),(735,240),(722,262),(690,240)],[(165,168),(245,165),(300,215),(302,292),(245,370),(236,430),(218,440),(172,300)],[(744,205),(835,203),(866,262),(850,332),(808,404),(794,404),(768,340),(738,268)],[(85,284),(135,284),(208,385),(192,408),(85,378)]]
frame('khA',A,K,topA,(85,76,880,513),515,(133,511,880,534),.047,[[(105,394),(155,394),(172,440),(212,516),(128,516),(110,440)]],(105,394,213,516),([(192,533),(312,533),(303,570),(288,622),(204,622),(194,570)],(214,626,281,898),[(212,902),(281,902),(284,932),(318,955),(318,985),(180,985),(180,950),(210,932)]),([(720,562),(834,562),(830,600),(810,638),(752,638),(734,600)],(748,643,814,898),[(748,902),(815,902),(816,930),(843,952),(843,985),(718,985),(718,955),(746,930)]),(138,983,880,1001))
frame('khC',A,K,topA,(85,76,880,513),515,(133,511,880,534),.047,[[(105,394),(155,394),(172,440),(212,516),(128,516),(110,440)]],(105,394,213,516),None,None,None,False)
B=B[:,int(900*K-1230):] if 900*K>1230 else np.pad(B,((0,0),(int(1230-900*K),0),(0,0)),constant_values=1)
domeB=[(122,489),(134,398),(174,316),(235,246),(318,195),(430,168),(542,190),(634,246),(696,326),(728,408),(741,490)]
topB=[domeB,[(238,78),(318,90),(316,172),(244,246),(172,294),(70,350),(62,300),(118,222),(248,166),(276,128),(238,102)],[(580,92),(657,76),(657,107),(624,122),(644,152),(762,197),(803,247),(847,326),(800,318),(712,286),(634,240),(582,150)],[(333,112),(400,93),(540,92),(542,122),(472,190),(395,190),(335,150)]]
frame('khB',B,K,topB,(62,76,848,488),431,(68,485,815,503),-.0085,[[(48,384),(82,384),(100,430),(133,489),(70,489),(48,430)]],(48,384,134,489),([(117,500),(215,500),(207,530),(191,566),(126,566),(120,530)],(126,568,186,843),[(120,845),(188,845),(188,870),(209,888),(209,911),(92,911),(92,890),(115,870)]),([(640,494),(743,494),(737,530),(724,563),(666,563),(650,530)],(665,567,723,852),[(652,854),(725,854),(726,880),(749,903),(749,933),(612,933),(612,905),(648,880)]),(52,906,820,924))

# Ինչ է անում այս ֆայլը. 989 թ. խորաններից հավաքում է ցանկի էջի շրջանակները (khA, khB, khC)։
