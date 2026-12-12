# Եկեղեցական սպասք՝ 3D. տվյալների պատրաստում

Լուսանկարներից պատրաստում է `public/vessels/*.webp` և `app/vessels3d/assets.json`։ Ամեն ինչ աշխատում է մեկ անգամ, ոչ թե կայքում։

- Բնօրինակ նկարները՝ `design/vessels/sources/` (համարները՝ ինչպես տերը ուղարկել է). 1՝ սափոր, 3՝ ոսկեգույն բուրվառ (հանված),
  5/7/10՝ խաչվառներ, 11՝ քշոց, 12՝ խնկաման, 13՝ բուրվառ, 14՝ աշտանակ (AI-ով մաքրված ֆոն), ch2՝ ճաճանչ,
  nf/nb՝ հաղորդության հացի առջև/հետև (`nf-original.png`՝ տիրոջ կլոր PNG-ն)։
- Օրինակներ (ծուխ, ածուխ)՝ `design/vessels/reference/`։ `khnkaman-smoke-frame.jpg`՝ ինչպիսին պետք է լինի ծուխը։

## Կարգ

```bash
python3 -m venv .venv && .venv/bin/pip install "rembg[cpu]" opencv-python-headless pillow numpy scipy huggingface_hub onnxruntime
mkdir -p work/masks
# 1) ֆոնի դիմակներ (BiRefNet) և խորություն (Depth Anything V2)՝ աշխատում են `work/`-ից, նկարները՝ design/vessels/sources
cd work && ../.venv/bin/python -I ../scripts/vessels3d/rm.py birefnet-general ../design/vessels/sources 14 12 13 11 1 5 7 10 ch2 nf nb
../.venv/bin/python -I ../scripts/vessels3d/depth.py 11 840   # նաև ch2, nf, nb
../.venv/bin/python -I ../scripts/vessels3d/banner2.py 5     # նաև 7. խաչվառների լեզվակների արանքը
# 2) ամբողջ տվյալները
cd .. && .venv/bin/python -I scripts/vessels3d/build_assets.py work design/vessels/sources public/vessels app/vessels3d/assets.json
```

Ուշադրություն. `rm.py`-ն և `depth.py`-ն գրված են `work/` թղթապանակից աշխատելու համար (`masks/`, `depth*.png`)։
Մեկ նկարից 3D-ի սահմանափակումները և մոտեցումները՝ `docs/ARCHITECTURE.md`, «Եկեղեցական սպասք՝ 3D»։

Մասնատուփի գագաթի հայկական խաչը՝ `masnatup-cross.jpg`-ից. `work/`-ից՝ rm.py և depth.py (`mcross`), հետո
`python3 -I ../scripts/vessels3d/masnatup_cross.py ../design/vessels/sources ../public/vessels ../app/vessels3d/masnatup.json`։

Մասնատուփ «Սուրբ Էջմիածին»՝ `work/`-ից. rm.py (19 20 21 22), depth.py (21, 22), հետո
`python3 -I ../scripts/vessels3d/masnatup2.py ../design/vessels/sources ../public/vessels ../app/vessels3d/masnatup2.json`
(նկարները՝ masnatup2-front/back/bottom/top.jpg = 19/20/21/22)։
