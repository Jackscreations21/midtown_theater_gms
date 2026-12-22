# assets/city/ — credits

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

## People

Used by `assets/city/people.js` (the preview page `city-people.html`; not in the game yet). Design and costs:
`docs/city-people.md`. Downloaded 2026-12-22 from Quaternius's own itch.io pages (quaternius.com links there), the free
**Standard** tier, through "No thanks, just take me to the downloads" — no account, no payment, no email. Each zip went to
its own empty folder outside the repository; only what the game draws was kept, shrunk, as listed below.

| File | What | Source | Author | Licence | Size |
|---|---|---|---|---|---|
| `people/people.glb` | The two base bodies (Superhero_Female / _Male, the free tier's two), their eyes and brows, the six hair pieces (Long, Buns, BuzzedFemale, Buzzed, SimpleParted, Beard), each at three levels (as authored; ~2.2k; ~0.46k tris for the bodies), on the 65-joint UE5-style skeleton. No materials, no images. Made by `tools/city-people-build.py` (Blender 5.2, Decimate collapse) | https://quaternius.itch.io/universal-base-characters — `Universal Base Characters[Standard].zip` (122 MB) | Quaternius | CC0 1.0 | 2.1 MB |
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

