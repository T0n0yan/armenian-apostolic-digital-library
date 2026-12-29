# Տեսք 1. գմբեթի տակ՝ ութանիստ գրադարան
import sys;sys.path.insert(0,'.');from kit import *
A=sys.argv;W0=int(A[1]);S=int(A[2]);mood=A[3];near='near' in A;night=mood=='night'
s=reset(W0,int(W0*844/390),S);random.seed(5)
R=2.75;Nn=8;bw=2*R*math.tan(math.pi/Nn)
tuf=stone('tuf',*([rgb('#8a5a44'),rgb('#b07c60'),rgb('#c99c7c')] if night else[rgb('#b98f70'),rgb('#d8b592'),rgb('#ead0ae')]),1,.5,.45,(.62,.31));lig=stone('lig',rgb('#a88468'),rgb('#cdab8a'),rgb('#dfc4a4'),1,.35,.3)
wd=wood('wd',rgb('#24110a'),rgb('#4d2814'));gold=metal('gold',GOLD,.3)
COL=['#5a1626','#6e2318','#4a1230','#6b3a16','#31182f','#3d2412','#7a2a20','#1f2f3a','#2c3a24'];names=NT+OT
OW=bw*.76;SP=2.02;H1=2.95
def rowbooks(par,z,x0,x1,titles,real):
  x=x0;i=0
  while True:
    w=random.uniform(.085,.125);h=random.uniform(.40,.47);
    if x+w>x1:break
    t=titles[i%len(titles)] if titles else ''
    if real and t and len(t)>14:h=.47
    book(t,w,h,.26,rgb(random.choice(COL)),(x+w/2,.13+random.uniform(0,.02),z),0,par,bands=2 if real else 4,scale=1.6,ribbon=.3 if t=='Հովհաննես' else None);x+=w+.004;i+=1
  return i
def bay(k):
  a=2*math.pi*k/Nn;e=empty((R*math.sin(a),R*math.cos(a),0),-a)
  shape([[(-bw/2-.03,0),(bw/2+.03,0),(bw/2+.03,H1),(-bw/2-.03,H1)],arch(OW,.32,SP)],.09,tuf,e,.012,loc=(0,.09,0))
  # կամարի շրջանակ
  o=arch(OW+.17,.32,SP);i=arch(OW+.01,.32,SP);shape([o+i[::-1]],.03,lig,e,.014,3,loc=(0,-.03,0))
  box(OW+.3,.12,.07,(0,-.02,.30),lig,e,.015);box(bw,.5,1.0,(0,.5,-.18),tuf,e,.01)
  box(OW+.3,.03,3,(0,.5,1.5),wd,e,0)
  for sx in(-1,1):
    box(.05,.42,2.6,(sx*(OW/2+.0),.3,1.4),wd,e,.006)
    lathe([(.12,0),(.12,.1),(.1,.13),(.11,.17),(.075,.22),(.07,2.62),(.085,2.65),(.075,2.69),(.115,2.82),(.13,2.86),(.13,2.98),(0,2.98)],28,lig,(bw/2,-.09,0),e) if sx>0 else None
  zs=[.33,.86,1.39,1.92]
  for z in zs[1:]:
    box(OW,.4,.035,(0,.3,z-.018),wd,e,.006);box(OW,.012,.012,(0,.098,z-.018),gold,e,.003)
  return e,zs
idx={0:0,1:16,7:34,2:40,6:50}
for k in range(Nn):
  if k in(3,4,5) :continue
  e,zs=bay(k);n=idx.get(k,0)
  for r,z in enumerate(zs[::-1]):
    top=r==0;m=OW/2-.035;
    if top:m*=.86
    n+=rowbooks(e,z,-m,m,[b[1] for b in names[n%75:]+names],k in(0,1,7) and not(k==0 and False))
  for z in zs[1:]+[2.42]:
    l=light('AREA',(0,0,0),(2.4 if night else .8),(1,.62,.3) if night else(1,.8,.6),.1);l.data.shape='RECTANGLE';l.data.size=OW*.9;l.data.size_y=.02;l.parent=e;l.location=(0,.11,z-.045);l.rotation_euler=(-.35,0,0)
# քիվ, թմբուկ, պատուհաններ, գմբեթ
for z,rr,hh in((H1+.02,R-.06,.09),(H1+.11,R-.12,.1),(H1+1.62,R-.1,.09)):
  lathe([(rr/math.cos(math.pi/8)+.6,z),(rr/math.cos(math.pi/8),z),(rr/math.cos(math.pi/8)-.03,z+hh),(rr/math.cos(math.pi/8)+.6,z+hh)],8,lig,(0,0,0)).rotation_euler=(0,0,math.pi/8)
for p in bpy.data.objects:
  if p.name.startswith('lathe') and len(p.data.vertices)==32:
    for q in p.data.polygons:q.use_smooth=False
z0=H1+.2
for k in range(Nn):
  a=2*math.pi*k/Nn;e=empty((R*math.sin(a),R*math.cos(a),z0),-a);ww=.34
  shape([[(-bw/2-.03,0),(bw/2+.03,0),(bw/2+.03,1.45),(-bw/2-.03,1.45)],arch(ww,.3,.95)],.16,tuf,e,.012,loc=(0,.16,0))
  shape([arch(ww+.14,.26,.95)+arch(ww+.01,.26,.95)[::-1]],.02,lig,e,.012,3,loc=(0,-.02,0))
  box(.012,.012,1.2,(0,.2,.7),wd,e,0);[box(ww,.012,.012,(0,.2,.45+.2*i),wd,e,0) for i in range(4)]
  bm=bmesh.new();vs=[bm.verts.new(v) for v in((-.5,.34,0),(.5,.34,0),(.5,.34,1.4),(-.5,.34,1.4))];bm.faces.new(vs);obj(bm,'sky',[glow('sky',rgb('#2b2f86') if night else(1,.93,.78),3.2 if night else 13)],e)
