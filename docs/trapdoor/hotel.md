# The Prompt Corner: hotel floors for the tower

A design that waits. Nothing is fitted anywhere until Jack buys a floor of the tower, leaves it empty, and buys "Hotel rooms on floor N" in the Money menu. It is there the moment he pays; the first
guests come the next day.

| File | What |
|---|---|
| `assets/trapdoor/tower/hotel/hotel.json` | every number: rates, how full, stays, wages, costs, each with its note |
| `assets/trapdoor/tower/hotel/plan.js` | the rooms and corridors that fit each of the tower's three floor sizes. No three.js |
| `assets/trapdoor/tower/hotel/books.js` | who sleeps where on a night, and the day's lines. Pure: the date and the floors fitted decide everything |
| `assets/trapdoor/tower/hotel/build.js` | the floor he is on, the rooms he opens, the guests, housekeeping, the desk, its check |
| `assets/money/own.js`, `catalogue.json` (`hotel-floor`) | the purchase, one for each floor (`h:trapdoor:7`, receipt numbers 600 + the floor) |

## What it is

| Floors | Rooms | Fitting it out |
|---|---|---|
| 6 to 9 (11,920 sq ft) | 21 | $2,500,000 |
| 10 to 15 (6,220) | 14 | $1,305,000 |
| 16 to 20 (3,460) | 9 | $725,000 |

The price goes by the floor's size, about $210 a square foot. On the two bigger sizes the corridor runs round a middle block (housekeeping, the emergency stair, a nook with ice and a machine); on the
smallest it is one corridor. Rooms look on the street, the yard or the city to the east. The desk is on the lowest hotel floor he has; the others have two chairs in its place.

- **His doors.** Any room nobody is staying in opens. Look at the door: it says whether it is free. A room with guests does not open, and says who has it.
- **Guests** arrive from 3:00 pm with their bags, go out in the evening, are back by about 11:20 pm and leave between 7:20 and 11:00 am. They use the tenants' lift and walk to their own door.
- **Housekeeping** starts at 10:30 am: the rooms that were left first, then the others, one cart to a floor.
- **The same guests are in the books.** `books.js` says who has room 704 tonight; the corridor shows that person and the money counts what they pay.
- Only the floor he is on is built (59,000 triangles and 8 draws at the biggest; a room he opens is another 16,000 and 4). Three rooms at most are kept.
- To see it without buying: `MIDTOWN.trapdoor.tower.setFloorState(7, 'built', '', 'hotel')`; it lasts until the page reloads.

A fitted floor cannot be rented out or emptied again.

## What it brings

Worked out over 2027 with his four houses playing. "First" pays for the desk and the manager; a second floor shares them.

| Floor | First hotel floor, a week | As a second one | The same floor let as offices |
|---|---|---|---|
| 7 | $18,700 | $25,400 | $16,400 rent |
| 12 | $9,100 | $15,800 | $8,700 rent |
| 18 | $2,900 | $9,600 | $5,000 rent |

Before the floor's own tax, insurance and upkeep ($1,700 to $5,700 a week), the same either way. So one small hotel floor alone earns less than letting it; the money is in a big one, or in two.

## Where the figures come from (looked up 24 December 2026, read in search results rather than on the pages themselves)

| What | Found | Used |
|---|---|---|
| A night in New York | $333.71 on average in 2025, a record before inflation (city Comptroller) | $298 for a usual room; about $310 with seasons and sizes. My estimate for small new rooms |
| How full | 84.1 % in 2025; by month from CoStar: May 87.9, June 88.5, July 85.2, August 86.0, September 86.6, October 89.4 | those months as they are, the others fitted to them; more on Fridays, Saturdays and nights his houses play: 86 to 89 % |
| Cleaning a room | about 23 to 24 minutes at select-service hotels (HotelData.com) | 30 when guests leave, 20 when they stay |
| Housekeepers' pay | $18.71 an hour in New York outside the union contract (PayScale); just under $40 inside it | $23 |
| Booking sites | about 30 % of bookings in Europe in 2025 (HOTREC); no published commission found | half the bookings, 18 %: estimates |
| Turning offices into a hotel | $250 to $650 a square foot (CBRE, in Hotel Dive); 650 square feet a room is usual for limited service (Gensler) | $210 a square foot: a little cheap, as the price was given; 385 to 570 square feet a room, small for a chain and ordinary for Manhattan |
| Desk, manager, laundry, supplies, repairs, advertising 4 %, new furniture 4 % | not looked up | my estimates |

Guests' hotel tax goes straight to the city and is not in the books.

## Checks

`node tools/money-check.mjs` buys one, reads its first year and looks for a room let twice. In the game `MIDTOWN.trapdoor.tower.check()` tries the layout on all three sizes: every room inside the walls,
no way to a room through a wall.
