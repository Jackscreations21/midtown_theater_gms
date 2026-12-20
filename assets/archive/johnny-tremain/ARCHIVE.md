# Johnny Tremain on Theatre 2, archived (2026-12-20)

Jack: *"have an agent get rid of all the johnny tremain stuff from the stage"* — he wants Theatre 2's stage empty for a show
of his own.

Nothing was deleted. The production's data files are in this folder, its documents are in `docs/archive/johnny-tremain/`,
and all of its code is still in `midtown.html`, behind one switch that is off — the same way Hamilton was archived
(`assets/archive/hamilton/ARCHIVE.md`).

## Bring it back

1. In `midtown.html`, near the top of the module script (the banner `THE THEATRE 2 SWITCH`, just under
   `THE PRODUCTION SWITCH`), change

   ```js
   const THEATRE2_KEY = null;
   ```

   to

   ```js
   const THEATRE2_KEY = 'johnny-tremain';
   ```

2. That is all. No file has to move back: the production's table (`THEATRE2_PRODUCTIONS['johnny-tremain']`, just above the
   switch) reads every file from this folder.

To look at it without editing anything, open `midtown.html?theatre2=johnny-tremain`. With the key set, `?theatre2=none`
shows the bare stage. The Theatre 2 switch is independent of `?production=` (the Van Wezel's / house 1's show): any
combination works.

**Jack's ten local-only models** (the CGTrader ones: armchair, bench, kitchen-table, kitchen-benches, trestle-table,
workbench, door-frame, window-flat, shop-doors, warehouse-corner — never in git, `.gitignore`) were in
`assets/johnny-tremain/models/` on his laptop. Move them by hand into `assets/archive/johnny-tremain/models/` (the
`.gitignore` lines now name that folder); until then those ten pieces show their stand-ins when the switch is on, as on Pages.

Checked on 2026-12-20 in headless Chrome (D3D11 on the RTX 5060), the page at e61f781 beside the page with
`?theatre2=johnny-tremain`, the ten local models in place both times: every check gave the same result (show, lx 73/73,
actors, walls, vanWezel, evenCheck, vanWezel.production, scenery, under 16/16, street, `MIDTOWN.jt.check()`,
`MIDTOWN.jtLights.check()` 128/128 drawn, 48/48 looks, 66/66 segments), the same two buttons and the same 49 files fetched;
five views of Theatre 2 (back of house, stalls, side, high, the stage-left wing) were the same picture to the pixel but for 17
pixels (1–4 levels) at one small spot on the set in the stalls view, and the fps readout.

## What the switch turns off

With `THEATRE2_KEY = null` none of these is fetched, built, shown or named:

| What | Where it is in `midtown.html` |
|---|---|
| The set: every piece's stand-in (boxes, cylinders) and its slotted GLB, the practicals' flames, the furnace's mouth | `THEATRE 2: JOHNNY TREMAIN — THE SET` (`JT`, `jtBuild`, `jtModels`) |
| The scene changes: strike → big sets off the back lift → on the front lift → set → lights, Next / Prev / Auto / Skip / speeds, PageDown / PageUp | the same (`jtGo`, `jtScene`, `jtAuto`) |
| The "Johnny Tremain" header button and its panel (scene picker, Stalls view, Check) | the same (`JT.btn`, `jtPanel`) — the hooks are inside `if (JT.url)` |
| `MIDTOWN.jt` (scene, next, prev, pieces, check, …) | the same |
| The lighting rig: 128 units (114 hung + 14 practicals) on FOH 1–2, booms, four electrics, side booms, ground row, the booth's followspots, hazers; its 48 looks for 66 segments | `THEATRE 2: JOHNNY TREMAIN — THE LIGHTS` (`JTL`, `jtlBuild`) — not called |
| The rig's light in every material (the `uJt*` shader terms) | `jtlPatchScene` returns 0 with no rig |
| The "T2 rig" header button and its panel; the QLC+ desk over Art-Net (`tools/artnet-relay.py`) | `jtlUI`, `JTL_DESK` |
| Theatre 2's Auto ending in its ghost light | `jtTick` (never ticked) |
| JOHNNY TREMAIN on Theatre 2's street marquee (now THEATRE 2) | `ST_OURS` |

