# Wrong Way: third-party assets

## Act One sets

All CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/), from Poly Haven (https://polyhaven.com/license), fetched 2026-12-23 at 1K
(30.5 MB in all) and packed by `tools/wrong-way-models.py`: the models to `models/*.wwm` with their maps at 512 / 256 px, the textures to
`textures/` at 1024 / 512 px. No attribution is required; it is given anyway.

| File | What | Source |
|---|---|---|
| `textures/old_linoleum_flooring_01_diff.jpg`, `_nor.jpg` | the lino | https://polyhaven.com/a/old_linoleum_flooring_01 |
| `textures/white_stucco_diff.jpg`, `_nor.jpg` | stucco | https://polyhaven.com/a/white_stucco |
| `textures/painted_plaster_wall_diff.jpg`, `_nor.jpg` | plaster | https://polyhaven.com/a/painted_plaster_wall |
| `textures/dark_paneled_wood_diff.jpg`, `_nor.jpg` | the bar's panelling | https://polyhaven.com/a/dark_paneled_wood |
| `textures/concrete_floor_worn_001_diff.jpg`, `_nor.jpg` | concrete | https://polyhaven.com/a/concrete_floor_worn_001 |
| `textures/asphalt_02_diff.jpg`, `_nor.jpg` | the show floor | https://polyhaven.com/a/asphalt_02 |
| `textures/wood_table_worn_diff.jpg`, `_nor.jpg` | dark wood | https://polyhaven.com/a/wood_table_worn |
| `textures/oak_veneer_01_diff.jpg`, `_nor.jpg` | oak | https://polyhaven.com/a/oak_veneer_01 |
| `textures/rusty_painted_metal_diff.jpg`, `_nor.jpg` | the pier's rail | https://polyhaven.com/a/rusty_painted_metal |
| `textures/laminate_floor_02_diff.jpg`, `_nor.jpg` | planks | https://polyhaven.com/a/laminate_floor_02 |
| `models/painted_wooden_chair_01.wwm` | a kitchen chair; the apartment's chairs | https://polyhaven.com/a/painted_wooden_chair_01 |
| `models/painted_wooden_chair_02.wwm` | a kitchen chair | https://polyhaven.com/a/painted_wooden_chair_02 |
| `models/SchoolChair_01.wwm` | a kitchen chair; the court's chairs; the fan's chair | https://polyhaven.com/a/SchoolChair_01 |
| `models/boombox.wwm` | in the shop | https://polyhaven.com/a/boombox |
| `models/WoodenTable_01.wwm` | the apartment's table | https://polyhaven.com/a/WoodenTable_01 |
| `models/plastic_crate_02.wwm` | milk crates | https://polyhaven.com/a/plastic_crate_02 |
| `models/trashbag.wwm` | bags of bottles | https://polyhaven.com/a/trashbag |
| `models/throw_pillows_01.wwm` | the bed | https://polyhaven.com/a/throw_pillows_01 |
| `models/electric_stove.wwm` | the kitchen stove | https://polyhaven.com/a/electric_stove |
| `models/utility_box_01.wwm` | on the liquor store's wall | https://polyhaven.com/a/utility_box_01 |
| `models/Television_01.wwm`, `models/CashRegister_01.wwm` | the Kesslers' television; the bar's till | already here: `assets/understudy/CREDITS.md` |

Also used from `assets/understudy/textures-s/`: `dirty_carpet`, `plywood`. Everything else is modelled or painted in code for this show: the sun,
the murals and cloths, the signs, notices, seal, flags' folds, news pictures and labels are original and name nobody real.

## Act Two stage

Nothing was downloaded for this part. `scenery-act2.js` and its helpers build everything by hand and reuse files already in the
repository (each credited where it lives):

| Used | Where | Source, licence |
|---|---|---|
| Television_01 (Annie's TV, the shop's four; the maker's name in its texture is painted out as it loads) | `assets/understudy/models/Television_01/` | Poly Haven, CC0 (`assets/understudy/CREDITS.md`) |
| wood_floor_worn, dirty_carpet, velour_velvet | `assets/understudy/textures-s/` | Poly Haven, CC0 (same file) |
| Fabric079, Metal049C | `assets/understudy/textures-s/` | ambientCG, CC0 (same file) |
| plaster, concrete, brick | `assets/city/landmarks-tex/` | see `assets/city/CREDITS.md` |

Every sign, screen picture, poster, label, the plaid and the painted sun are drawn in code for this show (`act2-prints.js`): no
real brand, no lyric, no identifiable person. The band's equipment carries no name.

## The concert (Act Two's loft)

Nothing was downloaded. The rig, the amplifiers, the banners' pictures, the beams and the smoke are modelled or drawn in code for this
show (`concert.js`, `concert-gear.js`); the amps' cloth and the painted block are the textures listed under Act Two. No name, logo or lyric on
anything. `concert-beats.js` holds numbers only (beat times, loudness), measured from the owner's own recordings, which stay local.
