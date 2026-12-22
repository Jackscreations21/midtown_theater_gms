# The sound of the place

Jack's queue item (2026-12-21): *"Sound that fits where you stand: echo in the hall, muffled through walls backstage, the
show on a small speaker in the dressing rooms and lobby, crowd noise in the foyer"* — and the audience's murmur before the
show and at the interval, quiet as the house lights go down.

Code: `midtown.html`, section **THE SOUND OF THE PLACE** (just after THE BUILDING). Console: `MIDTOWN.sound`.
Switch it off for a visit with `?sound=plain` (no audio context is made at all: the sound is exactly as before).

## What goes through it

Only the Van Wezel's production (The Understudy), and only inside the Van Wezel: THE BUILDING's gate is untouched.

| Source | How it is played | How it reaches the graph |
|---|---|---|
| the items' recordings | `SHW.fileA`, an `<audio>` element (its `currentTime` is the show's clock) | `MediaElementAudioSourceNode` |
| the house music | `UND.el` | same |
| the closing songs | `UCL.el` (local files or picked blobs) | same |
| the sound check's band verse | `UDSC.el` | same |
| the line check's pink noise | `UDSC.ctx` buffer source | made in the graph's context once it runs |
| the applause | `APL` buffer source | made in the graph's context once it runs |
| the crowd | made here (synthetic babble, glasses, footsteps) | its own branch |

A routed element plays at **Show panel volume × the building's gate** (`bldLevel('vw')`); the graph does the rest. An element
that is not routed (no context yet, routing refused, `?sound=plain`) plays at **volume × `undPlace()`** exactly as before
(`sopPlace`). The element's own `volume` still scales what reaches the graph (measured: 0.8 → 0.4 is −6.5 dB, 0 is silence),
so the panel's volume, practice mode, slow motion, seek, pause and the clock are untouched.

## The graph

```
show ─► plain ───────────────────────────────────────────────► master   (the bypass: enable(false))
show ─► lp1 ─► lp2 ─► box ─► dir ─► dirPan ──────────────────► proc ─► master ─► speakers (+ meter)
                        └─► rev ─► convolver (hall, 1.8 s) ─► revPan ─► proc
show ─► mono ─► 35 ms ─► hp ─► lp ─► lp ─► peak ─► tanh drive ─► relay ─► room (+2 short reflections) ─► proc
crowd: few + many (babble) + clinks ─► cLP ─► proc, and ─► convolver
```

One convolver, nine biquads, two short delays in a loop, one wave shaper. The hall's impulse response is made in code
(`sopIR`: 18 ms pre-delay, ten early reflections, a noise tail decaying at 1.8 s whose top darkens with time).

Every frame `sopTick` finds the listener's zone (`sopZone`) and that zone's settings (`sopTarget`), eases its working copy
toward them off the frame's `dt` (time constant 0.15 s, so about half a second; the crowd 0.9 s, the hush) and hands them to
the AudioParams with 30 ms `setTargetAtTime` ramps. Nothing uses a timer; nothing reads or holds the show's clock.

## The zones

