# Բացված ձեռագիր. դատարկ էջերով գիրքը սեղանին, ամեն լույսն առանձին նկար (գծային EXR)
import sys;sys.path.insert(0,'.');from kit import *
A=sys.argv;view,st,lit,PX,S=A[1],A[2],A[3],float(A[4]),int(A[5]);PH='../ph/';TX=os.path.abspath('tx')+'/'
V=dict(p=dict(ww=.46,wh=.86,wx=.14,wy=.13,cx=.15,ny=-.44,H=.95),d=dict(ww=1.44,wh=.80,wx=.04,wy=.02,cx=.05,ny=-.46,H=1.2))[view]
CR=dict(p=(-.09,-.245,.37,.268),d=(-.05,-.245,.37,.262))[view]   # փակ գրքի մոտիկ կտորը
C=dict(p=[(.092,.250,.084),(.153,.268,.116),(.211,.247,.062)],d=[(.378,.120,.108),(.436,.040,.082),(.380,-.050,.060)])[view]
s=reset(int(V['ww']*PX),int(V['wh']*PX),S);s.cycles.adaptive_threshold=.03;s.cycles.max_bounces=6
W,Hh,TH=.30,.372,.028
def photo(name,base,sc,rot=0,tint=None,ns=1.):
  m,t,p=nt(name);L=t.links.new;mp=N(t,'Mapping');mp.inputs['Scale'].default_value=(sc,sc,sc);mp.inputs['Rotation'].default_value=(0,0,rot);L(N(t,'NewGeometry').outputs['Position'],mp.inputs[0])
  def im(k,col):
    i=N(t,'TexImage',interpolation='Cubic');i.image=bpy.data.images.load(os.path.abspath(PH+base+k+'.jpg'));i.image.colorspace_settings.name=col;L(mp.outputs[0],i.inputs[0]);return i.outputs[0]
  c=im('_diff','sRGB');hs=N(t,'HueSaturation',i_Saturation=.66,i_Value=.80);L(mix(t,1.,c,tint,'MULTIPLY') if tint else c,hs.inputs['Color']);L(hs.outputs[0],p.inputs['Base Color']);L(im('_rough','Non-Color'),p.inputs['Roughness']);n=N(t,'NormalMap');n.inputs[0].default_value=ns;L(im('_nor_gl','Non-Color'),n.inputs[1]);L(n.outputs[0],p.inputs['Normal']);return m
box(4,4,.04,(0,0,-.044),photo('tbl','wood_table',1.35,math.pi/2,(1.0,.92,.84),1.),None,0)
# կազմ
cov=leather(rgb('#531312'),None,scale=2.2)
zf=lambda u:TH*(1.25*(1-math.exp(-u*9))-.42*u*u)+.002
wav=lambda sx,u,v:.012*W*u**3*math.sin(v*5+sx)
def opened():
  box(2.09*W,1.062*Hh,.012,(0,0,-.0175),cov,None,.004)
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
    q=i/45;y=-.176-.085*q;P.append((.012+.028*q**1.6+.004*math.sin(q*6),y,(zf(.05)*.5 if y>-.187 else max(-.022,.010-(-.187-y)*1.1))+.0012*math.sin(q*14)))
  ribbon(P,.0095,r)
