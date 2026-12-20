# `assets/understudy-choreo.json` — The Understudy's choreography

The dancing, the stage business and the movement of *The Understudy*, made to the scores: a beat grid per song, an
original move library (keyframed poses), a routine for every number (formations, paths and move sequences per section),
light gesture beats for the spoken scenes, a move for every bow, and a movement signature for each principal. It layers
on `assets/understudy-blocking.json`: the blocking still owns the doors, the entrances and exits, the wagons and the spoken
scenes; inside each song the choreography owns where everybody stands and what they do. All of it is original; nothing
is taken from Hamilton, from Trans-Siberian Orchestra shows or from any other production. No lyrics are in the file.

Frames are the blocking's: **stage frame**, metres, x + stage LEFT, z + toward the house, y over the deck (the engine's
own y is 0.045 higher: add it as the blocking loader already does). Facing: 0 the house, 90 stage left, −90 stage right,
180 upstage. Times are seconds into an item of `assets/understudy-show.json`; `trackIds` maps an item id to the
compiled track id (`und-02` → `1-02`).

Generated, not hand-written: `gen` scripts live outside the repository (see "Regenerating"). Nobody has seen it move yet.

## Top level

| key | what |
|---|---|
| `format` | `"understudy-choreo 1"` |
| `trackIds` | copy of the blocking's map, item id → compiled track id |
| `beats` | the beat grid per item (songs from the scores; spoken items a nominal 120 grid) |
| `tempoTable` | `{ table: { id: [bpm, firstBeat] } }`, a drop-in replacement for `UND_BEAT` |
| `moves` | the move library, id → move |
| `numbers` | a routine per song, `und-01` … `und-19` |
| `scenes` | gesture beats for the spoken items, item id → `[{ who, at, move, counts, note }]` |
| `bows` | a move for each bow of `bows.order` in the blocking |
| `principals` | each named character's movement signature |
| `engine` | one-line reminders of the extension below |
| `pass` | `2` from the second pass (the format string is unchanged: everything the page reads is still where it was) |
| `partnering` | (second pass) the tango's lead/follow links, `und-06` |
| `gaits` | (second pass) each principal's walk: stride, cadence, arm swing, posture, and the gait move |
| `props` | (second pass) `attach` (how each prop sits in the hand or on the body), `kits` (who needs what in each number), `setDowns` (the blocking's set-down points checked against the carrier) |
| `band` | (second pass) who plays what when: play / solo / feature / rest / hit / fill, per song, derived from the routines |
| `idles` | (second pass) the listening vocabulary and the gap rule |
| `timing` | (second pass) each body's own lateness in beats (already baked into `canon`) |
| `gags` | (second pass) the running gags: the truss crossings, the Critic's foot, the false endings, the takes |

## `beats`

Computed from the score files with the renderer's own rule: a section's length is bars × 4 × 60 / tempo, a section's
tempo is its form entry's, else the section's, else the song's; tempo changes happen only at section boundaries. The
renderer puts 0.15 s of silence before the first note, so **bar 1 beat 1 is at 0.15 s** in every song.

```jsonc
"und-08": { "bpm": 160, "meter": 4, "firstBeat": 0.15,
            "changes": [ { "at": 18.15, "bpm": 96 }, { "at": 25.65, "bpm": 160 }, … ],   // the engine's own beat-file shape
            "measuredSeconds": 100.9, "musicEnd": 99.33, "ringOut": 1.57,
            "sections": [ { "key": "kick", "name": "kick", "start": 0.15, "end": 3.15, "bar": 1, "bars": 2, "bpm": 160,
                            "beat0": 0, "what": "kick-off hits" }, …,
                          { "key": "tail", "name": "tail", "start": 99.33, "end": 100.9, "bars": 0, … } ] }
```

- `beat0` is the absolute beat (0 = bar 1 beat 1) the section starts on; beats count on across tempo changes, exactly as
  `beatCompile` counts them (verified: the engine's rule puts every section's `beat0` at its `start` to 0.01 s).
- `key` is unique within the song (`riff`, `riff#2`, …); `transpose` (semitones) is present where the score transposes.
- `tail` is the reverb ring-out from the last bar to the measured length, so the sections tile 0.15 … the item's end.
- Spoken items carry `{ bpm: 120, firstBeat: 0, nominal: true }` so their gesture counts have a clock (2 counts a second).

`tempoTable.table` gives `[bpm, firstBeat]` per song for the lighting's rock layer: the bpm is the tempo the song holds
longest and firstBeat is that grid's phase. It replaces the loudness estimates in `UND_BEAT`; und-07, 08, 11, 12, 13,
14, 18 and 19 were wrong there. Songs with tempo changes are exact only through `beats[id].changes`.

## `moves`

```jsonc
"u-push-case": { "name": "Push a road case, lock the caster", "category": "pedestrian",   // pedestrian | comedy | rock | group
  "counts": 4, "loop": true, "mirrorable": true, "energy": 3, "difficulty": 2,
  "travel": { "dir": "none", "metres": 0, "returns": true },       // "path" for a gait: a step cycle the path carries
  "footwork": "…", "arms": "…", "torso": "…", "weight": "…",       // the choreographer's notes
  "prop": "case", "accent": [0, 3], "start": "…", "note": "…", "partner": "u-…", "gait": true,   // when relevant
  "keys": [ { "c": 0, "ease": "smooth",
              "legL": { "dz", "dy", "pitch", "dx" }, "legR": { … },
              "armL": { "fwd", "abd", "elbow", "twist", "hand" }, "armR": { … },
              "spine": [rx, ry, rz], "head": [rx, ry, rz], "pelvis": [rx, ry, rz],
              "pel": { "x", "drop", "z" }, "body": { "x", "y", "z", "yaw" } }, … ] }
```

- **Every key is complete**: all nine channels, carried forward by the generator, so the evaluator never guesses.
- Channels are the arguments of the engine's pose helpers: `legL/legR` → `dvLeg(V, s, dz, dy, pitch, pel.drop, dx)`
  (metres forward / up / out from the ankle's rest place; pitch radians, + lifts the heel); `armL/armR` →
  `dvArm(V, s, fwd, abd, elbow, twist, hand)` (radians; fwd ≈ 2.9 is overhead, abd raises out to the side);
  `spine/head/pelvis` → `dvRot` (rx + pitches forward/nods down, ry + turns to her left, **rz + tilts the top to her
  RIGHT** — the first pass wrote "to her left" and authored its moves that way; the second pass worked the sign out from
  three.js's Euler rotation on the rig's identity-rest joints (her left is +x, so a positive turn about +z carries +y
  toward −x) and flipped rz on every first-pass key, so the data now means what its notes say);
  `pel` → `dvPel(V, x, drop, z)` (drop + lowers the pelvis; the legs bend to keep the feet down); `body` →
  `dvBody(V, x, y, z, yaw)` (her own frame; used only inside a move and always back to 0 by its last count).
- `c` is the count (0 … counts). `ease` belongs to the segment arriving at that key: `smooth` (smoothstep, the
  default), `linear` (used for strikes and accents), `hold` (a step at the key).
- `loop: true` — the last key is a copy of the first at `c = counts`, so the loop has no seam. `loop: false` — played
  once and its last shape held (the engine's `once`).
- **Moves do not travel.** `body.x/y/z` start and end at 0 in every move (a step-touch or grapevine shifts and comes
  back within its counts); `u-pivot-turn` ends at yaw 2π, which is home (never loop it). Covering ground is the path's
  job; `gait: true` moves (`u-carry-case`, `u-work-walk`, `u-tiptoe`, `u-strut`, `u-tango-walk`, `u-slowmo-run`,
  `u-truss-step`) are step cycles in place, one count a step, played while a path moves her.
- `mirrorable: true` — the engine's `danceMirror` (an entry's `mirror`) makes the stage-right version.
- `u-lurch-1 … u-lurch-9` are one family (Key Change): each starts at the notch below, jolts past its own and settles.
- `u-tango-dip` / `u-tango-dipped` are a lead and a follow; they are registered as two **solo** moves and both appear
  in the routine (the engine's `with`/pair mechanism would copy the lead's move onto the follow, so `with` is not used).
  The second pass keeps them (unused) and adds the tango as a true pair: `u-tango-lead-walk` / `u-tango-follow-walk`,
  `u-tango-lead-hold` / `u-tango-ocho` / `u-tango-gancho`, `u-tango-dip-lead` / `u-tango-dip-follow` (each names its
  `partner`), placed by the `partnering` links (below).
- Ids all start `u-`; none collides with the 96 names already in `DANCE` (checked against midtown.html).

## `numbers`

```jsonc
"und-02": { "title", "act", "idea", "style", "comic",
  "sections": [ {                                 // the readable routine, one per beat-grid section (tail included)
      "key", "name", "bar", "bars", "start", "end", "bpm", "beat0", "what", "transpose"?,
      "formation": { "<body>": { "x", "z", "facing", "on"?, "y"? } },   // where everyone on stage is at the section's start
      "paths": [ { "who", "fromBeat", "toBeat", "via": [[x, z], …], "gait"?, "crosses"?: "truss-ring" } ],
      "parts": [ { "who": "<group>" | [ids], "bodies": [ids], "sequence": [
                   { "beat", "bar", "count", "at", "move", "repeats": n | "fill", "mirror"?, "speed"?,
                     "canon"?: { "order": [ids], "offsetBeats": n }, "note"? } ] } ],
      "defaults"?: { "<body>": "<move>" }, "featured"?, "note"? } ],
  "cast": { "<body>": {                           // the same routine FLATTENED for the engine — use this to load
      "windows":   [ { "from", "to", "fromPoint": [x, z], "toPoint": [x, z] | null, "retimeExit"? } ],
      "waypoints": [ { "at", "x", "z", "dwell"?, "facing"?, "on"?, "y"? } ],     // blocking waypoint rules
      "moves":     [ { "beat", "at", "move", "counts", "speed"?, "mirror"?, "canon"?, "note"? } ] } },  // actor.moves[] shape
  "pairs": [["sparky", "mist"]],                  // allowed inside 0.9 m of each other (the tango)
  "overrides": [ { "who", "section", "blockingAt", "was": [x, z], "now": [x, z], "why" } ] }
```

### How it layers on the blocking (`cast`)

A **window** is a stretch the body is on stage inside the item, by the blocking: from the innermost point of its
entrance (or 0, if she was already on) to the first via point of its exit (or the item's end). Inside a window the
choreography owns her position:

1. **Remove** that body's blocking waypoints of that item with `from < at < to` (strictly; the door points at the window's
   edges stay). If a window has `retimeExit`, first move the blocking's exit (the via waypoint at `was` and the off
   waypoint after it) later by `shift` seconds — then remove. (Only und-08's town1, so the kazoo plays in the kazoo bars.)
2. **Insert** `cast[body].waypoints` with `track: item`. They follow the blocking format exactly: she arrives at `at`;
   with `dwell` she leaves `dwell` s after arriving; without it she stands and leaves just in time for the next leg
   (1.3 m/s); `dwell: 0` points are walk-throughs that round the set pieces. `on` and `y` are as in the blocking
   (platform riders). On a tie in time, keep the choreography's point.
3. **Append** `cast[body].moves` to that actor's `moves[]` with `track: item`. `at` is always on a whole beat (the
   engine snaps); a fraction of a beat is in `canon` (s, added after the snap — the engine's own field). `counts` is
   **how many beats it is danced** (the engine's meaning); `speed` is the move's counts per beat. A once-move's
   `counts` already includes the hold until the next move. Moves never overlap a walk unless they are a gait.

Bodies not in `cast` (and every spoken scene) stay as the blocking has them. The `overrides` list records where a
formation moved someone more than 0.6 m from where the blocking had them at a section start (527 entries: the
choreography retimes everything onto bars, as the blocking's times were never synced to the music).

How positions were made: explicit formations per section (the choreographer's), the rest from the blocking's spot at
that moment, nudged clear of the set and ≥ 0.95 m from everyone on their level; travel between formations arrives on
the new section's downbeat at ≤ 1.45 m/s, routed round the set pieces and props of the right act (a visibility graph);
in Act Two a crossing that is much shorter over the fallen truss goes over it and gets `u-truss-step` at the crossing.
Remaining transition clashes were reduced with detour points and small delays (best of up to 18 passes).

## `scenes`, `bows`, `principals`

- `scenes[item]` — one gesture per piece of blocking business (`do`) plus a few hand-set beats, each
  `{ who, at, move, counts, note }`; append to `actor.moves[]` with `track: item` (counts on the nominal 120 grid).
  Act Two scenes 2 and 3 (1.6 s, 1.4 s) have one gesture each.
- `bows` — `order[n].moves[] = { who, at, move, counts }` on `bows.track` (`und-spoken-act2-scene6`, seconds into it,
  past its 14.9 s as the blocking's bows are); positions stay the blocking's. `company` and `curtain` give the final
  company bow and the waving-and-dancing as the curtain comes in.
- `principals[id]` — `posture` (offsets to add to her idle: `spine`, `head` [rx, ry, rz], `pel`), `gestures` (her move
  ids, in order of habit), `walk { tempo (steps/min), quality, gait }`, and for Dot `arc` (number by number). The
  routines already use these; the posture offsets are for the engine's idle and walk (optional, see 4 below).

## The engine extension (midtown.html)

Four pieces; 1–3 are needed for anyone to dance. Names below are the engine's own (`DANCE`, `dvLeg`, `dvArm`, `dvRot`,
`dvPel`, `dvBody`, `dEase`, `beatCompile`, `BEAT`, the actors' `path` and `moves`).

**1. The evaluator** — registers every JSON move as a `DANCE` entry. About 30 lines:

```js
// THE UNDERSTUDY: keyframed moves from assets/understudy-choreo.json (docs/understudy-choreo-format.md)
const UCH_CH = ['legL', 'legR', 'armL', 'armR', 'spine', 'head', 'pelvis', 'pel', 'body'];
function uchMix(a, b, e) {                                    // two complete keys, channel by channel
  const o = {};
  for (const ch of UCH_CH) {
    const x = a[ch], y = b[ch];
    o[ch] = Array.isArray(x) ? x.map((v, i) => v + (y[i] - v) * e)
                             : Object.fromEntries(Object.keys(x).map(f => [f, x[f] + (y[f] - x[f]) * e]));
  }
  return o;
}
function uchPose(V, k) {                                      // one complete key into the pose vector
  const d = k.pel.drop;
  dvPel(V, k.pel.x, d, k.pel.z);
  dvLeg(V, 'L', k.legL.dz, k.legL.dy, k.legL.pitch, d, k.legL.dx);
  dvLeg(V, 'R', k.legR.dz, k.legR.dy, k.legR.pitch, d, k.legR.dx);
  dvArm(V, 'L', k.armL.fwd, k.armL.abd, k.armL.elbow, k.armL.twist, k.armL.hand);
  dvArm(V, 'R', k.armR.fwd, k.armR.abd, k.armR.elbow, k.armR.twist, k.armR.hand);
  dvRot(V, 'spine', ...k.spine); dvRot(V, 'head', ...k.head); dvRot(V, 'pelvis', ...k.pelvis);
  dvBody(V, k.body.x, k.body.y, k.body.z, k.body.yaw);
}
function uchMove(m) {
  const K = m.keys, n = m.counts;
  const body = K.some(k => k.body.x || k.body.y || k.body.z || k.body.yaw);
  return { counts: n, once: !m.loop, body, desc: m.name, f(V, k, u) {
    const c = u * n;                                          // u: 0…1 through the loop, or (once) through the move
    let i = 0; while (i < K.length - 1 && K[i + 1].c <= c) i++;
    const a = K[i], b = K[Math.min(i + 1, K.length - 1)];
    if (b === a || b.c <= a.c) return uchPose(V, a);
    const f = (c - a.c) / (b.c - a.c), ease = b.ease || 'smooth';
    uchPose(V, uchMix(a, b, ease === 'hold' ? 0 : ease === 'linear' ? f : dEase(f)));
  } };
}
function uchRegister(d) { for (const [id, m] of Object.entries(d.moves)) if (!DANCE[id]) DANCE[id] = uchMove(m); }
```

**2. The beat grid** — merge the songs' (and the nominal spoken) grids into the beat file, under both ids:

```js
function uchBeats(d) {
  const tracks = Object.assign({}, BEAT.d && BEAT.d.tracks);
  for (const [id, g] of Object.entries(d.beats)) {
    const t = { bpm: g.bpm, firstBeat: g.firstBeat, meter: g.meter || 4, changes: g.changes || [] };
    tracks[id] = t; if (d.trackIds[id]) tracks[d.trackIds[id]] = t;
  }
  beatCompile({ tracks });
}
```

**3. The routines, scenes and bows into the actors** — before the actors compile (where the blocking file is turned
into `ACT.actors`), with `A` = the blocking's actors by id (`{ path, moves }`, item ids as tracks — map them through
`trackIds` exactly as the blocking's own waypoints are mapped):

```js
function uchApply(d, A) {
  for (const [item, num] of Object.entries(d.numbers)) for (const [who, c] of Object.entries(num.cast)) {
    const a = A[who]; if (!a) continue; a.moves = a.moves || [];
    for (const w of c.windows) {
      if (w.retimeExit) for (const p of a.path)
        if (p.track === item && p.at >= w.retimeExit.was - 0.01 && p.at <= w.retimeExit.was + 3) p.at += w.retimeExit.shift;
      a.path = a.path.filter(p => !(p.track === item && p.at > w.from + 1e-3 && p.at < w.to - 1e-3));
    }
    for (const p of c.waypoints) a.path.push(Object.assign({ track: item }, p));
    for (const m of c.moves) a.moves.push({ track: item, at: m.at, move: m.move, counts: m.counts,
      ...(m.speed ? { speed: m.speed } : {}), ...(m.mirror ? { mirror: true } : {}), ...(m.canon ? { canon: m.canon } : {}) });
  }
  for (const [item, rows] of Object.entries(d.scenes)) for (const r of rows)
    if (A[r.who]) (A[r.who].moves = A[r.who].moves || []).push({ track: item, at: r.at, move: r.move, counts: r.counts });
  for (const o of d.bows.order) for (const r of o.moves)
    if (A[r.who]) (A[r.who].moves = A[r.who].moves || []).push({ track: d.bows.track, at: r.at, move: r.move, counts: r.counts });
  for (const a of Object.values(A)) a.path.sort((p, q) => ORDER(p.track) - ORDER(q.track) || p.at - q.at);   // ORDER: the show's item order
}
// at load: fetch the file, then uchRegister(d); uchBeats(d); uchApply(d, A) — and replace UND_BEAT with d.tempoTable.table
```

**4. Optional, for it to read fully**:
- **The und-12 freeze** (`items[].freeze`, 0 … 0.97): exempt `dot` from the freeze — her small moves are the number.
- **Props in hand** (`moves[id].prop`): guitar, violin, bass, sticks, accordion, triangle, kazoo, clipboard, hockey
  stick, headset, broom, case, cable, notebook — attach to `hand_R` / `hand_L` while the move plays.
- **Riding** (`on`, `y`) is the blocking's own requirement (platforms, wagons, the Zamboni); the choreography uses the
  same fields. The crossing lane in und-10 (z 4.92) assumes the house curtain is upstage of z 4.8.
- **Principals' posture**: add `principals[id].posture` to the idle pose and use `walk.gait` while walking.

## Verification (scripts, and what they check)

`verify.py` (see Regenerating) checks: the JSON parses; every body, item and move id exists and no move id collides
with `DANCE`; every key of every move uses only the nine channels and stays within joint limits (legs within reach,
elbows 0…2.6 rad, spine/head ranges, body offsets back to 0); loops close; the beat grid reproduces each section start
by the engine's own beat rule; each number's sections tile 0.15 s … the measured length; every routine sampled every
half beat: positions inside the stage (±8.42 standing, the legs while walking) or on their platform's top, clear of the
set pieces, props and wagons of that moment (0.22 m standing, 0.08 m squeezing past), inside the truss ring only while
`u-truss-step` plays; no two bodies on the same level within 0.9 m standing or 0.6 m passing; every leg of every path at
≤ 2.5 m/s. `movecheck.py` evaluates every move with the evaluator above (no NaN, loops seamless) and reports the fastest
channel speeds (median 4 rad/s at 120 bpm, the fastest the jump's arm swing, 22 rad/s).

Known, reported, not failed: bodies standing where the previous spoken scene left them for the first moments of a song
(the blocking's), and traffic within 0.9 m of a door's via point (the blocking's door timing).

## Regenerating

The generator and checks are outside the repository: `build.py` (writes this file), `core.py` (scores, blocking, set),
`moves.py` (the library), `numbers.py` (the routines), `extra.py` (scenes, bows, principals), `gen.py` (formations,
routing, timing, flattening), `posmodel.py`, `verify.py`, `movecheck.py`. Run `python build.py`, then `python verify.py`.
The scores are read from the Understudy's song folder (read only); lyric sheets were read for structure only.
(By the second pass `numbers.py`, `posmodel.py` and the first `verify.py` were gone: the first pass can no longer be
regenerated; the second pass starts from its output.)

The second pass is a post-process on the first pass's file, in the scratchpad's `choreo2/` (it imports the first pass's
`moves.py` and `gen.py` for their key builders and set obstacles): `sim.py` (a line-for-line Python copy of the page's
`actCompile` / `actPose` / `undChoreoPaths` / `undChoreoFix`, so positions are checked as the game plays them),
`moves2.py` (rz fix, humanising, the new moves), `tango.py`, `positions2.py` (fast legs, close passes, overrides),
`manual.py` (the hand fixes), `carry.py` (carriers to their set-down points), `routines2.py` (the routines), `extras2.py` (gaits, props, band, idles, gags),
`build2.py` (`python build2.py`, about 4 minutes; `--reuse-positions` skips the position search) and `verify.py`.
It keeps the first pass's file as `first-pass.json` and always starts from it.

## Second pass (2026-12-20)

What changed in the data (all of it still in the shapes above; nothing the page reads was renamed or removed):

- **Positions.** Every close pass and every override is fixed, measured with a copy of the page's own path model
  (`sim.py`): no two bodies on one level pass within 0.6 m in view (the wings, |x| > 8.42, are not in view and are
  reported separately), no leg the choreography writes is faster than 2.2 m/s (so `undChoreoFix` moves nothing), and every
  override is within 0.6 m of what plays. To do it the second pass sometimes **takes over a blocking point** of the item:
  a new window `{ from, to, fromPoint: null, toPoint: null, owns: "…" }` exactly around that one point (rule 1 removes it)
  and a copy of it in `waypoints` marked `fromBlocking: true`, re-timed or moved. Door points (`off`, `door`) are copied
  as they are. Other edits: walk-through detours (`dwell: 0`), re-timed departures, a body stepping aside for two
  seconds to let someone past (`note: "steps aside…"`), a few hand fixes (`manual.py`: und-08's exit queue to the SL2 door, und-09, und-10, und-19's crossing round Dot), and — where the carrier is the choreography's to move and the walk fits under 2.2 m/s — a stop at the blocking's set-down point so she puts the prop down where it lives (`note: "sets the … down where it lives"`: the work light, the triangle, the fish tray, the celeste in und-07, wind-machine-2).
- **Overrides** are recomputed from what plays: one per body per section where she stands more than 0.6 m from the
  blocking's place at that moment. When she is travelling on the downbeat the record is taken where she arrives
  (`why` says so). `was` is `null` where the blocking has her off stage.
- **Moves.** 85 new moves (182 in all), every one with `blendIn` / `blendOut` (s) and the first pass's humanised: the
  rz sign fixed (above), the head 0.15 count and the wrists 0.1 count behind the body (follow-through), a dip and a
  gather a quarter count before each accent (preparation), and a fixed small asymmetry (the left elbow a little more
  bent, the right arm a little more forward). New: listening idles (`u-idle-*`), Dot's arc (`u-dot-frozen`,
  `-breath-hands`, `-thaw`, `-free`, `-spin`, `-knee-slide`, `-catch`), Lars (`u-lars-preen`, `-flex`, `-point`, `-sulk`,
  `-kneel`), Sir Reginald conducting (`u-conduct`, `-big`, `-cutoff`, `u-orate-wide`), Sparky and Mist (`u-sparky-goal`,
  `-elbow`, `u-mist-waft`, `-sigh`), the Critic's foot (`u-critic-tap-1` … `-5`, `u-critic-catch`), the takes and false
  endings (`u-take-snap`, `u-end-tada`, `-fist`, `-point`, `-jazz`, `-kneel`, `-lean`), the truss gag (`u-truss-careful`,
  `-hop`, `-hurdle`, `-limbo`, `-trip`: `gait: true`, `crossing: true`), work-song labour (`u-haul-rope`, `u-hammer`,
  `u-ratchet`, `u-pass-swing`, `u-shoulder-case`), the finale (`u-kick-high`, `u-chasse-turn`, `u-shimmy`, `u-clap-high`,
  `u-arms-wave`, `u-hip-bump`, `u-picture-high` / `-mid` / `-low`), the tango pair, the band (`u-inst-rest`,
  `u-guitar-bend`, `u-violin-solo`, `u-drum-hit`, `u-keys-gliss`) and a walk per principal (`u-gait-*`).
- **Routines.** Rebuilt number by number (`numbers[id].sections[].parts` now hold the second pass's readable routine;
  the first pass's are kept as `parts1`). The flattened `cast[body].moves` are what plays. New fields on an entry:
  `look`, `blendIn`, `blendOut`, `gait: true` (a walk cycle or a truss crossing, played while the path moves her),
  `idle: true` (a listening idle that fills a gap), `truss: n` (the show's n-th crossing). Each body's own lateness
  (`timing.offsetBeats`, 0 … 0.1 beat) is already added into `canon`, except on gaits.
- **Bodies the blocking places** but who are on stage during a song now have a cast entry with `windows: []`,
  `waypoints: []` and only `moves` (`note` says so), so nobody visible stands still. Stage Fright (und-12) has moves only
  for Dot (anything else there would override the freeze).
- **The page's own moves by name.** Entries may name the page's instrument moves `guitar`, `guitar-bang`, `bass`,
  `keys`, `drums`, `violin`, `accordion`, `headbang` (they are in `DANCE`, not in `moves`); `speed` gives the feel
  (0.5 half time, 2 double time; a drum entry at `speed` 2 is a fill).
- **Scenes.** Rows with `idle: true` (and `look`) are listening idles for bodies standing at a stop with no `do` (the
  page's `talk` takes the stops with `do`), so nobody is a statue in the spoken scenes either.

## Second pass: what the page must add

In order of how much they change what is seen. Each is optional in the sense that the file still plays without it.

**A. `look`: eyeline.** An entry (or scene row) with `look` turns her head (and a little of her chest) to a body id or
a stage point `[x, z]` while the entry plays, on top of the move:

```js
// after danceApply for actor a at show time T (pose P = a.obj.userData.body.userData.parts)
function undLook(a, m, T) {                       // m: the active entry with m.look
  let tx, tz;
  if (Array.isArray(m.look)) [tx, tz] = m.look;
  else { const o = ACT.actors.find(q => q.id === m.look); if (!o) return; const p = actPose(o, T); if (!p.visible) return; tx = p.x; tz = p.z; }
  const me = actPose(a, T), want = Math.atan2(tx - me.x, tz - me.z);            // stage frame, 0 = the house
  let d = THREE.MathUtils.euclideanModulo(want - me.yaw + Math.PI, 2 * Math.PI) - Math.PI;   // her head's turn, + to her left
  d = THREE.MathUtils.clamp(d, -1.25, 1.25);
  const k = undLookEase(a, m, T);                 // 0 → 1 over 0.3 s from the entry's start (and back over 0.3 s at its end)
  P.head.rotation.y += 0.7 * d * k; P.spine.rotation.y += 0.3 * d * k;
}
```

**B. `blendIn` / `blendOut`.** Use the entry's (else its move's) seconds instead of the fixed 0.35 / 0.4 in
`undKeyMove` (`bin`, `bout`): a strike blends in over 0.18 s, a ballad sway over 0.5 s; gaits 0.2 s each way.

**C. Gait entries.** `gait: true` entries cover exactly the stretches the page's path model walks her (the second pass
computed them from the same model); play them in place of the page's own walk cycle, at the entry's `speed` (worked
out from her pace so the feet do not slide: one count a step, steps of about 0.62 m). Or, if the page's procedural walk
is kept, drive it from `gaits[who]`:

```js
// gaits[who] (crew / town / band entries list their bodies in `who`); dot switches to gaits.dot.then from und-14
const g = undGait(a.id, itemId);                       // { stride, cadence, armSwing, armSwingSide?, lean, headPitch, bounce, shoulderTurn }
walk.strideLength = g.stride; walk.stepsPerMinute = g.cadence;    // the cycle's phase still comes from distance walked
walk.armSwing = g.armSwing;   if (g.armSwingSide) walk.armSwingOnly = g.armSwingSide;   // Glenda's left arm holds the clipboard
P.spine.rotation.x += g.lean; P.head.rotation.x += g.headPitch; bodyY += g.bounce * heelStrike(phase);
P.spine.rotation.y += g.shoulderTurn * Math.sin(2 * Math.PI * phase);
```

Truss crossings are gait entries too (`truss: n`, the move `u-truss-*`): they are short (about a second at their
`speed`) and centred on the moment her path crosses the fallen truss; the move lifts her (`body.y`) over it or ducks
her under the propped high end. Nothing else is needed; a page that wants the feet exact can slow the path by a few
tenths of a second there.

**D. Partnering (the tango, und-06).** `partnering['und-06'].links[]`: `{ from, to (s into the item), lead, follow,
frame: 'closed' | 'promenade' | 'giro' | 'dip', offset: { x, z, yaw, orbit? }, weight?, note }`. While a link is active
the follow is placed and turned from the lead (her own waypoints already carry the same places, so without this she is
in the right spot but faces the way she walks):

```js
function undPartner(T) {                                       // after every actor's pose is known, before drawing
  const P = UNDC.partnering && UNDC.partnering[itemId]; if (!P) return;
  for (const l of P.links) {
    const t = T - track.start; if (t < l.from || t > l.to) continue;
    const L = ACT.actors.find(q => q.id === l.lead), F = ACT.actors.find(q => q.id === l.follow);
    const lp = L.obj.position, ly = L.obj.rotation.y;          // world; convert the offset from his frame
    const ox = l.offset.x, oz = l.offset.z;                    // x his left, z his front (metres)
    const k = undLinkEase(l, t);                               // 0 → 1 over 0.4 s at each end of the link
    if (l.offset.orbit) { /* giro: keep her where her path has her (she circles him); only turn her to face him */ }
    else { F.obj.position.x += k * (lp.x + ox * Math.cos(ly) + oz * Math.sin(ly) - F.obj.position.x);
           F.obj.position.z += k * (lp.z - ox * Math.sin(ly) + oz * Math.cos(ly) - F.obj.position.z); }
    const face = l.offset.orbit ? Math.atan2(lp.x - F.obj.position.x, lp.z - F.obj.position.z) : ly + l.offset.yaw * Math.PI / 180;
    F.obj.rotation.y = THREE.MathUtils.lerp(F.obj.rotation.y, face, k);   // (wrap the angle)
  }
}
```

Exempt the pair from `undAvoid` while linked (it already exempts `numbers[].pairs`). The dip (`frame: 'dip'`,
`weight: 'follow'`): the follow's `u-tango-dip-follow` leans her back over his right arm; the page may add a hand
contact (his `hand_R` to her spine at 0.35 m up the back, her `hand_R` in his `hand_L`) by IK if it has it; the poses
are built so the hands are within 0.1 m without it.

**E. Props in hand.** `props.attach[prop]`: `{ hand: 'hand_R' | 'hand_L' | 'both' | 'body' | 'head' | 'none', grip,
rot, at?, slung, note? }` (grip in the hand's frame, metres; `at` in her frame for `body` props: x her left, y up, z
forward). `props.kits[item][who]`: the props her moves in that number use (from `moves[id].prop` and, for the page's
instrument moves, guitar/bass/violin/accordion/sticks). Show a kit prop **for her whole time on stage in that item**
(from her entrance to her exit, or the item's start/end), never popping in and out between moves: in hand while a move
with that `prop` plays, at its `slung` place otherwise. The blocking's own carried props (`carriedBy`) win over a kit
prop of the same kind. `props.setDowns[]` lists every place the blocking puts a carried prop down, with where the
carrier really is then (`carrierAt`) and the gap; where the gap is over 0.8 m `now` is a point at her feet (0.45 m
toward the blocking's spot). Ten remain (mostly und-01's procession, where the walk would be faster than 2.2 m/s, and
the cable coil and Lars's coat): keep the blocking's spot, keep the prop in her hands until she is within 0.8 m of it
or, if she never is, slide it from her hands to the spot over 0.6 s low over the floor, rather than let it appear
away from her.

```js
function undKit(a, T, itemId) {                       // each frame, per visible actor
  const kit = (UNDC.props.kits[itemId] || {})[a.id] || []; const m = activeEntry(a, T), mv = m && UNDC.moves[m.move];
  for (const p of kit) {
    const A = UNDC.props.attach[p], o = kitMesh(a, p);    // one mesh per actor and prop, made once
    if (mv && mv.prop === p) attachTo(o, A.hand === 'body' ? 'spine' : A.hand, A.grip || A.at, A.rot);
    else attachSlung(o, A.slung);
    o.visible = true;
  }
}
```

**F. Breath on holds.** A once-move past its last key holds still; add a breath so a held pose is alive:
`spine.rotation.x += 0.012 * sin(2π t / 3.6)`, `head.rotation.x -= 0.006 * sin(2π t / 3.6)`, phase per actor
(`hash(a.id)`). Also under every `idle: true` entry.

**G. `ease` is ignored by the page.** The page's evaluator is a Catmull-Rom through the keys (good); the second pass's
accent keys are placed a quarter count apart so the spline cannot overshoot far. Nothing to do; noted so nobody
"fixes" the data toward linear segments.

**H. Nothing to change, for the record.** Moves-only cast entries (`windows: []`, `waypoints: []`) already load
(`undChoreoRead` takes empty arrays). The new windows with `owns` follow rule 1 unchanged. `overrides[].was` may be
`null`. Scene rows may carry `idle`, `look`. `band`, `idles`, `timing` and `gags` are for people and tools (a
rehearsal panel could show `band.songs[id]` as a part sheet); nothing in the page needs them.

## Second pass: verification (`choreo2/verify.py`)

Checks, all against the page's own path model: ids (every body, item and move exists; the page's own instrument moves
exist in `DANCE`; no new id collides); the move library (complete keys, elbows 0 … 2.6, arms forward ≤ 3.15, spine
≤ 1.0, head ≤ 1.2, every leg's reach ≤ 0.95 m, loops close, `body` home by the last key, no NaN; the fastest channel and
the median at 120 bpm reported); the beat grid tiles every song; every entry starts on the grid (`at` on a whole beat,
the fraction in `canon`) and none overlaps the next; nobody visible stands still without a move for more than a second;
a move in every section of every song; no two bodies on one level within 0.6 m in view; no choreographed leg over
2.5 m/s and nothing for `undChoreoFix` to move; choreographed marks inside the stage; every override within 0.6 m of
what plays (as `actors.und.overrides()` measures); the follow at the link's distance from the lead whenever they stand;
every prop a move uses has an attachment; scene rows inside their items. Reported, not failed: standing pairs between
0.6 and 0.9 m, traffic in the wings, and the blocking's set-downs that are far from their carriers.
