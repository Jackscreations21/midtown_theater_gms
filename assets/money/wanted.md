# What the money needs from other files

Asked by the money helper, 24 December 2026. Nothing here is needed for the Buy, Property, Bank and Tours tabs to work; it finishes them.

## midtown.html, banner THE MONEY

1. **The page's check.** In `monCheck()`, straight before the line `const fails = out.filter(r => !r[0]).length;`:

```js
  if (L.own && L.own.check) { const R = await L.own.check(), bad = R.filter(r => !r[0]); line(!bad.length, `floors, loans, savings and tours, on books of their own: ${R.length - bad.length} of ${R.length}${bad.length ? ' — NOT ' + bad.map(r => r[1]).join('; ') : ''}`); }
```

   Until then the same check is `await MIDTOWN.money.spec.L.own.check()` (an array of `[passed, words]`) and runs in `node tools/money-check.mjs`.

2. **A handle**, in `MONEY_API` (the rest is reached through `MIDTOWN.money.spec.L.own` meanwhile):

```js
  own: async () => (await monLoad()).own,
```

## assets/trapdoor/venue.json, when the tower above the 5th floor is built

A block the Buy tab reads by itself (`towerOf` in `own.js`). A floor counts as for sale unless `owner` is `"him"` or `ready` is `false`:

```json
"tower": { "name": "The Trapdoor, upper floors", "type": "office", "age": 2026, "ready": true,
  "floors": [ { "level": 6, "sqft": 9000, "owner": "landlord" }, { "level": 7, "sqft": 9000, "owner": "landlord" } ] }
```

`level` is the storey he sees in the lift (6 to 40), whole numbers; `sqft` its floor area; `type` `"office"` or `"flats"`. Priced by `property.buildings.trapdoor` in `catalogue.json` ($760 a square foot at the 2nd floor, 0.6 % more a floor up). To dress his floors there, offer `setFloorState(id, floor, state)` as the street's towers do and say where; `own.look(now)` gives the states.

## Whoever shows the cameras in the house

When he buys a filming, one evening performance is chosen three weeks or so ahead. From any code that can reach the books (they are loaded a few seconds after the page settles, so ask again until `L` is there):

```js
const L = MIDTOWN.money.spec.L, F = L && L.own ? L.own.filmingOn('2027-02-10') : [];      // that day: [{ show: 'understudy', house: 'vw', date: '2027-02-10', curtain: 1170 }]
```

`house` is `h1`, `t2`, `vw` or `cm`; `curtain` is minutes after midnight, always that day's evening performance; nothing is there on other days. Every film, past and coming: `L.own.films({ key, t })` (`night`, `release`, `stage`: `booked`, `editing`, `cinemas` or `home`). The books need nothing back.

## assets/foh/sales/rates.json

`premium.sells` there is one share for every house. The books now use one for each (`houses.<h>.premiumSells` in `assets/money/rates.json`, handed over in `venue.js`). If the lobbies ever show how many premium seats went, take those, or the two will differ.

## The website's calendar, for the hours planner

The planned hours are in `localStorage` `midtown.trapdoor.planned`: `{ v: 1, on, days: { "2027-01-06": { "open": 600, "close": 1380 } } }`, minutes after midnight; `{ "shut": 1 }` is a day it stays shut, `{ "same": 1 }` the ordinary hours. A page that uses `assets/trapdoor/hours.js` with `H.extended()` has them already: `H.day(key, H.extended())` gives the planned `open` and `close`, `planned: true`, `was` (the ordinary ones), and `shut: true` with `H.words()` saying "closed all day". A page that reads the calendar's own key by itself does not, and should change to that. The site writes nothing here: a day he marks on his calendar beats the planner by itself.

## Anyone building something new to buy

Set its `state` in `assets/money/catalogue.json` from `"coming"` to `"ready"` when it can be bought and works, and say in the pull request what it earns: income and costs for a new business are not in the books yet (`own.js`, `groups`), so a thing made `ready` without them would only cost money. A new item takes a number `n` from 650 to 719, or 730 to 1023, that nobody has used.
