# Սպասքի թեթև մոդելները եկեղեցու ներսի համար

`app/church3d/vessels/*.glb` ֆայլերը մեր սպասքի իսկական մոդելներն են (`app/vessels3d`, `feat/church-vessels`), միայն թեթևացված՝ 6 առարկան միասին մոտ 500 ԿԲ։
Սպասքի մոդելը փոխելուց հետո նորից հանել (պետք է ճյուղ, որտեղ `app/vessels3d`-ն էլ կա, օր.՝ `staging`)։

1. `node scripts/church3d/vessels/export.mjs /tmp/work` — կառուցում է մոդելները կայքի նույն կոդով։
2. Առանձին թղթապանակում՝ `npm i @gltf-transform/core @gltf-transform/functions @gltf-transform/extensions meshoptimizer sharp`, այնտեղ պատճենել `slim.mjs`-ը։
3. `node slim.mjs /tmp/work <նախագիծ>/app/church3d/vessels` — թեթևացնում և սեղմում է։
