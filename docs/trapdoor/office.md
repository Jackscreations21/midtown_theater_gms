# An office on a floor of his

Jack, 24 December 2026: "make it so i can use a floor i buy for an office and i can make money online and its a lot cheaper then the other stuff to do the online stuff". The money side (prices, what each online business brings, where the figures come from): [`../money.md`](../money.md), "An office, and businesses online". This page is the place itself.

Nothing is fitted anywhere until he buys a floor, leaves it empty and buys an office for it in the Money menu. It is there the moment he pays; its people come from the first working day after he has an online business.

| File | What |
|---|---|
| `assets/trapdoor/tower/office/plan.js` | where everything stands on each of the three floor sizes, a whole floor or the starter office on part of one; the ways people walk; `faults()`, what is wrong with a plan. No three.js |
| `assets/trapdoor/tower/office/day.js` | who comes in, at which desk, what they do and when they go; the courier. No three.js |
| `assets/trapdoor/tower/office/build.js` | the floor he is on: the room, the words, the lamps, the walk's rays, the people, its check |
| `assets/trapdoor/tower/office/tests/run.mjs` | the tests, without a browser |
| `tower-office.html` | the office alone, without the game: `?level=7&part=1&clock=10:40&night=1&biz=0` |
| `assets/money/online/` | the numbers, the books and the Money menu's Online tab |

## What it is

| Floors | Whole floor | Starter office |
|---|---|---|
| 6 to 9 (11,920 sq ft) | 36 desks, three meeting rooms, a sitting corner, table tennis | 8 desks and the counter behind the door; a wall closes off the bare rest |
| 10 to 15 (6,220) | 18 desks, two meeting rooms, the same | the same |
| 16 to 20 (3,460) | 12 desks, two meeting rooms | the same |

Both have a counter with the company's name behind it, a kitchen, a studio (paper backdrop, camera on a tripod, ring light, soft light) and a packing bench with a label printer and shelves. A whole floor has a server cupboard and a sound table too. The name is his to type (Online tab, "The name on the sign"); left empty it is The Back Office.

- **The six buildings on Broadway cannot be walked into.** There an office is a state of the floor: its windows are lit from 8:00 am to 6:30 pm on weekdays and dark otherwise. The tower's front does the same, but for the floor he is standing on. The leased suite is not in the game to look at.
- **Who works there** are the people the books pay (`own.office(now)`): the same businesses, the same hours, so part-timers go home early. They use the tenants' lift. Videos are filmed about 9:30 am on Tuesdays and Thursdays (every weekday at four a week), a dance lesson about 10:15 am, orders are packed from about 10:00 am, and a courier takes the parcels at about 3:45 pm. Nobody comes at weekends. With two offices, everybody works on the lowest tower floor that is one.
- **To touch:** the counter says who is in and what each business has left this month; the first desk is his own and opens the Online tab.
- To see it without buying: `MIDTOWN.trapdoor.tower.setFloorState(7, 'built', '', 'office')`, or `'office-part'` for the starter office; it lasts until the page reloads.

## Budget

At most 90,000 triangles and 50 draws (`BUDGET`): the biggest floor has about 90,000 and 13, the starter office about 24,000. Desks and chairs are instanced. Eight lamps, the nearest to him, light things. The part is loaded, compiled and handed over in slices by the venue (`loadPart`, `prime`) like the hotel's. The bodies are the building's own crowd, so the office waits for nothing: before they are ready it is a room without people.

## Checks

`node assets/trapdoor/tower/office/tests/run.mjs`: all six plans (nothing through a wall or in something else, every seat reached), a week of people (nobody jumps, walks through a desk or shares a spot), the lift. In the game it is part of `MIDTOWN.trapdoor.tower.check()`. The money: `node tools/money-check.mjs`.
