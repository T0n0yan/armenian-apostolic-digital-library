# Տեսք 2. մեկ մեծ մատյան՝ ոսկեկազմ, կողքերինը՝ մթության մեջ
import sys;sys.path.insert(0,'.');from kit import *
A=sys.argv;W0=int(A[1]);S=int(A[2]);mood=A[3];night=mood=='night'
s=reset(W0,int(W0*844/390),S)
gold=metal('gold',(.88,.58,.22),.26,.35);sil=metal('sil',(.72,.69,.64),.3,.35)
def gem(x,z,r,c,par,y=0):
  m,t,p=nt('gem');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Roughness'].default_value=.06;p.inputs['Coat Weight'].default_value=1;p.inputs['Transmission Weight'].default_value=.35;p.inputs['IOR'].default_value=1.7
  o=lathe([(r*math.cos(u*math.pi/2/8),r*.62*math.sin(u*math.pi/2/8)) for u in range(9)],28,m,(x,y,z),par);o.rotation_euler=(math.pi/2,0,0)
  q=lathe([(r*1.02,0),(r*1.32,0),(r*1.36,r*.16),(r*1.22,r*.34),(r*1.02,r*.3)],28,gold,(x,y,z),par);q.rotation_euler=(math.pi/2,0,0)
  for i in range(14):
    a=i*2*math.pi/14;b=lathe([(r*.15*math.sin(u*math.pi/6),-r*.15*math.cos(u*math.pi/6)) for u in range(7)],8,gold,(x+r*1.55*math.cos(a),y-r*.08,z+r*1.55*math.sin(a)),par)
RED=(.5,.006,.02);GRN=(.01,.2,.09);BLU=(.015,.05,.4)
def frame(w0,h0,w1,h1):
  r=lambda w,h:[(-w/2,-h/2),(w/2,-h/2),(w/2,h/2),(-w/2,h/2)];return[r(w0,h0),r(w1,h1)]
def rope(pts,r,mat,par,y):
  # ոլորված մետաղալար շրջանակի երկայնքով
  P=[]
  for (a,b),(c,d) in zip(pts,pts[1:]+pts[:1]):
    n=int(math.hypot(c-a,d-b)/.0035);P+=[(a+(c-a)*i/n,b+(d-b)*i/n) for i in range(n)]
  for ph in(0,math.pi):
    c=bpy.data.curves.new('r','CURVE');c.dimensions='3D';c.bevel_depth=r*.62;c.bevel_resolution=2;sp=c.splines.new('POLY');sp.points.add(len(P)-1);sp.use_cyclic_u=True
    for i,((x,z),q) in enumerate(zip(P,sp.points)):t=i*.75+ph;q.co=(x+r*.5*math.cos(t),y+r*.5*math.sin(t),z+r*.5*math.cos(t),1)
    c.materials.append(mat);link(bpy.data.objects.new('r',c),par)
def gospel(name,col,plate,loc,rz,full=True):
  e=empty(loc,rz);w,h,d=.62,.86,.15;tilt=empty((0,0,0),0,e);tilt.rotation_euler=(-.13,0,0)
  L=leather(rgb(col),None,scale=.7);b=box(w,.018,h,(0,-d/2,h/2),L,tilt,.006);box(w,.018,h,(0,d/2,h/2),L,tilt,.006);box(w-.02,d,h-.035,(.004,0,h/2),pages(),tilt,0)
  sp=lathe([(d/2+.009,0),(d/2+.009,h)],40,L,(-w/2,0,0),tilt);sp.scale=(.45,1,1)
  c=empty((0,-d/2-.009,h/2),0,tilt);y=-.004
  shape(frame(w-.03,h-.03,w-.15,h-.15),.004,plate,c,.003,loc=(0,y,0))
  if full:
    for q,r in((.035,.0055),(.145,.0045)):rope([(-w/2+q/2,-h/2+q/2),(w/2-q/2,-h/2+q/2),(w/2-q/2,h/2-q/2),(-w/2+q/2,h/2-q/2)],r,gold,c,-.009)
  gx,gz=(w-.09)/2,(h-.09)/2
  for sx in(-1,1):
    for sz in(-1,1):gem(sx*gx,sz*gz,.022,RED,c,-.008)
    for t,cc in((-.5,GRN),(0,RED),(.5,GRN)):gem(sx*gx,t*gz,.013,cc,c,-.008)
  for sz in(-1,1):
    for t,cc in((-.42,GRN),(.42,GRN),(0,RED)):gem(t*gx,sz*gz,.013,cc,c,-.008)
  k=.205;pts=[(x*k,y*k+.055) for x,y in cross()]
  for q,L1 in enumerate((1.,.82,1.45,.82)):
    a=q*math.pi/2;n=10;P=[(.1,-.0)]+[(.085+.13*(i/n)**2.4,.0+(L1-.1)*i/n) for i in range(1,n+1)];P=P+[(-x,y_) for x,y_ in P[::-1]];cs,sn=math.cos(a),math.sin(a)
    shape([[((x*cs-y_*sn)*k,(x*sn+y_*cs)*k+.055) for x,y_ in P]],.004,gold,c,.0055,3,loc=(0,-.007-.0002*q,0))
    for x,y_,r in((.215,L1-.075,.085),(-.215,L1-.075,.085),(0,L1-.045,.095)):
      o=lathe([(r*k*math.cos(u*math.pi/16),r*k*.8*math.sin(u*math.pi/16)) for u in range(9)],24,gold,((x*cs-y_*sn)*k,-.009,(x*sn+y_*cs)*k+.055),c);o.rotation_euler=(math.pi/2,0,0)
  gem(0,.055,.026,RED,c,-.016)
  for x,z in((0,.19),(0,-.12),(-.115,.055),(.115,.055)):gem(x,z,.0105,GRN if x==0 else BLU,c,-.015)
  fs=.082 if len(name)<11 else .05;text(name,fs,gold,(0,-.004,-h/2+.142),c,ext=.003,bevel=.0014)
  for sz in(.3,.7):box(.05,.012,.045,(w/2+.0,-d/2-.012,h*sz),plate,tilt,.004);box(.012,d,.035,(w/2+.02,0,h*sz),L,tilt,.003)
  return e
