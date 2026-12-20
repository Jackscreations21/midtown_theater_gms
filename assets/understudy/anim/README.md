# assets/understudy/anim: animation clips

Fetched 2026-12-20 from Quaternius's **Universal Animation Library** (UAL 1) and **Universal Animation Library 2** (UAL 2), the free **Standard** tier of each, from itch.io with "No thanks, just take me to the downloads" (no account, no payment, no email). Licence **CC0 1.0**, as stated on both itch.io pages and in each pack's `License.txt` (copied here verbatim as `QUATERNIUS-UAL-License.txt`). Full record: `../CREDITS.md`.

**Not wired into the game.** A later helper does that (see "Using clips.json" below).

| File | What | Size |
|---|---|---|
| `ual-show-clips.glb` | The library's skinned UE5-style mannequin (65 joints, 2 meshes, 13.7k triangles) with the 27 clips below. Made by `tools/retarget-anim.py subset` from the packs' `Unreal-Godot/UAL1_Standard.glb` and `UAL2_Standard.glb` (the **in-place** versions; the `_RM` root-motion versions were used only to measure strides). Animation data untouched: every original channel (fingers included) and its keys, 30 fps, LINEAR. | 5.81 MB |
| `clips.json` | The same 27 clips baked onto the game's 15-part mannequin: local Euler rotations per part + pelvis offset, 30 fps | 0.52 MB |
| `QUATERNIUS-UAL-License.txt` | the packs' licence file | 332 B |

Contact sheets (stick figures, front and side, 8 frames a clip, the game rig in colour over the library skeleton in grey): `.claude/progress-shots/anim/<Clip>.png` (local only; `.claude/` is git-ignored). The numerical validation report: `.claude/progress-shots/anim/_validation-report.json`.

## The clips

`loop`: the name ends `_Loop`. A looping clip stores frames 0 … n−1 with n = round(length × 30): frame n would be frame 0 again. A one-shot stores n + 1 frames (both ends). Stride: metres travelled per loop that keep the planted foot still (measured from the in-place clip, game scale); `speed` = stride / length.

| Clip | From | Length (s) | Frames | Loop | Stride / speed (game scale) | Use in the show |
|---|---|---|---|---|---|---|
| `Idle_Loop` | UAL1 | 2.50 | 75 | yes | | standing |
| `Idle_Talking_Loop` | UAL1 | 2.93 | 88 | yes | | talking, gesturing |
| `Walk_Loop` | UAL1 | 1.33 | 40 | yes | 1.11 m / 0.83 m/s | walk |
| `Walk_Formal_Loop` | UAL1 | 1.33 | 40 | yes | 1.11 m / 0.83 m/s | upright walk (front of house, ushers) |
| `Jog_Fwd_Loop` | UAL1 | 0.93 | 28 | yes | 1.36 m / 1.46 m/s | hurrying (see the jog note) |
| `Sitting_Enter` | UAL1 | 1.30 | 40 | no | | sit down (pelvis 0.81 → 0.50 m) |
| `Sitting_Idle_Loop` | UAL1 | 1.67 | 50 | yes | | seated (audience, green room) |
| `Sitting_Talking_Loop` | UAL1 | 2.93 | 88 | yes | | seated, talking |
| `Sitting_Exit` | UAL1 | 1.03 | 32 | no | | stand up |
| `Push_Loop` | UAL1 | 2.67 | 80 | yes | 0.61 m / 0.23 m/s | crew pushing a wagon / truck |
| `PickUp_Table` | UAL1 | 0.83 | 26 | no | | pick something up off a table |
| `Interact` | UAL1 | 2.00 | 61 | no | | reach and press / take (a door, a switch, a prop) |
| `Fixing_Kneeling` | UAL1 | 5.20 | 157 | no | | crew kneeling to fix / spike / plug in (see the floor note) |
| `Dance_Loop` | UAL1 | 1.00 | 30 | yes | | one-beat dance loop |
| `Jump_Start` | UAL1 | 1.33 | 41 | no | | jump take-off |
| `Jump_Loop` | UAL1 | 2.50 | 75 | yes | | in the air |
| `Jump_Land` | UAL1 | 1.27 | 39 | no | | landing |
| `Crouch_Idle_Loop` | UAL1 | 2.93 | 88 | yes | | crouched (crew under a platform, hiding) |
| `Walk_Carry_Loop` | UAL2 | 2.00 | 60 | yes | 1.11 m / 0.56 m/s | walking with a box held in front |
| `Idle_FoldArms_Loop` | UAL2 | 2.50 | 75 | yes | | arms folded (stage manager, waiting) |
| `Idle_No_Loop` | UAL2 | 2.50 | 75 | yes | | shaking the head, "no" |
| `Yes` | UAL2 | 2.50 | 76 | no | | nodding, "yes" |
| `Idle_TalkingPhone_Loop` | UAL2 | 2.93 | 88 | yes | | on the phone / a headset call |
| `Idle_Rail_Loop` | UAL2 | 2.50 | 75 | yes | | leaning on a rail (fly rail, balcony front) |
| `Idle_Rail_Call` | UAL2 | 2.50 | 76 | no | | leaning on a rail and calling out |
| `Consume` | UAL2 | 1.33 | 41 | no | | drink / eat (lobby bar) |
| `Chest_Open` | UAL2 | 1.37 | 42 | no | | open a trunk (costume / prop trunk) |

