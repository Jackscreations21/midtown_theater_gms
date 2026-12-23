# assets/city/ — credits

Each helper on the city adds its own headed section here.

## Signs

`assets/city/signs.js` and everything in `assets/city/signs/` (the business generator, the sign painters, the emblems, the
interiors, the advert library, the banned list) are the project's own. Every business, name, product and advert in them is
invented; Jack's four productions (Hamilton, The Understudy, The Heist at Pemberton's, Beetlejuice) appear on posters by title only,
in plain lettering, with no artwork from them.

### Fonts (`assets/city/signs/fonts/`)

From the Google Fonts repository (https://github.com/google/fonts, the files Google Fonts serves), downloaded 2026-12-22. Each
font's licence is beside it (`<name>-OFL.txt` / `yellowtail-LICENSE.txt`). The two variable fonts were renamed on disk
(`Oswald[wght].ttf` → `Oswald-Variable.ttf`, `PlayfairDisplay[wght].ttf` → `PlayfairDisplay-Variable.ttf`); the fonts themselves are
unmodified. The page registers them under its own family names (`CS Bebas` …), not the Reserved Font Names.

| File | Font | Author | Licence | Size |
|---|---|---|---|---|
| BebasNeue-Regular.ttf | Bebas Neue | Dharma Type | SIL OFL 1.1 | 61 KB |
| Oswald-Variable.ttf | Oswald | The Oswald Project Authors (Vernon Adams et al.) | SIL OFL 1.1 | 172 KB |
| PlayfairDisplay-Variable.ttf | Playfair Display | Claus Eggers Sørensen | SIL OFL 1.1 | 301 KB |
| AbrilFatface-Regular.ttf | Abril Fatface | TypeTogether | SIL OFL 1.1 | 67 KB |
| AlfaSlabOne-Regular.ttf | Alfa Slab One | JM Solé | SIL OFL 1.1 | 97 KB |
| ArchivoBlack-Regular.ttf | Archivo Black | Omnibus-Type | SIL OFL 1.1 | 91 KB |
| Limelight-Regular.ttf | Limelight | Sorkin Type Co | SIL OFL 1.1 | 132 KB |
| Righteous-Regular.ttf | Righteous | Astigmatic (AOETI) | SIL OFL 1.1 | 43 KB |
| Rye-Regular.ttf | Rye | Sorkin Type Co | SIL OFL 1.1 | 183 KB |
| Monoton-Regular.ttf | Monoton | Vernon Adams | SIL OFL 1.1 | 52 KB |
| Lobster-Regular.ttf | Lobster | Pablo Impallari (The Lobster Project Authors) | SIL OFL 1.1 | 406 KB |
| Pacifico-Regular.ttf | Pacifico | Vernon Adams (The Pacifico Project Authors) | SIL OFL 1.1 | 329 KB |
| Yellowtail-Regular.ttf | Yellowtail | Astigmatic (AOETI) | Apache License 2.0 | 62 KB |

### Textures (`assets/city/signs/textures/`, the preview page's stand-in fronts only)

| File | Source | Author | Licence | Size |
|---|---|---|---|---|
| red_brick_03_diff_1k.jpg, red_brick_03_nor_gl_1k.jpg | https://polyhaven.com/a/red_brick_03 (1k JPG) | Rob Tuytel (Poly Haven) | CC0 1.0 | 0.69 + 0.96 MB |
| painted_plaster_wall_diff_1k.jpg | https://polyhaven.com/a/painted_plaster_wall (1k JPG) | Amal Kumar (Poly Haven) | CC0 1.0 | 0.69 MB |

Downloaded 2026-12-22. Nothing else was downloaded (no models).
Each piece of the city work credits what it uses under its own heading.

## Building segments (`segments.js`, `city-segments.html`, `docs/city-segments.md`)

Every surface of the building kit is painted in code at load by `segments.js` (its painters: value noise, brick and block
layouts, lap boards, barrel tile, shingles, stripes, the decals and the 32 lettered sign boards, set in the system's
Georgia). It is the project's own work. **No texture, model or image was downloaded or reused for it.**

| Item | Source | Licence |
|---|---|---|
| the whole atlas (colour, normal map, roughness and metalness table) | made in code by `assets/city/segments.js` | the project's own |
| three.js 0.160 (loaded from jsDelivr through the page's importmap, as `midtown.html` does) | https://threejs.org | MIT |

The later go-ahead to download CC0 material from Poly Haven, ambientCG, Kenney and Quaternius was not used for this
round. If it is used later, list each item here with its site, author, licence (CC0 only) and size.

## Landmarks

`assets/city/landmarks-tex/` (used by `assets/city/landmarks-kit.js`): five texture sets from **ambientCG**
(https://ambientcg.com), all **CC0 1.0 Universal** (public domain; https://docs.ambientcg.com/license/). No attribution is
required; it is given anyway. Downloaded 2026-12-22 as the 1K-JPG packs; only the colour map and the OpenGL normal map of
each are kept, shrunk to 512 x 512 JPG. Plaster, concrete and corrugated steel were turned to grey (mean level 205) so the
landmarks' vertex colours set their tone; the roof tiles and bricks keep their colour.

| file | source asset | what it is used for | pack size downloaded | kept |
|---|---|---|---|---|
| `plaster_color.jpg`, `plaster_normal.jpg` | Plaster001 — https://ambientcg.com/view?id=Plaster001 | stucco and stone walls (tinted) | 7.4 MB | 80 KB |
| `rooftile_color.jpg`, `rooftile_normal.jpg` | RoofingTiles011A — https://ambientcg.com/view?id=RoofingTiles011A | terracotta barrel-tile roofs and domes | 4.6 MB | 65 KB |
| `brick_color.jpg`, `brick_normal.jpg` | Bricks105 — https://ambientcg.com/view?id=Bricks105 | brick walls (tinted red to buff) | 4.8 MB | 97 KB |
| `concrete_color.jpg`, `concrete_normal.jpg` | Concrete034 — https://ambientcg.com/view?id=Concrete034 | plinths, steps, concrete walls | 3.7 MB | 85 KB |
| `corrugated_color.jpg`, `corrugated_normal.jpg` | CorrugatedSteel005 — https://ambientcg.com/view?id=CorrugatedSteel005 | metal roofs, hangars, containers | 5.9 MB | 85 KB |

Everything else the landmarks show (curtain-wall glass, punched-window facades, car-park asphalt, the lettering) is drawn
on canvases in code from fixed seeds.

## Streets and landscape

The ground textures of `assets/city/streets.js` (`assets/city/streets/*.jpg`). Every one is **CC0 1.0 Universal** (public
domain, https://polyhaven.com/license); no attribution is required, it is given anyway. Downloaded 2026-12-22 from Poly Haven
as the 1K diffuse JPG and shrunk to 512 × 512 (JPEG q84) by a script; only the colour map is used (the relief comes from the
colour's luminance in the shader). Total committed: 0.5 MB.

| File | Poly Haven asset | Author | Real size of one tile | Used for |
|---|---|---|---|---|
| `streets/asphalt_02.jpg` | [Asphalt 02](https://polyhaven.com/a/asphalt_02) | Rob Tuytel | 3 m | carriageways, junctions, car parks |
| `streets/concrete_pavement.jpg` | [Concrete Pavement](https://polyhaven.com/a/concrete_pavement) | Charlotte Baglioni | 1.8 m | pavements, kerbs, gutters, aprons, empty lots (desaturated) |
| `streets/granite_tile.jpg` | [Granite Tile](https://polyhaven.com/a/granite_tile) | Charlotte Baglioni | 2.3 m | promenade edges, pad sides |
| `streets/herringbone_pavement.jpg` | [Herringbone Pavement](https://polyhaven.com/a/herringbone_pavement) | Charlotte Baglioni | 2 m | the bayfront promenade, squares, park paths |
| `streets/leafy_grass.jpg` | [Leafy Grass](https://polyhaven.com/a/leafy_grass) | Charlotte Baglioni | 2 m (drawn 3.2) | lawns, verges, medians |
| `streets/coast_sand_01.jpg` | [Coast Sand 01](https://polyhaven.com/a/coast_sand_01) | Rob Tuytel | 15 m (drawn 5) | beaches, the gulf's bed |
| `streets/brown_mud.jpg` | [Brown Mud](https://polyhaven.com/a/brown_mud) | Rob Tuytel | 1.3 m (drawn 2.6) | mangrove and creek banks, the bay's bed |
| `streets/tarred_gravel.jpg` | [Tarred Gravel](https://polyhaven.com/a/tarred_gravel) | Dimitrios Savva | 2.2 m | industrial yards, rip-rap |

Everything else in the kit — every street light, signal, sign, bench, tree, palm, boat, bridge, the foliage atlas (painted on
a canvas at load), the street-name atlas, the water's ripples — is made in code (the project's own).

### Streets and landscape, round two: the leaves

The trees' and shrubs' leaves are photographs from two Poly Haven models (CC0 1.0, https://polyhaven.com/license), downloaded
2026-12-22 as their 1K leaf colour and alpha maps only (no meshes). `tools/city-foliage-atlas.py` composes them, with leaves
and fronds it paints itself, into `streets/foliage-color.jpg` (0.7 MB) and `streets/foliage-alpha.png` (0.35 MB); the
downloads themselves are not committed.

| Used | Poly Haven asset | Author | Downloaded |
|---|---|---|---|
| the leaf sprays (`spray` cell) | [Tree Small 02](https://polyhaven.com/a/tree_small_02) leaves_diff + leaves_alpha | Rico Cilliers | 2.6 MB |
| the single leaves every broadleaf, oak, mangrove and shrub cluster is built from | [Island Tree 02](https://polyhaven.com/a/island_tree_02) leaves_diff + leaves_alpha | Rob Tuytel, Rico Cilliers | 1.7 MB |

Also downloaded and not used (not committed): Poly Haven `palm_tree_bark` and `bark_platanus` diffuse maps (2.9 MB, CC0).

## People

Used by `assets/city/people.js` (the preview page `city-people.html`; not in the game yet). Design and costs:
`docs/city-people.md`. Downloaded 2026-12-22 from Quaternius's own itch.io pages (quaternius.com links there), the free
**Standard** tier, through "No thanks, just take me to the downloads" — no account, no payment, no email. Each zip went to
its own empty folder outside the repository; only what the game draws was kept, shrunk, as listed below.

| File | What | Source | Author | Licence | Size |
|---|---|---|---|---|---|
| `people/people.glb` | The two base bodies (Superhero_Female / _Male, the free tier's two), their eyes and brows, the six hair pieces (Long, Buns, BuzzedFemale, Buzzed, SimpleParted, Beard), each at three levels (as authored; ~2.2k; ~0.46k tris for the bodies), on the 65-joint UE5-style skeleton. No materials, no images. Made by `tools/city-people-build.py` (Blender 5.2, Decimate collapse) | https://quaternius.itch.io/universal-base-characters — `Universal Base Characters[Standard].zip` (122 MB) | Quaternius | CC0 1.0 | 2.1 MB |
| `people/people-lods.json` | The middle and far bodies as lists of triangles over the two full bodies above, made by `tools/city-people-lods.js` (2026-12-23) | (as above) | (as above) | (as above) | (as above) |
| `people/skin_f.jpg`, `skin_m.jpg`, `norm_f.jpg`, `norm_m.jpg`, `hair1.jpg`, `hair2.jpg`, `hairn1.jpg`, `hairn2.jpg`, `eye.png` | The bodies' 'Light' base colours and OpenGL normal maps (1024), the two hair base colours and normals (512), the eye (128). Made by `tools/city-people-textures.py` | the same zip | Quaternius | CC0 1.0 | 0.6 MB |
| `people/people-clips.glb` | 23 clips (skeleton only, rotations as normalised int16, the pelvis's travel): Idle, Idle_Talking, Walk, Walk_Formal, Jog_Fwd, Sprint, Sitting_Enter / _Idle / _Talking / _Exit, Driving, Push, Interact, PickUp_Table, Crouch_Idle, Dance (UAL 1); Idle_TalkingPhone, Idle_FoldArms, Walk_Carry, Consume, Yes, Idle_No, Idle_Rail (UAL 2). Made by `tools/city-people-clips.py` | https://quaternius.itch.io/universal-animation-library and https://quaternius.itch.io/universal-animation-library-2 — `Universal Animation Library[Standard].zip` (15.9 MB), `Universal Animation Library 2[Standard].zip` (18.7 MB) | Quaternius (with Gonzalo Furnier, animator, credited on the UAL 1 page) | CC0 1.0 | 1.1 MB |
| `people/QUATERNIUS-UBC-License.txt`, `people/QUATERNIUS-UAL-License.txt` | The packs' own licence files, verbatim | the zips | — | — | 1 KB |

Licence checked 2026-12-22: the Universal Base Characters page reads "Free to use in personal, educational and commercial
projects. (CC0 License)" and the zip's `License_Standard.txt` "CC0 1.0 Universal (CC0 1.0) Public Domain Dedication"; the two
animation libraries as recorded in `assets/understudy/CREDITS.md` (the same packs; the Understudy keeps its own subset).

Downloaded in all: 163.6 MB (the three zips), under the 200 MB allowed. Not kept: the FBX and Unity copies, the DirectX
normal maps, the roughness maps, the root-motion GLBs, the 'Origin at 0' hair, the preview image.

Made in code by `people.js` (the project's own, no third-party data): the clothes (painted by the shader on the body's
bind-pose coordinates), skirts, shoes and boots, glasses, hats (cap, sun hat, fedora, police cap), the headset, bags, the
phone and the box, the bob / curly / balding / ponytail / bun hair (cut and shaped from the pieces above), moustache and
goatee (cut from the beard), the clapping and stair clips (from the library's idle and walk by IK), relaxed hands.

## Airport

`assets/city/airport.js` and `assets/city/airport/*.js` (`city-airport.html`, `docs/city-airport.md`). **Nothing was
downloaded for the airport.** The aircraft, their liveries (every airline, logo and tail number is invented), the
buildings, jet bridges, ground vehicles, signs, markings, lights and the sound are all made in code: the project's own
work. It reuses these textures already in the repository (each credited above, all CC0 1.0 Universal):

| file | from | used for |
|---|---|---|
| `assets/city/streets/asphalt_02.jpg` | the streets kit (Poly Haven, CC0) | runways, taxiways, shoulders |
| `assets/city/streets/leafy_grass.jpg` | the streets kit (Poly Haven, CC0) | the infield grass |
| `assets/city/landmarks-tex/concrete_color.jpg`, `concrete_normal.jpg` | the landmarks kit (ambientCG Concrete034, CC0) | aprons, car park, tower shaft, bund walls |
| `assets/city/landmarks-tex/corrugated_color.jpg`, `corrugated_normal.jpg` | the landmarks kit (ambientCG CorrugatedSteel005, CC0) | roofs, hangars, cladding |
| three.js 0.160 (jsDelivr, through the page's importmap) | https://threejs.org | MIT |


## Interiors

`assets/city/interiors.js` and `assets/city/interiors/` (the room kit, the props, the interior types, the assignment rules and
the generated data `assets/city/interiors/<section>.json`) are the project's own. Every business name in the data comes from
the signs kit's generator (invented; checked against its banned list). **Nothing was downloaded for the interiors.** Every
pattern that repeats (plaster, five wallpapers, pressed tin, a dropped-ceiling tile, hex and checker tiles, penny rounds,
subway tile, terrazzo, two marbles, quarry tile, four carpets, wood grain, a weave, brick, concrete, the contact shadow and the
64-cell goods atlas of shelves, crates and eight paintings) is painted in code by `interiors/paint.js`. The photographic
surfaces are the repository's existing CC0 sets, read where they already are (not copied):

| Used for | File (read from) | Source | Author | Licence |
|---|---|---|---|---|
| plank floors | `assets/understudy/textures-s/wood_floor_worn/` | https://polyhaven.com/a/wood_floor_worn | Dimitrios Savva | CC0 1.0 |
| parquet floors | `assets/understudy/textures/herringbone_parquet/` | https://polyhaven.com/a/herringbone_parquet | Jenelle van Heerden, Sergej Majboroda | CC0 1.0 |
| office and bedroom carpet | `assets/understudy/textures-s/dirty_carpet/` | https://polyhaven.com/a/dirty_carpet | Rohit Seervi | CC0 1.0 |
| upholstery (turned grey, tinted) | `assets/understudy/textures-s/acg_Fabric079/` | https://ambientcg.com/view?id=Fabric079 | ambientCG (Lennart Demes) | CC0 1.0 |
| velvet seats and headboards (turned grey, tinted) | `assets/understudy/textures-s/velour_velvet/` | https://polyhaven.com/a/velour_velvet | colormass, Rico Cilliers | CC0 1.0 |
| leather and vinyl seats (turned grey, tinted) | `assets/understudy/textures-s/acg_Leather027/` | https://ambientcg.com/view?id=Leather027 | ambientCG (Lennart Demes) | CC0 1.0 |
| brushed steel (lift doors, kitchens) | `assets/understudy/textures-s/acg_Metal009/` | https://ambientcg.com/view?id=Metal009 | ambientCG (Lennart Demes) | CC0 1.0 |
| laundromat rubber floor | `assets/understudy/textures-s/rubber_tiles/` | https://polyhaven.com/a/rubber_tiles | Amal Kumar | CC0 1.0 |
| garage asphalt | `assets/city/streets/asphalt_02.jpg` | https://polyhaven.com/a/asphalt_02 | Rob Tuytel | CC0 1.0 |
| granite lobby floors | `assets/city/streets/granite_tile.jpg` | https://polyhaven.com/a/granite_tile | Charlotte Baglioni | CC0 1.0 |

Committed for the interiors: code only, plus the seven assignment files (4.1 MB of JSON, rules and seeds, no geometry).
three.js 0.160 (MIT) and its RoomEnvironment and RoundedBoxGeometry add-ons load from jsDelivr as in the game.
