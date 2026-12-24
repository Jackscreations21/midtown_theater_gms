# The theatre school and the game

Wired in on 24 December 2026: nine places in `midtown.html` (look for `SCHOOL`), the books (`school` in `assets/money/own.js` and `venue.js`, `theatre-school` in `catalogue.json`).

What it uses of the page: the street as built (its frame, `regions`, the pavement's height), `ESC.held` (the walk held while the fees screen is open or a sheet is read), `escCtx` (the sound), `placeCamera`, the camera and the renderer, `BOOT.on` (nothing is built behind the loading screen) and the books' `own.school()`, asked once a second (whose it is). It adds no lamps and no shadows. If anything in it fails it stops itself with one console error and puts him back on the pavement. Nothing of it is built on the Van Wezel side.

The pure functions, for anybody else (`money.js`): `makeBooks(data).day('YYYY-MM-DD', owned, choices)` → `{ open, kind, name, pupils, income, cost, net, lines }`; `owned` is `false`, `true` or the date it was bought; `lines` are `[[name, why, [[what, dollars in (or out, below nought)], …]], …]`. `groups(from, date, seconds, choices)` is the same as the ledger wants it. In the page: `MIDTOWN.venues.school.takings(date)`. A finished day never changes: a term can only be settled before it starts. Rent goes by the hour, open or shut; the rest of a day counts when its last class is over.

`MIDTOWN.venues.school.setOwned(true, '2027-01-04')`, or `(false)`, opens or shuts it by hand; the books have the last word when they load or change.

If the front `front at u -73` is renamed or moved, change `front` in `data.json`.

The far level's bare legs, found here in `assets/city/people.js`, are mended there now; the same correction in `folk.js` finds nothing to change and does no harm.