**Not in the free tier, so not here:** clapping, waving, bowing, pointing, a dedicated carry-pick-up, sitting on the floor. The free Standard tier is 45 clips per library (UAL 1: 43 animations in the GLB including `A_TPose`; UAL 2: 43); the rest are in the paid Pro/Source tiers, which were not touched. Left out as not this show's: combat, pistol, sword, spell, swimming, driving, death, hits, zombie, farming, parkour, shield, slide, roll, sprint, crouch walk.

## The library's real skeleton (checked in the file)

65 joints, one skin, names exactly (UE5-mannequin style, but `Head` is capitalised and there is no `neck_02`, no twist bones, no IK bones):

```
Armature
└─ root                     (rotation −90° about X: the Z-up rig turned Y-up by the exporter)
   └─ pelvis
      ├─ spine_01 ─ spine_02 ─ spine_03
      │     ├─ neck_01 ─ Head
      │     ├─ clavicle_l ─ upperarm_l ─ lowerarm_l ─ hand_l ─ index/middle/pinky/ring/thumb_01…04_leaf_l
      │     └─ clavicle_r ─ upperarm_r ─ lowerarm_r ─ hand_r ─ (the same fingers, _r)
      ├─ thigh_l ─ calf_l ─ foot_l ─ ball_l ─ ball_leaf_l
      └─ thigh_r ─ calf_r ─ foot_r ─ ball_r ─ ball_leaf_r
```