def closed():
  BW,BH=.309,.385;box(BW+.006,BH,.011,(BW/2-.003,0,-.0175),cov,None,.004)
  lf,t2,p2=nt('leafs');mp=N(t2,'Mapping');mp.inputs['Scale'].default_value=(5,5,1300);t2.links.new(N(t2,'NewGeometry').outputs['Position'],mp.inputs[0]);n=N(t2,'TexNoise',i_Scale=1.,i_Detail=2.);t2.links.new(mp.outputs[0],n.inputs['Vector']);t2.links.new(ramp(t2,n.outputs[0],[(.35,rgb('#8f6d3d')),(.62,rgb('#e8d4a6'))]),p2.inputs['Base Color']);t2.links.new(bump(t2,n.outputs[0],.8,.002),p2.inputs['Normal']);p2.inputs['Roughness'].default_value=.9
  box(.296,.370,.040,(.151,0,.008),lf,None,.002)
  box(BW,BH,.007,(BW/2,0,.0315),cov,None,.003)
  sp=box(.016,BH-.002,.050,(-.004,0,.0095),cov,None,.0075)
  # փղոսկրե փեղկը՝ իսկական ռելիեֆով
  m,t,p=nt('ivory');L=t.links.new;uv=N(t,'UVMap').outputs[0]
  def im(k,c):
    i=N(t,'TexImage',interpolation='Cubic',extension='EXTEND');i.image=bpy.data.images.load(TX+'iv_'+k+'.png');i.image.colorspace_settings.name=c;L(uv,i.inputs[0]);return i.outputs[0]
  hh=im('h','Non-Color');L(im('c','sRGB'),p.inputs['Base Color']);L(bump(t,hh,.42,.0032),p.inputs['Normal']);p.inputs['Roughness'].default_value=.36;p.inputs['Specular IOR Level'].default_value=.5;p.inputs['Subsurface Weight'].default_value=.18;p.inputs['Subsurface Radius'].default_value=(.004,.0025,.0012);p.inputs['Subsurface Scale'].default_value=1.
  import numpy as np;H=np.asarray(Image.open(TX+'iv_h.png')).astype(float)/65535;M=np.asarray(Image.open(TX+'iv_m.png')).astype(float)/255;ih,iw=H.shape;IW=.3015;IH=IW*ih/iw;nx,ny=520,int(520*ih/iw);x0,z0=(BW-IW)/2+.0015,.0350
  bm=bmesh.new();ul=bm.loops.layers.uv.new();G=[];U={}
  for j in range(ny+1):
    R=[];y=min(ih-1,int(j/ny*(ih-1)))
    for i in range(nx+1):
      x=min(iw-1,int(i/nx*(iw-1)));mm=M[y,x];e=min(i,nx-i,j,ny-j)==0;h=(.0022+.0036*H[y,x])*(1 if mm>.5 else 0)-(.003 if mm<=.5 or e else 0);q=bm.verts.new((x0+IW*i/nx,IH*(.5-j/ny),z0+h));U[q]=(i/nx,1-j/ny);R.append(q)
    G.append(R)
  for j in range(ny):
    for i in range(nx):
      f=bm.faces.new((G[j+1][i],G[j+1][i+1],G[j][i+1],G[j][i]))
      for l in f.loops:l[ul].uv=U[l.vert]
  obj(bm,'ivory',[m])
(opened if st=='open' else closed)()
# մեղրամոմե մոմեր
wax,t,p=nt('wax');L=t.links.new;gp=N(t,'NewGeometry').outputs['Position'];nn=N(t,'TexNoise',i_Scale=45.,i_Detail=6.);n2=N(t,'TexNoise',i_Scale=420.,i_Detail=3.);L(gp,nn.inputs['Vector']);L(gp,n2.inputs['Vector'])
c=ramp(t,nn.outputs[0],[(.3,rgb('#b57a3a')),(.55,rgb('#cf9a58')),(.75,rgb('#dcb27a'))]);L(c,p.inputs['Base Color']);p.inputs['Subsurface Weight'].default_value=.85;p.inputs['Subsurface Radius'].default_value=(.0105,.0046,.0014);p.inputs['Subsurface Scale'].default_value=1.;L(ramp(t,nn.outputs[0],[(.3,(.52,)*3),(.7,(.34,)*3)]),p.inputs['Roughness']);h=bump(t,n2.outputs[0],.25,.0004);L(bump(t,nn.outputs[0],.5,.0022,h),p.inputs['Normal'])
wk,_,q=nt('wick');q.inputs['Base Color'].default_value=(.010,.007,.005,1);q.inputs['Roughness'].default_value=.95;random.seed(4)
br=metal('brass',(.52,.34,.14),.34,.6,.3);TB=-.024
def blob(prof,sg,mt,par,wob):
  bm=bmesh.new();G=[[bm.verts.new((r*(1+wob(a,i))*math.cos(a),r*(1+wob(a,i))*math.sin(a),z)) for a in[2*math.pi*k/sg for k in range(sg)]] for i,(r,z) in enumerate(prof)]
  for a,b in zip(G,G[1:]):
    for k in range(sg):bm.faces.new((a[k],a[(k+1)%sg],b[(k+1)%sg],b[k]))
  bm.faces.new(G[-1]);return obj(bm,'blob',[mt],par)
