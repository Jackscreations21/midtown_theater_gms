# The city's people — a better people model

Status, 2026-12-22: **a module and a preview page, not wired into `midtown.html`.** Nobody in the game changed.

- `assets/city/people.js` — the module (ES, three.js 0.160).
- `city-people.html` — the preview: a 40-person line-up, a turntable close-up with sliders (seed, sex, age, build, outfit),
  every animation on a button, old vs new, a street crowd of 300, a seated house of 2,500, a readout of triangles, draws and
  measured frame time, and `window.CITY_PEOPLE.check()`.
- `assets/city/people/` — the assets (3.8 MB); `assets/city/CREDITS.md` "People" — where they came from.
- `tools/city-people-build.py` (Blender), `tools/city-people-clips.py`, `tools/city-people-textures.py` — how they were made.

Jack's brief: "make a better people model" — he finds the 3D "super blockey and dull"; he wants "the dancing and movements to
look real"; and later "people will actuall drive to placses and do stuff", "people actuall drive to the theaterr".

## 1. Today's people (studied before designing)

All line numbers are `midtown.html` as of `origin/main` 45fee61.

**The rig.** One woman: a decimated scan of Jack's STL, 1.65 m (`assets/mannequin-woman.glb` → `tools/mannequin-rig.py` →
`assets/mannequin-woman-rig.glb`), cut into **15 rigid parts** in this order (`RIG_NAMES`, 8380): `pelvis, spine, head,
thigh_L, shin_L, foot_L, thigh_R, shin_R, foot_R, upperarm_L, forearm_L, hand_L, upperarm_R, forearm_R, hand_R`. Hierarchy
pelvis → spine → head, pelvis → thigh → shin → foot, spine → upperarm → forearm → hand; every part's origin is its joint and
its rest rotation identity (arms hanging). Rest joints (metres): pelvis 0.845, spine 0.985, head 1.4325, knees 0.43–0.44,
ankles 0.095–0.10, shoulders 1.32, elbows 1.05, wrists 0.81. 23,156 triangles, a voxel liner under each cut and a ball at
each joint. There is no man or heavy GLB: those exist only as offsets in the smooth body.

**The smooth body** (`SMOOTH`, 12598; `assets/understudy/body/smooth-body.json`, `tools/smooth-body.py`): one continuous
mesh, 12,411 vertices / 24,820 triangles, made from a distance field on the same 15 joints, skinned to those 15 parts (4
weights), with `dMan` and `dHeavy` offsets. A dressed body is ONE `SkinnedMesh` whose bones are the 15 part objects plus 4
sway bones (`cosSkin`, 12769); clothes are vertex colours painted by zones in the rest frame (`cosZone`, 12175) plus piece
geometry (skirts, tails, hats); one shared material `cosMat`. Hands are capsule fingers within 16 m (`lifeHandGeo`), the face
a painted shell within 14 m (`lifeFaceOf`).

**The pose interface the shows drive** — what a replacement must honour:
- `rigAnimate(p, g)` (8500) writes every part's `rotation` (Euler **XYZ**) and `P.pelvis.position` from the pose object
  (`actPose`, `actUpdate`: `{x, y, z, yaw, speed, dist, carry, dance, gait, lockL/R, lc, …}`); gait phase `p.dist / 1.3 m`.
- The recorded clips (`LIFE`, 8578; `assets/understudy/anim/clips.json`): per frame 45 Euler values (15 × XYZ) + a pelvis
  offset; `lcSample` makes 15 quaternions + 3, `lifeWrite` writes `part.quaternion` and the pelvis.
- The choreography vector `DV` (9176): 15 × XYZ, the pelvis offset, a body offset, yaw; `rigRead`/`rigWrite` (9949).
- 2-D and 3-D IK helpers on the parts: `rigIK`, `rigLeg`, `rigArm`, `rigArmTo`, `pitLeg`, `pitSit`, `opsSit`, `opsArmTo`.
- Checks that read the parts: `MIDTOWN.actors.check()` snapshots every RIG_NAMES `rotation.x/y/z` and `pelvis.position`
  (1e-4 tolerance); `t2pCheck` and `bjCheck` read the 15 `quaternion`s (NaN, seek-equivalence); `smoothLoad` and
  `lifeCompile` throw if the part list differs.

**Audiences** (`VWA` 27889, `MDA` 36008, Carol Morsani 40006): one instanced mesh per piece, `MeshBasicMaterial` with light
baked into vertex colour; standing ≈ 240 triangles (four boxes, an icosahedron head, a cap of hair), seated ≈ 290; "nine draws
for the whole house"; clapping, standing, head turns and phone lights in a vertex shader (`vwLiveMat`). No LOD, no impostors.
Carol Morsani seats 3,203. **Crowds** in the street: none yet.

**Costs stated in the code and TRAPS:** a part-built body ≈ 19 draws; 25 part bodies were 1,228 draws before one-draw
skinning; building a smooth body ≈ 15 ms warm / 75 ms cold; 44 day bodies cost 21 ms to draw (7.6 ms culled).

