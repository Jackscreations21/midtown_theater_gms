/* THE MAGIC SHOW: THE SEATS OVER THE PIT  (assets/magic-show/pit.js; wanted.md). Pure data.
   The hall keeps a wagon of its own stalls seats under the stalls (midtown.html, THE SEATING WAGON): the same chair as the front row, on the rows' own arcs, one pitch on. With the lift at the seating level
   and the wagon on it the house gains four rows, and nothing need be built. These are its eighty-five chairs, read off the wagon as it stands: world metres; y, the top of a cushion; yaw as vwAudSeats gives it.
   j: places along the row from the middle, + towards the audience's right (rows 2 and 4 stand half a seat over). The aisle is house right's, clear from x 66.99 to 70.75, where the hall's own stair comes down. */
const C = [77, 13.41], FLOOR = 1.4896, CUSHION = .503, GAP = .62;
export const PIT = { floor: FLOOR, stage: 2.557, deck: { x: [66.99, 87.01], z: [-5.47, -.20] }, aisle: { x: [66.99, 70.75] }, front: -.87,
  rows: [[1, 18.235, -9, 14], [2, 17.285, -9.5, 12.5], [3, 16.335, -9, 12], [4, 15.385, -7.5, 7.5]].map(([row, R, a, b]) => ({ row, R, seats: Array.from({ length: b - a + 1 }, (_, i) => { const j = a + i, th = j * GAP / R, x = C[0] + R * Math.sin(th), z = C[1] - R * Math.cos(th); return { row, j, x: +x.toFixed(3), y: +(FLOOR + CUSHION).toFixed(3), z: +z.toFixed(3), th: +th.toFixed(4), yaw: +Math.atan2(C[0] - x, C[1] - z).toFixed(4) }; }) })) };
export const PIT_SEATS = PIT.rows.flatMap(r => r.seats);
