# Տեսք 3. բացված ձեռագիր՝ խորանի էջով
import sys;sys.path.insert(0,'.');from kit import *
A=sys.argv;W0=int(A[1]);S=int(A[2]);mood=A[3];night=mood=='night'
s=reset(W0,int(W0*844/390),S)
wd=wood('wd',*([rgb('#1d0e07'),rgb('#4a2611')] if night else[rgb('#6b3d1e'),rgb('#a86e3c')]),1.6,.34,1);box(4,4,.1,(0,0,-.075),wd,None,0)
open_book(.3,.45,.03,D+'/tex/hin.png',D+'/tex/nor.png',(-.155,0,.0),(0,0,0),rgb('#4a1024'))
r,tt,p=nt('rib');p.inputs['Base Color'].default_value=(*rgb('#a3121f'),1);p.inputs['Roughness'].default_value=.45;p.inputs['Sheen Weight'].default_value=.5
Zf=lambda u:.03*(1.25*(1-math.exp(-u*9))-.42*u*u)+.002
P=[]
for i in range(70):
  y=.226-.0062*i;x=-.1475+.0022*math.sin(i*.11);u=max(0,(x+.155)/.3);z=Zf(u)+.003+.0015*math.sin(i*.4)**2
  if y<-.226:z=max(-.0235,z-(-.226-y)*2.2);x+=.004*math.sin((-.226-y)*60)
  P.append((x,y,z))
ribbon(P,.0075,r)
candle((.215,.262,-.024),.1,.022,None,.9 if night else .12);candle((.13,.335,-.024),.17,.024,None,.9 if night else .12);candle((-.03,.33,-.024),.09,.022,None,.6 if night else .1)
g=metal('gold',(.85,.55,.2),.3,.3)
for x,y in((.215,.262),(.13,.335),(-.03,.33)):lathe([(0,0),(.042,0),(.045,.004),(.04,.007),(.028,.004),(0,.004)],36,g,(x,y,-.0245))
if night:world((.1,.06,.2),.25);light('AREA',(-.35,.55,.75),4.2,(1,.66,.36),.2,(0,0,0));light('AREA',(.7,-.5,.9),2.2,(.5,.42,1),.6,(0,0,0))
else:world((.95,.86,.74),.4);light('AREA',(-.7,.7,1.1),16,(1,.88,.7),.25,(0,0,0));light('AREA',(.8,-.6,1.2),5,(1,.95,.9),.8,(0,0,0))
camera((-.004,-.40,.93),(-.004,.012,0),43,.98,5.6);s.view_settings.exposure=.25
render('c3_'+mood)

# Ինչ է անում այս ֆայլը. նկարում է «Բացված ձեռագիր» տեսքը (python c3.py 585 40 night|day)։