for i,(x,y,h) in enumerate(C):
  e=empty((x,y,TB));r=(.0095,.0102,.0090)[i];z0=.004;rn=random.Random(i*7+3)
  lathe([(0,0),(.020,0),(.0255,.0012),(.0292,.0046),(.0300,.0066),(.0290,.0070),(.0272,.0052),(.0235,.0030),(.0,.0026)],72,br,(0,0,0),e)
  blob([(.0222,.0028),(.0215,.0040),(.0185,.0050),(.0150,.0062),(.0128,.0095),(.0100,.012)],64,wax,e,lambda a,k,i=i:.10*math.sin(3*a+i*2)+.06*math.sin(5*a+i))
  # հոսած մոմի շիթերը՝ [անկյուն, երկարություն, լայնք, հաստություն]
  dr=[(rn.uniform(0,6.28),rn.uniform(.25,.95),rn.uniform(.11,.17),rn.uniform(.07,.15)) for _ in range(6)]
  dr+=[(-1.75+i*.5,.55+.12*i,.15,.24),(-.9-i*.4,.8,.12,.20)]
  bm=bmesh.new();sg,nz=128,90;G=[];lean=(.0016*(i-1),.0008)
  rim=lambda a:.0030*math.sin(a+i*2.1)+.0014*math.sin(2*a+i)+.0007*math.sin(5*a+i*3)
  for j in range(nz+1):
    v=j/nz;R=[]
    for k in range(sg):
      a=2*math.pi*k/sg;z=z0+(h+rim(a)*v**6)*v;rr=1+.012*math.sin(3*a+v*5+i)+.05*(1-v)**3
      for a0,l,w,th in dr:
        d0=math.sin((a-a0-.10*math.sin(v*9+a0))/2)*2;tip=1-l;q=math.exp(-(d0/w)**2)
        if v>=tip:rr+=th*q*(.75+.25*math.sin(v*14+a0))*(1-.92*max(0,min(1,(v-.80)/.17)))
        else:rr+=th*1.45*math.exp(-((d0/(w*1.15))**2))*math.sqrt(max(0,1-((tip-v)/.045)**2))
      if v>.94:rr*=1-.09*((v-.94)/.06)**2
      R.append(bm.verts.new((r*rr*math.cos(a)+lean[0]*v,r*rr*math.sin(a)+lean[1]*v,z)))
    G.append(R)
  for rad,dz,u in((.86,.0000,1.),(.76,-.0014,.8),(.64,-.0034,.4),(.40,-.0043,.1),(.14,-.0040,0)):
    G.append([bm.verts.new((r*rad*math.cos(a)+lean[0],r*rad*math.sin(a)+lean[1],z0+h+rim(a)*u+dz)) for a in[2*math.pi*k/sg for k in range(sg)]])
  for a,b in zip(G,G[1:]):
    for k in range(sg):bm.faces.new((a[k],a[(k+1)%sg],b[(k+1)%sg],b[k]))
  bm.faces.new(G[-1]);obj(bm,'wax',[wax],e)
  c=bpy.data.curves.new('w','CURVE');c.dimensions='3D';c.bevel_depth=.00085;c.bevel_resolution=3;sp=c.splines.new('BEZIER');sp.bezier_points.add(2);sg0=1 if i%2 else -1
  for b_,(a,z) in zip(sp.bezier_points,((0,-.006),(.0002,.002),(.0017,.0072))):b_.co=(lean[0]+a*sg0,lean[1]-a*.4,z0+h+z);b_.handle_left_type=b_.handle_right_type='AUTO'
  c.materials.append(wk);link(bpy.data.objects.new('w',c),e)
  if lit in('c%d'%(i+1),'all'):
    light('POINT',(x+lean[0],y+lean[1],TB+z0+h+.021),.36,(1,.60,.30),.0045);light('POINT',(x+lean[0],y+lean[1],TB+z0+h+.036),.44,(1,.64,.34),.0045)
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
if st=='crop' or len(A)>6:
  x0,y0,x1,y1=[float(q) for q in A[6].split(',')] if len(A)>6 else CR;s.render.use_border=s.render.use_crop_to_border=True;s.render.border_min_x=(x0-V['wx'])/V['ww']+.5;s.render.border_max_x=(x1-V['wx'])/V['ww']+.5;s.render.border_min_y=(y0-V['wy'])/V['wh']+.5;s.render.border_max_y=(y1-V['wy'])/V['wh']+.5
s.render.filepath=D+'/out/e_%s_%s_%s.exr'%(view,st,lit)
import time;t0=time.time();bpy.ops.render.render(write_still=True);print(view,st,lit,round(time.time()-t0))
json.dump(dict(V=V,CR=CR,C=[(x,y,TB+.004+h+.0072) for x,y,h in C]),open(D+'/out/e_%s.json'%view,'w'))

# Ինչ է անում այս ֆայլը. Blender-ով նկարում է սեղանը, բաց կամ փակ գիրքը և մոմերը (python e1.py p|d open|closed|crop day|moon|c1|c2|c3 px samples)։
