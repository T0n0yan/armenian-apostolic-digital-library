# Ընդհանուր գործիքներ՝ նյութեր, գրքեր, քար, նկարում
import bpy,bmesh,math,os,random,json,re
from mathutils import Vector,Matrix
from PIL import Image,ImageDraw,ImageFont,ImageFilter
D=os.path.dirname(os.path.abspath(__file__));SEMI=D+'/f/NotoSerifArmenian-SemiBold.ttf'
BOOKS=json.loads(re.search(r'BOOKS=(\[\[.*?\]\])',open(D+'/../proto/data.js').read(),re.S)[1].replace(',]',']'))
NT=[b for b in BOOKS if b[4]==1] or BOOKS[-27:];OT=[b for b in BOOKS if b not in NT]
def reset(w,h,samples=64,pct=100):
  bpy.ops.wm.read_factory_settings(use_empty=True)
  s=bpy.context.scene;s.render.engine='CYCLES';c=s.cycles;c.samples=samples;c.use_denoising=True;c.use_adaptive_sampling=True;c.adaptive_threshold=.045
  c.max_bounces=5;c.diffuse_bounces=3;c.glossy_bounces=3;c.transmission_bounces=2;c.sample_clamp_indirect=4;c.caustics_reflective=False;c.caustics_refractive=False
  s.render.resolution_x=w;s.render.resolution_y=h;s.render.resolution_percentage=pct
  s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast';s.world=bpy.data.worlds.new('w');s.world.use_nodes=True
  return s
def world(col,p):
  b=bpy.context.scene.world.node_tree.nodes['Background'];b.inputs[0].default_value=(*col,1);b.inputs[1].default_value=p
def rgb(h):
  h=h.lstrip('#');v=[int(h[i:i+2],16)/255 for i in(0,2,4)];return tuple(x/12.92 if x<.04045 else((x+.055)/1.055)**2.4 for x in v)
def nt(name):
  m=bpy.data.materials.new(name);m.use_nodes=True;t=m.node_tree;return m,t,t.nodes['Principled BSDF']
def N(t,k,**kw):
  n=t.nodes.new('ShaderNode'+k)
  for a,v in kw.items():
    if a.startswith('i_'):n.inputs[a[2:].replace('_',' ')].default_value=v
    else:setattr(n,a,v)
  return n
def ramp(t,src,stops):
  r=N(t,'ValToRGB');e=r.color_ramp.elements
  while len(e)<len(stops):e.new(.5)
  for x,(p,c) in zip(e,stops):x.position=p;x.color=(*c,1) if len(c)==3 else c
  t.links.new(src,r.inputs[0]);return r.outputs[0]
def mix(t,f,a,b,kind='MIX'):
  m=N(t,'Mix',data_type='RGBA',blend_type=kind);ins=[i for i in m.inputs if i.enabled]
  for s,v in((0,f),(1,a),(2,b)):
    if hasattr(v,'links'):t.links.new(v,ins[s])
    else:ins[s].default_value=v if s==0 else(*v,1)
  return[o for o in m.outputs if o.enabled][0]
def bump(t,h,st,dist,prev=None):
  b=N(t,'Bump');b.inputs['Strength'].default_value=st;b.inputs['Distance'].default_value=dist;t.links.new(h,b.inputs['Height'])
  if prev:t.links.new(prev,b.inputs['Normal'])
  return b.outputs[0]
GOLD=(.86,.56,.2)
def leather(col,mask=None,name='leather',scale=1,foil=GOLD,wear=.5):
  m,t,p=nt(name);L=t.links.new;co=N(t,'TexCoord').outputs['Object']
  big=N(t,'TexNoise',i_Scale=5*scale,i_Detail=6.);L(co,big.inputs['Vector'])
  fine=N(t,'TexVoronoi',i_Scale=170*scale);L(co,fine.inputs['Vector'])
  gr=N(t,'TexNoise',i_Scale=60*scale,i_Detail=8.);L(co,gr.inputs['Vector'])
  d=tuple(c*.42 for c in col);l=tuple(min(1,c*1.5+.012) for c in col)
  c=ramp(t,big.outputs[0],[(.3,d),(.55,col),(.78,l)])
  geo=N(t,'NewGeometry');edge=ramp(t,geo.outputs['Pointiness'],[(.51,(0,0,0)),(.6,(wear,)*3)])
  c=mix(t,edge,c,tuple(min(1,x*2.6+.05) for x in col))
  rough=ramp(t,big.outputs[0],[(.3,(.38,)*3),(.7,(.56,)*3)])
  h=bump(t,fine.outputs[0],.22,.0012/scale);h=bump(t,gr.outputs[0],.25,.0015/scale,h)
  if mask:
    im=N(t,'TexImage',interpolation='Cubic');im.image=bpy.data.images.load(mask);im.image.colorspace_settings.name='Non-Color';uv=N(t,'UVMap');L(uv.outputs[0],im.inputs[0])
    wn=N(t,'TexNoise',i_Scale=30*scale,i_Detail=9.);L(co,wn.inputs['Vector']);w=ramp(t,wn.outputs[0],[(.28,(.45,)*3),(.4,(1,)*3)])
    f=mix(t,1.,im.outputs[0],w,'MULTIPLY');c=mix(t,f,c,foil);rough=mix(t,f,rough,(.27,)*3);L(f,p.inputs['Metallic']);h=bump(t,im.outputs[0],-.5,.0016/scale,h)
  L(c,p.inputs['Base Color']);L(rough,p.inputs['Roughness']);L(h,p.inputs['Normal']);p.inputs['Specular IOR Level'].default_value=.45
  return m
