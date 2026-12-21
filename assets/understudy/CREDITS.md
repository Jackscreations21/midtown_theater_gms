# The Understudy - third-party assets

> **Kept in the repository:** of the models listed below, only `metal_office_desk` and `plastic_monobloc_chair_01` are used by the scenery and kept. The other model entries record what was evaluated and then removed (2026-12-19) to keep the repository small. Of the texture sets, seven were never used and were removed on 2026-12-20 (code review): `acg_DiamondPlate008A`, `blue_metal_plate`, `corrugated_iron`, `garage_floor`, `hangar_concrete_floor`, `oriented_strand_board`, `red_brick`, and `acg_SheetMetal001`'s Opacity map; their rows stay below as the record. Every other texture set is kept and used.
>
> **2026-12-20 asset pass:** more models (Poly Haven, Kenney) and texture sets (ambientCG, Poly Haven) were added for the lobby, backstage, winter dressing and band surfaces. They are listed in the "Added 2026-12-20" section at the end. They are in the repository but **not yet used** by the scenery. Remove any that stay unused once wiring is done.

Every file under `assets/understudy/models/` and `assets/understudy/textures/` is **CC0 1.0 Universal** (public domain dedication, https://creativecommons.org/publicdomain/zero/1.0/). No attribution is legally required; it is given here anyway.

- Poly Haven licence: https://polyhaven.com/license (all assets CC0)
- ambientCG licence: https://docs.ambientcg.com/license/ (all assets CC0)

Machine-readable copy: `assets/understudy/models/manifest.json`. Fetched 2026-12-19 at 1K (2K for three hero floor/deck surfaces).

`textures-s/` is derived from the credited originals below (the same CC0 / CC-BY images, shrunk to the size the page draws them
and, for the ambientCG sets, their AO / roughness / metalness packed into one image); regenerate it with
`python tools/presize-textures.py` (`--check` lists what is stale). The originals stay here unchanged.

## Models (Poly Haven, glTF 2.0 + .bin + JPG textures, Y-up, metres)

| File | What | Source | Author | Licence | Size | Triangles | Bounds W x H x D (m) |
|---|---|---|---|---|---|---|---|
| `models/Megaphone_01/Megaphone_01.gltf` | Megaphone 01 | https://polyhaven.com/a/Megaphone_01 | Ethan Simon-Law | CC0 1.0 | 0.78 MB | 15814 | 0.37 x 0.30 x 0.23 |
| `models/WetFloorSign_01/WetFloorSign_01.gltf` | Wet Floor Sign 01 | https://polyhaven.com/a/WetFloorSign_01 | Fran Calvente | CC0 1.0 | 0.27 MB | 228 | 0.30 x 0.63 x 0.36 |
| `models/cardboard_box_01/cardboard_box_01.gltf` | Cardboard Box 01 | https://polyhaven.com/a/cardboard_box_01 | Rahul Chaudhary | CC0 1.0 | 2.17 MB | 16952 | 0.39 x 0.34 x 0.52 |
| `models/clipboard/clipboard.gltf` | Clipboard | https://polyhaven.com/a/clipboard | ProgrammerOnCoffee | CC0 1.0 | 1.79 MB | 6176 | 0.23 x 0.04 x 0.34 |
| `models/desk_lamp_arm_01/desk_lamp_arm_01.gltf` | Desk Lamp Arm 01 | https://polyhaven.com/a/desk_lamp_arm_01 | Yann Kervran, Kuutti Siitonen | CC0 1.0 | 2.88 MB | 24102 | 0.20 x 0.89 x 0.61 |
| `models/flood_lights/flood_lights.gltf` | Flood Lights | https://polyhaven.com/a/flood_lights | James Ray Cock | CC0 1.0 | 6.88 MB | 76868 | 4.61 x 1.81 x 2.11 |
| `models/folding_wooden_stool/folding_wooden_stool.gltf` | Folding Wooden Stool | https://polyhaven.com/a/folding_wooden_stool | Ulan Cabanilla | CC0 1.0 | 2.27 MB | 6324 | 0.53 x 0.44 x 0.55 |
| `models/hand_truck/hand_truck.gltf` | Hand Truck | https://polyhaven.com/a/hand_truck | Mutanzom3D | CC0 1.0 | 3.18 MB | 13220 | 0.59 x 1.40 x 0.69 |
| `models/hanging_industrial_lamp/hanging_industrial_lamp.gltf` | Hanging Industrial Lamp | https://polyhaven.com/a/hanging_industrial_lamp | Kuutti Siitonen | CC0 1.0 | 3.24 MB | 9530 | 0.55 x 1.35 x 0.55 |
| `models/korean_fire_extinguisher_01/korean_fire_extinguisher_01.gltf` | Korean Fire Extinguisher 01 | https://polyhaven.com/a/korean_fire_extinguisher_01 | UM JOORIN | CC0 1.0 | 1.62 MB | 9913 | 0.28 x 0.66 x 0.37 |
| `models/ladder_sectioned_01/ladder_sectioned_01.gltf` | Ladder Sectioned 01 | https://polyhaven.com/a/ladder_sectioned_01 | MP | CC0 1.0 | 2.57 MB | 29140 | 0.66 x 2.13 x 0.18 |
| `models/metal_office_desk/metal_office_desk.gltf` | Metal Office Desk | https://polyhaven.com/a/metal_office_desk | Ulan Cabanilla | CC0 1.0 | 1.61 MB | 6898 | 2.00 x 0.79 x 0.95 |
| `models/metal_tool_chest/metal_tool_chest.gltf` | Metal Tool Chest | https://polyhaven.com/a/metal_tool_chest | Yann Kervran, John Hutcheson | CC0 1.0 | 2.36 MB | 13360 | 0.69 x 0.65 x 0.41 |
| `models/mounted_fluorescent_lights/mounted_fluorescent_lights.gltf` | Mounted Fluorescent Lights | https://polyhaven.com/a/mounted_fluorescent_lights | Ulan Cabanilla | CC0 1.0 | 1.86 MB | 17820 | 0.91 x 0.04 x 0.65 |
| `models/old_military_crate/old_military_crate.gltf` | Old Military Crate | https://polyhaven.com/a/old_military_crate | Jack Mava | CC0 1.0 | 2.50 MB | 20952 | 1.81 x 0.30 x 0.98 |
| `models/plastic_monobloc_chair_01/plastic_monobloc_chair_01.gltf` | Plastic Monobloc Chair 01 | https://polyhaven.com/a/plastic_monobloc_chair_01 | Kuutti Siitonen | CC0 1.0 | 1.95 MB | 3356 | 0.64 x 0.88 x 0.63 |
| `models/portable_generator/portable_generator.gltf` | Portable Generator | https://polyhaven.com/a/portable_generator | James Ray Cock | CC0 1.0 | 3.43 MB | 26419 | 0.82 x 0.58 x 0.56 |
| `models/portable_searchlight/portable_searchlight.gltf` | Portable Searchlight | https://polyhaven.com/a/portable_searchlight | Elijah Cragg | CC0 1.0 | 1.93 MB | 18802 | 0.17 x 0.18 x 0.25 |
| `models/power_box_01/power_box_01.gltf` | Power Box 01 | https://polyhaven.com/a/power_box_01 | Rico Cilliers, Yann Kervran | CC0 1.0 | 2.73 MB | 21272 | 0.46 x 0.50 x 0.40 |
| `models/rollershutter_door/rollershutter_door.gltf` | Rollershutter Door | https://polyhaven.com/a/rollershutter_door | MP | CC0 1.0 | 2.34 MB | 1104 | 3.08 x 2.40 x 0.30 |
| `models/steel_frame_shelves_01/steel_frame_shelves_01.gltf` | Steel Frame Shelves 01 | https://polyhaven.com/a/steel_frame_shelves_01 | James Ray Cock | CC0 1.0 | 1.60 MB | 4348 | 10.97 x 21.41 x 5.02 |
| `models/tool_cart/tool_cart.gltf` | Tool Cart | https://polyhaven.com/a/tool_cart | Savva Zakharov | CC0 1.0 | 3.17 MB | 29394 | 1.27 x 0.96 x 0.75 |
| `models/wooden_crate_01/wooden_crate_01.gltf` | Wooden Crate 01 | https://polyhaven.com/a/wooden_crate_01 | James Ray Cock | CC0 1.0 | 2.28 MB | 6576 | 0.82 x 0.35 x 0.41 |
| `models/wooden_crate_02/wooden_crate_02.gltf` | Wooden Crate 02 | https://polyhaven.com/a/wooden_crate_02 | James Ray Cock, Jurita Burger | CC0 1.0 | 2.24 MB | 5176 | 0.53 x 0.46 x 1.17 |
| `models/wooden_ladder/wooden_ladder.gltf` | Wooden Ladder | https://polyhaven.com/a/wooden_ladder | Miroslav Turura | CC0 1.0 | 2.59 MB | 8492 | 0.96 x 1.33 x 0.50 |
| `models/worn_metal_rack/worn_metal_rack.gltf` | Worn Metal Rack | https://polyhaven.com/a/worn_metal_rack | Luca B | CC0 1.0 | 2.01 MB | 6372 | 0.92 x 1.90 x 0.60 |

Notes:
- `steel_frame_shelves_01` is authored at 10x scale in the glTF (real size 1.10 x 2.14 x 0.50 m): load with `scale.setScalar(0.1)`.
- `flood_lights`, `hanging_industrial_lamp`, `portable_generator`, `rollershutter_door` use KHR_materials_emissive_strength / transmission / specular / ior (optional extensions; r128 ignores the ones it does not know, nothing is *required*).
- Model textures are 1K JPG (diff, nor_gl, arm = AO/Roughness/Metalness packed R/G/B).

## Textures (PBR sets)

| Folder | What / suggested use | Source | Author | Licence | Resolution | Size |
|---|---|---|---|---|---|---|
| `textures/acg_Bricks088/` | concrete/cinder block wall (paint by tint) | https://ambientcg.com/view?id=Bricks088 | ambientCG (Lennart Demes) | CC0 1.0 | 1024x1024 | 5.14 MB |
| `textures/acg_DiamondPlate008A/` | clean aluminium diamond plate tread (case trim, ramps) | https://ambientcg.com/view?id=DiamondPlate008A | ambientCG (Lennart Demes) | CC0 1.0 | 1024x1024 | 4.29 MB |
| `textures/acg_Metal009/` | brushed steel | https://ambientcg.com/view?id=Metal009 | ambientCG (Lennart Demes) | CC0 1.0 | 1024x1024 | 1.92 MB |
| `textures/acg_Rubber004/` | black rubber: cable jackets, mats, flooring | https://ambientcg.com/view?id=Rubber004 | ambientCG (Lennart Demes) | CC0 1.0 | 1024x1024 | 4.06 MB |
| `textures/acg_SheetMetal001/` | perforated metal: speaker grilles, truss-cover panels (has Opacity map) | https://ambientcg.com/view?id=SheetMetal001 | ambientCG (Lennart Demes) | CC0 1.0 | 1024x1024 | 3.30 MB |
| `textures/acg_Snow014/` | frosted white surface: rink ice stand-in | https://ambientcg.com/view?id=Snow014 | ambientCG (Lennart Demes) | CC0 1.0 | 1024x1024 | 3.60 MB |
| `textures/black_painted_planks/` | scuffed black-painted stage deck / risers (hero, 2K) | https://polyhaven.com/a/black_painted_planks | Dimitrios Savva | CC0 1.0 | 2048x2048 | 7.73 MB |
| `textures/blue_metal_plate/` | painted steel panels (tintable) | https://polyhaven.com/a/blue_metal_plate | Rob Tuytel | CC0 1.0 | 1024x1024 | 1.05 MB |
| `textures/corrugated_iron/` | galvanised corrugated steel | https://polyhaven.com/a/corrugated_iron | Jenelle van Heerden, Dimitrios Savva | CC0 1.0 | 1024x1024 | 1.99 MB |
| `textures/dirty_carpet/` | dressing-room carpet | https://polyhaven.com/a/dirty_carpet | Rohit Seervi | CC0 1.0 | 1024x1024 | 3.12 MB |
| `textures/garage_floor/` | arena concrete floor (hero, 2K) | https://polyhaven.com/a/garage_floor | Jenelle van Heerden | CC0 1.0 | 2048x2048 | 8.16 MB |
| `textures/hangar_concrete_floor/` | concrete floor alt | https://polyhaven.com/a/hangar_concrete_floor | Dimitrios Savva | CC0 1.0 | 1024x1024 | 2.09 MB |
| `textures/hessian_230/` | canvas/burlap banners, scenic cloth | https://polyhaven.com/a/hessian_230 | colormass, Rico Cilliers | CC0 1.0 | 1024x1018 | 3.23 MB |
| `textures/metal_plate/` | diamond plate, worn green paint | https://polyhaven.com/a/metal_plate | Rob Tuytel | CC0 1.0 | 1024x1024 | 2.47 MB |
| `textures/oriented_strand_board/` | OSB backstage walls, crate lids | https://polyhaven.com/a/oriented_strand_board | Dimitrios Savva | CC0 1.0 | 1024x1024 | 3.05 MB |
| `textures/painted_metal_shutter/` | roll-up door / shutter surface | https://polyhaven.com/a/painted_metal_shutter | Dario Barresi, Rico Cilliers, Charlotte Baglioni | CC0 1.0 | 1024x1024 | 1.96 MB |
| `textures/plywood/` | flats backs, cases, platforms | https://polyhaven.com/a/plywood | Rob Tuytel | CC0 1.0 | 1024x1024 | 2.43 MB |
| `textures/red_brick/` | brick walls | https://polyhaven.com/a/red_brick | Rob Tuytel | CC0 1.0 | 1024x1024 | 2.52 MB |
| `textures/rubber_tiles/` | rubber matting (rink-side walkways) | https://polyhaven.com/a/rubber_tiles | Amal Kumar | CC0 1.0 | 1024x1024 | 1.47 MB |
| `textures/velour_velvet/` | curtain / velour (red - multiply to black for masking) | https://polyhaven.com/a/velour_velvet | colormass, Rico Cilliers | CC0 1.0 | 1024x985 | 2.56 MB |
| `textures/wood_floor_worn/` | stage floor (hero, 2K) | https://polyhaven.com/a/wood_floor_worn | Dimitrios Savva | CC0 1.0 | 2048x2048 | 8.37 MB |

Map conventions: Poly Haven `*_diff` sRGB colour, `*_nor_gl` OpenGL normal, `*_arm` AO(R)/Roughness(G)/Metalness(B). ambientCG `*_Color`, `*_NormalGL`, `*_Roughness`, `*_Metalness`, `*_AmbientOcclusion`, `*_Opacity`. ambientCG zips also held .blend/.usdc/.mtlx/.tres/displacement/DirectX-normal files: not kept.

## Added 2026-12-20 (lobby, backstage, winter and band-surface pass)

Fetched 2026-12-20. Licences checked on the source the same day: https://polyhaven.com/license ("all assets CC0"), https://docs.ambientcg.com/license/ (CC0 1.0), and each kenney.nl asset page ("CC0 License") plus the pack's own `License.txt` (Creative Commons Zero, CC0). Kenney downloads used the site's "Continue without donating" link; no account, no payment.

### Models: Poly Haven (glTF 2.0 + .bin + 1K JPG, Y-up, metres)

| File | What | Source | Author | Licence | Size | Triangles | Bounds W x H x D (m) | Suggested use |
|---|---|---|---|---|---|---|---|---|
| `models/BarberShopChair_01/BarberShopChair_01.gltf` | Barber Shop Chair 01 | https://polyhaven.com/a/BarberShopChair_01 | Fernando Quinn | CC0 1.0 | 0.88 MB | 4280 | 0.76 x 1.49 x 1.33 | dressing-room make-up chair |
| `models/CashRegister_01/CashRegister_01.gltf` | Cash Register 01 | https://polyhaven.com/a/CashRegister_01 | Joe Seabuhr | CC0 1.0 | 1.04 MB | 9927 | 0.60 x 0.62 x 0.62 | lobby bar / box office till |
| `models/Chandelier_02/Chandelier_02.gltf` | Chandelier 02 | https://polyhaven.com/a/Chandelier_02 | Kirill Sannikov | CC0 1.0 | 1.18 MB | 21514 | 0.68 x 0.85 x 0.62 | lobby chandelier (21.5k tris: one or two only) |
| `models/Sofa_01/Sofa_01.gltf` | Sofa 01 | https://polyhaven.com/a/Sofa_01 | Kirill Sannikov | CC0 1.0 | 0.52 MB | 4101 | 1.57 x 0.80 x 0.66 | green room sofa |
| `models/Television_01/Television_01.gltf` | Television 01 | https://polyhaven.com/a/Television_01 | Gabriel Radić | CC0 1.0 | 0.53 MB | 1918 | 0.60 x 0.46 x 0.47 | backstage show-relay monitor (CRT) |
| `models/Ukulele_01/Ukulele_01.gltf` | Ukulele 01 | https://polyhaven.com/a/Ukulele_01 | Joseph Burgan | CC0 1.0 | 0.81 MB | 8912 | 0.18 x 0.53 x 0.05 | only stringed instrument on Poly Haven; band dressing / prop |
| `models/bar_chair_round_01/bar_chair_round_01.gltf` | Bar Chair Round 01 | https://polyhaven.com/a/bar_chair_round_01 | Dairon Sanchez | CC0 1.0 | 2.81 MB | 14373 | 0.48 x 0.75 x 0.49 | lobby bar stool |
| `models/brass_goblets/brass_goblets.gltf` | Brass Goblets | https://polyhaven.com/a/brass_goblets | Tina | CC0 1.0 | 4.78 MB | 9600 | 0.45 x 0.27 x 0.30 | lobby bar / prop table goblets |
| `models/desk_lamp_arm_01/desk_lamp_arm_01.gltf` | Desk Lamp Arm 01 | https://polyhaven.com/a/desk_lamp_arm_01 | Yann Kervran, Kuutti Siitonen | CC0 1.0 | 2.88 MB | 24102 | 0.20 x 0.89 x 0.61 | stage-manager desk / prop table lamp |
| `models/hanging_picture_frame_01/hanging_picture_frame_01.gltf` | Hanging Picture Frame 01 | https://polyhaven.com/a/hanging_picture_frame_01 | James Ray Cock | CC0 1.0 | 0.49 MB | 2586 | 0.59 x 0.84 x 0.02 | lobby poster frame (portrait; swap the picture texture) |
| `models/hanging_picture_frame_02/hanging_picture_frame_02.gltf` | Hanging Picture Frame 02 | https://polyhaven.com/a/hanging_picture_frame_02 | James Ray Cock | CC0 1.0 | 0.70 MB | 3678 | 0.75 x 0.50 x 0.03 | lobby poster frame (landscape) |
| `models/lightbulb_01/lightbulb_01.gltf` | Lightbulb 01 | https://polyhaven.com/a/lightbulb_01 | Josh Dean | CC0 1.0 | 1.94 MB | 4372 | 0.06 x 0.10 x 0.06 | make-up mirror bulbs (4.4k tris each: instance or use a sphere stand-in beyond 4-6) |
| `models/office_notepads/office_notepads.gltf` | Office Notepads | https://polyhaven.com/a/office_notepads | Ulan Cabanilla | CC0 1.0 | 1.33 MB | 666 | 1.10 x 0.02 x 0.66 | stage-manager desk paperwork |
| `models/ornate_mirror_01/ornate_mirror_01.gltf` | Ornate Mirror 01 | https://polyhaven.com/a/ornate_mirror_01 | James Ray Cock | CC0 1.0 | 0.68 MB | 14246 | 0.49 x 0.74 x 0.03 | dressing-room mirror (ring with lightbulb_01 for a bulb mirror) |
| `models/painted_wooden_cabinet/painted_wooden_cabinet.gltf` | Painted Wooden Cabinet | https://polyhaven.com/a/painted_wooden_cabinet | Kirill Sannikov | CC0 1.0 | 1.86 MB | 2227 | 1.20 x 1.18 x 0.62 | dressing-room cabinet |
| `models/side_table_01/side_table_01.gltf` | Side Table 01 | https://polyhaven.com/a/side_table_01 | James Ray Cock | CC0 1.0 | 0.51 MB | 2756 | 0.55 x 0.55 x 0.45 | dressing-room side table |
| `models/standing_chalkboard_01/standing_chalkboard_01.gltf` | Standing Chalkboard 01 | https://polyhaven.com/a/standing_chalkboard_01 | ParzivalCG | CC0 1.0 | 2.62 MB | 2372 | 0.92 x 1.51 x 0.76 | lobby A-frame sign |
| `models/standing_picture_frame_01/standing_picture_frame_01.gltf` | Standing Picture Frame 01 | https://polyhaven.com/a/standing_picture_frame_01 | James Ray Cock | CC0 1.0 | 0.69 MB | 1634 | 0.10 x 0.25 x 0.20 | dressing-room photo frame |
| `models/stationery_supplies/stationery_supplies.gltf` | Stationery Supplies | https://polyhaven.com/a/stationery_supplies | Mateusz Sadek | CC0 1.0 | 1.99 MB | 4412 | 0.30 x 0.16 x 0.08 | prop table / SM desk |
| `models/vintage_suitcase/vintage_suitcase.gltf` | Vintage Suitcase | https://polyhaven.com/a/vintage_suitcase | Maximilian Schuster | CC0 1.0 | 4.29 MB | 16474 | 1.61 x 0.57 x 0.24 | costume trunk / prop table |
| `models/wall_clock/wall_clock.gltf` | Wall Clock | https://polyhaven.com/a/wall_clock | PierreB3D | CC0 1.0 | 1.56 MB | 3658 | 0.32 x 0.32 x 0.05 | backstage wall clock |
| `models/wine_bottles_01/wine_bottles_01.gltf` | Wine Bottles 01 | https://polyhaven.com/a/wine_bottles_01 | Rico Cilliers, Jurita Burger | CC0 1.0 | 4.02 MB | 28848 | 0.68 x 0.33 x 0.08 | lobby bar bottles (4 labelled bottles lying, 28.8k tris) |
| `models/wooden_display_shelves_01/wooden_display_shelves_01.gltf` | Wooden Display Shelves 01 | https://polyhaven.com/a/wooden_display_shelves_01 | James Ray Cock | CC0 1.0 | 0.47 MB | 3174 | 0.37 x 1.56 x 1.08 | lobby merch shelves |

### Models: Kenney (GLB, low-poly, flat colour)

Kenney: Furniture Kit 2.0 (https://kenney.nl/assets/furniture-kit), Holiday Kit 2.0 (https://kenney.nl/assets/holiday-kit), Food Kit 2.0 (https://kenney.nl/assets/food-kit). Author: Kenney (www.kenney.nl). Licence: CC0 1.0. Only the listed GLBs (and the shared `Textures/colormap.png` palette for holiday/food) were kept; OBJ/FBX/DAE/STL/previews were not.

| File | Source | Licence | Size | Triangles | Bounds W x H x D (Kenney units) |
|---|---|---|---|---|---|
| `models/kenney_food/bottle-oil.glb` | https://kenney.nl/assets/food-kit | CC0 1.0 | 21 KB | 96 | 0.14 x 0.62 x 0.14 |
| `models/kenney_food/candy-bar.glb` | https://kenney.nl/assets/food-kit | CC0 1.0 | 18 KB | 72 | 0.29 x 0.07 x 0.07 |
| `models/kenney_food/chocolate.glb` | https://kenney.nl/assets/food-kit | CC0 1.0 | 23 KB | 140 | 0.29 x 0.03 x 0.15 |
| `models/kenney_food/cocktail.glb` | https://kenney.nl/assets/food-kit | CC0 1.0 | 25 KB | 144 | 0.26 x 0.51 x 0.36 |
| `models/kenney_food/cup-coffee.glb` | https://kenney.nl/assets/food-kit | CC0 1.0 | 19 KB | 108 | 0.22 x 0.14 x 0.29 |
| `models/kenney_food/cup-saucer.glb` | https://kenney.nl/assets/food-kit | CC0 1.0 | 19 KB | 116 | 0.36 x 0.04 x 0.36 |
| `models/kenney_food/frappe.glb` | https://kenney.nl/assets/food-kit | CC0 1.0 | 33 KB | 320 | 0.25 x 0.50 x 0.25 |
| `models/kenney_food/glass-wine.glb` | https://kenney.nl/assets/food-kit | CC0 1.0 | 35 KB | 232 | 0.23 x 0.50 x 0.20 |
| `models/kenney_food/glass.glb` | https://kenney.nl/assets/food-kit | CC0 1.0 | 15 KB | 44 | 0.16 x 0.28 x 0.18 |
| `models/kenney_food/ice-cream-cup.glb` | https://kenney.nl/assets/food-kit | CC0 1.0 | 19 KB | 68 | 0.20 x 0.18 x 0.23 |
| `models/kenney_food/mug.glb` | https://kenney.nl/assets/food-kit | CC0 1.0 | 31 KB | 232 | 0.34 x 0.27 x 0.28 |
| `models/kenney_food/plate.glb` | https://kenney.nl/assets/food-kit | CC0 1.0 | 19 KB | 140 | 0.89 x 0.09 x 0.89 |
| `models/kenney_food/soda-bottle.glb` | https://kenney.nl/assets/food-kit | CC0 1.0 | 22 KB | 100 | 0.18 x 0.58 x 0.16 |
| `models/kenney_food/soda-can.glb` | https://kenney.nl/assets/food-kit | CC0 1.0 | 27 KB | 164 | 0.23 x 0.35 x 0.23 |
| `models/kenney_food/soda-glass.glb` | https://kenney.nl/assets/food-kit | CC0 1.0 | 24 KB | 124 | 0.26 x 0.41 x 0.30 |
| `models/kenney_furniture/bathroomMirror.glb` | https://kenney.nl/assets/furniture-kit | CC0 1.0 | 7 KB | 72 | 0.30 x 0.43 x 0.14 |
| `models/kenney_furniture/bookcaseOpen.glb` | https://kenney.nl/assets/furniture-kit | CC0 1.0 | 18 KB | 320 | 0.40 x 0.88 x 0.25 |
| `models/kenney_furniture/books.glb` | https://kenney.nl/assets/furniture-kit | CC0 1.0 | 7 KB | 62 | 0.15 x 0.10 x 0.09 |
| `models/kenney_furniture/chairDesk.glb` | https://kenney.nl/assets/furniture-kit | CC0 1.0 | 39 KB | 588 | 0.34 x 0.61 x 0.31 |
| `models/kenney_furniture/coatRack.glb` | https://kenney.nl/assets/furniture-kit | CC0 1.0 | 10 KB | 132 | 0.45 x 0.28 x 0.13 |
| `models/kenney_furniture/coatRackStanding.glb` | https://kenney.nl/assets/furniture-kit | CC0 1.0 | 13 KB | 190 | 0.27 x 0.77 x 0.27 |
| `models/kenney_furniture/computerKeyboard.glb` | https://kenney.nl/assets/furniture-kit | CC0 1.0 | 3 KB | 32 | 0.28 x 0.03 x 0.12 |
| `models/kenney_furniture/computerScreen.glb` | https://kenney.nl/assets/furniture-kit | CC0 1.0 | 6 KB | 72 | 0.39 x 0.29 x 0.10 |
| `models/kenney_furniture/kitchenBar.glb` | https://kenney.nl/assets/furniture-kit | CC0 1.0 | 6 KB | 76 | 0.43 x 0.42 x 0.21 |
| `models/kenney_furniture/kitchenBarEnd.glb` | https://kenney.nl/assets/furniture-kit | CC0 1.0 | 11 KB | 152 | 0.10 x 0.42 x 0.21 |
| `models/kenney_furniture/kitchenCoffeeMachine.glb` | https://kenney.nl/assets/furniture-kit | CC0 1.0 | 13 KB | 166 | 0.19 x 0.18 x 0.24 |
| `models/kenney_furniture/lampRoundTable.glb` | https://kenney.nl/assets/furniture-kit | CC0 1.0 | 7 KB | 76 | 0.15 x 0.31 x 0.18 |
| `models/kenney_furniture/lampSquareFloor.glb` | https://kenney.nl/assets/furniture-kit | CC0 1.0 | 6 KB | 60 | 0.12 x 0.86 x 0.12 |
| `models/kenney_furniture/lampSquareTable.glb` | https://kenney.nl/assets/furniture-kit | CC0 1.0 | 6 KB | 60 | 0.12 x 0.29 x 0.12 |
| `models/kenney_furniture/loungeSofa.glb` | https://kenney.nl/assets/furniture-kit | CC0 1.0 | 10 KB | 128 | 0.98 x 0.46 x 0.41 |
| `models/kenney_furniture/pottedPlant.glb` | https://kenney.nl/assets/furniture-kit | CC0 1.0 | 8 KB | 60 | 0.21 x 0.65 x 0.24 |
| `models/kenney_furniture/radio.glb` | https://kenney.nl/assets/furniture-kit | CC0 1.0 | 25 KB | 432 | 0.32 x 0.23 x 0.10 |
| `models/kenney_furniture/rugRectangle.glb` | https://kenney.nl/assets/furniture-kit | CC0 1.0 | 3 KB | 28 | 1.57 x 0.01 x 0.92 |
| `models/kenney_furniture/sideTable.glb` | https://kenney.nl/assets/furniture-kit | CC0 1.0 | 9 KB | 118 | 0.53 x 0.38 x 0.22 |
| `models/kenney_furniture/speaker.glb` | https://kenney.nl/assets/furniture-kit | CC0 1.0 | 16 KB | 228 | 0.15 x 0.64 x 0.15 |
| `models/kenney_furniture/speakerSmall.glb` | https://kenney.nl/assets/furniture-kit | CC0 1.0 | 15 KB | 220 | 0.15 x 0.30 x 0.13 |
| `models/kenney_furniture/stoolBar.glb` | https://kenney.nl/assets/furniture-kit | CC0 1.0 | 12 KB | 176 | 0.27 x 0.43 x 0.23 |
| `models/kenney_furniture/tableCloth.glb` | https://kenney.nl/assets/furniture-kit | CC0 1.0 | 10 KB | 144 | 0.84 x 0.33 x 0.45 |
| `models/kenney_furniture/televisionModern.glb` | https://kenney.nl/assets/furniture-kit | CC0 1.0 | 6 KB | 72 | 0.69 x 0.46 x 0.13 |
| `models/kenney_furniture/trashcan.glb` | https://kenney.nl/assets/furniture-kit | CC0 1.0 | 6 KB | 68 | 0.21 x 0.43 x 0.23 |
| `models/kenney_holiday/candy-cane-red.glb` | https://kenney.nl/assets/holiday-kit | CC0 1.0 | 21 KB | 84 | 0.30 x 0.45 x 0.10 |
| `models/kenney_holiday/lantern-hanging.glb` | https://kenney.nl/assets/holiday-kit | CC0 1.0 | 29 KB | 152 | 0.42 x 0.67 x 0.42 |
| `models/kenney_holiday/lights-colored.glb` | https://kenney.nl/assets/holiday-kit | CC0 1.0 | 91 KB | 760 | 1.01 x 0.32 x 0.06 |
| `models/kenney_holiday/lights-green.glb` | https://kenney.nl/assets/holiday-kit | CC0 1.0 | 91 KB | 760 | 1.01 x 0.32 x 0.06 |
| `models/kenney_holiday/lights-red.glb` | https://kenney.nl/assets/holiday-kit | CC0 1.0 | 91 KB | 760 | 1.01 x 0.32 x 0.06 |
| `models/kenney_holiday/nutcracker.glb` | https://kenney.nl/assets/holiday-kit | CC0 1.0 | 87 KB | 812 | 0.55 x 1.08 x 0.35 |
| `models/kenney_holiday/present-a-cube.glb` | https://kenney.nl/assets/holiday-kit | CC0 1.0 | 32 KB | 238 | 0.45 x 0.57 x 0.45 |
| `models/kenney_holiday/present-a-rectangle.glb` | https://kenney.nl/assets/holiday-kit | CC0 1.0 | 32 KB | 238 | 0.65 x 0.42 x 0.45 |
| `models/kenney_holiday/present-a-round.glb` | https://kenney.nl/assets/holiday-kit | CC0 1.0 | 32 KB | 238 | 0.55 x 0.57 x 0.55 |
| `models/kenney_holiday/present-b-cube.glb` | https://kenney.nl/assets/holiday-kit | CC0 1.0 | 34 KB | 238 | 0.45 x 0.47 x 0.45 |
| `models/kenney_holiday/present-b-rectangle.glb` | https://kenney.nl/assets/holiday-kit | CC0 1.0 | 34 KB | 238 | 0.65 x 0.47 x 0.45 |
| `models/kenney_holiday/snowflake-a.glb` | https://kenney.nl/assets/holiday-kit | CC0 1.0 | 37 KB | 284 | 0.35 x 0.40 x 0.09 |
| `models/kenney_holiday/snowflake-b.glb` | https://kenney.nl/assets/holiday-kit | CC0 1.0 | 31 KB | 212 | 0.37 x 0.40 x 0.09 |
| `models/kenney_holiday/snowflake-c.glb` | https://kenney.nl/assets/holiday-kit | CC0 1.0 | 27 KB | 164 | 0.35 x 0.40 x 0.09 |
| `models/kenney_holiday/snowman.glb` | https://kenney.nl/assets/holiday-kit | CC0 1.0 | 59 KB | 446 | 1.10 x 1.06 x 0.69 |
| `models/kenney_holiday/sock-red.glb` | https://kenney.nl/assets/holiday-kit | CC0 1.0 | 27 KB | 168 | 0.31 x 0.62 x 0.20 |
| `models/kenney_holiday/tree-decorated-snow.glb` | https://kenney.nl/assets/holiday-kit | CC0 1.0 | 98 KB | 810 | 1.25 x 2.29 x 1.25 |
| `models/kenney_holiday/tree-decorated.glb` | https://kenney.nl/assets/holiday-kit | CC0 1.0 | 84 KB | 670 | 1.19 x 2.29 x 1.19 |
| `models/kenney_holiday/wreath-decorated.glb` | https://kenney.nl/assets/holiday-kit | CC0 1.0 | 106 KB | 828 | 0.67 x 0.76 x 0.26 |
| `models/kenney_holiday/wreath.glb` | https://kenney.nl/assets/holiday-kit | CC0 1.0 | 42 KB | 288 | 0.67 x 0.76 x 0.26 |

Kenney notes: `kenney_furniture` GLBs use `KHR_materials_unlit` with flat colours (they render unlit in three.js; swap in `MeshStandardMaterial` of the same colour) and are about half real size (scale ~x2.2). `kenney_food` is oversized (scale ~x0.4). `kenney_holiday` is near real scale. Their style is toy-like next to the Poly Haven scans: best for small, distant or festive dressing (tree, wreaths, presents, light strings).

### Textures (PBR sets, 1K)

| Folder | What / suggested use | Source | Author | Licence | Resolution | Size |
|---|---|---|---|---|---|---|
| `textures/acg_PaintedWood006B/` | scuffed/scratched painted wood: flats, prop tables, crates (tint by colour) | https://ambientcg.com/view?id=PaintedWood006B | ambientCG (Lennart Demes) | CC0 1.0 | 1024x1024 | 4.09 MB |
| `textures/acg_PaintedWood008C/` | dark painted wood: masking flats, black-painted scenery | https://ambientcg.com/view?id=PaintedWood008C | ambientCG (Lennart Demes) | CC0 1.0 | 1024x1024 | 4.12 MB |
| `textures/acg_Metal049C/` | dented rough metal: road-case corners, old cymbal stand bases, bins | https://ambientcg.com/view?id=Metal049C | ambientCG (Lennart Demes) | CC0 1.0 | 1024x1024 | 1.29 MB |
| `textures/acg_Fabric019/` | open fabric weave (has Opacity map): speaker-cabinet grille cloth, scrim | https://ambientcg.com/view?id=Fabric019 | ambientCG (Lennart Demes) | CC0 1.0 | 1024x1024 | 3.40 MB |
| `textures/acg_Fabric079/` | black/grey woven fabric: blacks, costume, drum-riser skirts | https://ambientcg.com/view?id=Fabric079 | ambientCG (Lennart Demes) | CC0 1.0 | 1024x1024 | 3.63 MB |
| `textures/acg_Fabric034/` | grey felt: tables, drum rug, pin boards | https://ambientcg.com/view?id=Fabric034 | ambientCG (Lennart Demes) | CC0 1.0 | 1024x1024 | 3.94 MB |
| `textures/acg_Leather027/` | black leather grain: amp/cabinet tolex, keyboard bench, road-case vinyl | https://ambientcg.com/view?id=Leather027 | ambientCG (Lennart Demes) | CC0 1.0 | 1024x1024 | 2.79 MB |
| `textures/acg_Plastic012B/` | black scratched plastic: road-case laminate, keyboard bodies, mic stands | https://ambientcg.com/view?id=Plastic012B | ambientCG (Lennart Demes) | CC0 1.0 | 1024x1024 | 2.70 MB |
| `textures/acg_Plastic006/` | black glossy plastic: glossy lacquer stand-in (piano / synth / guitar body; tint) | https://ambientcg.com/view?id=Plastic006 | ambientCG (Lennart Demes) | CC0 1.0 | 1024x1024 | 1.71 MB |
| `textures/acg_Carpet015/` | red carpet: lobby / house aisles | https://ambientcg.com/view?id=Carpet015 | ambientCG (Lennart Demes) | CC0 1.0 | 1024x1024 | 5.35 MB |
| `textures/lacquered_cherry_wood/` | glossy lacquered wood: guitar/bass bodies, piano, bar top | https://polyhaven.com/a/lacquered_cherry_wood | Jenelle van Heerden, Rico Cilliers | CC0 1.0 | 1024x1024 | 1.32 MB |
| `textures/rosewood_veneer1/` | rosewood: fretboards, instrument trim | https://polyhaven.com/a/rosewood_veneer1 | Jenelle van Heerden | CC0 1.0 | 1024x1024 | 1.52 MB |
| `textures/distressed_painted_planks/` | scuffed painted planks: backstage walls, flats | https://polyhaven.com/a/distressed_painted_planks | Rob Tuytel | CC0 1.0 | 1024x1024 | 1.16 MB |
| `textures/crepe_satin/` | satin: costumes, curtain lining, tablecloths | https://polyhaven.com/a/crepe_satin | colormass, Rico Cilliers | CC0 1.0 | 1024x1042 | 2.19 MB |
| `textures/poly_wool_herringbone/` | wool herringbone: coats on the coat racks, costumes | https://polyhaven.com/a/poly_wool_herringbone | colormass, Rico Cilliers | CC0 1.0 | 1024x1045 | 3.21 MB |
| `textures/herringbone_parquet/` | lobby parquet floor | https://polyhaven.com/a/herringbone_parquet | Jenelle van Heerden, Sergej Majboroda | CC0 1.0 | 1024x1024 | 1.76 MB |
| `textures/flamed_black_veneer/` | black figured veneer: instrument bodies / piano with a clear-coat (low roughness) | https://polyhaven.com/a/flamed_black_veneer | Jenelle van Heerden | CC0 1.0 | 1024x1024 | 1.28 MB |

ambientCG zips also held .blend/.usdc/.mtlx/.tres/Displacement/NormalDX/preview files: not kept. `acg_Fabric019` keeps its Opacity map (open weave).

### Animation

Superseded by the second pass below.

## Added 2026-12-20 (second pass: animation clips, instruments, make-up and wardrobe)

Approved by the owner on 2026-12-20: the free Quaternius Universal Animation Library downloads (no account, no payment, no email) and CC0-only poly.pizza models. Nothing in this section is used by the scenery or the actors yet.

### Animation: Quaternius Universal Animation Library 1 + 2 (Standard, the free tier)

| File | What | Source | Author | Licence | Size |
|---|---|---|---|---|---|
| `anim/ual-show-clips.glb` | UE5-style skinned mannequin (65 joints) + 27 clips picked from both libraries (in-place versions) | https://quaternius.itch.io/universal-animation-library and https://quaternius.itch.io/universal-animation-library-2 | Quaternius (with Gonzalo Furnier, animator, credited on the UAL 1 page) | CC0 1.0 | 5.81 MB |
| `anim/clips.json` | the same 27 clips baked onto the game's 15-part mannequin by `tools/retarget-anim.py` | derived | - | CC0 1.0 | 0.52 MB |
| `anim/QUATERNIUS-UAL-License.txt` | the packs' own licence file, verbatim | both zips | - | - | 332 B |

Licence checked 2026-12-20: each itch.io page's description ends "Free to use in personal, educational and commercial projects. (CC0 License)", the UAL 1 page's "Asset license" field reads "Creative Commons Zero v1.0 Universal", and each zip's `License.txt` reads "CC0 1.0 Universal (CC0 1.0) Public Domain Dedication". Fetched through itch.io's "No thanks, just take me to the downloads" (name-your-own-price at 0): no account, no payment, no email. Downloaded: `Universal Animation Library[Standard].zip` (15.9 MB) and `Universal Animation Library 2[Standard].zip` (18.7 MB). Only the `Unreal-Godot/*.glb` files, `License.txt` and `README.txt` were extracted; the FBX, `.blend`, setup images and the UAL 2 female mannequin were not kept. The Pro/Source tiers (paid) were not touched. Clip list, lengths and the retarget: `anim/README.md`.

### Models: poly.pizza (GLB, low-poly), CC0 only

Every model below states **"Public Domain (CC0)" / licence "CC0 1.0"** on its poly.pizza page (checked 2026-12-20; "No login required"). CC-BY models were skipped (see the end of this section). Sizes are as authored: many are not in metres, so use the suggested scale (also in `models/manifest.json`).

| File | What | Source | Author | Licence | Size | Triangles | Bounds W x H x D (authored units) | Suggested scale |
|---|---|---|---|---|---|---|---|---|
| `models/pp_guitar_electric/pp_guitar_electric.glb` | electric guitar (lies along +Z) | https://poly.pizza/m/5Fp8gpomrb | Quaternius | CC0 1.0 | 129 KB | 2325 | 0.72 x 0.13 x 1.80 | 0.556 (-> 1.0 m long) |
| `models/pp_mic_stand/pp_mic_stand.glb` | mic on a straight stand, round base | https://poly.pizza/m/yqbacXdPsg | iPoly3D | CC0 1.0 | 61 KB | 1426 | 0.25 x 1.62 x 0.31 | 1.0 (metres) |
| `models/pp_speaker_tall/pp_speaker_tall.glb` | big floor speaker / PA cabinet | https://poly.pizza/m/hG0jIuHdCh | iPoly3D | CC0 1.0 | 39 KB | 990 | 1.29 x 1.69 x 0.91 | 1.0; 0.45 for a 4x12 guitar cab |
| `models/pp_speaker_cab/pp_speaker_cab.glb` | speaker cabinet with horn: amp cab / wedge stood up | https://poly.pizza/m/zOQOThSpuo | iPoly3D | CC0 1.0 | 36 KB | 794 | 0.55 x 0.72 x 0.39 | 1.0 (metres) |
| `models/pp_headphones/pp_headphones.glb` | over-ear headphones | https://poly.pizza/m/PSsWSIAYIL | CreativeTrio | CC0 1.0 | 42 KB | 472 | 0.13 x 0.12 x 0.05 | 1.43 |
| `models/pp_makeup_palette_open/pp_makeup_palette_open.glb` | open eyeshadow palette, mirror lid | https://poly.pizza/m/IBi3fqkxYR | MilkAndBanana | CC0 1.0 | 70 KB | 1761 | 46.4 x 24.3 x 23.5 | 0.0043 (-> 0.20 m) |
| `models/pp_makeup_palette_small/pp_makeup_palette_small.glb` | small open palette (6 pans) | https://poly.pizza/m/uM4MFsAaw4 | MilkAndBanana | CC0 1.0 | 16 KB | 248 | 24.4 x 15.7 x 16.2 | 0.0061 (-> 0.15 m) |
| `models/pp_makeup_powder/pp_makeup_powder.glb` | open powder compact | https://poly.pizza/m/ej5fsdkZqN | MilkAndBanana | CC0 1.0 | 11 KB | 192 | 16.8 x 16.0 x 23.7 | 0.0034 (-> 0.08 m) |
| `models/pp_lip_gloss/pp_lip_gloss.glb` | lip-gloss bottle | https://poly.pizza/m/ovDqsJt3xw | MilkAndBanana | CC0 1.0 | 14 KB | 264 | 3.5 x 16.0 x 4.1 | 0.0063 (-> 0.10 m) |
| `models/pp_lipstick/pp_lipstick.glb` | lipstick tube | https://poly.pizza/m/fHdBheWmuN | MilkAndBanana | CC0 1.0 | 12 KB | 208 | 4.4 x 15.8 x 4.4 | 0.0051 (-> 0.08 m) |
| `models/pp_brush_concealer/pp_brush_concealer.glb` | make-up brush | https://poly.pizza/m/pti1wuOSOf | MilkAndBanana | CC0 1.0 | 9 KB | 180 | 2.5 x 26.0 x 1.7 | 0.0065 (-> 0.17 m) |
| `models/pp_lotion_tube/pp_lotion_tube.glb` | lotion tube | https://poly.pizza/m/tacHJc7TlK | MilkAndBanana | CC0 1.0 | 11 KB | 264 | 6.1 x 26.7 x 3.4 | 0.0056 (-> 0.15 m) |
| `models/pp_hand_mirror/pp_hand_mirror.glb` | hand mirror | https://poly.pizza/m/HIeVDCNgbA | MilkAndBanana | CC0 1.0 | 9 KB | 192 | 13.0 x 41.2 x 2.6 | 0.0061 (-> 0.25 m) |
| `models/pp_hook_rail/pp_hook_rail.glb` | wall hook rail, 5 hooks | https://poly.pizza/m/hTpVcqXq4i | MilkAndBanana | CC0 1.0 | 25 KB | 934 | 10.0 x 2.4 x 1.5 | 0.05 (-> 0.50 m) |
| `models/pp_dress_form/pp_dress_form.glb` | dress form on a tripod | https://poly.pizza/m/tYwjQJvcFX | reyshapes | CC0 1.0 | 14 KB | 462 | 2.5 x 9.0 x 1.8 | 0.178 (-> 1.60 m) |
| `models/pp_jacket/pp_jacket.glb` | jacket laid flat, arms out (merch / costume rail) | https://poly.pizza/m/eeKk3ObCbf | Polygonal Mind | CC0 1.0 | 361 KB | 592 | 0.51 x 0.88 x 1.85 (floats at y 2.44) | 0.8 after recentring |
| `models/pp_coat_rack/pp_coat_rack.glb` | standing coat rack | https://poly.pizza/m/uTZAW98YBS | CreativeTrio | CC0 1.0 | 35 KB | 378 | 0.30 x 1.25 x 0.30 | 1.44 (-> 1.80 m) |

17 files, 0.87 MB in all. No extensions used or required; textures (where any) are embedded in the GLB. Low-poly flat-colour style, closer to Kenney than to the Poly Haven scans.

**Not found as CC0 on poly.pizza** (searched 2026-12-20: guitar, electric guitar, bass, drum, drum kit, drums, drum set, snare, cymbal, keyboard, piano, synth, synthesizer, keytar, amplifier, amp, guitar amp, speaker, microphone, mic stand, violin, cello, instrument, music, band, concert, makeup, lipstick, mirror, clothes/clothing/coat rack, hanger, wardrobe, t-shirt, merch): **no CC0 bass guitar, drum kit, cymbal, keyboard/synth/piano, violin or cello**. Those exist there only as CC-BY 3.0 and were **not downloaded**. Good CC-BY candidates, which **would need the owner's yes** (and an attribution line):

| Model | Author | Page | Licence |
|---|---|---|---|
| Drum Set | Zsky | https://poly.pizza/m/qWU9Q4flfQ | CC-BY 3.0 |
| Full Drum Kit | Batoski | https://poly.pizza/m/1HvDgRF7fX | CC-BY 3.0 |
| Drum Kit | smoj | https://poly.pizza/m/7FCPjy-3xmz | CC-BY 3.0 |
| Drumkit | J-Toastie | https://poly.pizza/m/4l5jRtpTec | CC-BY 3.0 |
| Cymbal | Poly by Google | https://poly.pizza/m/f8SdBE98BXE | CC-BY 3.0 |
| Bass Guitar | Zsky | https://poly.pizza/m/ByBoHTCdYZ | CC-BY 3.0 |
| Electric guitar | Poly by Google | https://poly.pizza/m/eoSib2-NN9Y | CC-BY 3.0 |
| Electric guitar | jeremy | https://poly.pizza/m/0hg94uOO-sS | CC-BY 3.0 |
| Keyboard (instrument) | Poly by Google | https://poly.pizza/m/3oFfQCSsUmQ | CC-BY 3.0 |
| Piano | jeremy | https://poly.pizza/m/7U-93vxPOER | CC-BY 3.0 |
| Violin | jeremy | https://poly.pizza/m/fhj0GK-0kJu | CC-BY 3.0 |
| Violin | Poly by Google | https://poly.pizza/m/4yO-XrJiBlc | CC-BY 3.0 |
| Bass Violin | Paul Spooner | https://poly.pizza/m/5w58dUJPYQc | CC-BY 3.0 |
| Bass Speakers | Zsky | https://poly.pizza/m/c60iEzqbEw | CC-BY 3.0 |
| Electric Guitar Effects Pedal | Peter Simcoe | https://poly.pizza/m/fwO1bIKLqam | CC-BY 3.0 |
| Drummers Drumming Stool | Peter Simcoe | https://poly.pizza/m/eKdSu9Hwc-I | CC-BY 3.0 |

(Which of these "Keyboard" entries is a musical keyboard rather than a computer one was not checked model by model.)
