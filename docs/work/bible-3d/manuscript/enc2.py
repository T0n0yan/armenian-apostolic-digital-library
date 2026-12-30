# EXR -> webp (քառակուսի արմատ), մասշտաբները՝ scene.json-ում. python enc2.py p d
import sys,os,json,numpy as np;sys.path.insert(0,'blend');from mixp import exr
from PIL import Image
D=os.path.abspath('blend/out')+'/';F='bk2/img/scene.json';out={}
if os.path.exists(F):out={k:v for k,v in json.load(open(F)).items() if 'CR' in v}
for v in sys.argv[1:]:
  j=json.load(open(D+f'e_{v}.json'));j['S']={}
  for st in('open','crop')+(('closed',) if v=='d' else()):
    S=j['S'][st]={}
    for k in('day','moon','c1','c2','c3'):
      a=exr(D+f'e_{v}_{st}_{k}.exr');m=max(float(np.percentile(a.max(-1),99.93)),.02);x=np.sqrt(np.clip(a/m,0,1))*255+np.random.default_rng(1).random(a.shape)-.5
      im=Image.fromarray(np.clip(x+.5,0,255).astype('uint8'));im.save(f'bk2/img/{v}_{st}_{k}.webp',quality=93 if k=='moon' else 88,method=5);S[k]=round(m,5);print(v,st,k,im.size,round(m,3),os.path.getsize(f'bk2/img/{v}_{st}_{k}.webp')//1024)
  out[v]=j
json.dump(out,open(F,'w'))

# Ինչ է անում այս ֆայլը. Blender-ի նկարները դարձնում է կայքի webp։