def pages():
  if 'pages' in bpy.data.materials:return bpy.data.materials['pages']
  m,t,p=nt('pages');L=t.links.new;co=N(t,'TexCoord').outputs['Object'];mp=N(t,'Mapping');mp.inputs['Scale'].default_value=(420,4,4);L(co,mp.inputs[0])
  n=N(t,'TexNoise',i_Scale=1.,i_Detail=3.);L(mp.outputs[0],n.inputs['Vector']);L(ramp(t,n.outputs[0],[(.3,rgb('#8d6f45')),(.6,rgb('#e2cfa4'))]),p.inputs['Base Color']);L(bump(t,n.outputs[0],.5,.001),p.inputs['Normal']);p.inputs['Roughness'].default_value=.85;return m
def stone(name,a,b,c,scale=1.,bs=.6,holes=.5,joint=None):
  m,t,p=nt(name);L=t.links.new;g=N(t,'NewGeometry').outputs['Position']
  n1=N(t,'TexNoise',i_Scale=1.3*scale,i_Detail=8.,i_Roughness=.62);n2=N(t,'TexNoise',i_Scale=22*scale,i_Detail=9.,i_Roughness=.7);v=N(t,'TexVoronoi',i_Scale=34*scale);n3=N(t,'TexNoise',i_Scale=9*scale,i_Detail=2.)
  for n in(n1,n2,v,n3):L(g,n.inputs['Vector'])
  col=ramp(t,n1.outputs[0],[(.32,a),(.5,b),(.7,c)]);col=mix(t,.45,col,ramp(t,n2.outputs[0],[(.3,(.45,)*3),(.65,(1,)*3)]),'MULTIPLY')
  pit=ramp(t,v.outputs[0],[(.05,(0,)*3),(.22,(1,)*3)]);pk=ramp(t,n3.outputs[0],[(.5,(1,)*3),(.62,(0,)*3)]);pit=mix(t,1.,pit,pk,'LIGHTEN');col=mix(t,holes,col,mix(t,1.,col,pit,'MULTIPLY'))
  at=N(t,'AmbientOcclusion',samples=4);at.inputs['Distance'].default_value=.12;col=mix(t,.6,col,at.outputs[0],'MULTIPLY')
  h=bump(t,n2.outputs[0],bs,.012/scale);h=bump(t,pit,bs*holes,.01/scale,h);h=bump(t,n1.outputs[0],bs*.6,.05/scale,h)
  if joint:
    br=N(t,'TexBrick',i_Scale=1.,i_Mortar_Size=.006,i_Mortar_Smooth=.5,i_Brick_Width=joint[0],i_Row_Height=joint[1]);br.inputs['Color1'].default_value=(.78,.78,.78,1);br.inputs['Color2'].default_value=(1,1,1,1);br.inputs['Mortar'].default_value=(.3,.27,.25,1)
    L(N(t,'TexCoord').outputs['Object'],br.inputs['Vector']);col=mix(t,1.,col,br.outputs[0],'MULTIPLY');h=bump(t,br.outputs[1],-.8,.012,h)
  L(col,p.inputs['Base Color']);L(h,p.inputs['Normal']);p.inputs['Roughness'].default_value=.86;return m
def wood(name,a,b,scale=1.,rough=.42,axis=0):
  m,t,p=nt(name);L=t.links.new;co=N(t,'TexCoord').outputs['Object'];mp=N(t,'Mapping');s=[9*scale]*3;s[axis]=.7*scale;mp.inputs['Scale'].default_value=s;L(co,mp.inputs[0])
  n=N(t,'TexNoise',i_Scale=2.2,i_Detail=9.,i_Distortion=1.2);f=N(t,'TexNoise',i_Scale=14.,i_Detail=6.);L(mp.outputs[0],n.inputs['Vector']);L(mp.outputs[0],f.inputs['Vector'])
  c=ramp(t,n.outputs[0],[(.3,a),(.7,b)]);c=mix(t,.5,c,ramp(t,f.outputs[0],[(.35,(.45,)*3),(.6,(1,)*3)]),'MULTIPLY');L(c,p.inputs['Base Color'])
  L(ramp(t,f.outputs[0],[(.3,(rough+.15,)*3),(.7,(rough,)*3)]),p.inputs['Roughness']);L(bump(t,f.outputs[0],.25,.002),p.inputs['Normal']);p.inputs['Coat Weight'].default_value=.15;return m
