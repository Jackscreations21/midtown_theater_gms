# Wanted by rooms 4, 5 and 6

Nothing here stops the rooms working: each has a way round it in the room's own module.

**The kit**
1. `builder.extrude` tests `s.isShape`, which three 0.160 does not set on a `THREE.Shape`; a Shape handed in fails with "s.map is not a function". Way round: the rooms set the flag. Wanted: test `s.getPoints`.
2. A repeating surface of a room's own can have a picture (`material(key, { map })`) but no relief of its own, and `skins` and `softGoods` can not wear it. Way round: `surface()` and `fuse()` in the modules; `surface()` swaps
   one line of the kit's fragment shader and falls back to the key's own relief if that line is ever changed. Wanted: `kit.surface(name, colourUrl, normalUrl, tile)` as a new key.
3. The merge of small moving parts (`fuse`, the same in all three modules) would serve every room: nine press-stones or eight scarabs then cost one draw.
4. `kit.screen` makes one plane a canvas. Room 6 cuts one 512 × 512 canvas into six small screens with its own planes; a `region` option would do it.

**The framework**
1. In the empty room after a take-out the set's own lamps still light the walls (a pink patch in room 6). Wanted: fade the room's lamps with the last pieces, or a `lamps` factor in the kit.
2. With several of a kind in the pocket (jars, plugs, pegs, tokens) the room can not ask which one the player has in hand. The rooms take the last one picked up. Wanted: `game.selected()`.
3. A red camera lamp close to camera 1 fills part of that camera's own picture.

**The data (`rooms.json`), not changed**
1. Room 6, `fourstart`: "a start stays live three seconds, so two people can do it" can not be done alone, and every puzzle must be. As built: 3 s with friends in the room (they press the others); alone, a start stays lit 24 s.
2. Room 5, `aim`: the hold is 15 s in the data; the machine caps every hold at 12 s.
3. Room 4, `slab`: 0.4 m of shaft is too shallow for a slab, a heart in a bowl and room to see it, so it rises on a plinth to 0.84 m.
