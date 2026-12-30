# Բացված ձեռագիր. դատարկ էջերով գիրքը սեղանին, ամեն լույսն առանձին նկար (գծային EXR)
import sys;sys.path.insert(0,'.');from kit import *
A=sys.argv;view,lit,PX,S=A[1],A[2],float(A[3]),int(A[4]);PH='../ph/'
V=dict(p=dict(ww=.44,wh=.88,wx=.14,wy=.075,cx=.15,ny=-.34,H=.95),d=dict(ww=1.36,wh=.80,wx=0,wy=.01,cx=0,ny=-.42,H=1.15))[view]
C=dict(p=[(.093,.268,.076),(.158,.286,.098),(.214,.265,.057)],d=[(.372,.165,.078),(.425,.052,.060),(.366,-.045,.042)])[view]
s=reset(int(V['ww']*PX),int(V['wh']*PX),S);s.cycles.adaptive_threshold=.03;s.cycles.max_bounces=6
W,Hh,TH=.30,.45,.028
def photo(name,base,sc,rot=0,tint=None,ns=1.):
  m,t,p=nt(name);L=t.links.new;mp=N(t,'Mapping');mp.inputs['Scale'].default_value=(sc,sc,sc);mp.inputs['Rotation'].default_value=(0,0,rot);L(N(t,'NewGeometry').outputs['Position'],mp.inputs[0])
  def im(k,col):
    i=N(t,'TexImage',interpolation='Cubic');i.image=bpy.data.images.load(os.path.abspath(PH+base+k+'.jpg'));i.image.colorspace_settings.name=col;L(mp.outputs[0],i.inputs[0]);return i.outputs[0]
  c=im('_diff','sRGB');L(mix(t,1.,c,tint,'MULTIPLY') if tint else c,p.inputs['Base Color']);L(im('_rough','Non-Color'),p.inputs['Roughness']);n=N(t,'NormalMap');n.inputs[0].default_value=ns;L(im('_nor_gl','Non-Color'),n.inputs[1]);L(n.outputs[0],p.inputs['Normal']);return m
box(4,4,.04,(0,0,-.044),photo('tbl',A[5] if len(A)>5 else 'wood_table',1.35,math.pi/2,(1.0,.92,.84),1.),None,0)
# կազմ
cov=leather(rgb('#4a1420'),None,scale=2.2);zf=lambda u:TH*(1.25*(1-math.exp(-u*9))-.42*u*u)+.002
wav=lambda sx,u,v:.012*W*u**3*math.sin(v*5+sx)
box(2.09*W,1.062*Hh,.012,(0,0,-.0175),cov,None,.004)
g=metal('gold',(.83,.55,.2),.3,.3)
for sx in(-1,1):
  for sy in(-1,1):
    c=[(0,0),(.045,0),(.045,.004),(.02,.009),(.009,.02),(.004,.045),(0,.045)];shape([[(-sx*x,-sy*y) for x,y in c][::sx*sy]],.0012,g,None,.0008,2,loc=(sx*(2.09*W/2+.0005),sy*(1.062*Hh/2+.0005),-.0105),rot=(0,0,0))