| Zone | Where | What it sounds like |
|---|---|---|
| hall | inside the back wall's arc, between the side walls | direct and full; reverb send 0.18 + 0.0075·d (drier at the front, wetter at the back); top falls a little with distance; the seated audience's talk around you |
| pit | under the lift | nearly the hall's, a little duller |
| stage | inside the proscenium's width | direct, reverb 0.13, the monitors' bleed (a full-range wedge, 0.18) |
| wing | the deck outside the opening, the fly gallery | the opening heard from its side (panned), duller with every metre offstage, the house's reverb from the opening's side |
| stairs | the shafts to the stage | the corridor's sound at the foot, the wing's at the top, by height |
| corridor | the basement corridor, the passages, the lower corridor | the show through the floor (170 Hz) and down the nearer stage stairs through every door on the way (each closed door ×0.12 in level, its top falling); the relay's thin speakers by the stage stairs |
| dressing | dressing rooms 1–9 | the small wall speaker (320 Hz–3.5 kHz, mono, a touch of drive), louder near it; the room's two short reflections; the muffled show through the room's door and the corridor |
| room | the green room, chorus rooms, wardrobe, offices, catering, the musicians' lounge | as the dressing rooms (their speaker is the nearest) |
| under | the trap room (the deck overhead: the band's low end), the mechanical room | muffled |
| foyer | between the back wall and the glass; the side foyers outside the stalls doors; the gallery | the relay's ceiling speakers; the thump through the stalls doors, opening to nearly the hall's sound in an open doorway; the crowd |
| booth | the tech booth, the follow-spot booth | the hall through the window (boxy: +6 dB at 450 Hz, 2.6 kHz top), the monitor; its door open lets more in |
| attic | the crew way, the catwalk | the hall through the ceiling |
| street | the plaza in front of the glass, the stage-door yard (inside the gate's box) | a low thud (110 Hz, −40 dB), more with the street doors open |
| elsewhere | outside the Van Wezel | silent (THE BUILDING) |

Doors read live from `DOORS.list` by name: the 26 stalls doors, the three street doors, the two stage stairs, the four
passage doors, every dressing room and lower room, the lounge, the mechanical room, the booth's two.

## The crowd

`vwAudCounts` every quarter second: in the foyer (waiting + half of those on their way + those leaving), the seated (when
talking), the line outside. Talking: always, except while the show plays (from the lead-in, the house lights going down,
to the house going home); the change eases over ~3 s (the hush). Practice mode: none.
Sound: two loops rendered once in an `OfflineAudioContext` (off the main thread): 4 near voices and 22 far ones, each a
sawtooth buzz through three moving formants, syllables 0.11–0.27 s in phrases of 3–11 with pauses, fricatives; and a 12 s
loop of glasses and footsteps (`sopClinks`). Level: near voices up to six people, the far babble as √(n/400), glasses with
the foyer's count.

**The applause (round 2, 2026-12-21; Jack: "the people sound like snare drums sometimes").** One 12 s stereo loop shared by
the Van Wezel's bows and house 1's and Theatre 2's clapping (`aplStep`, built a few people a frame from the first frame a show
is on — never in one frame): 240 people (`VWA.clap.crowd`), 10 of them near, each clap one of 48 shapes (a band-pass burst at
0.9–2.6 kHz rolled off over ~3.5 kHz, a 1.5–4 ms raised-cosine rise, a 5–13 ms fall, and a low body at 220–450 Hz), each person
loose in time (±9 % a clap, a drifting tempo, 2.4–4.6 claps a second), their own swell and the house's, levelled by RMS and
soft-limited; house 1's and Theatre 2's go through a room (a convolver on `sopIR`, 1.5 / 1.1 s) — they went in dry. Measured
offline on the buffer itself (its 5 ms envelope and spectrum): crest factor 12.3 → 6.4, distinct hard hits 5.1 a second → 0,
the envelope's 0.5 s swell 3 % → 18 %, energy under 300 Hz 0 → 5 %, centroid 2.0 → 2.1 kHz. The foyer's footsteps were a
high-passed click with no rise over a 95 Hz thump (a snare and a kick): now a scuff under ~1.8 kHz with a 4 ms rise, heel
then toe, over a soft knock, at about half the level. **Nobody has heard either.**

## The props

A small black box high on the wall by the door of each dressing room, the green room, the chorus rooms, wardrobe, the
production office and the musicians' lounge: 15 instances of one 12-triangle box, one draw call, drawn only from inside
the Van Wezel (BACKSTAGE's gate).

## The API

- `MIDTOWN.sound.state` — mode, context state, latency, which elements are routed, the zone, the people, the settings now,
  the frame cost (`ms`, `msMax`, `msParts`), what making it cost (`made`).
- `MIDTOWN.sound.enable(on)` — off: the plain path (the graph's bypass and the old volumes).
- `MIDTOWN.sound.check()` → Promise — the zones at the named places and the measured sound there against what each should be.
- `MIDTOWN.sound.measure(places)` → Promise — per place: dB against the plain path (pink noise), the 100 Hz / 1 kHz / 5 kHz
  bands, the spectral centroid, the reverberation time of the tail and the tail's level 50–150 ms after a stop ("wet"), and
  the same for 4 s of a recorded item. Rendered offline through the same graph code as the live one.
- `MIDTOWN.sound.crowdLevel({ foyer, hall, line }, [x, y, z])` → Promise — the crowd's level heard there, dBFS.
- `MIDTOWN.sound.test(on)` — pink noise into the live graph; `MIDTOWN.sound.meter()` — the live output's level, bands, centroid.
- `MIDTOWN.sound.at(x, y, z)` — the zone and settings at a point.

## Theatre 2 (2026-12-21)

The Heist's recordings, its spoken overlays and its effects pass through a SECOND copy of this graph in the same context
(`sopBuild(ctx, null, T2_RT)`: `sopBuild` and `sopIR` take the room's reverberation time; the impulse responses are cached by
sample rate and RT), with settings of its own (`t2SndTarget` in THEATRE 2'S EVENING): a 0.9 s room for a small house — the stalls
direct and full, wetter toward the back; the stage dry; the booth through its window; under the stage the low end; the lobby by
Theatre 2's house doors and the backstage corridor by its stage door muffled through them (DOORS' state, the distance), quiet
(at most −8 dB); elsewhere silent. Its own master carries the place's level (THE BUILDING's fade inside, the leak outside);
the elements play at the panel's volume. Not routed (no context, `?sound=plain`, a refused routing): exactly as before. Console:
`MIDTOWN.theatre2.show.sound`, `MIDTOWN.theatre2.show.levels()` (docs/theatre2-show-format.md has the measured levels).

## Not done

- House 1 (Hamilton, archived) is not routed through this graph.
- Nobody has listened to it. Everything above was measured, not heard.

## Measured (2026-12-21, headless Chrome, 48 kHz; nobody listened)

`MIDTOWN.sound.measure()`: pink noise (and 4 s of *I Am the Lightning* from 40 s) through the graph, dB against the plain
path; bands are 1/3 octave, also against the plain path; "wet" is the tail 50–150 ms after a stop against the steady level.
Doors as the page had them (the stalls doors shut unless named).

| Place | Zone | dB | 100 Hz | 1 kHz | 5 kHz | centroid | RT | wet | item dB / centroid |
|---|---|---|---|---|---|---|---|---|---|
| centre stalls | hall | +0.7 | +1.2 | +0.7 | +0.7 | 2808 Hz | 1.78 s | −7.0 | +0.1 / 795 Hz |
| back row | hall | +1.4 | +2.2 | +1.5 | +1.3 | 2275 | 1.77 | −3.9 | 0.0 / 800 |
| front row | hall | +1.3 | +1.6 | +1.3 | +1.3 | 3060 | 1.78 | −9.9 | +1.0 / 784 |
| on stage | stage | +0.4 | +0.1 | +0.3 | +0.5 | 3197 | 1.75 | −14.6 | +0.1 / 788 |
| a wing (stage right) | wing | −1.9 | −1.6 | −1.5 | +1.4 | 1618 | 1.70 | −7.0 | −2.3 / 761 |
| corridor by the stage stairs | corridor | −18.0 | −17.7 | −19.6 | −19.6 | 962 | 1.84 | −6.3 | −17.9 / 451 |
| corridor midway | corridor | −23.0 | −20.2 | −31.8 | −31.6 | 316 | 1.85 | −4.7 | −24.0 / 205 |
| dressing room 5 near its speaker | dressing | −10.8 | −21.6 | −7.9 | −15.6 | 1670 | 1.29 | −18.9 | −13.7 / 954 |
| dressing room 5 far from it | dressing | −19.0 | −22.8 | −16.9 | −24.6 | 1462 | 1.84 | −11.2 | −21.4 / 753 |
| side foyer, stalls door shut | foyer | −16.1 | −16.5 | −15.9 | −12.7 | 1727 | 1.81 | −7.9 | −19.0 / 673 |
| side foyer, in the open door | foyer | +0.2 | +0.7 | +0.4 | +1.2 | 2266 | 1.66 | −5.9 | +1.1 / 771 |
| tech booth (its doors open) | booth | −3.1 | −2.9 | −2.8 | −0.2 | 1834 | 1.76 | −6.3 | −4.0 / 818 |
| tech booth (doors shut, earlier run) | booth | −5.1 | −5.1 | −3.2 | −9.0 | 920 | 1.78 | −3.4 | −4.9 / 528 |
| the street outside the doors | street | −40.7 | −35.3 | −104 | −105 | 61 | — | — | −40.7 / 74 |

The plain path's centroids: pink noise 3247 Hz, the item 763 Hz. (The dressing room's RT and the corridor's are the muffled
hall's tail; the room's own reflections are short.)