def metal(name,c=GOLD,r=.28,n=.25,dark=.35):
  m,t,p=nt(name);L=t.links.new;g=N(t,'TexCoord').outputs['Object'];x=N(t,'TexNoise',i_Scale=26.,i_Detail=7.);L(g,x.inputs['Vector'])
  ao=N(t,'AmbientOcclusion',samples=4);ao.inputs['Distance'].default_value=.02
  col=mix(t,.8,ramp(t,x.outputs[0],[(.3,tuple(k*.6 for k in c)),(.65,c)]),ramp(t,ao.outputs[1],[(.2,(dark*.4,dark*.3,dark*.2)),(.85,(1,1,1))]),'MULTIPLY')
  L(col,p.inputs['Base Color']);L(ramp(t,x.outputs[0],[(.3,(r+.18,)*3),(.7,(r,)*3)]),p.inputs['Roughness']);L(bump(t,x.outputs[0],n,.002),p.inputs['Normal']);p.inputs['Metallic'].default_value=1;return m
def glow(name,c,s):
  m,t,p=nt(name);p.inputs['Emission Color'].default_value=(*c,1);p.inputs['Emission Strength'].default_value=s;p.inputs['Base Color'].default_value=(0,0,0,1);return m
def link(o,par=None):
  bpy.context.scene.collection.objects.link(o);o.parent=par;return o
def empty(loc=(0,0,0),rz=0,par=None):
  o=bpy.data.objects.new('e',None);o.location=loc;o.rotation_euler=(0,0,rz);return link(o,par)
def obj(bm,name,mats,par=None,smooth=True):
  me=bpy.data.meshes.new(name);bm.to_mesh(me);bm.free()
  for m in mats:me.materials.append(m)
  if smooth:
    for p in me.polygons:p.use_smooth=True
  return link(bpy.data.objects.new(name,me),par)
def bev(o,w,seg=3,ang=.6):
  b=o.modifiers.new('b','BEVEL');b.width=w;b.segments=seg;b.limit_method='ANGLE';b.angle_limit=ang;b.harden_normals=False
  return o
def box(sx,sy,sz,loc,mat,par=None,b=.004,uv=None):
  bm=bmesh.new();bmesh.ops.create_cube(bm,size=1)
  for v in bm.verts:v.co=Vector((v.co.x*sx,v.co.y*sy,v.co.z*sz))
  if uv:
    l=bm.loops.layers.uv.new()
    for f in bm.faces:
      for q in f.loops:q[l].uv=uv(q.vert.co)
  o=obj(bm,'box',[mat],par);o.location=loc
  if b:bev(o,b)
  return o
def lathe(prof,seg,mat,loc,par=None):
  bm=bmesh.new();R=[[bm.verts.new((r*math.cos(2*math.pi*i/seg),r*math.sin(2*math.pi*i/seg),z)) for i in range(seg)] for r,z in prof]
  for a,b in zip(R,R[1:]):
    for i in range(seg):bm.faces.new((a[i],a[(i+1)%seg],b[(i+1)%seg],b[i]))
  o=obj(bm,'lathe',[mat],par);o.location=loc;return o
def shape(loops,ext,mat,par=None,bevel=.006,res=2,loc=(0,0,0),rot=(math.pi/2,0,0)):
  c=bpy.data.curves.new('s','CURVE');c.dimensions='2D';c.fill_mode='BOTH';c.extrude=ext;c.bevel_depth=bevel;c.bevel_resolution=res;c.offset=-bevel
  for pts in loops:
    s=c.splines.new('POLY');s.points.add(len(pts)-1);s.use_cyclic_u=True
    for q,(x,y) in zip(s.points,pts):q.co=(x,y,0,1)
  c.materials.append(mat);o=link(bpy.data.objects.new('s',c),par);o.location=loc;o.rotation_euler=rot;return o
def arch(w,h0,h1,n=28,k=1.):  # կամար. h0 հիմքից մինչև h1 կրունկ, k՝ կամարի բարձրությունը
  r=w/2;return[(-r,h0)]+[(-r*math.cos(math.pi*i/n),h1+r*k*math.sin(math.pi*i/n)) for i in range(n+1)]+[(r,h0)]
def text(s,size,mat,loc,par=None,rot=(math.pi/2,0,0),ext=.001,bevel=.0005,font=SEMI,al='CENTER',sp=1.):
  c=bpy.data.curves.new('t','FONT');c.body=s;c.font=bpy.data.fonts.load(font,check_existing=True);c.size=size;c.align_x=al;c.align_y='CENTER';c.extrude=ext;c.bevel_depth=bevel;c.space_character=sp;c.materials.append(mat)
  o=link(bpy.data.objects.new('t',c),par);o.location=loc;o.rotation_euler=rot;return o

# Ինչ է անում այս ֆայլը. Blender-ի նյութերը (կաշի, քար, փայտ, ոսկի) և պարզ ձևերը։ Կանչում է kit.py-ն։