# էջեր
pm,t,p=nt('parch');L=t.links.new;pos=N(t,'NewGeometry').outputs['Position'];n1=N(t,'TexNoise',i_Scale=7.,i_Detail=6.,i_Roughness=.6);n2=N(t,'TexNoise',i_Scale=130.,i_Detail=6.,i_Roughness=.7);n3=N(t,'TexNoise',i_Scale=24.,i_Detail=8.)
for n in(n1,n2,n3):L(pos,n.inputs['Vector'])
base=ramp(t,n1.outputs[0],[(.3,rgb('#e3d0a4')),(.52,rgb('#eedfba')),(.75,rgb('#f3e8cb'))]);base=mix(t,.35,base,ramp(t,n2.outputs[0],[(.32,(.74,.68,.56)),(.58,(1,1,1))]),'MULTIPLY');base=mix(t,.35,base,ramp(t,n3.outputs[0],[(.3,(.8,.72,.56)),(.5,(1,1,1))]),'MULTIPLY')
at=N(t,'Attribute',attribute_name='edge');base=mix(t,at.outputs['Fac'],base,rgb('#a97c42'),'MIX')
L(base,p.inputs['Base Color']);p.inputs['Roughness'].default_value=.72;p.inputs['Specular IOR Level'].default_value=.3;h=bump(t,n2.outputs[0],.25,.0007);h=bump(t,n1.outputs[0],.5,.006,h);h=bump(t,n3.outputs[0],.3,.0018,h);L(h,p.inputs['Normal'])
for sx in(-1,1):
  bm=bmesh.new();nu,nv=110,90;fl=bm.verts.layers.float.new('edge');G=[]
  for j in range(nv+1):
    v=j/nv;R=[]
    for i in range(nu+1):
      u=i/nu;q=bm.verts.new((sx*W*u,(v-.5)*Hh,zf(u)+wav(sx,u,v)));e=min(1-u,v*1.5,(1-v)*1.5);q[fl]=.62*math.exp(-e*55)+.16*math.exp(-e*12)+.35*math.exp(-u*60);R.append(q)
    G.append(R)
  for j in range(nv):
    for i in range(nu):bm.faces.new([G[a][b] for a,b in((j,i),(j,i+1),(j+1,i+1),(j+1,i))][::sx])
  obj(bm,'page',[pm])
  # թերթերի շերտերը՝ մի քանի իրական թերթ, հետո հաստություն
  lf,t2,p2=nt('leaf%d'%sx);c2=N(t2,'NewGeometry').outputs['Position'];mp=N(t2,'Mapping');mp.inputs['Scale'].default_value=(5,5,1500);t2.links.new(c2,mp.inputs[0]);n=N(t2,'TexNoise',i_Scale=1.,i_Detail=2.);t2.links.new(mp.outputs[0],n.inputs['Vector']);t2.links.new(ramp(t2,n.outputs[0],[(.35,rgb('#8f6d3d')),(.62,rgb('#e8d4a6'))]),p2.inputs['Base Color']);p2.inputs['Roughness'].default_value=.9
  for k in range(7):
    o=.0004+k*.0011;dz=-.0018*(k+1);bm=bmesh.new();G=[]
    wx=W+o+.0004*math.sin(k*7);wy=Hh/2+o*.7
    for j in range(25):G.append([bm.verts.new((sx*wx*i/40,(j/12-1)*wy,max(-.0112,zf(i/40)+dz+wav(sx,i/40,j/24)))) for i in range(41)])
    for a,b in zip(G,G[1:]):
      for i in range(40):bm.faces.new((a[i],a[i+1],b[i+1],b[i]))
    ob=obj(bm,'lf',[lf]);ob.modifiers.new('s','SOLIDIFY').thickness=.0013
  bm=bmesh.new();top=[(sx*(W+.006)*i/40,max(-.011,zf(i/40)-.016)) for i in range(41)]
  for yy in(-1,1):
    a=[bm.verts.new((x,yy*(Hh/2+.004),z)) for x,z in top];b=[bm.verts.new((x,yy*(Hh/2+.004),-.0114)) for x,z in top]
    for i in range(40):bm.faces.new((a[i],a[i+1],b[i+1],b[i]))
  a=[bm.verts.new((top[-1][0],y*(Hh/2+.004),top[-1][1])) for y in(-1,1)];b=[bm.verts.new((top[-1][0],y*(Hh/2+.004),-.0114)) for y in(-1,1)];bm.faces.new((a[0],a[1],b[1],b[0]));obj(bm,'bl',[lf],None,False)
# էջանիշ՝ կռնակի մոտից դուրս է գալիս ներքևից
r,tt,p=nt('rib');p.inputs['Base Color'].default_value=(*rgb('#9a1420'),1);p.inputs['Roughness'].default_value=.42;p.inputs['Sheen Weight'].default_value=.5
P=[]
for i in range(46):
  q=i/45;y=-.215-.085*q;P.append((.012+.028*q**1.6+.004*math.sin(q*6),y,(zf(.05)*.5 if y>-.226 else max(-.022,.010-(-.226-y)*1.1))+.0012*math.sin(q*14)))
