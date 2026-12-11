import sys
from rembg import remove, new_session
from PIL import Image
s = new_session(sys.argv[1])
for f in sys.argv[3:]:
    im = Image.open(f"{sys.argv[2]}/{f}.jpg").convert("RGB")
    m = remove(im, session=s, only_mask=True)
    m.save(f"masks/{f}.png"); print(f, im.size)