zd=z0+1.55
RC=R/math.cos(math.pi/8)
dm=lathe([(RC*math.cos(u*math.pi/2/20)+.001,zd+(R*.95)*math.sin(u*math.pi/2/20)) for u in range(21)],8,stone('dm',*([rgb('#8a5a44'),rgb('#b07c60'),rgb('#c99c7c')] if night else[rgb('#b98f70'),rgb('#d8b592'),rgb('#ead0ae')]),1,.5,.45),(0,0,0));dm.rotation_euler=(0,0,math.pi/8)
for q in dm.data.polygons:q.use_smooth=False
for k in range(8):
  a=2*math.pi*(k+.5)/8;c=bpy.data.curves.new('rb','CURVE');c.dimensions='3D';c.bevel_depth=.05;sp=c.splines.new('POLY');sp.points.add(20)
  for u,q in enumerate(sp.points):t=u*math.pi/2/20;r=(RC-.03)*math.cos(t);q.co=(r*math.sin(a),r*math.cos(a),zd+(R*.95-.03)*math.sin(t),1)
  c.materials.append(lig);link(bpy.data.objects.new('rb',c))
box(9,9,.1,(0,0,-.05),stone('fl',*([rgb('#3b2a2c'),rgb('#5a4441'),rgb('#77605a')] if night else[rgb('#7d6250'),rgb('#a3866c'),rgb('#bfa386')]),1.2,.12,0),None,0)
f=bpy.data.materials['fl'].node_tree.nodes['Principled BSDF'];f.inputs['Roughness'].default_value=.28
# ջահ
ch=empty((0,.9,2.75));m=metal('br',(.7,.42,.15),.32)
lathe([(.0,0),(.03,.0),(.05,.03),(.02,.07),(.02,.2),(.006,.24),(.006,3)],16,m,(0,0,0),ch)
bm=bmesh.new();bm.free();c=bpy.data.curves.new('ring','CURVE');c.dimensions='3D';c.bevel_depth=.012;sp=c.splines.new('POLY');sp.points.add(47);sp.use_cyclic_u=True
for i,q in enumerate(sp.points):q.co=(.42*math.sin(i*math.pi/24),.42*math.cos(i*math.pi/24),.05,1)
c.materials.append(m);link(bpy.data.objects.new('ring',c),ch)
for i in range(8):
  a=i*math.pi/4;x,y=.42*math.sin(a),.42*math.cos(a);cc=bpy.data.curves.new('ar','CURVE');cc.dimensions='3D';cc.bevel_depth=.006;sp=cc.splines.new('POLY');sp.points.add(1);sp.points[0].co=(0,0,.24,1);sp.points[1].co=(x,y,.05,1);cc.materials.append(m);link(bpy.data.objects.new('ar',cc),ch)
  candle((x,y,.06),.11,.017,ch,0,night)
if night:light('POINT',(0,.9,2.98),46,(1,.66,.36),.3)
# գրակալ՝ բաց գրքով
g=empty((0,-.62,0));box(.4,.4,.05,(0,0,.025),wd,g,.012);lathe([(.12,.05),(.1,.09),(.045,.14),(.035,.3),(.055,.34),(.035,.38),(.035,.74),(.06,.78),(.06,.82),(0,.83)],24,wd,(0,0,0),g)
sl=empty((0,0,.9),0,g);sl.rotation_euler=(.62,0,0);box(.62,.44,.03,(0,0,-.03),wd,sl,.008);box(.62,.025,.05,(0,-.21,.0),wd,sl,.008)
open_book(.27,.37,.03,D+'/tex/j0.png',D+'/tex/j1.png',(0,.0,.006),(0,0,0),rgb('#5a1626'),sl)
if night:
  light('SPOT',(.5,-1.5,2.7),50,(1,.68,.38),.12,(0,-.6,.9),spot_size=.5,spot_blend=.8);world((.10,.07,.24),.6);light('AREA',(0,-2.4,3.2),48,(.42,.36,1),2,(0,1,1.8))
else:
  world((.9,.8,.68),.3);light('AREA',(0,-1.2,5.2),150,(1,.86,.68),1.8,(0,.9,.8));light('SPOT',(1.6,-1.4,5.0),1500,(1,.86,.6),.05,(-.45,2.4,1.0),spot_size=.42,spot_blend=.15);light('SPOT',(.9,-1.8,3.4),70,(1,.9,.75),.15,(0,-.6,.9),spot_size=.45,spot_blend=.8)
if near:light('AREA',(0,.4,1.0),9,(1,.75,.5),1.,(0,2.8,.9));camera((0,-.1,1.35),(0,2.8,1.38),44)
else:camera((0,-2.5,1.66),(0,2.0,1.98),73)
s.view_settings.exposure=.35 if night else .55
render('c1'+('n' if near else '')+'_'+mood)

# Ինչ է անում այս ֆայլը. նկարում է «Գմբեթի տակ» տեսքը (python c1.py 585 36 night|day [near])։
