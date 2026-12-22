# assets/street/ — credits

`fill-atlas.jpg` (2048 x 1024) is the material atlas of THE STREET'S FILL in `midtown.html` (the infill between the Van Wezel
and Carol Morsani Hall, the pavements' furniture). It is built by `tools/street-fill-atlas.py` from the maps below, shrunk to
448 / 224 px squares with a wrap-around gutter; the leaves, bark, concrete, soil, awning stripes, window rooms and drain grate in
it are drawn by that script (the project's own). The lettering (shop signs, bills, banners, fingerposts) is drawn by the page
at load from its own data: text only, the halls' current shows as their marquees name them.

| Map in the atlas | Source | Author | Licence | Taken |
|---|---|---|---|---|
| brick | https://polyhaven.com/a/red_brick_03 (diffuse, 1k JPG) | Rob Tuytel (Poly Haven) | CC0 1.0 | 2026-12-21, 0.69 MB, not kept |
| sandstone | https://polyhaven.com/a/white_sandstone_blocks_02 (diffuse, 1k JPG) | Rob Tuytel (Poly Haven) | CC0 1.0 | 2026-12-21, 0.91 MB, not kept |
| plaster | https://polyhaven.com/a/painted_plaster_wall (diffuse, 1k JPG) | Amal Kumar (Poly Haven) | CC0 1.0 | 2026-12-21, 0.69 MB, not kept |
| painted wood | `assets/understudy/textures/acg_PaintedWood006B/` (https://ambientcg.com/view?id=PaintedWood006B) | ambientCG (Lennart Demes) | CC0 1.0 | already in the repository |
| black planks | `assets/understudy/textures/black_painted_planks/` (https://polyhaven.com/a/black_painted_planks) | Dimitrios Savva | CC0 1.0 | already in the repository |
| brushed steel | `assets/understudy/textures/acg_Metal009/` (https://ambientcg.com/view?id=Metal009) | ambientCG (Lennart Demes) | CC0 1.0 | already in the repository |
| plywood | `assets/understudy/textures/plywood/` (https://polyhaven.com/a/plywood) | Rob Tuytel | CC0 1.0 | already in the repository |

The three Poly Haven diffuse maps were downloaded only to build the atlas (2.3 MB in all); to rebuild it, fetch them again and
run `python tools/street-fill-atlas.py <their folder>`.
