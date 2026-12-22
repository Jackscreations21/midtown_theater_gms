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

