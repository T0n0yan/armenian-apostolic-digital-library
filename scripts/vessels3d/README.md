# Եկեղեցական սպասք՝ 3D. տվյալների պատրաստում

Լուսանկարներից պատրաստում է `public/vessels/*.webp` և `app/vessels3d/assets.json`։ Ամեն ինչ աշխատում է մեկ անգամ, ոչ թե կայքում։

- Բնօրինակ նկարները՝ `design/vessels/sources/` (համարները՝ ինչպես տերը ուղարկել է). 1՝ սափոր, 3՝ ոսկեգույն բուրվառ (հանված),
  5/7/10՝ խաչվառներ, 11՝ քշոց, 12՝ խնկաման, 13՝ բուրվառ, 14՝ աշտանակ (AI-ով մաքրված ֆոն), ch2՝ ճաճանչ,
  khach-front/khach-close/khach-side՝ օրհնության խաչ (առջև, մոտիկ, կողք), nf/nb՝ հաղորդության հացի առջև/հետև (`nf-original.png`՝ տիրոջ կլոր PNG-ն), skih2՝ սկիհ։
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

Սկիհը՝ առանձին, առանց դիմակների. `python3 -I scripts/vessels3d/skih.py design/vessels/sources public/vessels app/vessels3d/assets.json`
Մաղզման՝ առանձին. `python3 -I scripts/vessels3d/maghzma.py design/vessels/sources public/vessels app/vessels3d/assets.json` (պետք է numpy, scipy, pillow)։
Բուրվառը՝ առանձին, `build_assets.py`-ից հետո (վերագրում է `burvar`-ը). `python3 -I scripts/vessels3d/burvar2.py design/vessels/sources public/vessels app/vessels3d/assets.json` (numpy, scipy, pillow)։
Օրհնության խաչը՝ առանձին, `work/`-ից (դիմակներ՝ `rm.py ... khach-front`, ապա `rm.py ... khach-close` (առանձին, հիշողության համար), խորություն՝ `depth.py khach-close 840`).
`../.venv/bin/python -I ../scripts/vessels3d/khach.py ../design/vessels/sources ../public/vessels ../app/vessels3d/assets.json` (numpy, scipy, pillow, opencv)։
Աշտանակը (նոր)՝ առանձին, `work/`-ից, `build_assets.py`-ից հետո (վերագրում է `ashtanak`-ը). դիմակ՝ `rm.py ... ashtanak2-front`, ապա
`../.venv/bin/python -I ../scripts/vessels3d/ashtanak2.py ../design/vessels/sources ../public/vessels ../app/vessels3d/assets.json`։

Մասնատուփ «Սուրբ Էջմիածին»՝ `work/`-ից. rm.py (19 20 21 22), depth.py (21, 22), հետո
`python3 -I ../scripts/vessels3d/masnatup2.py ../design/vessels/sources ../public/vessels ../app/vessels3d/masnatup2.json`
(նկարները՝ masnatup2-front/back/bottom/top.jpg = 19/20/21/22)։

Մասնատուփ «Գառն Աստծո»՝ `work/`-ից. `depth.py masnatup3-top 868`, հետո `python3 -I ../scripts/vessels3d/masnatup3.py ../design/vessels/sources ../public/vessels`։
Նշխար Խաչելությամբ՝ `work/`-ից, `nshkhar.py`-ից հետո. `nshkhar2.py rect ../design/vessels/sources x x`, `depth.py nshkhar2-r 980 .` (նաև `nshkhar2-t0…t3 910 .`), `nshkhar2.py build ../design/vessels/sources ../public/vessels ../app/vessels3d/assets.json`։
Գրակալ՝ `work/`-ից. `grakal.py rect …`, `depth.py grakal-board-r 728 .` (նաև `grakal-foot-r 1000 .`, `grakal-shelf-r 112 .`), `grakal.py build ../design/vessels/sources ../public/vessels ../app/vessels3d/grakal.json`։
Սուրբ Գեղարդ՝ `geghard.py ../design/vessels/sources/geghard-sheet.jpg . ../public/vessels`, հետո `sculta eval --strict --scene --out ../public/vessels/geghard.glb geghard.sculta` (`npm i sculta-3d`)։
Տապանակ՝ `tapanak.py ../public/vessels` (նկարները՝ `design/vessels/sources/tapanak-*.webp`, զարդերի կետերը հենց սցենարում են)։
Եթե huggingface.co-ն փակ է, նույն մոդելը (Depth Anything V2 base, ONNX) կա GitHub-ում՝ `fabio-sim/Depth-Anything-ONNX`, v2.0.0։

Խաչվառներ (նոր, 2026-12-16)՝ առանց դիմակների (ֆոնը մուգ, միագույն). `python3 -I scripts/vessels3d/khachvar2.py design/vessels/sources public/vessels app/vessels3d/assets.json` (numpy, scipy, pillow, opencv)։
Դրանից հետո՝ միշտ `khachvar_clean.py` նույն երեք արգումենտով. հանում է լեզվակի տակի փայտի կտորը, Նարեկացու եզրաթելի վրա ծոպի հետքը և կառուցում է հետևի երեսը։
Կիսվելու քարտերը (`public/og/vessels`)՝ մոդելը փոխելուց հետո. `node scripts/vessels3d/cards.mjs http://localhost:<port> [id …]`, հետո `app/vessels3d/share.ts`-ում նկարի `?v=`-ը մեկով ավելացնել։
Փարչ (նոր)՝ `python3 -I scripts/vessels3d/sapor2.py design/vessels/sources public/vessels app/vessels3d/assets.json` (+ scikit-image)։
