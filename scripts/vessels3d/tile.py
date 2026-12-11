# Խնկամանի նախշը՝ մեկ պարբերության «փաթաթված» շերտ (լույսը հավասարեցված, եզրերը սահուն միացված)
import json, sys, numpy as np
from PIL import Image
from scipy import ndimage as ndi
OUT, JS = sys.argv[1], sys.argv[2]
d = json.load(open(JS)); k = d['khnkaman']
im = np.asarray(Image.open(f'{OUT}/khnkaman.webp').convert('RGBA')).astype(np.float32)
H = im.shape[0]
P, c0 = k['wrap']['period'], k['wrap']['center']
ov = 0.25  # լրացուցիչ շերտ՝ եզրերի միացման համար
Wt = 512; Wx = int(Wt * (1 + ov))
rows = np.array(k['parts'][0])
ys = rows[:, 0]; rs = rows[:, 1]; cs = rows[:, 2] if rows.shape[1] > 2 else np.full(len(rows), k['axis'])
yy = np.arange(H)
R = np.interp(yy, ys, rs); C = np.interp(yy, ys, cs)
ang = np.radians(c0 - P / 2 + np.arange(Wx) / Wt * P)
X = C[:, None] + 0.96 * R[:, None] * np.sin(ang)[None, :]
Y = np.repeat(yy[:, None], Wx, 1).astype(np.float32)
strip = np.stack([ndi.map_coordinates(im[..., ch], [Y, X], order=1, mode='nearest') for ch in range(4)], -1)
# լույսի հավասարեցում՝ հորիզոնական մեծ մշուշով
rgb = strip[..., :3]
low = ndi.gaussian_filter(rgb, (6, Wt * 0.18, 0), mode='wrap')
mean = rgb.mean(axis=1, keepdims=True)
rgb = np.clip(rgb * (mean / np.maximum(low, 1)) * 0.75 + rgb * 0.25, 0, 255)
strip[..., :3] = rgb
# եզրերի սահուն միացում. վերջի ov մասը խառնել սկզբին
tile = strip[:, :Wt].copy()
n = Wx - Wt
w = np.linspace(0, 1, n)[None, :, None]
tile[:, :n] = strip[:, Wt:] * (1 - w) + strip[:, :n] * w
Image.fromarray(tile.astype(np.uint8), 'RGBA').save(f'{OUT}/khnkaman-tile.webp', quality=88, method=6)
k['tile'] = '/vessels/khnkaman-tile.webp'
json.dump(d, open(JS, 'w'), separators=(',', ':'))
print('tile', tile.shape)
