# EXR-ների գումարը՝ արագ դիտելու համար
import sys,bpy,numpy as np
from PIL import Image
def exr(p):
  i=bpy.data.images.load(p);i.colorspace_settings.name='Non-Color';w,h=i.size;return np.array(i.pixels[:],dtype=np.float32).reshape(h,w,4)[::-1,:,:3]
def tone(x):
  x=np.maximum(x,0);a=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);return np.clip(a,0,1)**(1/2.2)
if __name__=='__main__':
  import os;D=os.path.dirname(os.path.abspath(__file__))+'/out/';v=sys.argv[1];E=lambda k:exr(D+v+'_'+k+'.exr')
  n=E('moon');c=sum(E('c%d'%i) for i in(1,2,3));d=E('day')
  for k in(n,c,d):print([round(float(q),3) for q in np.percentile(k,(5,50,90,99))])
  ims=[tone(d*.8),tone(n*1.+c*1.),tone(n*2.)];Image.fromarray((np.concatenate(ims,1)*255).astype('uint8')).save(D+v+'_mix.png')

# Ինչ է անում այս ֆայլը. EXR նկարները կարդում և դարձնում է webp կամ արագ դիտելու նկար։