gospel('Հովհաննես','#4a1024',gold,(0,0,.075),0)
gospel('Ղուկաս','#142c26',sil,(-.72,.62,.075),.42,False);gospel('Գործք Առաքելոց','#1a2140',sil,(.72,.62,.075),-.42,False)
gospel('Մարկոս','#3a1c10',gold,(-1.2,1.35,.075),.6,False);gospel('Հռոմեացիներին','#3a1030',gold,(1.2,1.35,.075),-.6,False)
st=stone('st',*([rgb('#7c5040'),rgb('#a87660'),rgb('#c39a7e')] if night else[rgb('#b98f70'),rgb('#d8b592'),rgb('#ead0ae')]),1.3,.5,.4,(.9,.45))
wd=wood('wd',rgb('#1c0d07'),rgb('#42210f'),1.4,.3)
o=lathe([(0,.075),(.5,.075),(.52,.06),(.5,.045),(.47,.02),(.52,0)],64,wd,(0,.0,0));o.scale=(1,.62,1)
t,tt,p=nt('velvet');p.inputs['Base Color'].default_value=(*rgb('#3a0b1c'),1);p.inputs['Sheen Weight'].default_value=1;p.inputs['Sheen Tint'].default_value=(*rgb('#c0445e'),1);p.inputs['Sheen Roughness'].default_value=.3;p.inputs['Roughness'].default_value=.9
bm=bmesh.new();n=90;G=[[bm.verts.new(((i/n-.5)*7,-2.9+j/n*6,.006+.014*math.sin(i*.33+.8*math.sin(j*.1))*math.sin(j*.17+i*.05)*min(1,max(0,(math.hypot((i/n-.5)*7,-2.9+j/n*6)-.55)*3)))) for i in range(n+1)] for j in range(n+1)]
for j in range(n):
  for i in range(n):bm.faces.new((G[j][i],G[j][i+1],G[j+1][i+1],G[j+1][i]))
obj(bm,'velvet',[t]).modifiers.new('s','SUBSURF').render_levels=1
# խորշ հետևում
wall=empty((0,2.6,0));shape([[(-4,-.5),(4,-.5),(4,6),(-4,6)],arch(1.36,-.4,1.12)],.25,st,wall,.03,loc=(0,.25,0));box(6,.1,7,(0,.9,3),st,wall,0)
shape([arch(1.6,-.4,1.12)+arch(1.38,-.4,1.12)[::-1]],.05,st,wall,.03,3,loc=(0,-.05,0))
for x,y,h in((-.35,-.56,.13),(-.47,-.36,.21),(.37,-.5,.1)):candle((x,y,.01),h,.026,None,1.6 if night else .3,True)
if night:
  world((.10,.06,.22),.5);light('AREA',(-1.1,-1.7,1.9),42,(1,.7,.42),.5,(0,0,.45));light('AREA',(1.6,-.6,1.5),16,(.5,.42,1),.8,(0,0,.5));light('AREA',(0,3.2,1.75),150,(1,.62,.32),.3,(0,3.4,1));light('AREA',(0,1.5,2.4),60,(.7,.5,1),.5,(0,0,.6))
else:
  world((.95,.86,.75),.55);light('AREA',(-1.6,-1.9,2.6),130,(1,.88,.7),.7,(0,0,.45));light('AREA',(0,2.2,3.8),260,(1,.9,.75),1.2,(0,3.4,1));light('AREA',(2,-.8,1.6),25,(1,.93,.85),1,(0,0,.5))
camera((0,-2.75,.86),(0,0,.50),44,2.72,2.0);s.view_settings.exposure=.3
render('c2_'+mood)

# Ինչ է անում այս ֆայլը. նկարում է «Մեկ մատյան» տեսքը (python c2.py 585 36 night|day)։