- World frame after the root's turn: **Y up, metres, facing +Z, her left (`_l`) on +X** — the game's own frame; no facing fix is needed (measured: toes 0.149 m ahead of the ankles at rest, `thigh_l` at x +0.089).
- **Rest pose = T-pose**: the nodes' own transforms are a T-pose, upper arms horizontal (measured: `upperarm_l → lowerarm_l` points (1, 0, −0.02)). The clip `A_TPose` is the same pose.
- Size: pelvis at 0.917 m, `Head` joint at 1.569 m, hip-to-ankle 0.830 m (the game's: 0.752 m, so the scale is **0.906**).
- `pelvis` is the hips; `root` stays at the origin in the in-place files and carries the travel in the `_RM` files.

## Bone mapping: library → game (as used by tools/retarget-anim.py)

| Game part | Driven by (world rotation of) | Rest-direction alignment: library from → to | game from → to |
|---|---|---|---|
| pelvis | `pelvis` (+ its world travel × 0.906 → the pelvis offset) | none | |
| spine | `spine_03` (the chest: what the arms hang from) | `spine_01 → neck_01` | spine → head |
| head | `Head` (the neck folded in) | none | |
| upperarm_L / _R | `upperarm_l` / `_r` (clavicle folded in, because world rotations are used) | `upperarm → lowerarm` | upperarm → forearm |
| forearm_L / _R | `lowerarm_l` / `_r` | `lowerarm → hand` | forearm → hand |
| hand_L / _R | `hand_l` / `_r` (fingers dropped) | `hand → middle_01` | the forearm's direction |
| thigh_L / _R | `thigh_l` / `_r` | `thigh → calf` | thigh → shin |
| shin_L / _R | `calf_l` / `_r` | `calf → foot` | shin → foot |
| foot_L / _R | `foot_l` / `_r` (`ball` ignored) | none | |

## The retarget (what the tool does)

1. Every clip is sampled at 30 fps; forward kinematics give each library bone's world rotation `Q_b(t)` and the rest pose's `Q_b(rest)` (the T-pose).
2. **The rest poses differ** (library T-pose, game arms down), so a plain delta `Q(t)·Q(rest)⁻¹` would throw the arms up and back. The tool first makes a *matched* rest: for each limb it takes the swing `A_p` that turns the library bone's rest direction onto the game part's rest direction (arms: 90° down; legs and spine: a few degrees). Then the game part's world rotation is `G_p(t) = Q_b(t) · Q_b(rest)⁻¹ · A_p⁻¹` (the game's rest rotations are all identity), so **each game bone points exactly where the library bone points**, and the twist is the library's twist about that bone.
3. Local rotation `L_p = G_parent⁻¹ · G_p` in the game's own hierarchy → three.js Euler order **'XYZ'**. Euler triples are made continuous frame to frame (no 2π wraps, the twin solution picked when nearer).
4. Pelvis offset = the library pelvis's world travel from rest × 0.906 (`pelvis`), and `pelvisY` = the game pelvis's rest height 0.845 + that offset's y.
5. Stride for the locomotion loops: the planted (lower) foot's backward speed under her in the in-place clip × length. The `_RM` files' root travel is kept as `strideRM` for comparison (walks 1.18 m vs 1.11 m; push 0.72 vs 0.61; jog 4.53 vs 1.36 — see the jog note).

Rebuild: `python -E -P tools/retarget-anim.py bake assets/understudy/anim/ual-show-clips.glb assets/mannequin-woman-rig.glb assets/understudy/anim/clips.json --rm <UAL1_Standard_RM.glb> <UAL2_Standard_RM.glb> --sheets .claude/progress-shots/anim --report .claude/progress-shots/anim/_validation-report.json` (pure Python + numpy; matplotlib for `--sheets`; ~25 s). The `_RM` GLBs are not in the repository; without `--rm` the strides still come from the feet. `subset` remakes the GLB from the two packs.

## Validation (2026-12-20, all 27 clips)

