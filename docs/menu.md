# The menu bar

Jack, 2026-12-22: "can you find a way to condens down that menu at the top". The header had grown to six or seven rows of
buttons (about 260 px on the Midtown side, 330 px on the Van Wezel side, at 1366 × 768). It is now one 48 px row:

**Midtown House** · *where you are* (for example "House 1 · Hamilton") · **Go to** · **Show** · **Stage** · **View** ·
(**More**) · **Help** · … · **Skip to** and the clock · **Hide menu**

Each word opens a small panel under it. A click away or Escape closes it; moving the mouse along the bar while one is open
opens the next. The house the camera is in comes first: its section is marked "you are here" (in gold), and in Go to the view
you are standing at is ticked. The places across the street (↗, a short walk over that reloads the page) have their own column.
**Money** (after Help, 2026-12-23) is one press with no menu under it: it opens and shuts the money's panel (`docs/money.md`).
**More** only appears when something new lands in the header that the bar does not know yet.

Nothing was renamed or rewired: every button keeps its id, its words and what it does. The script after the header in
`midtown.html` (banner THE MENU BAR's wiring) moves them into the panels, and sorts anything the page adds to the header later
(by id: `MIDTOWN.menu.home(el)` says where an element goes). `MIDTOWN.menu.check()` is a row of `MIDTOWN.checkAll()`.

## Where did each old button go

| Old button(s) | Now |
|---|---|
| Back of house, Front row, On stage, Up on the gallery, Stage-left wing, Fly tower, Pit | Go to → House 1 |
| Theatre 2, Understage | Go to → Theatre 2 |
| Lobby, Backstage | Go to → Lobby and backstage |
| Broadway, Broadway east | Go to → Broadway |
| Van Wezel, VW Backstage, VW Store, VW Understage, VW Booth, VW Crew way, VW Stage, VW The Understudy | Go to → Van Wezel |
| Carol Morsani, CM Seats, CM Stage, CM Backstage, CM Dock, CM Dressing rooms, CM Booth | Go to → Carol Morsani Hall |
| (any view marked ↗) | Go to → the "Across the street ↗" column |
| Audience | Show → The house you are in |
| Show (house 1's Hamilton on the Midtown side; The Understudy on the Van Wezel side), Blocking | Show → House 1 · Hamilton / Van Wezel · The Understudy |
| The Heist | Show → Theatre 2 · The Heist at Pemberton's |
| Day (the Van Wezel's day panel) | Show → Van Wezel · The Understudy |
| Beetlejuice | Show → Carol Morsani Hall · Beetlejuice |
| Build, Lights, Preview, Flys, Spikes | Stage → Tools |
| Rig, Worklight Stage 1 / Theatre 2, Set fitted / Real size | Stage → Lights and set size |
| Lifts: Front ▲ ▼, Back ▲ ▼ | Stage → Theatre 2 |
| VW ▼, VW ▲, VW guards, VW doors | Stage → Van Wezel |
| Set: Before the show … Set: Bows, Set: with the show, Reset the stage, Curtain | Stage → Van Wezel: the set for each moment |
| Load out, Load in, Pause load, Cancel load, the speed slider | Stage → Van Wezel: load out and load in |
| Orbit, Walk | View → Moving about |
| Director's camera, Photo | View → Cameras |
| House light, Van Wezel house light (sliders) | View → Light in the houses |
| Street: Actual time, Day, Night | View → Light on Broadway |
| Voices, Tags, Rumble | View → While you watch |
| Stage ? | Help → Working the stage (with a list of the keys and what is on) |
| Skip to, the clock, Back to real time | the bar's right end, as before (one click) |
| "Standing by — start the show" note | over the view, top left, where it was |
| Hide menu / Show menu (and H) | the bar's right end, as before |
| House 1: audience, Clear house, Line up, its speed, Carol Morsani: audience | unchanged: hidden, reached through Audience (THE AUDIENCE ON DEMAND) |

The words that were the header's second line (the productions on each side) are in Help → What is on.
