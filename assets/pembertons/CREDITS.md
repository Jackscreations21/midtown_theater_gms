# The Heist at Pemberton's — third-party assets

Every file under `assets/pembertons/textures/` is **CC0 1.0 Universal** (public domain dedication,
https://creativecommons.org/publicdomain/zero/1.0/). No attribution is legally required; it is given here anyway.
Poly Haven licence: https://polyhaven.com/license (all assets CC0).

Downloaded for this show only from the four allowed sites, image files only, no archives kept (each set was fetched into its
own scratch folder and only the JPEGs were copied here).

## Downloaded (2026-12-21)

| File | What | Source | Author | Licence | Size |
|---|---|---|---|---|---|
| `textures/curly_teddy_natural/curly_teddy_natural_diff_1k.jpg` | Curly Teddy Natural, colour (1024×1009) | https://polyhaven.com/a/curly_teddy_natural | colormass (photography), Rico Cilliers (processing) | CC0 1.0 | 673,494 B |
| `textures/curly_teddy_natural/curly_teddy_natural_nor_gl_1k.jpg` | the same, normal (OpenGL) | same | same | CC0 1.0 | 576,152 B |
| `textures/curly_teddy_natural/curly_teddy_natural_arm_1k.jpg` | the same, AO / roughness / metal | same | same | CC0 1.0 | 1,027,248 B |
| `textures/american_walnut_veneer/american_walnut_veneer_diff_1k.jpg` | American Walnut Veneer, colour (1024²) | https://polyhaven.com/a/american_walnut_veneer | Jenelle van Heerden | CC0 1.0 | 579,182 B |
| `textures/american_walnut_veneer/american_walnut_veneer_nor_gl_1k.jpg` | the same, normal (OpenGL) | same | same | CC0 1.0 | 414,945 B |
| `textures/american_walnut_veneer/american_walnut_veneer_arm_1k.jpg` | the same, AO / roughness / metal | same | same | CC0 1.0 | 704,116 B |

**Total downloaded: 3,975,137 bytes (3.8 MB)** of the 150 MB allowed. The teddy fleece is the giant bear's mohair, the
shelves' little bears, the grotto's rug and the snow fleece; the walnut is the shelving, the counter, the panelling and the doors.

## Used from the repository (already there, credited in `assets/understudy/CREDITS.md`)

The scenery reads these CC0 sets from `assets/understudy/textures/` (`opts.sharedBase`) instead of downloading them again.
**They are now used by two shows: do not delete them when tidying the Understudy's unused files.**

| Set | Source | Used for |
|---|---|---|
| `herringbone_parquet` | Poly Haven | the floor |
| `lacquered_cherry_wood` | Poly Haven | the easel, the rocking horse's stand, the ribbon spools |
| `velour_velvet` | Poly Haven | the throne, the platform's top, the dolls' dresses, felt |
| `crepe_satin` | Poly Haven | the bear's bow, ribbons, Gladys's ribbon |
| `poly_wool_herringbone` | Poly Haven | the mannequins' winter coats |
| `acg_Snow014` | ambientCG | the grotto's snow, the roof, the drifts |
| `acg_Carpet015` (normal, roughness) | ambientCG | the rug's pile |
| `acg_PaintedWood006B` (normal, roughness) | ambientCG | painted wood everywhere |
| `acg_Metal049C` (normal, roughness) | ambientCG | brass, steel, the safe |

Optional: `opts.gltfLoader` is accepted but no model is loaded today; everything else (the bear, the mannequins, the horse, the
toys, the tree, the grotto, the office, the elevator, the counter, the parcels, every printed card and sign) is built by the
script from rounded boxes, lathes, extrusions, tubes, smooth signed-distance shapes and canvas textures.