- **No NaN** anywhere.
- **Bone directions**: game FK from the baked Eulers against the library's own joints, every limb bone (upper arm, forearm, thigh, shin), every frame: worst cosine **1.0000** in every clip. The spine part (one part for three bones) is checked on its own: worst cosine 0.98 in idles and walks, down to 0.93 jog, 0.91 stand-up, 0.88 jump/crouch, **0.84** kneeling (about 33°: a curled back drawn as one straight part).
- **Left/right**: names map `_l`→`_L`; the sheets show her left (blue) on screen-right from the front and on +X; the walk's right arm swings forward with the left leg.
- **Forward is +Z**: the in-place walk's planted foot slides toward −Z (so she walks +Z); the `_RM` root travel is +Z (`strideDir` (0, 0, 1.18)).
- **Feet below hips** in every frame of every clip. Ankle height: idle 0.090 m (the game's rest ankle is at 0.095); lowest **−0.005 m in `Fixing_Kneeling`** (the kneeling foot touches the floor plane).
- **Knees bend backwards only, elbows forwards only** (the game's sign: knee `shin.rotation.x ≥ 0`, elbow `forearm.rotation.x ≤ 0`, ±0.25/0.35 slack): no violation.
- **Joint ranges** (total local rotation per part: spine 1.4 rad, head 1.3, thigh 2.4, knee 2.7, elbow 2.75, upper arm 3.0, wrist 1.75, ankle 1.3): two small overruns, both the source's: `Sitting_Exit` left wrist 1.82 rad at frame 6; `Fixing_Kneeling` right ankle 1.33 rad at frame 132 (the toes tucked while kneeling).
- **Loop seams**: last frame → frame 0 is no bigger than an ordinary frame step in each loop (idle 0.01 rad; walks 0.16–0.33 rad, the same as their own fastest steps).

## Known limits, for whoever wires it in

- **Different proportions → floor contact is approximate.** Library hip-to-ankle 0.83 m vs the game's 0.75 m, and different thigh/shin ratios: standing and walking feet land within a centimetre or two, but **kneeling and crouching** (`Fixing_Kneeling`, `Crouch_Idle_Loop`, `Jump_*`) put a knee or the toes slightly through or above the floor. Correct the legs with the game's `rigIK` (ankle target clamped to the floor) or use those clips for the upper body only.
- **The spine is one part**: a curled back becomes a straight lean at the chest's angle; heads and arms are placed correctly relative to the chest.
- **Interpolating Eulers**: near y = ±π/2 (`Fixing_Kneeling` right upper arm, `Consume` left hand) the stored triples are continuous rotations but x and z trade off quickly; to blend between frames build quaternions from the triples and slerp, or just sample the nearest frame (30 fps).
- **Jog**: the root-motion file travels 4.53 m a loop (4.9 m/s), which does not match its feet (1.36 m a loop, 1.46 m/s); the feet's value is the one that keeps them planted. The jog's push-off straightens the knee within a frame (1.06 rad in 1/30 s): that is in the source.
- `Walk_Loop` and `Walk_Formal_Loop` share the same timing and stride (1.11 m / 1.33 s). The game's own walk cycle is 1.3 m (`RIG_GAIT.cycle`): drive the clip by distance, `t = (pose.dist / stride mod 1) × length`, to keep the feet planted at any speed.
- **Determinism (the game's rule)**: sample `clips.json` as a pure function of show time or distance (frame = floor(t × 30) or a slerp between two frames); never advance a mixer by `dt`, never `setTimeout`.
- Hands have no fingers in the game: the library's finger animation (in the GLB) is dropped by the bake.

## Using clips.json

```
{ "format": "understudy-anim-clips/1", "fps": 30, "euler": "XYZ",
  "parts": ["pelvis","spine","head","thigh_L","shin_L","foot_L","thigh_R","shin_R","foot_R",
            "upperarm_L","forearm_L","hand_L","upperarm_R","forearm_R","hand_R"],     // = RIG_NAMES
  "pelvisRest": [x, y, z],
  "clips": { "Walk_Loop": { "length": 1.3333, "loop": true, "frames": 40,
                            "stride": 1.1073, "speed": 0.8305, "strideRM": 1.1777, "strideDir": [0,0,1.178],
                            "rot": [[45 numbers: rx,ry,rz for each part in "parts" order], …],   // radians
                            "pelvis": [[dx,dy,dz], …],      // m, from the pelvis's rest place, her frame
                            "pelvisY": [y, …] }, … } }
```

Per frame: `P[parts[i]].rotation.set(rot[3i], rot[3i+1], rot[3i+2])` (order XYZ, the three.js default) and `P.pelvis.position = pelvisRest + pelvis`. That is the same pose vector shape as the moves' `DV` (part rotations, then the pelvis offset), so a clip can be blended with the game's own gait and moves.