**What looks worst** (the code's own words, and the pictures `city-people-old-vs-new*.png`): "looking like jointed dolls … a
ball in every joint … one baggy sweatshirt for everybody"; "the mannequin's hand was a mitten"; the smooth head "has no
sculpted features"; the audience is "boxes and a ball"; idles "like a metronome". Every person is the same woman, scaled.

## 2. The choice: a rigged CC0 base, adapted

**Quaternius's Universal Base Characters** (free Standard tier, CC0): two sculpted bodies (a woman 1.77 m, a man 1.81 m), real
heads (eyes as meshes, brows, lips, ears, nose), hands with five jointed fingers, normal-mapped skin, 6 hair pieces — on
**the same 65-joint skeleton as the Universal Animation Library** the Understudy already uses. Choosing it over building
our own: the faces and hands are far beyond what a distance-field body gives, the skeleton already has 23 matching CC0 clips
(walk, sit, drive, phone, push, carry …), and it is CC0 with no account. Mixamo (better clips) was ruled out (sign-in).

What the bases needed (the free tier's bodies are "superheroes"), all done in code at load, the same field at every level:
- **"Everyday" bodies**: Taubin-smoothed trunk and limbs, then deltoids, lats, traps, biceps, quads and the male pecs taken
  off along the normals (`everydayAmount`); the shoulders moved in 3 cm (man) / 1.4 cm (woman) by editing the skeleton's rest
  and the skin together; the groin smoothed flat; the toes melted into one smooth foot.
- **Build**: `heavy` (belly, hips, thighs, upper arms, jowls) and `thin` offsets as vertex attributes, mixed per person.
- **Age**: children 1.05–1.5 m with a 1.12–1.28× head (scaled about the head joint in the shader) and the thin build;
  teens; the elderly greyer, a little heavier, with a stoop added to the pose.
- **Faces**: nose, jaw, cheek and face length moved per person in the shader; 10 skin tones; 6 eye colours; stubble.
- **Hair**: the 6 pieces moved between the sexes through head-local space and fitted to each head, plus 5 made from them:
  `none, buzzed, pixie, parted, long, bob, buns, ponytail, bun, curly, balding` (11), beard / moustache / goatee / stubble,
  14 hair colours (grey and white with age, a few dyed).
- **Clothes** — one shader, `cpPaint`, on the body's own bind-pose coordinates: tops (tee, shirt, polo, tank, blouse, sweater,
  hoodie, dress, gown, blazer over a shirt, vest over a shirt, uniform shirt), sleeve and trouser lengths as numbers, necklines
  (crew, V, deep V, collar, scoop, turtle), tucked or untucked hems, belts and buckles, ties, lapels, badges, name tags,
  aprons, bag straps, prints (stripes, plaid, tropical, pinstripe, dots, floral), denim, a crease at elbows and knees, a shade
  at hems. Clothes stand off the body (shirts hang straight from the chest, trousers as straight tubes round the leg's axis).
  Real geometry where a silhouette needs it: skirts (rings from the waist, cut to any hem in the shader, legs moved inside),
  shoes and boots (a loaf on each foot), glasses and sunglasses, cap / sun hat / fedora / police cap, a stagehand's headset,
  backpack / shoulder bag / handbag, a phone, a carried box.
- **Contexts and uniforms** (`makeLook(seed, { context, uniform, sex, age, build, … })`): `city` (Florida: tees, shorts, sun
  dresses, tropical shirts, sandals, sun hats), `office`, `theatre` / `evening` (gowns, dresses, suits and ties, heels),
  `beach`; uniforms `usher`, `stagehand` (blacks, boots, headset), `police`, `waiter` (vest, apron), `bus` (driver).

## 3. Levels of detail

| Level | What | Triangles (body + worst dressing) | Draws | Skinning |
|---|---|---|---|---|
| near (`makePerson`) | `SkinnedMesh`, 65 joints with fingers | body 12,566–12,812; worst look 20,258 | **2** per person (body, kit) | three.js, CPU pose |
| mid (crowds; a person 14–38 m) | instanced | body 2,200; worst 4,161 | 1 per sex × hair style | GPU, from the bone texture (23 joints) |
| far (crowds; a person beyond 38 m) | instanced | body ≈ 460; worst 1,064 | 1 per sex × hair style | GPU, from the bone texture |

Today, for comparison: the jointed body 23,156 tris / ~19 draws (or 1 skinned); the smooth body 24,820 tris / 1 draw;
an audience member ≈ 240–290 tris unlit.

- **One shader for every level** (`cpMaterial`): `MeshStandardMaterial` patched, so the game's lights, shadows and fog apply.
  Near people read their look from 12 uniform `vec4`s; crowds from two float textures (appearance, 12 texels a person,
  uploaded once; motion, 4 texels a person, uploaded each frame) and a third, the **bone texture**: every clip baked at 30 fps
  for both sexes on 23 joints (3,104 frames, 3.3 MB of GPU memory). Each crowd member can blend two clips (walk + run by
  speed; idle + clap by enthusiasm).
- A crowd draws **one mesh per sex × hair style × level that has members** — 16 to 32 draws for 2,500 people, whatever n is.
  Parts a person does not wear (hats, bags, skirts, facial hair) are in the bucket's geometry and collapsed to one point.
- **No popping**: levels change with hysteresis (±1 m) as a 0.35 s cross-fade; the two levels draw complementary screen-door
  dither patterns (one value per person, opposite tests), so the outline never holes or doubles and nobody stays dithered.
- No per-frame allocation in `update` (pose buffers, scratch quaternions and the frame lookup are preallocated);
  `dispose()` on a person, a crowd, and `disposePeople()` for the library.
- Deterministic: the look from `rng(seed)` (mulberry32, the game's own), motion only from `update(dt)`.

## 4. Animation

Clips (library, 23): idle, talking, phone, arms folded, yes, no, leaning on a rail, crouch, dance, walk, formal walk, jog,
sprint, carry (a box), push, sit down / sit / sit talking / stand up, drive (hands on the wheel), door (Interact), pick up,
drink. Made in code: **clapping** seated and standing (two-bone IK on each arm toward the chest, palms turned to meet, a
whole number of claps per loop), **stairs** up and down (the walk with the swing leg lifted, a 0.56 m stride), **car in /
out** (turn the back to the seat, sit, swing the legs in, blend to driving; the root moves 0.5 m into the seat), **queue**
(idle with a two-step shuffle forward every 3–8 s; `person.queueAdvance` tells the caller how far).

How it is played (`Person.update(dt, camera)`):
- **Retarget** at load: each joint takes the clip's world rotation with its rest offset kept (the two T-poses' bone axes
  differ by up to 17°); the pelvis's travel scaled by the pelvis heights; legs 2.6° closer and arms 3.4° in (the everyday
  stance); idle fists opened to a relaxed half-curl (grips — wheel, box, phone, rail — kept).
- **Gaits**: walk, the library's "jog" (in place its planted foot travels 5.4 m a cycle: really a run) and sprint are one
  family; for a speed the two neighbours are mixed with the weight whose blended stride over blended cycle time is that speed,
  sampled at one shared phase, so cadence rises naturally and nothing plays in slow motion.
- **Feet planted**: near people hold each walking foot's ball where it landed (two-bone leg IK, the foot's rotation kept) and
  let the clip's small residual go over 0.15 s as it lifts. Measured in world space at 120 Hz (`check()`): **≤ 0.6 cm** a
  stance for walks 0.85–1.4 m/s, 0.0 cm jog, 0.2 cm run. Crowds have no IK: the clips alone, stride matched, **1.7–4.2 cm**.
