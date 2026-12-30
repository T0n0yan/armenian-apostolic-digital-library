# Գրքեր, խաչ, բաց գիրք, մոմ, լույս, նկարում
from base import *
CR=lambda cx,cy,s:[(cx+s*x,cy+s*y) for x,y in cross()]
def cross(low=1.45,t=.085,f=.23):
  # հայկական խաչ՝ լայնացող թևերով և զույգ կոկոններով
  def arm(L):
    p=[(t,t)];n=8
    for i in range(1,n+1):
      u=i/n;p.append((t+(f*.62-t)*u**2.2,t+(L-.13-t)*u))
    for cx,cy,r,a0,a1 in((f*.8,L-.1,.075,-120,150),(0,L-.055,.06,0,180),):
      if cx:p+=[(cx+r*math.cos(math.radians(a0+(a1-a0)*i/12)),cy+r*math.sin(math.radians(a0+(a1-a0)*i/12))) for i in range(13)]
      else:p+=[(r*math.cos(math.radians(a0+(a1-a0)*i/6)),cy+r*math.sin(math.radians(a0+(a1-a0)*i/6))) for i in range(4)]
    q=[(-x,y) for x,y in reversed(p[:-1])];return p+q
  out=[]
  for k,L in((0,1.),(1,.82),(2,low),(3,.82)):
    a=k*math.pi/2;c,s=math.cos(a),math.sin(a);out+=[(x*c-y*s,x*s+y*c) for x,y in arm(L)][:-1]
  return out
ZS=lambda n:[.17,.83] if n==2 else[(i+1)/(n+1) for i in range(n)]
def spine_tex(title,w,h,style=0,horiz=False,bands=5):
  H=1400;W=max(120,int(H*w/h));im=Image.new('L',(W,H),0);d=ImageDraw.Draw(im);f=lambda s:ImageFont.truetype(SEMI,s);zs=ZS(bands)
  for z in zs:
    y=H*(1-z)
    for o in(-26,26):d.rectangle((0,y+o-2,W,y+o+2),fill=235)
  for y in(26,38,H-26,H-38):d.rectangle((0,y-2,W,y+2),fill=235)
  if horiz:
    s=int(W*.2)
    y=H*(1-(zs[-1]+zs[-2])/2) if bands>1 else H/2
    while d.textlength(title,f(s))>W*.8:s-=1
    d.text((W/2,y),title,255,f(s),anchor='mm')
  else:
    lo,hi=(zs[0],zs[-1]) if bands==2 else(0.03,.97)
    L=int(H*(hi-lo)*.84);t=Image.new('L',(L,W),0);e=ImageDraw.Draw(t);s=int(W*.5)
    while e.textlength(title,f(s))>L*.96:s-=1
    e.text((L/2,W/2),title,255,f(s),anchor='mm');t=t.rotate(90,expand=True);im.paste(t,(0,int(H*(1-(lo+hi)/2)-L/2)),t)
  if bands==2:
    for z in(zs[0]/2,(1+zs[1])/2):
      k=W*.17;d.polygon([(W/2+k*x,H*(1-z)-k*y) for x,y in cross(1.2,.12,.3)],fill=240)
  p=D+'/tex/s_%s_%d_%d.png'%(abs(hash((title,round(w,4),round(h,4),horiz,bands)))%10**9,W,bands);im.save(p);return p
def cover_tex(title,w,h):
  H=1800;W=int(H*w/h);im=Image.new('L',(W,H),0);d=ImageDraw.Draw(im)
  for o,k in((60,7),(82,3),(200,3)):d.rectangle((o,o,W-o,H-o),outline=245,width=k)
  for i in range(200):  # ոլորք շրջանակի մեջ
    pass
  s=W*.23;d.polygon([(W/2+s*x,H*.42-s*y) for x,y in cross()],fill=250)
  f=ImageFont.truetype(SEMI,int(W*.085));d.text((W/2,H*.76),title,255,f,anchor='mm')
  p=D+'/tex/c_%d.png'%(abs(hash((title,w,h)))%10**9);im.save(p);return p
