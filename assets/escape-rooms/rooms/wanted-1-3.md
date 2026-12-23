# Rooms 1 to 3: wanted from the kit, the engine and the data

Each is worked round in the modules; none blocks them.

1. **The shell has no window openings.** R2 and L2 may go 0.45 m behind the wall by the contract, but `buildShell` stands solid board there, so a view
   behind the wall is hidden. Rooms 1 to 3 build their windows forward of the wall instead.
2. **Bright dots along silhouettes.** The kit's Fresnel term is taken from normals interpolated outside the triangle at MSAA edges. `centroid varying vec3 vN` (and `vP`)
   in both shaders should end it.
3. **`kit.builder().extrude` with a `THREE.Shape`**: three 0.160's `Shape` has no `isShape` flag, so it is taken for a list of points. (The modules set the flag.)
4. **Draws.** These rooms join everything that stands in one rolling piece into one mesh a material (`S.fuse`, at the foot of each module) and rewrite only the parts that
   move. If the kit had it, every room would save about 20 draws. Item groups still hold and move everything; their meshes are drawn by the piece.

# Where rooms 1 to 3 differ from their pages, and why

- **Room 2, the periscope** (C2) hangs from the ceiling, where there is no well under it: it comes down from the overhead to the eye instead of climbing out of the deck.
- **Room 2, the three jets** are at the tops of the manifold's own pipes (R1), not on the hatch's pipework (H), so that each can be followed to its wheel in one look.
- **Room 2, the hatch wheel** is on a plate over the exit door: the door's leaf belongs to the building.
- **Room 1, the song** is about half a minute, not 1 min 50 s, with no words: a tune made of notes, bells 3, 1 and 4, and a caption at each verse.
- **Room 1, the trunk's front** opens in two leaves, not one: a single one would swing across the entry door.
- **Room 3, the great key** is wound by holding it (three quarters of a second a turn); let go for four seconds and the lamps go out.