- **Blends**: a state change cross-fades from the last pose (0.3 s default); one-shots chain to their `next`.
- **Turning leads with the head**: set `person.targetYaw`; the body turns at a capped rate while the head and chest look
  there first (head 35 %, neck 30 %, chest 15 %, spine 12 % of the remaining turn).

### The pose interface for the shows (`person.setPose(pose, weight)`)

Accepts exactly what the shows hold today: the **DV vector** (`[rx, ry, rz] × 15` in RIG_NAMES order, Euler XYZ, then the
pelvis offset — the body offset and yaw belong on the group), a **clips.json frame** (`rot` 45 + `pelvis` 3), or the
**lifeWrite form** (15 quaternions + pelvis offset). Mapping (`RIG_MAP`): pelvis → pelvis; spine → spine_01/02/03 (⅓, ⅔,
all of its local rotation, cumulative); head → neck_01 (40 %) and Head; thigh/shin/foot → thigh/calf/foot; upperarm/forearm/
hand → upperarm/lowerarm/hand. Each body joint's world rotation is the game part's world rotation applied to that joint's
"game rest" (this body bent from its T-pose to the game's rest directions, taken from the RIG_J joints); clavicles, fingers
and toes keep their game-rest relation to their parent. The pelvis offset is scaled by the pelvis heights (0.93 / 0.845).
Check: 250 frames of all 27 Understudy clips through `setPose`, every limb's direction against the game rig's: worst
cosine **1.0000**.

## 5. Measured (2026-12-22, `CITY_PEOPLE.check()` and the readout)

Machine: the laptop's NVIDIA GeForce RTX 5060 Laptop GPU (ANGLE / D3D11), headless Chrome. **The GPU was shared** with the
other helpers' browsers during these runs (`nvidia-smi`: 99 % busy, 4 GB in use by others) — frame times moved between
6.2 ms and 36 ms run to run; treat them as upper bounds.

| Check | Result |
|---|---|
| near ≤ 22,000 tris (worst of 200 looks) | 20,258 — pass |
| mid ≤ 4,500 | 4,161 — pass |
| far ≤ 1,300 | 1,064 — pass |
| near draws ≤ 2 | 2 — pass |
| no NaN bones, every animation, both sexes | 0 of 62 runs — pass |
| no NaN in the bone texture | 0 of 856,704 — pass |
| feet planted (near, foot IK) ≤ 2 / 3 / 5 cm walk / jog / run | 0.0–0.6 cm — pass |
| crowds (no IK) ≤ 5 cm | 1.7–4.2 cm — pass |
| deterministic (person, crowd) | pass |
| variety: first 200 all different | 200 distinct, 11 hair styles, 10 skin tones, ages 6–85 — pass |
| 2,500 seated: draws ≤ 40 | 16 (all far) – 32 (mixed) — pass |
| 2,500 seated: ≤ 3.5 M tris, all in view | 2.67 M all far; 3.80 M with 400 at mid — pass |
| 2,500 seated: CPU update ≤ 2 ms | 0.3–0.7 ms — pass |
| 2,500 seated: GPU time ≤ 8 ms (timer query) | 18.5 ms on the shared GPU — **fail** as measured (see weak points) |
| setPose lands the game's poses | cos 1.0000 over 250 frames — pass |
| dispose leaves no geometry | pass |

Load: 3.8 MB of assets; the library builds in ≈ 0.3–0.4 s (both sexes, every clip retargeted and baked). Street crowd of
300: ≈ 28–45 draws, 0.6 M triangles in view. The line-up of 40 near people: 41 draws (+ shadows), 0.47 M triangles.

How the motion was judged — I cannot watch motion, only stills: (1) frame sequences rendered at fixed steps
(`CITY_PEOPLE.advance`) — the walk cycle sheet `city-people-walk-sequence.png`, every animation in `city-people-animations.png`;
(2) the foot-slide numbers above, measured on the ball joints in world space at 120 Hz over 5 s; (3) the clap / stair clips
read back as poses; (4) the NaN and determinism checks. Smoothness of blends, the clap rhythm and the stair steps have not
been seen moving.

## 6. Switching the game over — in this order

1. **Audiences** (Van Wezel, the two Midtown houses, Carol Morsani's 3,203). Replace `vwAudMeshes` with `crowd(n, { mode:
   'seated', seats })`; the seat list exists in each plan. Drive `crowd.applause` / `crowd.standing` from the same clock
   values `vwLiveTick` / `mdaAlive` use. Risks: `mdaCheck` / `cmaCheck` count seats and ways, not geometry — safe; the
   house-light dimming (`material.color.setScalar(houseLevel)`) needs a uniform on the new material; walking-in queues use
   standing instances today (move them to `mode: 'stand'` / `'queue'` or near people).
2. **The city** (new: nothing to break). Pedestrians as `crowd(…, { mode: 'walk', paths })` from the city map's sidewalks,
   drivers and passengers as near people in `drive` inside the cars, theatre-goers as near people walking to the doors.
3. **Crews** (`opsBody`, the desk crews, `pitSkeleton` bands, the VW crew folk). Their poses come from `opsDeskPose`,
   `pitSit`, … in the 15-part form: feed `setPose`. `opsCheck` snapshots RIG_NAMES rotations — keep the 15 part objects
   as the pose source and copy into the new skeleton, or move the check to the pose vector.
4. **The casts** last (Hamilton, The Understudy, The Heist, Beetlejuice). Keep the whole pose pipeline (`rigAnimate`, DANCE,
   LIFE, IK) writing the 15 parts as today, and drive the new body from those parts each frame with `setPose(quats +
   pelvis)`. Costumes (`cosZone` looks) need a translation to the new look rows (a mapping table per look field), the
   costume pieces re-fitted. Risks: `actCheck`, `t2pCheck`, `bjCheck` read part rotations/quaternions — unchanged if the parts
   remain the source; `smoothLoad` / `lifeCompile` part-list checks — unchanged; the Hamilton archive must stay "exactly as
   it was" (`?production=hamilton`) — leave it on the old body; the Van Wezel mirror re-clones on mesh add/remove (TRAPS) —
   build every person before the show starts; follow-spot materials need `lxBodyMat` patched into the new shader; first-use
   shader compiles (two programs: near, instanced) need `perfWarm`; scene raycasts must keep skipping `userData.body`
   (set on every new mesh).

## 7. Weak points — honestly

- **The GPU time of the full 2,500-seat house was not shown under 8 ms** here: 18.5 ms by timer query with the GPU 99 % busy
  with other work (6.2 ms frames in a quieter run). The fragment shader reads ~12 appearance texels per pixel; a far-level
  shader with fewer rules (or the rows passed as flat varyings) is the next optimisation. Re-measure on an idle GPU.
- **Stylised, not photoreal.** The faces are Quaternius's sculpted "game" heads — good, but a stylised look, two base faces
  varied in the shader. Only two body bases exist in the free tier (the paid tier has 8, plus 20 hair styles).
- **Clothes are painted, not modelled.** Shirts, jackets and trousers are colour on the body with an offset; there are no
  collars, cuffs, pockets or folds in the geometry, and a jacket's lapels are a shade. At a metre they read as smart
  bodysuits more than cloth; at 3 m and beyond they read as clothes.
- **Skirts** follow the thighs by weights; a big step or sitting pushes a knee through a long skirt (legs are moved inside to
  hide most of it). No cloth simulation; nothing sways.
- **Painting edges** follow mesh zones in a few places (the neck, the armpit) and can show a small notch.
- **Mid level up close**: in a theatre the nearest rows are 2,200-triangle bodies with faceted hair; a promotion pool (the
  nearest few crowd members swapped to near people) is designed for but not built.
- **Hands**: crowds have no finger bones (the hand is one joint: fingers as in the bind pose, slightly open).
- **Clips**: the free library has no real clap, wave, bow, point or stair climb — clapping and stairs are made by IK/offsets
  and are plausible, not captured; car in / out is a scripted blend, not a captured get-in; the jog is a run.
- **Crowd feet slide 2–4 cm a step** (no IK on the GPU path).
- **Hats** are simple shapes (a cap reads a little like a beret). Glasses are frequent with age.
- Rendered and checked in headless Chrome on one machine; not yet seen in the Claude app's Browser pane.

## Pictures

`.claude/progress-shots/today/` (git-ignored): `city-people-lineup*.png`, `city-people-faces.png`, `city-people-old-vs-new*.png`,
`city-people-walk-side.png`, `city-people-walk-sequence.png`, `city-people-animations.png`, `city-people-driver*.png`,
`city-people-audience*.png` (from the stage, front rows, applause, standing ovation, side), `city-people-crowd*.png`.

## Rebuilding the assets

```
blender -b --factory-startup --python tools/city-people-build.py -- "<Universal Base Characters[Standard]>" assets/city/people/people.glb
python -E -P tools/city-people-textures.py "<Universal Base Characters[Standard]>" assets/city/people
python -E -P tools/city-people-clips.py <UAL1_Standard.glb> <UAL2_Standard.glb> assets/city/people/people-clips.glb
```
(Downloaded data: keep each zip in its own folder and run the tools from outside it.)

---

## Round two (2026-12-22, branch `city-people-2`): ordinary builds, real clothes, expressions

What changed, against the round-one review:

- **Four body types** (`TYPES`: woman, man, girl, boy). A type is a base whose skeleton rest is edited, and every vertex of
  every mesh is carried to the new rest by its own skin weights, each segment's flesh scaled with it (`prepSex`, `VARIANT`).
  Adults: shoulders in 4.8 cm (man) / 2.6 cm (woman), slimmer arms, neck, traps and lats (`everydayAmount`). Children: legs
  ×0.79, trunk ×0.84, arms ×0.81, an adult-sized head, the bust flattened — child proportions, not small adults. The
  crowds' bone texture now holds all four (7,228 frames, 7.8 MB).
- **At ease**: the library's idles stood like the mannequin. `restPoses()` re-makes them: legs swung in about the hip (feet under
  the hips, toes less turned out), arms hanging at the sides with soft elbows and palms in (arm IK), a slight sway.
- **Seated at rest**: hands on the thighs instead of hovering at the chest, and five variants the crowd picks between: lap,
  armrests, leaning to a neighbour, holding a programme (a booklet prop), legs crossed; the talking clip as a sixth. Clapping
  is built from the rest pose. New `setAnimation` names: `sit_armrest`, `sit_lean`, `sit_programme`, `sit_crossed`.
- **Real clothes at the near level — cloth shells**: the body's trunk, limbs and neck drawn a second time as clothing, offset
  in the vertex shader by the same rules that shape the painted clothes (straight trouser legs, shirts hanging from the chest)
  plus thickness, and cut per pixel by the clothing paint (`discard` where it is skin), drawn double-sided with a darker
  inside. An inner layer (tops, trousers, shorts: collars standing off the neck, cuffs, the trousers' break over the shoe,
  shorts flared at the hem) and an outer layer for blazers, vests and hoodies (lapels raised along the opening, the jacket's
  skirts hanging off the hips, a hood). The body under them is pulled 3 mm inside. Skirts and dresses: a wider cone and a
  cheap pendulum sway (`uSway`, larger walking). The mid level keeps the painted silhouette; far stays painted.
- **Faces**: a resting expression per person (neutral, slight smile, smiling, attentive; `look.expr`), blinking every
  3–5.5 s, the eyes' small glances, and a crowd `laugh` value that opens mouths; all in the vertex shader from face
  landmarks (mouth corners, eye centres). Skin is rougher (0.62–0.68: no harsh highlight); the grey underwear rims in the
  skin texture are suppressed. Hair normals are smoothed at every level (no facets); long hair is kept outside a cone round
  the neck so it falls over the shoulders; two new styles (`lob`, `thinning`, 13 in all); dyed hair keeps natural brows and
  beard.
- **The near pool** (`crowd(n, { nearPool: N, poolDist })`): each frame the nearest N members within `poolDist` (7 m) become
  full near people driven by the member's own clip times (`person.mirror`), cross-faded against the member's mid instance
  by complementary dither over 0.35 s; members leaving the pool fade back. At most two are created per frame.
- **The light far shader** (`CP_FAR`): flat colours by region, a quarter of the bone reads (the nearer frame, one clip, two
  bones), no textures, no face work; and far geometry without hats or props. `crowd(…, { lightFar: false })` keeps the full one.
- **Seams**: long sleeves now reach the wrist whatever the mesh's zone says; head-weighted vertices below the neck and
  clavicle-weighted ones at the breastbone are painted as the chest.

Measured 11:39 EST with the GPU at 99 % busy (other helpers): `check()` all pass — 2,500 seated **5.1 ms GPU time with the
light far shader, 6.5 ms with the full one** (timer query; earlier runs the same hour: 4.3 / 5.3 ms); 34 draws (four body types
× hair styles × levels); 1.84 M triangles all at far; CPU update 0.5–0.9 ms; near pool 12 of 12 in the front-row test; near
person 3 draws (body, kit, cloth shell; 4 with a jacket).

Weak points of round two:
- Shell edges along a V opening and at the strapless bodice-to-skirt join are still triangle-stepped in places; a hand resting
  on a skirt can still poke through it, and the front of a long skirt can show a sliver between the knees.
- Shells cling to the body's shape (busts, the groin under light trousers) — they are offsets of the body, not tailored cloth.
- Expressions are small vertex moves; at mid distance they read only as a softer face.
- Draw calls for a full house went from 16 to 34 (two more body types); each is an instanced draw.
- Not yet seen moving: blinks, glances, the skirt sway, the pool's cross-fade, the seated variants' loops.

Pictures (main checkout, `.claude/progress-shots/today/`): `city-people2-lineup.png` (20 at ease), `city-people2-closeups.png`
(suit, dress, casual, elderly), `city-people2-old-vs-new-lineup.png`, `city-people2-old-vs-new-audience.png` (round one left,
round two right), `city-people2-audience-front-rest.png`, `-applause.png`, `-laughing.png`, `city-people2-walk-sequence.png`.

---

## Round three (2026-12-22, branch `city-people-3`): tailored clothes cut by geometry

Against round two's close-ups (torn, stepped edges; cloth that clung like painted skin; a gap between bodice and skirt; slits
in skirts; bodybuilder stances):

- **Garments are geometry, cut along their lines** (`prepCloth`, `drapeLayer`, `cutGarment`, `clothGeometry`). A near person's
  clothes are ONE extra `SkinnedMesh` (near draws still 3): the body's trunk, limbs and neck, welded, then
  - **draped** in bind space: every 1 cm trunk slice replaced by its convex hull (bridges the bust, navel, groin, the cleft of the
    seat), that hull carried straight down from the bust and tapered (a tucked shirt or a dress fits in at the waist, a T-shirt
    falls straight, a jacket hangs from the chest), trousers hung from the belly and seat; sleeves and trouser legs made smooth
    tubes round each slice's own centre (fitted at the thigh, straight from the knee to the hem); Taubin smoothing; an
    "unfold" pass smooths any region the drape turned over; every vertex kept at least its thickness outside the body; layers
    kept in order per vertex (jacket outside shirt, untucked shirt outside trousers, lapel outside jacket, trousers outside a
    tucked shirt).
  - **cut by geometry**: each garment line is a smooth function of the body's bind position (crew, V, deep V, scoop, collar,
    turtle necklines that never cross a shoulder; sleeves and cuffs as planes across the arm; armholes as a smooth union with
    the armpit height; hems, the waistband, trouser hems with a lower back; a jacket's V opening, its cutaway below the button,
    its lapels as a second band beside the opening; a vest's points; a hood). The mesh is split exactly on the zero line
    (marching triangles, edge vertices shared), the boundary loops smoothed, and **a rim of real thickness** (2.5–5 mm, darker)
    added at every edge. No per-pixel cut remains; painted details (tie, belt and buckle, badge, name tag, buttons, the apron,
    jeans' seams) are anti-aliased by their own screen-space width.
  - **Skirts and dresses are one piece**: the skirt is extruded from the bodice's (or the skirt yoke's) own hem loop — its top
    ring IS the loop's vertices, carried by the pelvis like them, so no seam can open — then rings hang with an A-line flare
    (pencil skirts for the office), clear of the legs (the trunk hulls go down to the ankles), ease from the pelvis to the
    thighs, sway, and a turned-in hem. The kit skirt is not drawn at the near level when the clothes carry their own.
  - **What surely lies under cloth is not drawn**: the body's fragments in regions a garment always covers (trunk under a top,
    upper arms in sleeves, thighs in trousers, legs under a skirt) and the shirt under a jacket or tucked into trousers or a
    skirt are discarded, so a shoulder or a hip that bulges in a pose cannot show through.
  - Each cloth vertex is skinned like the body vertex nearest to where the drape put it.
  - Built once per (body type, quantised outfit) and cached: **10–140 ms per new outfit** (main thread). The street/house near
    pool can therefore hitch when it promotes members whose outfits are new — pre-warm with `_internal.clothGeometry` for the
    looks a scene will show, or spread creation (not done yet).
- **Builds and stance**: slimmer arms, lats and traps, less male pec and a little less bust (`everydayAmount`); the library's
  idles stood with the hips sat back and the knees bent ~30° — `relaxStand` now draws the feet back under the hips and raises
  the pelvis so the knees are soft (16–24°); feet under the hips; arms hang close, with a little outward roll by build (wider
  hips, heavier, a skirt) so hands rest beside the hips instead of in them.
- Preview page: `Close-ups (4)` mode (four tiles, `?seeds=2000:city,…` for any four; views torso, neck, hip, legs, whole; front,
  ¾, side, back) and `?lib=` to load another copy of the module beside `people.js` (used for the round-two comparison pictures).

Measured 12:39 pm with the GPU 98 % busy and 2.2–3.4 GB in use by other programs (`nvidia-smi`): `check()` all pass — 2,500
seated **6.1–6.4 ms GPU time with the light far shader** (6.9–8.8 ms with the full one), 34 draws, 1.84 M triangles, CPU update
0.7 ms; near draws 3; setPose cos 1.0000; feet 0.0–0.6 cm.

Weak points of round three (seen in the pictures):
- A thin seam line shows where a dress's skirt is sewn on (at the hip); a fitted dress still shows the bust's shape strongly
  under a glossy fabric.
- Trousers still show a small notch where the legs meet the crotch; light trousers show a soft shadow there.
- A T-shirt's untucked hem is slightly wavy; small skin flecks can show at a short sleeve's top in some poses.
- The lapels have a light rim line along their edge; the shirt collar under a jacket is a plain stand, not a folded collar.
- No folds or wrinkles in the geometry; cloth does not move except the skirt's sway.
- Bodies under the cloth are now quite thin (arms, ribs); fine dressed, stark undressed.
- Hands can still touch a wide skirt or wide trousers in some clips other than the idle; seated poses not re-checked closely.
- Cloth builds cost 10–140 ms each on first use (see above). Not seen moving.

Pictures (main checkout, `.claude/progress-shots/today/`): `city-people3-closeups.png`, `-closeups-hips.png`,
`city-people3-lineup.png` (`-left`, `-right`), and round two above round three: `city-people3-r2-vs-r3-closeups.png`,
`-closeups-hips.png`, `-lineup-left.png`, `-lineup-right.png`.

---

## Round four (2026-12-22, branch `city-people-4`): street life — `pedestrians`

People walking the pavements near the camera, for Broadway in `midtown.html` (the street the theatres are on) and later the
city. `assets/city/people/pedestrians.js`, re-exported by `people.js`; drawn by `crowd(n, { mode: 'ext' })` (the owner moves the
members), so the levels are as before: near people (the crowd's near pool: full bodies, tailored clothes, fingers, feet planted
by IK), mid and far instances, cross-faded by dither.

### The API

```js
import { loadPeople, pedestrians } from './assets/city/people.js';
await loadPeople();
const peds = pedestrians({
  seed: 11,                    // everything follows from it (and from the camera's path)
  count: 300,                  // walkers kept round the camera at density 1
  radius: 80,                  // metres: spawned out of sight inside it, gone beyond 1.12 × it
  density: h => 0.9,           // 0..1 of count for the clock hour h (0–24); or 24 numbers; default defaultDensity
  pavements: [                 // polylines along each pavement's middle, world x/z; width in metres; y the pavement's top;
    { id: 'north', pts: [[-130, -8.25], [130, -8.25]], width: 4.5, y: 0.15, kerb: 1 },   // kerb: the road is on the right (+1)
    { id: 'south', pts: [[-130, 8.25], [130, 8.25]], width: 4.5, y: 0.15, kerb: -1 },   //   or left (−1) of the points' order
  ],
  crossings: [{ id: 'x1', a: [0, -6], b: [0, 6], width: 4 }],     // a, b: the kerb edges at each end; width of the stripes
  roadY: 0,                    // the carriageway's height (people step down off the kerb)
  anchors: [                   // where people stop (each a place on or at the edge of a pavement; yaw = the way they face)
    { id: 'bus1', kind: 'bus', x: 30, z: 6.95, yaw: Math.PI, width: 3.6, board: [30, 6.2] },
    { id: 'b1', kind: 'bench', x: -20, z: -9.95, yaw: 0, seats: 3, seatH: 0.45 },     // x, z: the seat's front edge, middle
    { id: 'w1', kind: 'window', x: -36, z: -9.95, yaw: Math.PI, width: 3.2 },
    { id: 'kiosk', kind: 'queue', x: 50, z: -10, line: [[50, -9.8], [60, -9.8]], admitPerMin: 2 },
  ],
  exclude: [{ id: 'cafe', x0: 58, z0: 9, x1: 67, z1: 10.5 }],    // boxes, { poly: [[x,z]…] } or { seg: [a, b], r } capsules
  near: 30, nearDist: 16, midDist: 32,                          // near people at most / within m; mid level within m
  context: 'city',             // the looks: Florida city clothes (makeLook contexts)
  hour: 18, rain: false,
});
scene.add(peds.group);                         // world space: do not move or scale it
// every frame, after the camera moved:
peds.update(dt, camera, clockHours);           // dt from the frame, never setTimeout
peds.setCrossing('x1', walkSignalIsOn);        // red: they wait at the kerb; green: they cross
peds.setExclusion('door-h1', { seg: [[x0, z0], [x1, z1]], r: 0.6 });   // add / move / (null) remove a kept-clear zone
peds.bus('bus1');                              // the bus came: those waiting walk to `board` and are gone
const th = peds.theatreQueue({ id: 'h1', door: [-60, -10.45], line: [[-60.5, -9.85], [-100, -9.85]],
  count: 70, over: 900, at: 0 });              // an evening audience arrives over 900 s and lines up along `line`