def book(title,w,h,d,col,loc=(0,0,0),rz=0,par=None,bands=5,horiz=False,cover=False,scale=1.,ribbon=None,lean=0):
  # կանգնած գիրք. կռնակը դեպի −y, հիմքը z=0
  e=empty(loc,rz,par);e.rotation_euler=(0,lean,rz);t=.045*w+.0025;zs=[q*h for q in ZS(bands)];bul=.24*w;nz=int(110+bands*20);nu=26;arc=w*1.14
  bm=bmesh.new();l=bm.loops.layers.uv.new();g=[]
  Z=[h*j/nz for j in range(nz+1)]
  for z in Z:
    k=sum(math.exp(-((z-q)/(.014*h))**4) for q in zs);k+=.5*math.exp(-(z/(.012*h))**2)+.5*math.exp(-((h-z)/(.012*h))**2);row=[]
    for i in range(nu+1):
      a=math.pi*i/nu;x=-math.cos(a)*(w/2+.018*w*k*math.sin(a));y=-max(0,math.sin(a))**.8*(bul+.05*w*k);row.append(bm.verts.new((x,y,z)))
    g.append(row)
  for j in range(nz):
    for i in range(nu):
      q=bm.faces.new((g[j][i],g[j][i+1],g[j+1][i+1],g[j+1][i]))
      for lp,(a,b) in zip(q.loops,((i,j),(i+1,j),(i+1,j+1),(i,j+1))):lp[l].uv=(a/nu,b/nz)
  sm=leather(col,spine_tex(title,arc,h,horiz=horiz,bands=bands),scale=scale);o=obj(bm,'spine',[sm],e);so=o.modifiers.new('s','SOLIDIFY');so.thickness=t*.8;so.offset=-1
  cm=leather(col,cover_tex(title,d,h) if cover else None,scale=scale)
  for sx in(-1,1):
    uv=(lambda c:((c.y/d+.5) if sx>0 else(.5-c.y/d),c.z/h+.5)) if cover else None
    box(t,d,h,(sx*(w/2-t/2),d/2,h/2),cm,e,t*.35,uv)
  box(w-2*t,d-.02*h,h-.035*h,(0,d/2-.012*h,h/2),pages(),e,0)
  if ribbon:
    bm=bmesh.new();R=[]
    for i in range(14):
      u=i/13;R.append([bm.verts.new((x+.006*math.sin(u*5),-bul-.004-.02*math.sin(u*3),-u*ribbon)) for x in(-.13*w,.13*w)])
    for a,b in zip(R,R[1:]):bm.faces.new((a[0],a[1],b[1],b[0]))
    r,tt,p=nt('rib');p.inputs['Base Color'].default_value=(*rgb('#a3121f'),1);p.inputs['Roughness'].default_value=.5;p.inputs['Sheen Weight'].default_value=.4;obj(bm,'rib',[r],e)
  return e
def light(kind,loc,p,col,size=.3,to=None,**kw):
  l=bpy.data.lights.new('l',kind);l.energy=p;l.color=col
  if kind=='AREA':l.size=size
  elif kind=='SUN':l.angle=size
  else:l.shadow_soft_size=size
  for k,v in kw.items():setattr(l,k,v)
  o=link(bpy.data.objects.new('l',l));o.location=loc
  if to is not None:o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
  return o
def camera(loc,to,fov,dof=None,f=2.8,sy=0):
  c=bpy.data.cameras.new('c');c.sensor_fit='VERTICAL';c.angle=math.radians(fov);c.shift_y=sy;c.clip_start=.01;o=link(bpy.data.objects.new('c',c));o.location=loc;o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
  if dof:c.dof.use_dof=True;c.dof.focus_distance=dof;c.dof.aperture_fstop=f
  bpy.context.scene.camera=o;return o
def render(name):
  import time;t=time.time();bpy.context.scene.render.filepath=D+'/out/'+name+'.png';bpy.ops.render.render(write_still=True);print(name,round(time.time()-t))