What stays with no production: Theatre 2 itself (the scan, its seats and proscenium), its booth, desk and followspot props
(`house2Works`), its doors, its basement and the two lifts (`MIDTOWN.under`, THE UNDERGROUND — permanent stage equipment;
its CONTRACT is in `docs/archive/johnny-tremain/` because Johnny Tremain's set was the first to use it), its worklight, its
ghost light, the house light slider. `MIDTOWN.jtLights` stays as a handle (its `check()` says PASS, "no production in
Theatre 2"). `MIDTOWN.theatre2.check()` proves the stage bare: no set or rig group, no button or panel, no `MIDTOWN.jt`, and
none of this folder's files fetched.

## Putting a new show on Theatre 2

Add a table to `THEATRE2_PRODUCTIONS` with its own key, `title` (the marquee), `name` (the button and panels), and its files,
then set `THEATRE2_KEY` (or test with `?theatre2=<key>`):

- `set` — a ground plan in this production's format (`docs/archive/johnny-tremain/set-format.md`; checked by
  `tools/jt-set-check.py`): the pieces, the scenes and segments, how each piece is stored and shifted round the lifts. It gets
  the header button named `name`, the scene panel, the shifts and `MIDTOWN.jt`.
- `models` — the folder holding its `manifest.json` and GLBs (`models/README.md` here is the recipe).
- `rig` — a rig file in the Theatre 2 rig's format (`tools/jt-rig.py` writes one; `docs/archive/johnny-tremain/LIGHT-PLOT.md`
  shows what it holds): its units, its looks keyed by the set's look tags, the DMX patch. It gets the "T2 rig" button.
- `qlc` — the folder of its QLC+ workspace (named in the desk's tooltip only).

Leave `rig` out for a show lit by the house, or `set` out for a rig on a bare stage. A show that needs something the set
format cannot say (a cue list on a clock, actors, music) is THE PRODUCTION SWITCH's kind — the engines there are house 1's
and the Van Wezel's; putting one in Theatre 2 is new work.

## What was moved, and from where

All with `git mv`, so `git log --follow` reaches their history.

| Now | Was |
|---|---|
| `assets/archive/johnny-tremain/set.json` | `assets/johnny-tremain/set.json` |
| `assets/archive/johnny-tremain/rig.json` | `assets/johnny-tremain/rig.json` |
| `assets/archive/johnny-tremain/models/` (README.md, manifest.json, 35 GLBs) | `assets/johnny-tremain/models/` |
| `assets/archive/johnny-tremain/qlc/README.md`, `qlc/johnny-tremain.qxw` | `assets/johnny-tremain/qlc/` |
| `docs/archive/johnny-tremain/BREAKDOWN.md` | `docs/johnny-tremain/BREAKDOWN.md` |
| `docs/archive/johnny-tremain/CONTRACT.md` | `docs/johnny-tremain/CONTRACT.md` |
| `docs/archive/johnny-tremain/LIGHT-PLOT.md` | `docs/johnny-tremain/LIGHT-PLOT.md` |
| `docs/archive/johnny-tremain/LIGHTING-NEEDS.md` | `docs/johnny-tremain/LIGHTING-NEEDS.md` |
| `docs/archive/johnny-tremain/PROGRAMME-CREDITS.md` | `docs/johnny-tremain/PROGRAMME-CREDITS.md` |
| `docs/archive/johnny-tremain/set-format.md` | `docs/johnny-tremain/set-format.md` |

No file changed as it moved: the paths in their own text (the `about` lines, the READMEs) still name the old folders.

## What was not moved, and why

- **The code.** It is all in `midtown.html` behind the switch.
- **The generators in `tools/`** (`jt-rig.py`, `jt-qlc.py`, `jt-set-check.py`, `jt-fit/`, `artnet-test.py`). Untouched; they
  still name `assets/johnny-tremain/` and `docs/johnny-tremain/`. To run one again, point its paths at the archive folders
  first. `tools/artnet-relay.py` (QLC+ → the page) is any rig's.
- **`assets/fixtures/`** (the units' models): the lighting engines' own, for any production.