ribbon(P,.0095,r)
# մեղրամոմե մոմեր
wax,t,p=nt('wax');L=t.links.new;nn=N(t,'TexNoise',i_Scale=60.,i_Detail=5.);L(N(t,'NewGeometry').outputs['Position'],nn.inputs['Vector']);L(ramp(t,nn.outputs[0],[(.3,rgb('#d9a765')),(.7,rgb('#f0cd98'))]),p.inputs['Base Color']);p.inputs['Subsurface Weight'].default_value=.6;p.inputs['Subsurface Radius'].default_value=(.02,.009,.003);p.inputs['Subsurface Scale'].default_value=.9;p.inputs['Roughness'].default_value=.38;L(bump(t,nn.outputs[0],.35,.0015),p.inputs['Normal'])
wk,_,q=nt('wick');q.inputs['Base Color'].default_value=(.012,.009,.007,1);q.inputs['Roughness'].default_value=.9;random.seed(4)
br=metal('brass',(.74,.5,.2),.24,.35,.3);TB=-.024
for i,(x,y,h) in enumerate(C):
  e=empty((x,y,TB));r=.0085
  lathe([(0,.0),(.0225,0),(.0245,.0015),(.0245,.003),(.0228,.0042),(.02,.0032),(.0125,.0028),(.0115,.004),(.0105,.0065),(.0118,.008),(.0118,.0095),(.0105,.011),(.0108,.0165),(.0122,.0178),(.0122,.0188),(.0098,.0192),(.0092,.014)],56,br,(0,0,0),e)
  bm=bmesh.new();sg,nz=36,40;G=[];z0=.012
  for j in range(nz+1):
    v=j/nz;z=z0+h*v;R=[]
    for k in range(sg):
      a=2*math.pi*k/sg;rr=r*(1.0-.10*v)*(1+.025*math.sin(3*a+v*4+i)+.012*math.sin(7*a-v*9));dr=sum(.17*math.exp(-((math.sin((a-a0)/2))/.13)**2)*(1 if v>1-l else math.exp(-((1-l-v)/.025)**2)*1.5) for a0,l in((1.0+i,.32),(3.6+i*2,.55),(5.1-i,.2)))
      rr*=1+dr;zz=z+(.0022*math.sin(a+i*2)+.0012*math.sin(2*a) if j==nz else 0);R.append(bm.verts.new((rr*math.cos(a),rr*math.sin(a),zz)))
    G.append(R)
  for rad,dz in((.78,-.0012),(.5,-.0036),(.16,-.0042)):G.append([bm.verts.new((r*.9*rad*math.cos(2*math.pi*k/sg),r*.9*rad*math.sin(2*math.pi*k/sg),z0+h+dz)) for k in range(sg)])
  for a,b in zip(G,G[1:]):
    for k in range(sg):bm.faces.new((a[k],a[(k+1)%sg],b[(k+1)%sg],b[k]))
  bm.faces.new(G[-1]);obj(bm,'wax',[wax],e)
  c=bpy.data.curves.new('w','CURVE');c.dimensions='3D';c.bevel_depth=.00075;sp=c.splines.new('POLY');sp.points.add(5)
  for k,qq in enumerate(sp.points):u=k/5;qq.co=(.0011*u*u*(1 if i%2 else -1),.0008*u*u,z0+h-.005+.0135*u,1)
  c.materials.append(wk);link(bpy.data.objects.new('w',c),e)
  if lit=='c%d'%(i+1):
    light('POINT',(x,y,TB+z0+h+.021),.8,(1,.60,.28),.0055)
world((0,0,0),0)
def window(sz,loc,d,col,p,ang):
  # վանդակապատ կամարով պատուհանի ստվերը
  l=light('SUN',loc,p,col,ang,(0,0,0));dirv=(Vector((0,0,0))-Vector(loc)).normalized();m,_,q=nt('gob');q.inputs['Base Color'].default_value=(0,0,0,1)
  L=[[(-3,-3),(3,-3),(3,3),(-3,3)]];w,hh=sz;b=.028
  for i in(-1,1):
    for j in range(4):
      x0,x1=(b/2,w/2) if i>0 else(-w/2,-b/2);y0=-hh/2+j*hh/4+b/2;y1=y0+hh/4-b
      if j<3:L.append([(x0,y0),(x1,y0),(x1,y1),(x0,y1)])
      else:
        a=[(x0+(x1-x0)*k/10,y0+(y1-y0)*1.3*math.sqrt(max(0,1-((x0+(x1-x0)*k/10)/(w/2))**2))+.0) for k in range(11)];L.append([(x1,y0),(x0,y0)][::1]+a if i>0 else[(x1,y0),(x0,y0)]+a)
  o=shape(L,.004,m,None,0,0,loc=Vector((V['wx'],V['wy'],0))-dirv*d,rot=(0,0,0));o.rotation_euler=dirv.to_track_quat('-Z','Y').to_euler();o.rotation_euler.rotate_axis('Z',.18);o.visible_camera=False
if lit=='day':
  world((.80,.86,1.),.62);window((.62,1.0) if view=='p' else(1.0,1.1),(-1.3,.75,1.75),1.6,(1,.87,.66),4.4,.03);light('AREA',(.9,-.4,1.4),7,(1,.95,.88),1.2,(0,0,0))
if lit=='moon':
  world((.20,.24,.52),.30);window((.62,1.0) if view=='p' else(1.0,1.1),(-1.3,.75,1.75),1.6,(.46,.56,1),.42,.03)
c=bpy.data.cameras.new('c');c.sensor_fit='HORIZONTAL';c.sensor_width=36;c.angle=2*math.atan(V['ww']/2/V['H']);c.shift_x=(V['wx']-V['cx'])/V['ww'];c.shift_y=(V['wy']-V['ny'])/V['ww'];o=link(bpy.data.objects.new('c',c));o.location=(V['cx'],V['ny'],V['H']);s.camera=o
s.view_settings.view_transform='Raw';s.view_settings.look='None';s.render.image_settings.file_format='OPEN_EXR';s.render.image_settings.color_depth='16'
s.render.filepath=D+'/out/%s_%s.exr'%(view,lit)
import time;t0=time.time();bpy.ops.render.render(write_still=True);print(view,lit,round(time.time()-t0))
json.dump(dict(V=V,C=[(x,y,TB+.012+h+.006) for x,y,h in C]),open(D+'/out/%s.json'%view,'w'))

# Ինչ է անում այս ֆայլը. Blender-ով նկարում է սեղանը, գիրքը, մոմերը (python d1.py p|d day|moon|c1|c2|c3 1700 36)։ Պետք է kit.py, base.py (../blender/) և Poly Haven wood_table-ը ../ph/ պանակում։