def open_book(w,h,th,texL,texR,loc,rot,col,par=None):
  # բացված գիրք՝ հարթության մեջ. x՝ լայնք, y՝ բարձրք, z՝ վեր
  e=empty(loc,0,par);e.rotation_euler=rot;Zf=lambda u:th*(1.25*(1-math.exp(-u*9))-.42*u*u)+.002
  for sx,tx in((-1,texL),(1,texR)):
    m,t,p=nt('pg');im=N(t,'TexImage',interpolation='Cubic');im.image=bpy.data.images.load(tx,check_existing=True);t.links.new(im.outputs[0],p.inputs['Base Color']);p.inputs['Roughness'].default_value=.8;p.inputs['Subsurface Weight'].default_value=.0
    if os.path.exists(tx[:-4]+'_g.png'):
      gi=N(t,'TexImage');gi.image=bpy.data.images.load(tx[:-4]+'_g.png',check_existing=True);gi.image.colorspace_settings.name='Non-Color';t.links.new(gi.outputs[0],p.inputs['Metallic']);t.links.new(ramp(t,gi.outputs[0],[(0,(.8,)*3),(1,(.3,)*3)]),p.inputs['Roughness'])
    n=N(t,'TexNoise',i_Scale=9.,i_Detail=7.);t.links.new(N(t,'TexCoord').outputs['Object'],n.inputs['Vector']);t.links.new(bump(t,n.outputs[0],.35,.004*w/.3),p.inputs['Normal'])
    bm=bmesh.new();l=bm.loops.layers.uv.new();nu,nv=60,16;G=[]
    for j in range(nv+1):
      v=j/nv;G.append([bm.verts.new((sx*w*i/nu,(v-.5)*h,Zf(i/nu)+.012*w*(i/nu)**3*math.sin(v*5+sx))) for i in range(nu+1)])
    for j in range(nv):
      for i in range(nu):
        q=bm.faces.new([G[a][b] for a,b in((j,i),(j,i+1),(j+1,i+1),(j+1,i))][::sx])
        for lp in q.loops:
          x,y,z=lp.vert.co;u=abs(x)/w;lp[l].uv=((u if sx>0 else 1-u),y/h+.5)
    obj(bm,'page',[m],e)
    bm=bmesh.new()  # թերթերի հաստությունը
    top=[(sx*w*i/nu*.994,Zf(i/nu)-.002) for i in range(nu+1)]
    for yy in(-1,1):
      a=[bm.verts.new((x,yy*h*.497,z)) for x,z in top];b=[bm.verts.new((x,yy*h*.497,0)) for x,z in top]
      for i in range(nu):bm.faces.new((a[i],a[i+1],b[i+1],b[i]))
    a=[bm.verts.new((top[-1][0],y*h*.497,top[-1][1])) for y in(-1,1)];b=[bm.verts.new((top[-1][0],y*h*.497,0)) for y in(-1,1)];bm.faces.new((a[0],a[1],b[1],b[0]))
    pm=bpy.data.materials.get('leaf')
    if not pm:
      pm,t2,p2=nt('leaf');c2=N(t2,'TexCoord').outputs['Object'];mp=N(t2,'Mapping');mp.inputs['Scale'].default_value=(3,3,900*.03/th);t2.links.new(c2,mp.inputs[0]);n2=N(t2,'TexNoise',i_Scale=1.,i_Detail=2.);t2.links.new(mp.outputs[0],n2.inputs['Vector']);t2.links.new(ramp(t2,n2.outputs[0],[(.35,rgb('#a58757')),(.6,rgb('#ecdcb6'))]),p2.inputs['Base Color']);p2.inputs['Roughness'].default_value=.9
    obj(bm,'leaf',[pm],e,False)
  box(2.06*w,1.05*h,.05*w,(0,0,-.026*w),leather(col,scale=.3/w),e,.008*w)
  return e
def ribbon(pts,wd,mat,par=None):
  bm=bmesh.new();R=[[bm.verts.new((x+s*wd/2,y,z)) for s in(-1,1)] for x,y,z in pts]
  for a,b in zip(R,R[1:]):bm.faces.new((a[0],a[1],b[1],b[0]))
  return obj(bm,'rib',[mat],par)
def candle(loc,h=.2,r=.022,par=None,power=3,lit=True):
  e=empty(loc,0,par);m,t,p=nt('wax');p.inputs['Base Color'].default_value=(*rgb('#efdcb0'),1);p.inputs['Subsurface Weight'].default_value=.6;p.inputs['Subsurface Radius'].default_value=(.03,.015,.006);p.inputs['Roughness'].default_value=.45
  lathe([(0,0),(r,0),(r,h*.5),(r*.98,h-.003),(r*.85,h),(r*.55,h-.006),(0,h-.008)],28,m,(0,0,0),e)
  k,_,q=nt('wick');q.inputs['Base Color'].default_value=(.01,.008,.006,1);lathe([(.0012,h-.01),(.0012,h+.012)],8,k,(0,0,0),e)
  if lit:
    f=glow('fl',(1,.5,.14),9);H=.05*r/.022;lathe([(H*.17*math.sin(math.pi*min(1,(u/10)**.62))*(1-(u/10)**3*.6)+.0002,h+.006+H*u/10) for u in range(11)],16,f,(0,0,0),e)
    light('POINT',(loc[0],loc[1],loc[2]+h+.03),power,(1,.55,.22),.012,None)
  return e

# Ինչ է անում այս ֆայլը. Գրքերի, մոմի, լույսի և տեսախցիկի կառուցումը։ Կանչում են c1.py, c2.py, c3.py։
