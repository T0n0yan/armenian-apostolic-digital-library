import sys, numpy as np, onnxruntime as ort
from PIL import Image
from huggingface_hub import hf_hub_download
p=hf_hub_download('onnx-community/depth-anything-v2-base','onnx/model.onnx')
s=ort.InferenceSession(p, providers=['CPUExecutionProvider'])
IMGDIR = sys.argv[3] if len(sys.argv) > 3 else '../design/vessels/sources'
f=sys.argv[1]; size=int(sys.argv[2]) if len(sys.argv)>2 else 518
im=Image.open(f'{IMGDIR}/{f}.jpg').convert('RGB'); W,H=im.size
h=size; w=int(round(W/H*size/14))*14
x=np.asarray(im.resize((w,h),Image.BICUBIC)).astype(np.float32)/255
x=(x-[0.485,0.456,0.406])/[0.229,0.224,0.225]
x=x.transpose(2,0,1)[None].astype(np.float32)
d=s.run(None,{s.get_inputs()[0].name:x})[0][0]
d=(d-d.min())/(d.max()-d.min())
Image.fromarray((d*65535).astype(np.uint16)).resize((W,H),Image.BICUBIC).save(f'depth{f}.png')
Image.fromarray((d*255).astype(np.uint8)).resize((W//4,H//4)).save(f'depthprev{f}.png')
print('ok',d.shape)
