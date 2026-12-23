# Rooms 1 to 3: wanted from the kit, the engine and the data

Each is worked round in the modules; none blocks them.

1. **The shell has no window openings.** R2 and L2 may go 0.45 m behind the wall by the contract, but `buildShell` stands solid board there, so a view
   behind the wall is hidden. Rooms 1 to 3 build their windows forward of the wall instead.
2. **Bright dots along silhouettes.** The kit's Fresnel term is taken from normals interpolated outside the triangle at MSAA edges. `centroid varying vec3 vN` (and `vP`)
   in both shaders should end it.
3. **`kit.builder().extrude` with a `THREE.Shape`**: three 0.160's `Shape` has no `isShape` flag, so it is taken for a list of points. (The modules set the flag.)
4. **Draws.** These rooms join everything that stands in one rolling piece into one mesh a material (`S.fuse`, at the foot of each module) and rewrite only the parts that
   move. If the kit had it, every room would save about 20 draws. Item groups still hold and move everything; their meshes are drawn by the piece.
