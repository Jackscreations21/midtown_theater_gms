# Wrong Way: third-party assets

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
