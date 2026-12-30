# EXR -> webp (գամմա 2.2), մասշտաբը՝ scene.json-ում
import sys,json,numpy as np;sys.path.insert(0,'blend');from mixp import exr
from PIL import Image
D='blend/out/';out=json.load(open('bk/img/scene.json')) if len(sys.argv)>2 else{}
for v in sys.argv[1]:
  j=json.load(open(D+v+'.json'));S={}
  for k in('day','moon','c1','c2','c3'):
    a=exr(__import__('os').path.abspath(D+v+'_'+k+'.exr'));m=float(np.percentile(a.max(-1),99.93));m=max(m,.02);x=np.clip(a/m,0,1)**(1/2.2)*255;x+=np.random.default_rng(1).random(x.shape)-.5;im=Image.fromarray(np.clip(x+.5,0,255).astype('uint8'));im.save(f'bk/img/{v}_{k}.webp',quality=95 if k=='moon' else 90,method=6);S[k]=round(m,5);print(v,k,im.size,m)
  j['S']=S;out[v]=j
json.dump(out,open('bk/img/scene.json','w'))

# Ինչ է անում այս ֆայլը. EXR նկարները կարդում և դարձնում է webp կամ արագ դիտելու նկար։