th.open(30);  th.close();  th.admit(5);  th.stats;   // { coming, queued, admitted }
peds.stats;                                    // { active, want, near, mid, far, draws, tris }
peds.dispose();
```

What the walkers do: each has somewhere to go — on along the pavement, to the other side by a crossing, to a free bench seat,
a shop window, a bus stop, a queue, or a stop on the building side (a call, a look round) — and a pace of its own (0.95–1.55 m/s,
slower old, quicker young), keeps right (US), passes oncoming on the right and overtakes on the left, slows behind others,
steps round exclusion zones and standing people (a sampled steering of 20 candidate velocities scored by progress, the lane and
the nearest approach to every neighbour over 1.6 s, plus a hard rule that no move may close two people below 0.55 m). At a red
crossing they take waiting places a row or two back from the kerb on their own right half of the stripes (those arriving use
the other half), further along the kerb when crowded; on green they cross inside the stripes and step down and up the kerb.
Standing in small groups (2–4, talking), sitting on benches (the library's sit-down, seated variants, stand-up), at windows,
at bus stops and in queues they vary their idle (talking, phone with the phone in the hand, arms folded, looking round) every
8–20 s with a cross-fade. By day (8 am – 6:30 pm, not in rain) about a third wear sunglasses and some sun hats or caps; none
at night. Walkers turn along the pavement's curves (the direction eased over 1.5 m at each corner). The walk is the gait
family blended by the speed actually moved (stride matched), with its arm swing and bob; at the near level the feet are
held by IK. Umbrellas for `rain` are not built (the flag only takes hats and sunglasses off).

Rules for the caller (Broadway): give each pavement as one polyline (a corner is a bend in it, not two paths); put crossings'
ends on the kerb edges; keep any zone narrower than the pavement less about 1.2 m, or walkers stop at it; the game's own
door queues can be `exclude` capsules (`seg`) moved with `setExclusion` as they grow.

### The clothes build queue (round three's stutter)

A new outfit's clothes cost 10–80 ms to drape and cut. They are now generators that yield inside their loops; a crowd's near
pool asks `clothReady(L, S, look)` and promotes a member only when its clothes (and its kit at each level) exist; the queue is
run by `pumpBuilds(ms)` about 3 ms a frame (by the crowd, or once by `pedestrians`). `makePerson` still builds at once.

### Measured (2:40 pm, `CITY_PEOPLE.check()` — every row passes)

`nvidia-smi` during the runs: RTX 5060 Laptop GPU 37–61 % busy, 4.8–7.4 GB in use — other helpers' browsers; frame and step
times moved a lot run to run (an earlier run had frames of 20–120 ms with no build running at all: the machine, not the page).

| Check | Result |
|---|---|
| nobody on the carriageway (except on the crossing, inside its stripes) | 0 of 218,050 samples (70 s, every walker) |
| nobody off the pavements | 0 |
| no two people overlapping (centres ≥ 0.45 m) | closest 0.469 m |
| waits at red | 0 started on red; 50 waited; 70 crossings |
| exclusion zones (the café's tables, the door queue) kept clear | 0, 0 |
| theatre queue forms, in evening dress, spaced | 12 queued, 5 admitted after 70 s (50 coming over 40 s) |
| CPU a frame, 300 + 50 (sim, crowds, near people, builds) ≤ 1 ms | median 0.90 ms, 90th 1.5 ms, worst 7.0 ms |
| density follows the curve | 3 am 12, 6 pm 285 |
| deterministic (same seed and camera path) | true |
| feet at the near level ≤ 1 cm a step | 0.21 cm over 25 stances |
| 16+ new near people: no frame over 8 ms of people work | worst 6.2 ms; 16 near after 11 s |
| 300 people GPU time ≤ 3 ms at 1920 × 1080 (timer query) | 2.62 ms (near 14, mid 28, far 101) |
| (round one–three rows) | all pass; 2,500 seated 4.46 ms GPU |

Near people cost ~14 µs of CPU each now (forward kinematics written out in plain arithmetic and recomputed only below a joint
that changed; was ~67 µs). Counts on the Street mode from the pavement: ~14–22 near, ~30–50 mid, the rest far — fewer near than
the brief's 30 because only that many stand within 16 m at this density; `near`/`nearDist` raise it (and the GPU time).

### Weak points of round four (honestly)

- **Not seen moving.** Stills and numbers only: the steering, kerb waits and crossings, the cross-fades between idles, the
  sit-downs on benches have not been watched.
- **Crowded crossings jam a little**: at 300 people on two 4.5 m pavements, 10–15 % of walkers are briefly stopped near the
  crossing when it turns green (both flows meet the waiting crowd); some give up after 12 s and turn back.
- Mid-level people near 15 m still show the painted clothes (seams, flat shirts) and the dither of the near/mid cross-fade
  is visible in a still taken mid-fade.
- Walking companions (couples side by side) are not built: groups stand together but walk apart.
- No umbrellas; `rain` only removes sunglasses and sun hats.
- A clothes build step can still take 5–8 ms (the first build of a body type); on a busy machine single frames spike.
- Part A of the brief (white streaks on dark trousers, the floating prop, the seam and notch, faces, folds) — see below.

Pictures (main checkout, `.claude/progress-shots/today/`): `city-people4-street-pavement.png`, `-street-above.png`,
`-street-crossing.png`, `-street-bus.png`, `-theatre-queue.png`, `-walk-sequence.png`.
