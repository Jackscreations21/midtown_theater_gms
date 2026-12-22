# The city: third-party assets

Each piece of the city work credits what it uses under its own heading.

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
