// THE CITY'S LANDMARKS (2026-12-22): the one-off buildings named on the city map (assets/city/city-map.json) that the
// tileable kit cannot make. Exteriors only. Not loaded by midtown.html yet; previewed by city-landmarks.html.
//
//   import { LANDMARKS, build, buildLOD, catalogue, setNight } from './assets/city/landmarks.js';
//   const L = build('city-hall', 'near');   // { group, tris, draws, collision, footprint, height, dispose() }
//   scene.add(L.group);                      // already placed at its site (world metres, north is -z)
//
// Every landmark has three levels: near (full detail), mid (no small mouldings, fewer segments), far (the masses only, a
// few hundred triangles keeping the silhouette). Each level is merged into one mesh per material (the materials are shared
// by every landmark: assets/city/landmarks-kit.js). Night: setNight(0…1). Deterministic: seeded by the landmark's id.
//
// PLACEMENTS is plain JSON between the markers so tools/city-landmarks-check.py can read it. Each entry: id; name (the
// map's own name where the map names the site); site (the map's site id, or null when the landmark is proposed here);
// at [x, z] world metres; rot (degrees about y; the landmark's front, its local +z, faces (sin rot, cos rot)); foot (its
// plan in local metres: {"r": [cx, cz, w, d]} rectangles, {"c": [cx, cz, r]} circles, {"p": [[x, z], …]} polygons; "wet":
// true marks a part that stands on piles over water); h (its height, m); style (one line).
import * as THREE from 'three';
import { Kit, col, rectPoly, circlePoly, roundPoly, offsetPoly, setNight as kitNight, materials, disposeShared, registerLetters } from './landmarks-kit.js';

export const PLACEMENTS = /*JSON-BEGIN*/[
 {"id": "city-hall", "name": "City Hall", "site": "city-hall", "district": "Old Town", "at": [-351.4, 500], "rot": 180, "h": 52,
  "foot": [{"r": [0, 0, 78, 42]}, {"r": [0, 26.5, 30, 12]}, {"r": [0, 67, 78, 68]}], "style": "Domed Mediterranean-revival hall: a tiled drum and dome over a loggia'd front, two arcaded wings"},
 {"id": "courthouse", "name": "County Courthouse", "site": "courthouse", "district": "Old Town", "at": [-147.4, 500], "rot": 180, "h": 43,
  "foot": [{"r": [0, 0, 68, 46]}, {"r": [0, 28.5, 42, 13]}, {"r": [0, 48, 60, 26]}], "style": "Neoclassical: a six-column portico and pediment up a flight of steps, a clock cupola"},
 {"id": "library", "name": "Central Library", "site": "library", "district": "Old Town", "at": [-555.5, 230], "rot": 180, "h": 24,
  "foot": [{"r": [0, 0, 76, 52]}, {"r": [0, 27.5, 32, 3.4]}, {"r": [0, 45, 72, 30]}, {"c": [0, -38, 17]}], "style": "Beaux-arts stone hall with tall arched reading-room windows, a glass rotunda behind"},
 {"id": "market", "name": "Eastside Market", "site": "market", "district": "Eastside", "at": [1281, -58], "rot": 0, "h": 36,
  "foot": [{"r": [0, 0, 60, 150]}, {"r": [0, 80, 14, 10]}], "style": "Iron-and-glass barrel-vaulted market shed between brick end-gables, a clock tower on the street"},
 {"id": "arts-college", "name": "Gulf School of Art", "site": "arts-college", "district": "Eastside", "at": [1383, -586], "rot": -90, "h": 22,
  "foot": [{"r": [0, 0, 120, 44]}, {"r": [22, 26, 34, 9]}, {"r": [-30, -28, 50, 14]}], "style": "Modernist studios: a sawtooth north-light roof, a cantilevered coloured gallery box"},
 {"id": "meridian-building", "name": "The Meridian Building", "site": null, "district": "The Exchange", "at": [465, -850], "rot": 0, "h": 277,
  "foot": [{"r": [0, 0, 72, 72]}, {"r": [0, 40, 26, 10]}], "style": "Art-deco setback tower in pale limestone: piers, chevron crown, a stainless spire"},
 {"id": "exchange-tower", "name": "Exchange Tower", "site": null, "district": "The Exchange", "at": [159, -850], "rot": 0, "h": 320,
  "foot": [{"r": [0, 0, 74, 74]}, {"r": [0, 40, 38, 8]}], "style": "Blue glass tower with chamfered corners, tapering to a lit open-frame crown"},
 {"id": "palmetto-trust", "name": "Palmetto Trust Tower", "site": null, "district": "The Exchange", "at": [363, -586], "rot": 0, "h": 238,
  "foot": [{"r": [0, 0, 66, 66]}, {"r": [0, 36, 22, 8]}], "style": "Bronze glass tower in three twisted setbacks with a sloped glass top"},
 {"id": "bellamar-grand", "name": "Bellamar Grand Hotel", "site": null, "district": "Bellamar", "at": [-4925, 780], "rot": -90, "h": 46,
  "foot": [{"r": [0, 0, 164, 34]}, {"r": [0, 29, 72, 28]}], "style": "Pink Mediterranean beach resort: a bell-towered centre, tiled roofs, arcaded wings"},
 {"id": "bayfront-pavilion", "name": "Bayfront Pavilion", "site": "bayfront-park", "district": "Bayfront", "at": [-1310, -760], "rot": -90, "h": 24,
  "foot": [{"c": [0, 0, 31]}], "style": "Open-air concert shell: a white ribbed vault opening to a lawn and the bay"},
 {"id": "bayfront-museum", "name": "Bayfront Museum of Art", "site": null, "district": "Bayfront", "at": [-1300, -390], "rot": -90, "h": 34,
  "foot": [{"r": [0, 0, 72, 40]}, {"r": [0, 24, 44, 8]}], "style": "Venetian-Mediterranean mansion: a belvedere tower, terracotta roofs, a terrace to the bay"},
 {"id": "yacht-club", "name": "Bayfront Marina yacht club", "site": "bayfront-marina", "district": "Bayfront", "at": [-1452, -50], "rot": -90, "h": 18,
  "focus": [0, -10, 34], "foot": [{"r": [0, 0, 30, 24], "wet": true}, {"r": [0, -48, 6, 72], "wet": true}], "style": "White clubhouse on its jetty: wrap-round decks, a hipped standing-seam roof, a flag mast"},
 {"id": "fire-station", "name": "Fire Station No. 1", "site": null, "district": "Old Town", "at": [-249, 640], "rot": 180, "h": 25,
  "foot": [{"r": [0, 0, 34, 30]}], "style": "Red-brick firehouse: three arched engine doors, a hose tower"},
 {"id": "police-hq", "name": "Police Headquarters", "site": null, "district": "Old Town", "at": [57, 470], "rot": 180, "h": 58,
  "foot": [{"r": [0, 0, 72, 46]}, {"r": [0, 24.5, 26, 8]}, {"r": [0, -43, 72, 40]}], "style": "Stripped-classical civic block in stone and bronze glass, a raised entrance terrace"},
 {"id": "st-brendans", "name": "St. Brendan's Church", "site": null, "district": "Old Town", "at": [-45, 660], "rot": 180, "h": 66,
  "foot": [{"r": [0, -4, 26, 56]}, {"r": [0, 28, 11, 11]}], "style": "Gothic-revival stone church with a tall broach spire"},
 {"id": "riverton-courthouse", "name": "Old Riverton Courthouse", "site": "riverton-courthouse", "district": "Old Riverton", "at": [-768, -6000], "rot": 90, "h": 36,
  "foot": [{"r": [0, 0, 40, 40]}, {"r": [0, 23.5, 18, 9]}], "style": "1910s red-brick courthouse with limestone trim and a domed clock cupola"},
 {"id": "mission-church", "name": "San Marcos Mission Church", "site": null, "district": "Old Riverton", "at": [-630, -6070], "rot": -90, "h": 28,
  "foot": [{"r": [0, -3, 18, 40]}, {"r": [12, 12, 7, 7]}], "style": "Mission-style church: curved espadaña gable, a three-stage bell tower, tile roof"},
 {"id": "water-tower", "name": "Riverton water tower", "site": null, "district": "West Riverton", "at": [-2000, -7000], "rot": 0, "h": 48,
  "foot": [{"c": [0, 0, 9]}], "style": "Steel spheroid tank on a fluted column, the town's name round it"},
 {"id": "airport-terminal", "name": "Airport terminal", "site": "airport-terminal", "district": "Tamarind International Airport", "at": [340, -3020], "rot": 90, "h": 29, "why": "moved east off the two runways, which cross at the map point",
  "foot": [{"r": [0, 0, 230, 46]}, {"r": [0, 28, 204, 12]}, {"r": [0, -40, 64, 36]}], "style": "Long terminal under a wave roof of white fabric-and-steel peaks, glass walls"},
 {"id": "control-tower", "name": "Tamarind control tower", "site": null, "district": "Tamarind International Airport", "at": [200, -3205], "rot": 0, "h": 62,
  "foot": [{"c": [0, 0, 9]}, {"r": [0, 14, 20, 14]}], "style": "Tapered concrete shaft, a flared green-glass cab"},
 {"id": "hangars", "name": "Airport hangars", "site": null, "district": "Tamarind International Airport", "at": [470, -2790], "rot": 180, "h": 20,
  "foot": [{"r": [-70, 0, 64, 52]}, {"r": [0, 0, 64, 52]}, {"r": [70, 0, 64, 52]}], "style": "Three barrel-roofed steel hangars with sliding doors"},
 {"id": "union-station", "name": "Union Station", "site": "union-station", "district": "Union Yards", "at": [1545, -1915], "rot": 90, "h": 33,
  "foot": [{"r": [0, 0, 96, 26]}, {"r": [0, 29, 60, 30]}, {"r": [0, -26, 120, 14]}], "style": "Mission-revival depot: twin towers, a tiled waiting hall, long platform canopies"},
 {"id": "ballpark", "name": "Tamarind Ballpark", "site": "ballpark", "district": "Fairgrounds & Ballpark", "at": [2250, 550], "rot": 225, "h": 37,
  "focus": [0, 0, 100], "foot": [{"c": [0, 0, 112]}], "style": "Spring-training ballpark: a stuccoed grandstand round the infield, a tiled entry tower, light banks"},
 {"id": "fair-grandstand", "name": "County Fairgrounds grandstand", "site": "fairgrounds", "district": "Fairgrounds & Ballpark", "at": [2440, 30], "rot": 0, "h": 26,
  "foot": [{"r": [0, 0, 120, 32]}, {"r": [0, -20, 80, 6]}, {"r": [-62, 10, 8, 6]}], "style": "Steel-roofed wooden grandstand with a lettered fascia"},
 {"id": "ferris-wheel", "name": "Fairgrounds Ferris wheel", "site": null, "district": "Fairgrounds & Ballpark", "at": [2575, 140], "rot": 90, "h": 46,
  "over": 8, "foot": [{"r": [0, 0, 30, 14]}], "style": "A 42 m wheel of white steel, its gondolas and rim lit at night"},
 {"id": "hospital", "name": "Bay General Hospital", "site": "hospital", "district": "Bay General & Tamarind College", "at": [2050, 1400], "rot": 0, "h": 65,
  "foot": [{"r": [0, 0, 120, 44]}, {"r": [0, 42, 50, 42]}, {"r": [0, -42, 120, 42]}, {"r": [-67, 10, 16, 24]}], "style": "White ward tower on a podium, ribbon windows, a helipad"},
 {"id": "college", "name": "Tamarind College", "site": "college", "district": "Bay General & Tamarind College", "at": [2450, 2400], "rot": 0, "h": 40,
  "foot": [{"r": [0, 0, 100, 30]}, {"r": [0, -38, 100, 58]}], "style": "Collegiate hall in brick and stone round a court, a clock tower"},
 {"id": "fish-house", "name": "Snapper Village fish docks", "site": "snapper-docks", "district": "Snapper Village", "at": [-2655, -9070], "rot": -90, "h": 11,
  "focus": [0, -10, 34], "foot": [{"r": [0, 0, 40, 22], "wet": true}, {"r": [0, -40, 8, 50], "wet": true}], "style": "Tin-roofed fish house and ice house on pilings, a dock"},
 {"id": "port-cranes", "name": "Port Tamarind container terminal", "site": "port-terminal", "district": "Port Tamarind", "at": [-2715, -11225], "rot": -60, "h": 104, "why": "the map point is inland; the cranes stand on the nearest quay, on the bay",
  "over": 70, "foot": [{"r": [0, 0, 200, 34]}], "style": "Three red-and-white ship-to-shore gantry cranes on the quay"},
 {"id": "power-station", "name": "Port Tamarind power station", "site": null, "district": "Port Tamarind", "at": [-1800, -11000], "rot": 0, "h": 120,
  "foot": [{"r": [0, 0, 90, 50]}, {"c": [-30, -45, 12]}, {"c": [30, -45, 12]}], "style": "Brick turbine hall, two tall banded stacks"},
 {"id": "outlets", "name": "Riverton Outlets mall", "site": "outlets", "district": "Riverton Outlets", "at": [3900, -6350], "rot": 0, "h": 22,
  "foot": [{"r": [0, 0, 190, 110]}], "style": "Open-air outlet village: stucco arcades round a lane, an entry tower"},
 {"id": "expressway-mall", "name": "Expressway Center mall", "site": "expressway-mall", "district": "Expressway Center", "at": [5300, 1200], "rot": 0, "h": 22,
  "focus": [0, -40, 150], "foot": [{"r": [0, -60, 300, 140]}, {"r": [0, 110, 300, 190]}], "style": "Enclosed mall: three anchor stores, a glass-vaulted entry court, its car park"},
 {"id": "big-box", "name": "Southgate big-box store", "site": null, "district": "Southgate Commons", "at": [5200, 4200], "rot": 0, "h": 23,
  "focus": [0, -30, 90], "foot": [{"r": [0, -50, 140, 96]}, {"r": [0, 73, 170, 154]}], "style": "Big-box store: a tall entry gable, a long panel box, its car park"},
 {"id": "golf-clubhouse", "name": "Royal Palm clubhouse", "site": "golf-clubhouse", "district": "Royal Palm Golf Club", "at": [470, 5210], "rot": 0, "h": 13,
  "foot": [{"r": [0, 0, 56, 34]}, {"r": [0, 19, 14, 9]}, {"r": [0, -20, 40, 8]}], "style": "Low Florida clubhouse: deep hipped tile roofs, verandas, a porte-cochère"},
 {"id": "harbour-master", "name": "Osprey Point marina", "site": "osprey-marina", "district": "Osprey Point", "at": [-3700, 5545], "rot": 210, "h": 27,
  "foot": [{"r": [0, 0, 34, 16]}, {"r": [-24, 2, 10, 10]}], "style": "Marina store and a harbour master's lookout tower"},
 {"id": "ranger-station", "name": "Sawgrass ranger station", "site": "ranger-station", "district": "Sawgrass Preserve", "at": [3420, 7205], "rot": -90, "h": 22,
  "foot": [{"r": [0, 0, 20, 14]}, {"r": [-9, 9, 3, 5]}, {"r": [16, 0, 8, 8]}], "style": "Cracker-style station on stilts, a tin roof, a timber lookout tower"},
 {"id": "northpoint-light", "name": "Northpoint Light", "site": "northpoint-lighthouse", "district": "Northpoint Park", "at": [-3685, -13300], "rot": 90, "h": 39,
  "foot": [{"c": [0, 0, 5]}, {"r": [0, -14, 14, 10]}], "style": "Black-and-white banded conical tower, a lantern and gallery, the keeper's cottage"},
 {"id": "coquina-pier", "name": "Coquina Beach Park pier", "site": "coquina-beach-park", "district": "Coquina Beach", "at": [-5125, 1900], "rot": -90, "h": 13,
  "focus": [0, 150, 34], "foot": [{"r": [0, 0, 8, 300], "wet": true}, {"r": [0, 158, 30, 22], "wet": true}, {"r": [0, -164, 34, 14]}], "style": "Timber fishing pier with a tiled pavilion at its end, a bathhouse on the beach"},
 {"id": "turtle-pavilion", "name": "Turtle Beach Park pavilion", "site": "turtle-beach-park", "district": "Turtle Beach", "at": [-4705, 6610], "rot": -90, "h": 9,
  "foot": [{"r": [0, 0, 34, 16]}, {"r": [0, 14, 3, 12]}, {"r": [24, 4, 8, 8]}], "style": "Beach pavilion: a long butterfly roof on white columns, showers and a snack bar"}
]/*JSON-END*/;

// The map's sites that are not buildings (and what stands nearest), for the check.
export const NOT_BUILDINGS = /*JSON2-BEGIN*/{
 "square-exchange": "a paved square (Broadway at Commerce Avenue): street furniture, not a building",
 "square-marquee": "a paved square: the signs are the signs work's",
 "square-curtain": "a paved square: the signs are the signs work's",
 "founders-park": "a park (lawn, fountains, trees): the streets work's; The Meridian Building and Exchange Tower face it",
 "bellamar-circle": "a roundabout: the map's roads meet at a point, there is no island to stand on; the Bellamar Grand Hotel stands beside it",
 "runway-1": "a runway (the terminal, tower and hangars stand clear of it)",
 "runway-2": "a runway",
 "riverwalk": "a promenade along the river",
 "pass-coquina": "a pass between keys (water)",
 "pass-long-shoal": "a pass between keys (water)",
 "pass-northpoint": "a pass between keys (water)"
}/*JSON2-END*/;

// ------------------------------------------------------------------------------------------------ the build
const DEG = Math.PI / 180;
const BUILDERS = {};
const LEVELS = { near: 2, mid: 1, far: 0 };
export const BUDGETS = { near: 90000, mid: 20000, far: 900 };             // triangles per level, per landmark (the check holds them)
export const LOD_DISTANCES = { near: 0, mid: 350, far: 1500 };            // metres from the camera at which each level takes over
// The ground a landmark stands on: the city's ground is y 0.71, Broadway's road surface (docs/city-sections.md, "Frames and
// units"); a placement's "base" overrides it (the pavement of the existing street is 0.86, STREET.top).
export const BASE_Y = 0.71;
export const LANDMARKS = PLACEMENTS;
export const setNight = kitNight;
export { disposeShared, materials };

function footPolys(pl) {
  return pl.foot.map(f => {
    const P = f.r ? rectPoly(f.r[0], f.r[1], f.r[2], f.r[3]) : f.c ? circlePoly(f.c[0], f.c[1], f.c[2], 24) : f.p.map(p => p.slice());
    const t = pl.rot * DEG, c = Math.cos(t), s = Math.sin(t);
    return { wet: !!f.wet, local: P, world: P.map(([x, z]) => [pl.at[0] + x * c + z * s, pl.at[1] - x * s + z * c]) };
  });
}
// Build one landmark at one level, placed at its site. Returns { group, tris, draws, footprint, collision, height, dispose }.
export function build(id, level = 'near') {
  const pl = PLACEMENTS.find(p => p.id === id); if (!pl) throw new Error('no landmark ' + id);
  const q = LEVELS[level]; if (q === undefined) throw new Error('level is near, mid or far');
  const k = new Kit(id, q);
  (BUILDERS[id] || placeholder)(k, pl);
  const out = k.finish();
  out.group.name = 'landmark:' + id + ':' + level;
  out.group.position.set(pl.at[0], pl.base ?? BASE_Y, pl.at[1]); out.group.rotation.y = pl.rot * DEG;
  out.group.userData = { landmark: id, level };
  const fp = footPolys(pl);
  out.footprint = fp; out.collision = fp.filter(f => !f.noCollide).map(f => f.world); out.height = pl.h; out.id = id; out.level = level;
  out.dispose = () => out.group.traverse(o => { if (o.geometry) o.geometry.dispose(); });
  return out;
}
// All three levels in a THREE.LOD (switching at LOD_DISTANCES).
export function buildLOD(id, dist = LOD_DISTANCES) {
  const lod = new THREE.LOD(), parts = {};
  for (const lv of ['near', 'mid', 'far']) {
    const b = build(id, lv); parts[lv] = b;
    b.group.position.set(0, 0, 0); b.group.rotation.set(0, 0, 0);
    lod.addLevel(b.group, dist[lv]);
  }
  const pl = PLACEMENTS.find(p => p.id === id);
  lod.position.set(pl.at[0], pl.base ?? BASE_Y, pl.at[1]); lod.rotation.y = pl.rot * DEG; lod.name = 'landmark:' + id;
  lod.userData = { landmark: id, parts };
  return { lod, parts, dispose: () => Object.values(parts).forEach(p => p.dispose()) };
}
function placeholder(k, pl) {                                   // (a landmark with no builder yet: its footprint as grey prisms)
  for (const f of pl.foot) { const P = f.r ? rectPoly(f.r[0], f.r[1], f.r[2], f.r[3]) : f.c ? circlePoly(f.c[0], f.c[1], f.c[2], 16) : f.p; k.prism(P, 0, pl.h * 0.6, 'concrete', 0x888888); }
}
// Moving parts (the lighthouse's beam): call each frame with the time in seconds (from the frame clock, never a timer).
export function animate(root, t) {
  root.traverse(o => { if (o.isMesh && o.name.endsWith(':beam')) o.rotation.y = t * 0.9; });
}
// The catalogue: id, name, site, position, footprint, height, and (built once, then cached) triangles and draw calls per level.
let CAT = null;
export function catalogue() {
  if (CAT) return CAT;
  CAT = PLACEMENTS.map(pl => {
    const row = { id: pl.id, name: pl.name, site: pl.site, proposed: !pl.site, district: pl.district, at: pl.at, rot: pl.rot, height: pl.h, style: pl.style,
      footprint: footPolys(pl).map(f => ({ wet: f.wet, world: f.world.map(p => [+p[0].toFixed(2), +p[1].toFixed(2)]) })), tris: {}, draws: {} };
    for (const lv of ['near', 'mid', 'far']) { const b = build(pl.id, lv); row.tris[lv] = b.tris; row.draws[lv] = b.draws; b.dispose(); }
    return row;
  });
  return CAT;
}

// ------------------------------------------------------------------------------------------------ palette and shared pieces
const C = {
  cream: 0xf1ddbd, sand: 0xedcfa2, pink: 0xf0b9a6, coral: 0xe8957c, ochre: 0xe3b778, white: 0xf5f3ee, bone: 0xefe9dc,
  limestone: 0xddd3bf, stone: 0xcfc4b0, granite: 0x9c9790, brick: 0xc7684a, redbrick: 0xa94a35, darkbrick: 0x7d3a2c,
  tile: 0xfff2ea, tileDark: 0xd9b8a8, trim: 0xf7f2e6, dark: 0x2f353b, bronze: 0x6b5236, copper: 0x5d9c86, glazed: 0x2a7486,
  gold: 0xd6ad57, steel: 0xa5adb3, iron: 0x3e4a4e, green: 0x3f6b52, navy: 0x24324a, red: 0xc0392b, wood: 0x8c6a48, deck: 0x9e8466,
  asphalt: 0xffffff, lawn: 0x5d8a46, concrete: 0xd8d4cc, glassBlue: 0x9fc4dc, glassGreen: 0xa9d3c4, glassBronze: 0xe8cda4,
};
// A dome: profile of a quarter ellipse (radius r, rise h) on a short drum lip; smooth.
function dome(k, x, y, z, r, h, mat, color, o = {}) {
  const m = k.q === 2 ? 12 : k.q === 1 ? 7 : 3, P = [[r * 1.04, 0], [r * 1.04, 0.3], [r, 0.3]];
  for (let i = 1; i <= m; i++) { const a = i / m * Math.PI / 2; P.push([r * Math.cos(a), 0.3 + h * Math.sin(a)]); }
  P[P.length - 1][0] = 0;
  k.lathe(P, k.seg(o.segs || 40, 8), mat, color, { x, y, z, smooth: true, su: o.su || 3, sv: o.su || 3 });
}
// A lantern / cupola: ring of posts, an entablature, a small dome and a finial.
function lantern(k, x, y, z, r, h, color, domeColor, o = {}) {
  k.cyl(x, y, z, r * 1.1, 0.4, k.seg(24, 6), 'trim', color);
  if (k.q > 0) { const n = k.q === 2 ? 8 : 6; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; k.cyl(x + Math.cos(a) * r * 0.85, y + 0.4, z + Math.sin(a) * r * 0.85, r * 0.12, h, 6, 'trim', color); } }
  k.cyl(x, y + 0.4, z, r * 0.6, h, k.seg(16, 6), k.q ? 'pane' : 'trim', k.q ? col(0xffd9a0).multiplyScalar(0.6) : color);
  k.cyl(x, y + 0.4 + h, z, r * 1.08, 0.5, k.seg(24, 6), 'trim', color);
  dome(k, x, y + 0.9 + h, z, r, r * 0.9, o.domeMat || 'paint', domeColor, { segs: 20 });
  k.lathe([[0, 0], [0.18, 0], [0.12, 0.6], [0.3, 0.9], [0.08, 1.3], [0.04, o.finial || 2.6], [0, o.finial || 2.6]], k.seg(10, 4), 'paint', C.gold, { x, y: y + 0.9 + h + r * 0.9, z, min: 1 });
}
// An arcade: a wall len long (local x, centred on 0) and h high with n round-headed arches, extruded thick (towards +z),
// placed at (cx, y, cz) turned rotY. Real holes, real depth, bevelled at near.
function arcade(k, cx, y, cz, len, h, thick, n, aw, ah, mat, color, rotY = 0, o = {}) {
  if (!k.ok(o)) return;
  if (k.q === 0) { k.at(cx, y, cz, rotY); k.box(0, 0, 0, len, h, thick, mat, color); k.pop(); return; }
  const s = new THREE.Shape(); s.moveTo(-len / 2, 0); s.lineTo(len / 2, 0); s.lineTo(len / 2, h); s.lineTo(-len / 2, h); s.closePath();
  const p = len / n;
  for (let i = 0; i < n; i++) {
    const c = -len / 2 + p * (i + 0.5), r = aw / 2, hole = new THREE.Path();
    hole.moveTo(c - r, o.sill || 0.001); hole.lineTo(c + r, o.sill || 0.001); hole.lineTo(c + r, ah - r); hole.absarc(c, ah - r, r, 0, Math.PI, false); hole.lineTo(c - r, o.sill || 0.001);
    s.holes.push(hole);
  }
  const m = new THREE.Matrix4().compose(new THREE.Vector3(cx, y, cz), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotY), new THREE.Vector3(1, 1, 1))
    .multiply(new THREE.Matrix4().makeTranslation(0, 0, -thick / 2));
  k.extrude(s, thick, mat, color, m, { curve: o.curve || 10, bevel: o.bevel === undefined ? 0.06 : o.bevel, su: 2 });
}
// A loggia: an arcade in front of a shaded recess. Front face at local z = cz + depth/2 of a frame turned rotY; floor, a
// dark back wall with doors, a ceiling. len x depth x h, n arches.
function loggia(k, cx, y, cz, len, depth, h, n, aw, ah, mat, color, rotY = 0, o = {}) {
  if (k.q === 0) { k.at(cx, y, cz, rotY); k.box(0, 0, 0, len, h, depth, mat, color); k.pop(); return; }
  k.at(cx, y, cz, rotY);
  k.box(0, 0, 0, len, 0.25, depth, 'concrete', 0xc9bba3);
  k.box(0, 0, -depth / 2 + 0.2, len - 0.6, h, 0.4, 'trim', o.back || 0x8a7764, { cap: false });
  if (k.q > 0) { const p = len / n; for (let i = 0; i < n; i++) k.face([[-len / 2 + p * (i + 0.5) - aw * 0.28, 0.25, -depth / 2 + 0.42], [-len / 2 + p * (i + 0.5) + aw * 0.28, 0.25, -depth / 2 + 0.42], [-len / 2 + p * (i + 0.5) + aw * 0.28, Math.min(h - 0.4, ah * 0.75), -depth / 2 + 0.42], [-len / 2 + p * (i + 0.5) - aw * 0.28, Math.min(h - 0.4, ah * 0.75), -depth / 2 + 0.42]], 'pane', k.R() < 0.6 ? col(0xffd49a).multiplyScalar(0.7) : col(0x221a12)); }
  k.box(0, h - 0.3, 0, len, 0.3, depth, 'trim', o.ceil || 0xe8dcc8, { cap: false, bottom: true });
  arcade(k, 0, 0, depth / 2 - (o.thick || 0.9) / 2, len, h, o.thick || 0.9, n, aw, ah, mat, color, 0, { bevel: o.bevel });
  for (const sx of [-1, 1]) k.box(sx * (len / 2 - 0.3), 0, 0, 0.6, h, depth, mat, color, { cap: false });
  k.pop();
}
// A flat roof's parapet ring with coping, on a w x d box at height y.
function parapet(k, cx, y, cz, w, d, h, color, mat = 'trim', o = {}) {
  if (!k.ok(o)) return;
  const t = o.t || 0.35;
  k.box(cx, y, cz - d / 2 + t / 2, w, h, t, mat, color, { min: 1 }); k.box(cx, y, cz + d / 2 - t / 2, w, h, t, mat, color, { min: 1 });
  k.box(cx - w / 2 + t / 2, y, cz, t, h, d - 2 * t, mat, color, { min: 1 }); k.box(cx + w / 2 - t / 2, y, cz, t, h, d - 2 * t, mat, color, { min: 1 });
}
// A cornice band round a w x d box (a projecting moulding of two steps).
function cornice(k, cx, y, cz, w, d, color, o = {}) {
  if (!k.ok(o)) return;
  const p = o.p || 0.5;
  k.box(cx, y, cz, w + p, 0.35, d + p, 'trim', color, { min: 1 });
  k.box(cx, y + 0.35, cz, w + p * 2, 0.45, d + p * 2, 'trim', color);
}
// Steps: n treads rising to h in front of (cx, cz) at the front (+z) side, width w.
function steps(k, cx, cz, w, h, n, run, color, mat = 'concrete') {
  if (k.q === 0) { k.box(cx, 0, cz + run * n / 2, w, h / 2, run * n, mat, color); return; }
  for (let i = 0; i < n; i++) k.box(cx, 0, cz + run * (n - i - 0.5), w, h * (i + 1) / n, run, mat, color, { cap: true });
}
// A tower clock face: a gilt rim, a face that glows at night and two hands, upright, facing +z of a frame at (x, y, z).
function clock(k, x, y, z, r, rotY = 0) {
  k.at(x, y, z, rotY);
  const n = k.seg(24, 8), ring = (rr, zz) => { const P = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; P.push([Math.cos(a) * rr, Math.sin(a) * rr, zz]); } return P; };
  k.face(ring(r * 1.15, 0.05), 'trim', C.gold);
  if (k.q > 0) {
    k.face(ring(r, 0.1), 'lamp', col(0xf4ecd8));
    k.face([[-0.07, 0, 0.14], [0.07, 0, 0.14], [0.07, r * 0.78, 0.14], [-0.07, r * 0.78, 0.14]], 'trim', C.dark);
    k.face([[0, -0.07, 0.15], [r * 0.55, -0.07, 0.15], [r * 0.55, 0.07, 0.15], [0, 0.07, 0.15]], 'trim', C.dark);
  }
  k.pop();
}
// The lathe ring of a disc lying flat at (x, y, z) (a clock face is turned upright by the caller's frame).
function discY(k, x, y, z, r, mat, color, segs) { k.lathe([[0, 0], [r, 0], [0, 0]], segs, mat, color, { x, y, z }); }
// A lit band of windows (a ribbon) round a w x d box: panes slightly proud at y, height h.
function ribbon(k, cx, cz, w, d, y, h, color, o = {}) {
  if (k.q < (o.min === undefined ? 1 : o.min)) return;
  const lit = () => k.R() < 0.5 ? col(0xfff0d8).multiplyScalar(0.4 + k.R() * 0.5) : col(0x000000);
  const e = 0.05, W = w / 2 + e, D = d / 2 + e;
  const seg = o.seg || 6;
  for (const [a, b, n] of [[[-W, D], [W, D], [0, 1]], [[W, -D], [-W, -D], [0, -1]], [[W, D], [W, -D], [1, 0]], [[-W, -D], [-W, D], [-1, 0]]]) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(L / seg));
    for (let i = 0; i < m; i++) {
      const t0 = i / m, t1 = (i + 1) / m, P = (t, yy) => [cx + a[0] + (b[0] - a[0]) * t, yy, cz + a[1] + (b[1] - a[1]) * t];
      k.face([P(t0, y), P(t1, y), P(t1, y + h), P(t0, y + h)], 'pane', color || lit());
    }
  }
}

// ================================================================================================ FORECOURTS
// A palm: a slightly curved ringed trunk and a crown of drooping fronds (two-sided), at (x, z), h tall.
function palm(k, x, z, h, o = {}) {
  if (k.q === 0) { k.lathe([[0.25, 0], [0.18, h], [0, h]], 4, 'trim', 0x8a7458, { x, z }); return; }
  const R = k.R, lean = (R() - 0.5) * 1.2, pts = [];
  for (let i = 0; i <= 4; i++) { const t = i / 4; pts.push([x + lean * t * t, t * h, z + lean * 0.5 * t * t]); }
  k.tube(pts, 0.2, 'trim', 0x8a7458, { segs: 8, radial: 6 });
  const top = pts[4], n = k.q === 2 ? 9 : 6;
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + R(), L = 3.2 + R() * 1.0, dx = Math.sin(a), dz = Math.cos(a), px = -dz * 0.45, pz = dx * 0.45;
    const mid = [top[0] + dx * L * 0.5, top[1] + 0.5, top[2] + dz * L * 0.5], tip = [top[0] + dx * L, top[1] - 1.4, top[2] + dz * L];
    for (const P of [[top, [mid[0] + px, mid[1], mid[2] + pz], tip, [mid[0] - px, mid[1], mid[2] - pz]]]) { k.face(P, 'trim', o.leaf || 0x4f8a3c); k.face(P.slice().reverse(), 'trim', o.leaf || 0x3f7a30); }
  }
}
// A forecourt at (cx, cz), w x d: paving with a kerb, planters with shrubs or palms along the sides, flagpoles, bollard
// lights, and a fountain in the middle if asked. o: { fountain, flags: n, palms, colour }
function forecourt(k, cx, cz, w, d, o = {}) {
  const pav = o.colour || 0xd9d1c1;
  k.box(cx, 0, cz, w, 0.18, d, 'concrete', pav, { uv: [3, 3] });
  if (k.q === 2) { for (let x = -w / 2 + 3; x < w / 2; x += 6) k.box(cx + x, 0.18, cz, 0.12, 0.01, d, 'trim', 0xbfb6a4); }
  if (k.q > 0) for (const sx of [-1, 1]) for (let z = -d / 2 + 4; z <= d / 2 - 4; z += o.pitch || 10) {
    const x = cx + sx * (w / 2 - 2.2);
    k.box(x, 0.18, cz + z, 2.6, 0.7, 2.6, 'stucco', 0xcfc6b4);
    if (o.palms) palm(k, x, cz + z, 7 + k.R() * 3); else k.lathe([[0, 0], [1.2, 0.3], [1.1, 1.3], [0, 1.7]], 7, 'trim', 0x4d7a3e, { x, y: 0.88, z: cz + z, smooth: true });
    k.lathe([[0, 0], [0.12, 0], [0.12, 1.0], [0.2, 1.0], [0.2, 1.25], [0, 1.3]], 6, 'paint', 0x3a3d40, { x: x - sx * 2.0, y: 0.18, z: cz + z + 2, min: 2 });
    k.lathe([[0, 0], [0.18, 0], [0, 0.05]], 6, 'lamp', col(0xfff0d0), { x: x - sx * 2.0, y: 1.25, z: cz + z + 2, min: 2 });
  }
  if (o.fountain) {
    const r = o.fountain, f = k.night.slice();
    k.lathe([[r, 0], [r, 0.7], [r - 0.4, 0.7], [r - 0.4, 0.4], [0, 0.4]], k.seg(32, 8), 'stucco', 0xe6dccb, { x: cx, y: 0.18, z: cz });
    k.flood(0.9, 2, 0);
    k.lathe([[r - 0.4, 0], [0, 0]], k.seg(32, 8), 'paint', 0x3f8fb4, { x: cx, y: 0.75, z: cz });
    k.lathe([[0.9, 0], [0.5, 1.2], [1.6, 1.4], [1.7, 1.7], [0.3, 1.8], [0.25, 3.2], [0.8, 3.4], [0, 3.6]], k.seg(16, 6), 'stucco', 0xe6dccb, { x: cx, y: 0.6, z: cz });
    if (k.q > 0) k.lathe([[0.15, 0], [0.5, 1.2], [1.0, 1.6], [0, 1.4]], 10, 'lamp', col(0xcfeaff).multiplyScalar(0.55), { x: cx, y: 4.2, z: cz, smooth: true });
    k.night = f;
  }
  if (o.flags && k.q > 0) for (let i = 0; i < o.flags; i++) {
    const x = cx + (i - (o.flags - 1) / 2) * 4, z = cz - d / 2 + 2.5, c = [0x2b4a8c, 0xb03a2e, 0x2f7a5a][i % 3];
    k.cyl(x, 0.18, z, 0.1, 12, 6, 'paint', C.steel); k.box(x + 1.3, 10.4, z, 2.4, 1.5, 0.05, 'trim', c);
  }
}

// ================================================================================================ CIVIC (downtown)
// City Hall: a domed Mediterranean-revival hall on its own square. A three-storey centre block carries a windowed drum and
// a glazed-tile dome with a lantern; two arcaded wings under hipped tile roofs; a triple-arched entrance loggia.
BUILDERS['city-hall'] = (k) => {
  k.flood(1.1, 16, 0);
  forecourt(k, 0, 67, 78, 68, { fountain: 5, flags: 3, palms: true, pitch: 12 });
  const wall = C.sand, stone = C.limestone;
  k.box(0, 0, 0, 80, 1.2, 44, 'concrete', C.stone);                                   // the plinth
  steps(k, 0, 29.5, 24, 1.2, 5, 0.5, C.stone);
  // wings
  for (const sx of [-1, 1]) {
    const cx = sx * 27;
    k.box(cx, 1.2, -1.5, 24, 5.6, 37, 'stucco', wall, { r: 0.3 });
    k.box(cx, 6.8, 0, 24, 6.9, 40, 'stucco', wall, { r: 0.3 });
    k.hipRoof(cx, 13.7, 0, 24, 40, 4.6, 'tile', C.tile, { over: 0.9, fascia: 0.5 });
    loggia(k, cx, 1.2, 18.5, 23.4, 3.0, 5.6, 5, 3.0, 4.6, 'stucco', wall);
    k.box(cx, 6.8, 20.1, 24.4, 0.45, 0.4, 'trim', stone, { min: 1 });                   // a string course over the loggia
    k.windows([cx - 12, 20.05], [1, 0], [0, 1], 5, 4.4, 2.2, 8.2, 1.7, 3.4, { arch: true, shutters: C.green, lit: 0.45 });
    k.windowsBox(cx, 0, 24, 40, 1.2, 2, 5.6, 4.6, 1.6, 3.1, { arch: true, shutters: C.green, lit: 0.4, skip: [0, sx > 0 ? 3 : 2], sill: 1.6 });
    cornice(k, cx, 13.2, 0, 24, 40, stone, { min: 1 });
  }
  // the centre block
  k.box(0, 1.2, 0, 30, 17.8, 32, 'stucco', wall, { r: 0.3 });
  for (const sx of [-1, 1]) k.box(sx * 14.2, 1.2, 15.4, 2.2, 17.8, 1.8, 'stucco', stone);             // corner piers
  cornice(k, 0, 19.0, 0, 30, 32, stone);
  k.balustrade([[-15.2, 16.2], [15.2, 16.2]], 19.8, 1.1, stone);
  k.windows([-15, 16.05], [1, 0], [0, 1], 3, 7, 8, 9.0, 2.6, 6.6, { arch: true, lit: 0.6 });
  for (const s2 of [-1, 1]) k.windows([s2 * 15.05, s2 * 16], [0, -s2], [s2, 0], 4, 7, 5, 9.0, 2.2, 6.0, { arch: true, lit: 0.5 });
  // the entrance loggia
  loggia(k, 0, 1.2, 25, 28, 9, 11, 3, 5.6, 8.6, 'stucco', stone, 0, { bevel: 0.08, back: 0x7a6552 });
  k.box(0, 12.2, 25, 29, 0.8, 9.6, 'trim', stone);
  k.hipRoof(0, 13.0, 25, 28, 9, 2.6, 'tile', C.tile, { over: 0.5, fascia: 0.3 });
  k.letters('CITY HALL', 0, 11.3, 29.9, 1.15, 0, col(0xd9b46a));
  // the drum, dome and lantern
  k.cyl(0, 19.8, 0, 11.2, 2.0, k.seg(40, 8), 'trim', stone);
  k.cyl(0, 21.8, 0, 10.4, 7.6, k.seg(40, 8), 'stucco', wall);
  if (k.q > 0) { const n = 16; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; k.at(Math.sin(a) * 10.45, 0, Math.cos(a) * 10.45, a); k.windows([-1, 0], [1, 0], [0, 1], 1, 1, 1, 23.2, 1.3, 4.0, { arch: true, lit: 0.7 }); k.box(1.6, 21.8, 0, 0.7, 7.6, 0.5, 'trim', stone, { min: 2 }); k.pop(); } }
  k.cyl(0, 29.4, 0, 11.0, 0.9, k.seg(40, 8), 'trim', stone);
  dome(k, 0, 30.3, 0, 10.4, 11.5, 'paint', C.glazed, { segs: 40 });
  if (k.q === 2) for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, P = []; for (let j = 0; j <= 10; j++) { const t = j / 10 * Math.PI / 2; P.push([Math.sin(a) * (10.55 * Math.cos(t)), 30.6 + 11.5 * Math.sin(t), Math.cos(a) * (10.55 * Math.cos(t))]); } k.tube(P, 0.16, 'paint', C.gold, { segs: 20, radial: 5 }); }
  lantern(k, 0, 41.6, 0, 2.6, 3.6, stone, C.glazed, { finial: 3.2 });
};

// County Courthouse: neoclassical. A stone block on a rusticated base, a six-column Corinthian-ish portico with a pediment up
// a broad flight of steps, a copper-roofed clock cupola.
BUILDERS['courthouse'] = (k) => {
  k.flood(1.2, 18, 0);
  forecourt(k, 0, 48, 60, 26, { flags: 2 });
  const st = C.limestone;
  k.box(0, 0, 0, 68, 4.2, 46, 'concrete', 0xc9bfac);                                    // rusticated base
  if (k.q === 2) for (let y = 0.7; y < 4.2; y += 0.7) k.box(0, y - 0.04, 0, 68.2, 0.08, 46.2, 'trim', 0xa79c88);
  k.box(0, 4.2, 0, 66, 14, 44, 'stucco', st, { r: 0.2 });
  cornice(k, 0, 18.2, 0, 66, 44, st, { p: 0.7 });
  parapet(k, 0, 19.0, 0, 67, 45, 1.4, st);
  k.box(0, 19, 0, 64, 0.4, 42, 'concrete', 0x9b978f);
  // pilasters and tall windows
  for (const [o3, ax, nx, L] of [[[-33, 22], [1, 0], [0, 1], 66], [[33, -22], [-1, 0], [0, -1], 66], [[33, 22], [0, -1], [1, 0], 44], [[-33, -22], [0, 1], [-1, 0], 44]]) {
    const n = Math.round(L / 5.5), p = L / n;
    k.windows(o3, ax, nx, n, p, p / 2, 5.6, 2.0, 4.6, { lit: 0.35 });
    k.windows(o3, ax, nx, n, p, p / 2, 12.0, 2.0, 4.2, { lit: 0.35 });
    if (k.q === 2) for (let i = 0; i <= n; i++) { const u = i * p; k.box(o3[0] + ax[0] * u + nx[0] * 0.2, 4.2, o3[1] + ax[1] * u + nx[1] * 0.2, nx[0] ? 0.5 : 0.9, 14, nx[1] ? 0.5 : 0.9, 'trim', st); }
  }
  // the portico
  k.box(0, 4.2, 26.5, 36, 0.6, 9, 'concrete', st);
  steps(k, 0, 31, 40, 4.8, 9, 0.45, 0xcfc6b4);
  k.colonnade([-15, 29.4], [15, 29.4], 6, 4.8, 12.4, 0.75, C.white, { segs: 18 });
  if (k.q > 0) k.colonnade([-15, 24.6], [-15, 24.6], 1, 4.8, 12.4, 0.75, C.white), k.colonnade([15, 24.6], [15, 24.6], 1, 4.8, 12.4, 0.75, C.white);
  k.box(0, 17.2, 26.5, 36, 1.6, 9.6, 'stucco', st);                                     // entablature
  k.letters('COUNTY COURTHOUSE', 0, 18.0, 31.35, 0.9, 0, col(0x6e5a3a));
  // pediment: a triangular prism
  const pedH = 5.0, W = 18.4;
  k.face([[-W, 18.8, 31.4], [W, 18.8, 31.4], [0, 18.8 + pedH, 31.4]], 'stucco', st);
  k.face([[W, 18.8, 21.8], [-W, 18.8, 21.8], [0, 18.8 + pedH, 21.8]], 'stucco', st);
  k.face([[-W - 0.4, 18.8, 31.8], [0, 18.8 + pedH + 0.3, 31.8], [0, 18.8 + pedH + 0.3, 21.6], [-W - 0.4, 18.8, 21.6]], 'paint', C.copper);
  k.face([[0, 18.8 + pedH + 0.3, 31.8], [W + 0.4, 18.8, 31.8], [W + 0.4, 18.8, 21.6], [0, 18.8 + pedH + 0.3, 21.6]], 'paint', C.copper);
  if (k.q === 2) k.face([[-W + 1.2, 19.2, 31.5], [W - 1.2, 19.2, 31.5], [0, 18.8 + pedH - 0.8, 31.5]], 'trim', 0xe9e2d2);
  k.windows([-6, 22.05], [1, 0], [0, 1], 3, 6, 0, 5.6, 2.2, 6.4, { lit: 0.5, arch: true });
  // the clock cupola: square base, clock faces, octagonal drum, copper dome
  k.box(0, 19.0, 0, 12, 6, 12, 'stucco', st);
  cornice(k, 0, 24.6, 0, 12, 12, st);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; clock(k, Math.sin(a) * 6.08, 22.0, Math.cos(a) * 6.08, 1.9, a); }
  k.lathe([[6.2, 0], [6.2, 5.2], [0, 5.2]], 8, 'stucco', st, { y: 25.4, flat: true, phi0: Math.PI / 8 });
  if (k.q > 0) for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2; k.column(Math.sin(a) * 6.0, 25.4, Math.cos(a) * 6.0, 5.2, 0.32, C.white, k.seg(10, 5)); }
  dome(k, 0, 30.6, 0, 5.6, 6.2, 'paint', C.copper, { segs: 32 });
  lantern(k, 0, 36.6, 0, 1.3, 2.2, C.white, C.copper, { finial: 2.0 });
};

// Central Library: Beaux-arts. A long stone hall with five great arched reading-room windows between paired columns, a
// balustraded attic, and behind it a modern glass rotunda (the new wing).
BUILDERS['library'] = (k) => {
  k.flood(1.0, 14, 0);
  forecourt(k, 0, 45, 72, 30, { fountain: 4, palms: false, pitch: 9 });
  const st = 0xe2d8c4;
  k.box(0, 0, 0, 76, 2.4, 52, 'concrete', 0xc8bea9);
  steps(k, 0, 26, 30, 2.4, 6, 0.5, 0xcfc6b4);
  k.box(0, 2.4, 0, 74, 16.6, 50, 'stucco', st, { r: 0.25 });
  cornice(k, 0, 19.0, 0, 74, 50, st, { p: 0.6 });
  k.box(0, 19.8, 0, 72, 3.2, 48, 'stucco', st);                                         // the attic
  k.balustrade([[-36.5, 24.6], [36.5, 24.6]], 23.0, 1.0, st);
  k.box(0, 23.0, 0, 71, 0.5, 47, 'concrete', 0x9b978f);
  // front: five arched windows between paired columns, two end pavilions with niches
  k.windows([-37, 25.05], [1, 0], [0, 1], 5, 8.6, 19.8, 5.0, 4.4, 11.6, { arch: true, lit: 0.85, ft: 0.25 });
  if (k.q > 0) for (let i = 0; i <= 5; i++) { const x = -21.6 + i * 8.6 - 4.3 + 4.3; for (const dx of [-0.9, 0.9]) k.column(-17.2 - 4.3 + i * 8.6 + dx - 0.0, 2.4, 26.0, 16.4, 0.55, C.white, k.seg(14, 6)); }
  for (const sx of [-1, 1]) {
    k.box(sx * 32.5, 2.4, 25.3, 9, 18.0, 1.0, 'stucco', st);                           // end pavilions
    k.windows([sx * 32.5 - 1.5, 25.85], [1, 0], [0, 1], 1, 3, 1.5, 6.0, 2.2, 7.0, { arch: true, lit: 0.3 });
  }
  k.letters('CENTRAL LIBRARY', 0, 20.9, 24.6, 1.3, 0, col(0x5e4b30));
  // the sides and back: tall windows
  for (const s2 of [-1, 1]) k.windows([s2 * 37.05, s2 * 25], [0, -s2], [s2, 0], 7, 6.8, 4.6, 6.0, 2.4, 9.0, { arch: true, lit: 0.6 });
  k.windows([37, -25.05], [-1, 0], [0, -1], 9, 7.6, 6.6, 6.0, 2.4, 9.0, { arch: true, lit: 0.6 });
  // the glass rotunda behind
  k.cyl(0, 0, -38, 16.5, 1.0, k.seg(48, 10), 'concrete', 0xb9b4aa);
  k.lathe([[16, 0], [16, 17], [0, 17]], k.seg(48, 10), 'glass', C.glassGreen, { y: 1, su: 3.2 * 4, sv: 4 * 4, smooth: false });
  if (k.q > 0) for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; k.box(Math.sin(a) * 16.05, 1, -38 + Math.cos(a) * 16.05, 0.3, 17, 0.3, 'paint', C.white); }
  k.lathe([[16.8, 0], [16.8, 0.8], [15.0, 1.4], [0, 2.4]], k.seg(48, 10), 'paint', C.white, { y: 18 });
};

// Roof plant: a plant room with louvred screens, packaged units, cooling towers, a mast. At (cx, y, cz), w x d.
function roofPlant(k, cx, y, cz, w, d, o = {}) {
  if (k.q === 0) { k.box(cx, y, cz, w, 3.2, d, 'concrete', 0xb9b4ab); return; }
  k.box(cx, y, cz, w, 3.6, d, 'concrete', 0xc4bfb6);
  if (k.q === 2) { for (let x = -w / 2 + 0.6; x < w / 2; x += 0.6) for (const sz of [-1, 1]) k.box(cx + x, y + 0.3, cz + sz * (d / 2 + 0.08), 0.08, 3.0, 0.12, 'paint', 0x8a8f94); }
  k.box(cx, y + 3.6, cz, w + 0.3, 0.3, d + 0.3, 'trim', 0xd8d5ce);
  const n = o.towers || 2;
  for (let i = 0; i < n; i++) { const x = cx - w / 2 + (i + 0.5) * w / n; k.box(x, y + 3.9, cz, 3.2, 2.2, 3.2, 'metal', 0xb6bcc0, { uv: [2, 2] }); k.cyl(x, y + 6.1, cz, 1.2, 0.5, 12, 'paint', 0x6f777c); }
  if (o.mast) { k.lathe([[0.25, 0], [0.08, o.mast], [0, o.mast]], 6, 'paint', 0xb5bcc0, { x: cx + w / 2 - 1, y: y + 3.9, z: cz }); k.lathe([[0, 0], [0.22, 0], [0.22, 0.3], [0, 0.3]], 6, 'lamp', col(0xff3020), { x: cx + w / 2 - 1, y: y + 3.9 + o.mast, z: cz }); }
}
// A curved glass-edged canopy on slim columns: a quarter-to-half disc of roof at height y, radius r, opening toward +z.
function canopy(k, cx, y, cz, r, color = 0xf2f2ee, o = {}) {
  k.lathe([[r, 0], [r, 0.5], [0, 0.5]], k.seg(24, 6), 'paint', color, { x: cx, y, z: cz, phi0: -Math.PI / 2, phiLen: Math.PI });
  k.lathe([[r - 0.4, 0], [r - 0.4, -0.05], [0, -0.05]], k.seg(24, 6), 'lamp', col(0xfff4e0).multiplyScalar(0.5), { x: cx, y, z: cz, phi0: -Math.PI / 2, phiLen: Math.PI, min: 1 });
  if (k.q > 0) for (let i = 1; i < 6; i++) { const a = -Math.PI / 2 + Math.PI * i / 6; k.cyl(cx + Math.sin(a) * (r - 1), 0, cz + Math.cos(a) * (r - 1), 0.16, y, 8, 'paint', 0xd8dcde); }
  if (o.text) k.letters(o.text, cx, y + 0.9, cz + r + 0.05, 0.6, 0, col(o.textColor || 0x1f4f8a), { curve: r });
}

// Police Headquarters: stripped classical. A two-storey granite base, a six-storey limestone shaft of continuous piers with
// bronze spandrels, a deep cornice, a square-pier portico over the entrance terrace with a bronze canopy and three flags; a
// U of lower wings behind round a court; a sally-port door; roof plant and a radio mast. Night: floodlit stone.
BUILDERS['police-hq'] = (k) => {
  const st = 0xdcd2bf, gr = 0x9d958a, bronze = 0x5e4a33;
  k.flood(1.0, 16, 0);
  k.box(0, 0, 0, 72, 1.5, 46, 'concrete', 0xb8b0a2);
  steps(k, 0, 23, 24, 1.5, 4, 0.55, 0xc8c0b0);
  k.box(0, 1.5, 0, 70, 8.5, 44, 'stucco', gr, { r: 0.15 });
  if (k.q === 2) for (let y = 2.6; y < 10; y += 1.4) k.box(0, y, 0, 70.15, 0.07, 44.15, 'trim', 0x7d766c);
  k.windowsBox(0, 0, 70, 44, 1.5, 2, 4.2, 5.0, 2.4, 2.6, { lit: 0.5, frame: bronze, skip: [] });
  k.box(0, 10, 0, 71, 0.8, 45, 'trim', st);
  pierGrid(k, rectPoly(0, 0, 66, 40), 10.8, 35, { mat: 'win', color: st, bay: 3.0, fh: 4, pd: 0.7, pw: 0.8, pierColor: st, spandColor: bronze });
  cornice(k, 0, 35, 0, 66, 40, st, { p: 0.9 });
  parapet(k, 0, 35.8, 0, 67, 41, 1.2, st);
  roofPlant(k, 0, 35.8, -6, 22, 12, { towers: 2, mast: 18 });
  // the portico and its canopy
  k.box(0, 1.5, 25, 26, 0.3, 6, 'concrete', 0xc8c0b0);
  for (let i = 0; i < 4; i++) k.box(-9 + i * 6, 1.5, 26.8, 1.6, 9.0, 1.6, 'stucco', st);
  k.box(0, 10.5, 25, 26.4, 1.6, 6.4, 'stucco', st);
  k.box(0, 7.4, 26.2, 10, 0.35, 5.8, 'paint', bronze); if (k.q > 0) k.box(0, 7.3, 26.2, 9, 0.05, 5, 'lamp', col(0xfff0d0).multiplyScalar(0.7));
  k.letters('POLICE HEADQUARTERS', 0, 11.3, 28.25, 0.95, 0, col(0x3a3328));
  k.face([[-6.5, 1.5, 22.06], [6.5, 1.5, 22.06], [6.5, 8.2, 22.06], [-6.5, 8.2, 22.06]], 'pane', col(0xffe2b0).multiplyScalar(0.55));
  for (const [x, c] of [[-16, 0x2b4a8c], [-19, 0xb03a2e], [-22, 0x2b4a8c]]) { k.cyl(x, 1.5, 26.5, 0.11, 15, 6, 'paint', C.steel); k.box(x + 1.4, 13.6, 26.5, 2.6, 1.6, 0.05, 'trim', c, { min: 1 }); }
  // the wings behind, round a court
  k.flood(0.5, 10, 0);
  for (const sx of [-1, 1]) { k.box(sx * 28, 0, -36, 16, 13, 26, 'stucco', gr); k.windowsBox(sx * 28, -36, 16, 26, 0, 3, 4.2, 4.0, 1.8, 2.4, { lit: 0.4, frame: bronze, skip: [sx > 0 ? 3 : 2] }); cornice(k, sx * 28, 13, -36, 16, 26, st, { p: 0.4 }); }
  k.box(0, 0, -56, 72, 13, 12, 'stucco', gr); k.windowsBox(0, -56, 72, 12, 0, 3, 4.2, 4.0, 1.8, 2.4, { lit: 0.4, frame: bronze });
  cornice(k, 0, 13, -56, 72, 12, st, { p: 0.4 });
  k.face([[36.06, 0, -60], [36.06, 0, -52], [36.06, 4.6, -52], [36.06, 4.6, -60]], 'metal', 0x8e959a, 2, 2);
  if (k.q > 0) { k.box(0, 0, -36, 40, 0.2, 26, 'trim', 0x6f9a58); k.cyl(0, 0.2, -36, 2.4, 0.7, 16, 'stucco', st); }
};

// Fire Station No. 1: red brick, three round-arched engine-house doors with red folding doors, stone bands, a hose tower.
BUILDERS['fire-station'] = (k) => {
  const br = C.redbrick, st = C.limestone;
  k.box(0, 0, 0, 34, 11, 30, 'brick', br, { uv: [3, 3] });
  k.box(0, 4.8, 0, 34.3, 0.5, 30.3, 'trim', st, { min: 1 });
  cornice(k, 0, 11, 0, 34, 30, st);
  parapet(k, 0, 11.8, 0, 34.4, 30.4, 1.2, br, 'brick');
  k.box(0, 11.8, 0, 33.5, 0.2, 29.5, 'concrete', 0x8a8580);
  for (let i = 0; i < 3; i++) {
    const x = -10 + i * 10;
    k.face([[x - 2.2, 0, 15.06], [x + 2.2, 0, 15.06], [x + 2.2, 4.4, 15.06], [x - 2.2, 4.4, 15.06]], 'paint', C.red);
    if (k.q === 2) for (let j = 1; j < 4; j++) k.face([[x - 2.2, j * 1.1 - 0.04, 15.1], [x + 2.2, j * 1.1 - 0.04, 15.1], [x + 2.2, j * 1.1 + 0.04, 15.1], [x - 2.2, j * 1.1 + 0.04, 15.1]], 'trim', 0x8e2a20);
    k.windows([x - 2.2, 15], [1, 0], [0, 1], 1, 1, 2.2, 4.4, 4.4, 0.01, { min: 2, frame: st });
  }
  arcade(k, 0, 0, 15.2, 34, 5.2, 0.5, 3, 4.8, 5.0, 'brick', br, 0, { min: 1, bevel: 0.03 });
  if (k.q > 0) for (let i = 0; i < 3; i++) k.box(-10 + i * 10, 4.6, 15.3, 0.9, 0.9, 0.5, 'trim', st);
  k.windows([-17, 15.05], [1, 0], [0, 1], 6, 5.6, 3.0, 6.4, 1.6, 3.2, { lit: 0.5, frame: st });
  k.windows([17.05, 15], [0, -1], [1, 0], 5, 5.8, 3.4, 1.8, 1.4, 2.6, { lit: 0.4, frame: st });
  k.windows([17.05, 15], [0, -1], [1, 0], 5, 5.8, 3.4, 6.4, 1.4, 3.0, { lit: 0.4, frame: st });
  k.letters('FIRE STATION No. 1', 0, 9.4, 15.06, 1.0, 0, col(0xf1e3c0));
  // hose tower
  k.box(13, 0, -11, 6, 22, 6, 'brick', br, { uv: [3, 3] });
  cornice(k, 13, 21.6, -11, 6, 6, st);
  k.hipRoof(13, 22.4, -11, 6.6, 6.6, 2.6, 'paint', C.copper, { over: 0.2, fascia: false });
  k.windows([10, -7.95], [1, 0], [0, 1], 1, 1, 3, 17, 1.2, 2.4, { arch: true, lit: 0.6, frame: st });
};

// Old Riverton Courthouse: the river town's 1910s courthouse in red brick with limestone quoins and bands, a pedimented
// entrance porch on four columns, and a square clock stage under an octagonal domed cupola.
BUILDERS['riverton-courthouse'] = (k) => {
  k.flood(1.0, 16, 0);
  const br = C.brick, st = C.limestone;
  k.box(0, 0, 0, 40, 2.0, 40, 'concrete', 0xbfb5a2);
  k.box(0, 2.0, 0, 38, 13, 38, 'brick', br, { uv: [3, 3], r: 0.1 });
  if (k.q > 0) for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let y = 2.2; y < 15; y += 1.2) k.box(sx * 19, y, sz * 19, 1.4 + (Math.round(y / 1.2) % 2) * 0.5, 0.55, 1.4 + (Math.round(y / 1.2 + 1) % 2) * 0.5, 'trim', st, { min: 2 });
  k.box(0, 8.0, 0, 38.3, 0.5, 38.3, 'trim', st, { min: 1 });
  cornice(k, 0, 15.0, 0, 38, 38, st);
  k.hipRoof(0, 15.8, 0, 39, 39, 5, 'paint', 0x6e7f86, { over: 0.4, fascia: false });
  for (const [o3, ax, nx] of [[[-19, 19], [1, 0], [0, 1]], [[19, -19], [-1, 0], [0, -1]], [[19, 19], [0, -1], [1, 0]], [[-19, -19], [0, 1], [-1, 0]]]) {
    k.windows(o3, ax, nx, 7, 5, 4, 3.4, 1.7, 3.4, { lit: 0.35, frame: st });
    k.windows(o3, ax, nx, 7, 5, 4, 9.6, 1.7, 3.8, { lit: 0.35, frame: st, arch: true });
  }
  // porch
  steps(k, 0, 25, 14, 2.0, 4, 0.5, 0xcfc6b4);
  k.colonnade([-6.5, 24.0], [6.5, 24.0], 4, 2.0, 9.0, 0.5, C.white, { segs: 14 });
  k.box(0, 11, 22, 16, 1.3, 6.2, 'stucco', st);
  k.face([[-8.3, 12.3, 25.15], [8.3, 12.3, 25.15], [0, 15.4, 25.15]], 'stucco', st);
  k.face([[-8.6, 12.3, 25.4], [0, 15.6, 25.4], [0, 15.6, 19], [-8.6, 12.3, 19]], 'paint', 0x6e7f86);
  k.face([[0, 15.6, 25.4], [8.6, 12.3, 25.4], [8.6, 12.3, 19], [0, 15.6, 19]], 'paint', 0x6e7f86);
  k.letters('RIVERTON COUNTY COURTHOUSE', 0, 11.65, 25.15, 0.62, 0, col(0x5e4b30));
  // clock stage, cupola
  k.box(0, 19.5, 0, 9, 5, 9, 'brick', br, { uv: [3, 3] });
  cornice(k, 0, 24.3, 0, 9, 9, st);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; clock(k, Math.sin(a) * 4.56, 22, Math.cos(a) * 4.56, 1.5, a); }
  k.lathe([[4.2, 0], [4.2, 3.6], [0, 3.6]], 8, 'trim', C.white, { y: 25.1, flat: true, phi0: Math.PI / 8 });
  if (k.q > 0) for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2; k.windows([Math.sin(a) * 4.25 - Math.cos(a) * 0.8, Math.cos(a) * 4.25 + Math.sin(a) * 0.8], [Math.cos(a), -Math.sin(a)], [Math.sin(a), Math.cos(a)], 1, 1, 0.8, 25.7, 1.0, 2.4, { arch: true, lit: 0.6 }); }
  dome(k, 0, 28.7, 0, 4.0, 4.4, 'paint', 0x6e7f86, { segs: 24 });
  k.lathe([[0, 0], [0.2, 0], [0.06, 2.6], [0, 2.6]], 6, 'paint', C.gold, { y: 33.1, min: 1 });
};

// ================================================================================================ THE EXCHANGE'S TOWERS
function chamfer(w, d, c) { const W = w / 2, D = d / 2; return [[-W + c, -D], [W - c, -D], [W, -D + c], [W, D - c], [W - c, D], [-W + c, D], [-W, D - c], [-W, -D + c]]; }
function rotP(P, a) { const c = Math.cos(a), s = Math.sin(a); return P.map(([x, z]) => [x * c + z * s, -x * s + z * c]); }
// A tower stage with real depth: a core of windows (a lit texture) behind a grid of piers (every bay) and spandrels (every
// floor) standing proud of it, so each window sits in a reveal. Near: every pier and spandrel; mid: every other pier, no
// spandrels; far: the core alone. o: { mat, color, bay, fh, pier, pierColor, pd (depth), pw (width), spand, spandColor, sh }
function pierGrid(k, P, y0, y1, o = {}) {
  const bay = o.bay || 3, fh = o.fh || 4, pd = o.pd || 0.55, pw = o.pw || 0.7, sh = o.sh || 1.0;
  k.prism(P, y0, y1, o.mat || 'win', o.color || 0xffffff, { uv: o.uv || [bay * 4, fh * 4], vy0: o.vy0 || 0 });
  if (k.q === 0) return;
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 2.5) continue;
    const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, nx = uz, nz = -ux, n = Math.max(1, Math.round(L / bay)), rot = Math.atan2(ux, uz);
    for (let j = 0; j <= n; j++) {
      if (k.q === 1 && j % 2 && j !== n) continue;
      const t = j / n * L, x = a[0] + ux * t + nx * pd / 2, z = a[1] + uz * t + nz * pd / 2;
      const wide = (j === 0 || j === n) ? pw * 1.6 : pw;
      k.at(x, 0, z, rot); k.box(0, y0, 0, pd, y1 - y0, wide, 'stucco', o.pierColor || 0xe6dcc6, { cap: true }); k.pop();
    }
    if (k.q === 2 && o.spand !== false) {
      for (let y = y0 + fh; y < y1 - 0.5; y += fh) {
        k.at(a[0] + ux * L / 2 + nx * pd * 0.3, 0, a[1] + uz * L / 2 + nz * pd * 0.3, rot);
        k.box(0, y - sh / 2, 0, pd * 0.6, sh, L, o.spandMat || 'paint', o.spandColor || 0x6b5236, { cap: true });
        k.pop();
      }
    }
  }
}
// A terrace on a setback: paving, a parapet with a rail, planters with shrubs (near).
function terrace(k, P, y, color) {
  k.prism(offsetPoly(P, 0.0), y, y + 1.1, 'stucco', color, { cap: false, min: 1 });
  if (k.q === 2) {
    k.prism(offsetPoly(P, -0.25), y, y + 1.1, 'stucco', color, { cap: false });
    for (let i = 0; i < P.length; i += 2) { const p = P[i], q = P[(i + 1) % P.length], m = [(p[0] * 0.9 + q[0] * 0.1), (p[1] * 0.9 + q[1] * 0.1)]; const s = 0.93; k.box(m[0] * s, y, m[1] * s, 1.4, 0.8, 1.4, 'stucco', 0x9c948a); k.lathe([[0, 0], [0.9, 0.3], [0.8, 1.2], [0, 1.6]], 7, 'trim', 0x4d7a3e, { x: m[0] * s, y: y + 0.8, z: m[1] * s, smooth: true }); }
  }
}
// A stylised deco pelican, wings raised, on a pedestal: invented ornament for the Meridian's portal. Faces +z.
function pelican(k, x, y, z, s, color) {
  if (k.q === 0) return;
  k.box(x, y, z, 2.2 * s, 1.4 * s, 2.2 * s, 'stucco', 0x4f4a45);
  const w = new THREE.Shape();
  w.moveTo(0, 0); w.lineTo(0.5, 0.2); w.lineTo(2.6, 3.2); w.lineTo(2.2, 3.4); w.lineTo(1.6, 2.6); w.lineTo(1.9, 3.5); w.lineTo(1.4, 3.4); w.lineTo(1.0, 2.4); w.lineTo(1.1, 3.3); w.lineTo(0.6, 3.0); w.lineTo(0.35, 1.6); w.lineTo(0, 1.2);
  w.lineTo(-0.35, 1.6); w.lineTo(-0.6, 3.0); w.lineTo(-1.1, 3.3); w.lineTo(-1.0, 2.4); w.lineTo(-1.4, 3.4); w.lineTo(-1.9, 3.5); w.lineTo(-1.6, 2.6); w.lineTo(-2.2, 3.4); w.lineTo(-2.6, 3.2); w.lineTo(-0.5, 0.2); w.closePath();
  const m = new THREE.Matrix4().makeTranslation(x, y + 1.4 * s, z - 0.3 * s).multiply(new THREE.Matrix4().makeScale(s, s, s));
  k.extrude(w, 0.6, 'paint', color, m, { bevel: 0.05 });
  k.lathe([[0, 0], [0.45, 0.2], [0.5, 1.2], [0.3, 1.8], [0.25, 2.3], [0, 2.5]], 10, 'paint', color, { x, y: y + 1.4 * s, z: z, s, smooth: true });
  const bk = new THREE.Shape(); bk.moveTo(0, 0); bk.lineTo(0.25, 0); bk.lineTo(1.6, -0.5); bk.lineTo(0.2, -0.35); bk.closePath();
  k.extrude(bk, 0.25, 'paint', color, new THREE.Matrix4().makeTranslation(x - 0.12 * s, y + 3.7 * s, z).multiply(new THREE.Matrix4().makeRotationY(-Math.PI / 2)).multiply(new THREE.Matrix4().makeScale(s, s, s)));
}

// The Meridian Building: an art-deco setback tower in pale limestone. A granite plinth; a three-storey podium of tall arched
// windows; a 34 m portal arch with a bronze screen, a marquee canopy and two bronze pelicans; a chamfered shaft of
// continuous piers with bronze spandrels; four setbacks, each a planted terrace; a crown of buttress fins, glowing sunburst
// arches and a lit glass lantern under a stainless spire. At night: the base washed, the shaft dark, the crown floodlit.
BUILDERS['meridian-building'] = (k) => {
  const st = 0xe6dcc6, gran = 0x4f4a45, bronze = 0x7a5a32, steel = 0xdfe3e6;
  k.flood(0.55, 16, 0);
  k.prism(roundPoly(chamfer(72, 72, 7), 0.4, 1), 0, 4.5, 'stucco', gran);
  // the podium: a lit glass core behind arcades of tall arches, stone pylons at the chamfers
  k.prism(chamfer(68, 68, 7), 4.5, 30, 'pane', col(0xffd9a0).multiplyScalar(0.45));
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    arcade(k, Math.sin(a) * 34.6, 4.5, Math.cos(a) * 34.6, 54, 25.5, 1.4, 7, 5.0, 19.5, 'stucco', st, a, { bevel: 0.08 });
    k.at(0, 0, 0, a + Math.PI / 4); k.box(0, 4.5, 45.2, 10.6, 25.5, 4.2, 'stucco', st); k.pop();
    if (k.q === 2) for (let j = 0; j < 7; j++) { const x = -27 + 54 / 7 * (j + 0.5); k.at(Math.sin(a) * 35.4 + Math.cos(a) * x, 0, Math.cos(a) * 35.4 - Math.sin(a) * x, a); k.box(0, 4.5 + 14, 0, 4.4, 0.35, 0.3, 'paint', bronze); k.box(0, 4.5, 0, 0.18, 19.5, 0.25, 'paint', bronze); k.pop(); }
  }
  k.prism(chamfer(73.5, 73.5, 7.4), 30, 31.6, 'stucco', 0xd8ccb0);
  k.prism(chamfer(75, 75, 7.6), 31.6, 32.2, 'trim', 0xd8ccb0);
  // the portal: a tall arch proud of the front, the bronze screen, a canopy, the name, two pelicans
  for (const sx of [-1, 1]) k.box(sx * 9.4, 0, 37.6, 5.2, 36, 4, 'stucco', st);
  k.box(0, 31, 37.6, 24, 5, 4, 'stucco', st);
  arcade(k, 0, 0, 39.7, 24.4, 36, 0.5, 1, 13, 31, 'stucco', 0xefe6d2, 0, { bevel: 0.15 });
  k.box(0, 0, 37.6, 13.6, 0.3, 4, 'stucco', 0x6f6a64);
  k.box(0, 0, 35.8, 13.4, 31.2, 0.4, 'trim', 0x2b2420, { cap: false });
  k.face([[-6.2, 0, 36.05], [6.2, 0, 36.05], [6.2, 12, 36.05], [-6.2, 12, 36.05]], 'pane', col(0xffd9a0).multiplyScalar(0.9));
  k.face([[-6.2, 12, 36.05], [6.2, 12, 36.05], [6.2, 24.5, 36.05], [-6.2, 24.5, 36.05]], 'pane', col(0xffc880).multiplyScalar(0.6));
  if (k.q > 0) { for (let x = -5; x <= 5; x += 2.5) k.box(x, 0, 36.2, 0.25, 24.5, 0.3, 'paint', bronze); for (const y of [4, 12, 18, 24.5]) k.box(0, y, 36.2, 12.4, 0.35, 0.3, 'paint', bronze); }
  k.box(0, 8.5, 43, 18, 0.9, 8, 'paint', bronze); k.box(0, 9.4, 46.6, 18, 1.2, 0.6, 'lamp', col(0xffe3b0).multiplyScalar(0.7));
  if (k.q > 0) for (const sx of [-1, 1]) k.strut([sx * 8, 9.4, 46.5], [sx * 8, 22, 39.8], 0.08, 'paint', bronze);
  k.letters('THE MERIDIAN BUILDING', 0, 33.6, 39.95, 1.3, 0, col(0x9a7a3c));
  for (const sx of [-1, 1]) pelican(k, sx * 16.5, 32.2, 34, 1.8, 0x8a6a3a);
  // the shaft and setbacks
  k.flood(0.12, 10, 32);
  const S = [[48, 32.2, 150, 6], [42, 150, 182, 5.4], [35, 182, 208, 4.8], [28, 208, 226, 4]];
  S.forEach(([w, y0, y1, c], i) => {
    pierGrid(k, chamfer(w, w, c), y0, y1, { mat: 'win', color: st, bay: 3.0, fh: 4, pd: 0.6, pw: 0.75, pierColor: st, spandColor: bronze });
    k.prism(chamfer(w + 1.0, w + 1.0, c + 0.3), y1, y1 + 0.9, 'stucco', 0xd8ccb0);
    if (i < S.length - 1) terrace(k, chamfer(w + 0.8, w + 0.8, c + 0.3), y1 + 0.9, st);
  });
  // the crown: buttress fins, sunburst arches, the lantern, the spire; floodlit from its foot
  k.flood(1.5, 26, 208);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, r = i % 2 ? 12.5 : 13.8, fin = new THREE.Shape();
    fin.moveTo(0, 0); fin.lineTo(4.2, 0); fin.lineTo(3.4, 8); fin.lineTo(2.2, 18); fin.lineTo(0.9, 30); fin.lineTo(0, 34); fin.closePath();
    const m = new THREE.Matrix4().makeRotationY(a - Math.PI / 2).premultiply(new THREE.Matrix4().makeTranslation(Math.sin(a) * (r - 1.5), 226.9, Math.cos(a) * (r - 1.5))).multiply(new THREE.Matrix4().makeTranslation(0, 0, -0.35));
    k.extrude(fin, 0.7, 'stucco', st, m, { bevel: 0.06 });
  }
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    k.at(0, 0, 0, a);
    for (let j = 0; j < 3; j++) {
      const w = 20 - j * 5.5, y = 227 + j * 6, z = 12.6 - j * 2.8;
      k.face([[-w / 2, y, z], [w / 2, y, z], [w / 2 - 1.5, y + 4.5, z - 1.2], [0, y + 7, z - 1.4], [-w / 2 + 1.5, y + 4.5, z - 1.2]], 'lamp', col(steel).multiplyScalar(0.6));
      if (k.q > 0) for (let m = -2; m <= 2; m++) k.face([[m * w / 6 - 0.3, y + 0.8, z + 0.03], [m * w / 6 + 0.3, y + 0.8, z + 0.03], [m * w / 6 + 0.3, y + 3.6 - Math.abs(m) * 0.6, z + 0.03], [m * w / 6 - 0.3, y + 3.6 - Math.abs(m) * 0.6, z + 0.03]], 'pane', col(0xffe9c0).multiplyScalar(0.9));
    }
    k.pop();
  }
  k.lathe([[12.5, 0], [12.5, 0.6], [9, 7], [7, 14], [4.6, 18]], 8, 'paint', steel, { y: 226.9, flat: true, phi0: Math.PI / 8 });
  k.lathe([[4.6, 0], [4.6, 6], [4.2, 6], [4.2, 6.6], [0, 6.6]], 8, 'lamp', col(0xffe2a8).multiplyScalar(0.8), { y: 244.9, flat: true, phi0: Math.PI / 8 });
  if (k.q > 0) for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2; k.box(Math.sin(a) * 4.55, 244.9, Math.cos(a) * 4.55, 0.35, 6, 0.35, 'paint', steel); }
  k.lathe([[3.2, 0], [1.2, 4], [0.6, 14], [0.12, 24], [0, 25]], k.seg(8, 4), 'paint', steel, { y: 251.5, flat: k.q < 2 });
  if (k.q > 0) for (const y of [254, 258, 262]) k.lathe([[1.0 - (y - 254) * 0.06, 0], [1.0 - (y - 254) * 0.06, 0.4], [0, 0.4]], 8, 'paint', steel, { y });
  if (k.q > 0) k.lathe([[0.4, 0], [0.4, 0.6], [0, 0.6]], 8, 'lamp', col(0xff3b2a), { y: 276.6 });
};
// Exchange Tower: blue glass with chamfered corners and white fins. A double-height glass lobby behind raking V-columns
// under a long blade canopy; six tapering stages separated by planted sky terraces; a faceted glass crown sloping to a ridge,
// its edges lit at night, and a mast.
BUILDERS['exchange-tower'] = (k) => {
  k.flood(0.3, 8, 0);
  k.box(0, 0, 0, 74, 1.2, 74, 'stucco', 0x8f8a84);
  steps(k, 0, 33, 30, 1.2, 3, 0.5, 0xbab4aa);
  k.prism(chamfer(62, 62, 10), 1.2, 18, 'pane', col(0xfff0d8).multiplyScalar(0.55));
  if (k.q > 0) { const P = chamfer(62.2, 62.2, 10); for (let i = 0; i < 8; i++) { const a = P[i], b = P[(i + 1) % 8], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 3); for (let j = 0; j <= n; j += k.q === 2 ? 1 : 2) { const t = j / n; k.box(a[0] + (b[0] - a[0]) * t, 1.2, a[1] + (b[1] - a[1]) * t, 0.22, 16.8, 0.22, 'paint', 0xe8eaec); } } }
  // V-columns along the front and the back, the blade canopy
  for (const sz of [-1, 1]) for (let x = -24; x <= 24; x += 12) { k.strut([x - 3, 1.2, sz * 33.5], [x, 18, sz * 33.0], 0.45, 'paint', 0xeef0f2); k.strut([x + 3, 1.2, sz * 33.5], [x, 18, sz * 33.0], 0.45, 'paint', 0xeef0f2); }
  k.box(0, 9, 38.5, 36, 0.45, 9, 'paint', 0xf2f4f6);
  if (k.q > 0) for (let x = -14; x <= 14; x += 4) k.box(x, 8.85, 41, 1.6, 0.15, 0.4, 'lamp', col(0xfff4e0));
  k.letters('EXCHANGE TOWER', 0, 10.2, 42.95, 0.9, 0, col(0x24324a));
  k.prism(chamfer(66, 66, 10.6), 18, 21.5, 'trim', 0xeef0f2);
  // the stages, fins, sky terraces
  const n = 6, H0 = 21.5, H1 = 250; let last = null;
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n, w = 50 - 9 * t0 * t0, y0 = H0 + (H1 - H0) * t0 + (i ? 4.5 : 0), y1 = H0 + (H1 - H0) * t1, c = 9 - 2 * t0, P = chamfer(w, w, c);
    if (i) {                                                       // the sky terrace: an inset lit band, a rail, trees
      const Pi = chamfer(w - 3.5, w - 3.5, c - 0.6);
      k.prism(Pi, y0 - 4.5, y0, 'pane', col(0xfff0d8).multiplyScalar(0.7));
      k.prism(chamfer(w + 0.4, w + 0.4, c + 0.1), y0 - 4.5, y0 - 4.2, 'paint', 0xeef0f2);
      k.prism(chamfer(w + 0.2, w + 0.2, c + 0.05), y0 - 4.2, y0 - 3.1, 'glass', 0xd8e8f0, { cap: false, min: 1 });
      if (k.q === 2) for (let j = 0; j < 8; j++) { const p = P[j]; k.lathe([[0, 0], [1.4, 0.8], [1.2, 2.6], [0, 3.2]], 7, 'trim', 0x4d7a3e, { x: p[0] * 0.86, y: y0 - 4.2, z: p[1] * 0.86, smooth: true }); }
    }
    pierGrid(k, P, y0, y1, { mat: 'glass', color: C.glassBlue, bay: 3, fh: 4, pd: 0.25, pw: 0.18, pierColor: 0xdfe6ea, spandColor: 0xcfd8de, spandMat: 'paint', sh: 0.35, spand: i < 2 });
    if (k.q > 0) for (let j = 0; j < 8; j++) {
      const a = P[j], b = P[(j + 1) % 8], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 8) { k.box(a[0] * 1.01, y0, a[1] * 1.01, 0.7, y1 - y0, 0.7, 'paint', 0xf2f4f6); continue; }
      const m = Math.round(L / 6); for (let q2 = 1; q2 < m; q2 += k.q === 2 ? 1 : 2) { const t = q2 / m, nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L; k.at(a[0] + (b[0] - a[0]) * t + nx * 0.45, 0, a[1] + (b[1] - a[1]) * t + nz * 0.45, Math.atan2(b[0] - a[0], b[1] - a[1])); k.box(0, y0, 0, 0.9, y1 - y0, 0.28, 'paint', 0xf2f4f6); k.pop(); }
    }
    last = { P, y1, w, c };
  }
  // the crown: faceted glass sloping in to a ridge, lit edges, a mast
  k.flood(1.2, 30, H1);
  const { P, y1, w } = last, ridge = [[-w * 0.22, y1 + 40, 0], [w * 0.22, y1 + 40, 0]];
  k.prism(chamfer(w + 0.8, w + 0.8, 7.2), y1, y1 + 1.2, 'paint', 0xeef0f2);
  const T = P.map(([x, z]) => [x, y1 + 1.2, z]);
  for (let i = 0; i < 8; i++) {
    const a = T[i], b = T[(i + 1) % 8], ra = a[0] < 0 ? ridge[0] : ridge[1], rb = b[0] < 0 ? ridge[0] : ridge[1];
    if (ra === rb) k.face([ra, b, a], 'glass', 0xcfe4f2, 12, 16); else k.face([ra, rb, b, a], 'glass', 0xcfe4f2, 12, 16);
    if (k.q > 0) k.strut(a, ra, 0.32, 'lamp', col(0xcfe6ff).multiplyScalar(0.7));
  }
  k.strut(ridge[0], ridge[1], 0.4, 'lamp', col(0xcfe6ff).multiplyScalar(0.7));
  k.lathe([[1.0, 0], [0.3, 30], [0, 30]], k.seg(8, 4), 'paint', 0xe5e9ee, { y: y1 + 40 });
  if (k.q > 0) k.lathe([[0, 0], [0.35, 0], [0.35, 0.5], [0, 0.5]], 8, 'lamp', col(0xff3020), { y: y1 + 70 });
};
// Palmetto Trust Tower: a 1980s tower in bronze glass and rose granite. A four-storey colonnade of granite piers round a lit
// lobby; three square stages, each turned a further 9 degrees, with granite corner piers and bands and planted setbacks;
// a stepped granite top and a copper pyramid with a glowing glass lantern.
BUILDERS['palmetto-trust'] = (k) => {
  const gr = 0xc79a8a, dk = 0x8a6658;
  k.flood(0.6, 14, 0);
  k.box(0, 0, 0, 66, 1.0, 66, 'stucco', dk);
  k.prism(chamfer(58, 58, 4), 1, 20, 'pane', col(0xffe0b0).multiplyScalar(0.5));
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; k.at(0, 0, 0, a); for (let x = -30; x <= 30; x += 5) k.box(x, 1, 31.6, 1.7, 19, 1.7, 'stucco', gr); k.pop(); }
  k.prism(rectPoly(0, 0, 66, 66), 20, 23, 'stucco', gr); k.prism(rectPoly(0, 0, 67, 67), 23, 23.6, 'trim', 0xe3cfc4);
  k.box(0, 6, 36, 20, 0.6, 7, 'paint', C.copper); k.box(0, 6.6, 39.2, 20, 0.6, 0.4, 'lamp', col(0xffe3b0).multiplyScalar(0.6));
  k.letters('PALMETTO TRUST', 0, 21.5, 33.55, 1.3, 0, col(0xf6efe4));
  const st = [[44, 23.6, 96, 0], [38, 96, 156, 9], [32, 156, 196, 18]];
  k.flood(0.18, 12, 24);
  for (const [w, y0, y1, a] of st) {
    const P = rotP(chamfer(w, w, 3), a * DEG);
    pierGrid(k, P, y0, y1, { mat: 'glass', color: C.glassBronze, bay: 3, fh: 4, pd: 0.35, pw: 0.28, pierColor: 0x6b5236, spandColor: 0x6b5236, sh: 0.5, spand: y0 < 30 });
    if (k.q > 0) for (const p of P.filter((_, j) => j % 2 === 0)) { const q = P[P.indexOf(p) + 1]; const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; k.at(m[0] * 1.01, 0, m[1] * 1.01, Math.atan2(q[0] - p[0], q[1] - p[1]) + Math.PI / 2); k.box(0, y0, 0, 1.4, y1 - y0, 5.2, 'stucco', gr); k.pop(); }
    if (k.q > 0) for (let y = y0 + 32; y < y1 - 4; y += 32) k.prism(rotP(chamfer(w + 0.8, w + 0.8, 3.3), a * DEG), y, y + 1.6, 'stucco', gr);
    k.prism(rotP(chamfer(w + 1.4, w + 1.4, 3.6), a * DEG), y1, y1 + 1.2, 'stucco', gr);
    if (y1 < 190) terrace(k, rotP(chamfer(w + 1.0, w + 1.0, 3.4), a * DEG), y1 + 1.2, gr);
  }
  // the stepped top and the copper pyramid
  k.flood(1.3, 22, 197);
  const A = 18 * DEG;
  k.prism(rotP(chamfer(30, 30, 3), A), 197.2, 202, 'stucco', gr);
  k.prism(rotP(chamfer(26, 26, 2.6), A), 202, 206, 'stucco', gr);
  k.prism(rotP(chamfer(22, 22, 2.2), A), 206, 209, 'stucco', gr);
  k.lathe([[15.6, 0], [15.6, 0.5], [0.8, 17], [0, 17]], 4, 'paint', C.copper, { y: 209, flat: true, phi0: Math.PI / 4 + A });
  k.lathe([[2.2, 0], [2.2, 4.5], [0, 4.5]], 8, 'lamp', col(0xffe2a8).multiplyScalar(0.8), { y: 225 });
  k.lathe([[2.6, 0], [0, 2.4]], 8, 'paint', C.copper, { y: 229.5 });
  k.lathe([[0.15, 0], [0.06, 6], [0, 6]], 6, 'paint', C.gold, { y: 231.9 });
};

// ================================================================================================ EASTSIDE
// Eastside Market: an iron-and-glass barrel-vaulted shed (60 x 150 m) between brick end walls with great lunette windows,
// arcaded brick side walls, a glazed ridge, and a clock tower over the entrance on the avenue.
BUILDERS['market'] = (k) => {
  const br = C.brick, st = C.limestone;
  k.at(0, 0, 0, Math.PI / 2);                                    // the vault runs along local z: build along x, turned
  for (const sz of [-1, 1]) {
    k.box(0, 0, sz * 28.5, 146, 8.5, 3, 'brick', br, { uv: [3, 3] });
    arcade(k, 0, 0, sz * 30.1, 146, 7.8, 0.5, 18, 5.0, 6.6, 'trim', st, 0, { min: 1, bevel: 0.04 });
    k.box(0, 8.5, sz * 28.5, 147, 0.8, 3.6, 'trim', st);
  }
  k.barrel(0, 9.3, 0, 146, 60, 13, 'metal', 0x9fb3a8, { segs: 20, su: 4, ends: false });
  // a glazed ridge lantern along the top
  k.box(0, 21.4, 0, 138, 2.6, 8, 'glass', C.glassGreen, { uv: [6, 8] });
  k.hipRoof(0, 24.0, 0, 139, 9, 1.6, 'metal', 0x8ea397, { fascia: false });
  if (k.q === 2) for (let i = -7; i <= 7; i++) { const P = []; for (let j = 0; j <= 16; j++) { const a = Math.PI * j / 16; P.push([i * 10, 9.3 + Math.sin(a) * 13.2, -Math.cos(a) * 30.2]); } k.tube(P, 0.2, 'paint', 0x3e5048, { segs: 32, radial: 5 }); }
  // the end walls: brick with a stepped gable following the vault, a big lunette window
  for (const sx of [-1, 1]) {
    const s = new THREE.Shape(); s.moveTo(-31, 0); s.lineTo(31, 0); s.lineTo(31, 9.3);
    for (let j = 0; j <= 16; j++) { const a = Math.PI * j / 16; s.lineTo(Math.cos(a) * 31, 9.3 + Math.sin(a) * 14.2); }
    s.lineTo(-31, 0);
    const h = new THREE.Path(); h.moveTo(-14, 9.5); h.lineTo(14, 9.5); h.absarc(0, 9.5, 14, 0, Math.PI, false); s.holes.push(h);
    const d = new THREE.Path(); d.moveTo(-4, 0.01); d.lineTo(4, 0.01); d.lineTo(4, 5); d.absarc(0, 5, 4, 0, Math.PI, false); d.lineTo(-4, 0.01); s.holes.push(d);
    for (const dx of [-16, 16]) { const w = new THREE.Path(); w.moveTo(dx - 2, 1.5); w.lineTo(dx + 2, 1.5); w.lineTo(dx + 2, 5.5); w.absarc(dx, 5.5, 2, 0, Math.PI, false); w.lineTo(dx - 2, 1.5); s.holes.push(w); }
    const m = new THREE.Matrix4().makeRotationY(sx * Math.PI / 2).premultiply(new THREE.Matrix4().makeTranslation(sx * 73 + (sx > 0 ? -1.6 : 0), 0, 0)); if (sx < 0) m.multiply(new THREE.Matrix4().makeTranslation(0, 0, -1.6));
    k.extrude(s, 1.6, 'brick', br, m, { bevel: 0.05, curve: 16, su: 3 });
    k.at(sx * 72.4, 0, 0, sx * Math.PI / 2);
    const P = [[-14, 9.5, -0.3]]; for (let j = 0; j <= 12; j++) { const a = Math.PI * j / 12; P.push([Math.cos(a) * 14, 9.5 + Math.sin(a) * 14, -0.3]); }
    k.face(P.slice(1), 'glass', C.glassGreen, 4, 4);
    if (k.q > 0) for (let j = 1; j < 6; j++) { const a = Math.PI * j / 6; k.strut([0, 9.5, 0.1], [Math.cos(a) * 14, 9.5 + Math.sin(a) * 14, 0.1], 0.12, 'paint', 0x3e5048); }
    k.face([[-4, 0, -0.3], [4, 0, -0.3], [4, 9, -0.3], [-4, 9, -0.3]], 'pane', col(0xffcf8a).multiplyScalar(0.6));
    k.pop();
  }
  k.pop();
  // clock tower at the front (+z): brick, stone bands, a tiled pyramid
  k.box(0, 0, 80, 9, 30, 9, 'brick', br, { uv: [3, 3] });
  for (const y of [8, 20]) k.box(0, y, 80, 9.5, 0.6, 9.5, 'trim', st, { min: 1 });
  arcade(k, 0, 26.0, 84.5, 9, 4, 0.5, 2, 2.6, 3.6, 'brick', br, 0, { min: 1 });
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; clock(k, Math.sin(a) * 4.58, 23, 80 + Math.cos(a) * 4.58, 2.0, a); }
  cornice(k, 0, 30, 80, 9, 9, st);
  k.hipRoof(0, 30.8, 80, 9.8, 9.8, 5.2, 'tile', C.tile, { over: 0.3, fascia: false });
  k.box(0, 0, 77, 16, 4.5, 4, 'trim', 0x3e5048);                                    // the entry canopy
  k.letters('EASTSIDE MARKET', 0, 10.2, 84.6, 1.0, 0, col(0xf3e8cf));
};

// Gulf School of Art: white precast studios. A facade of deep vertical fins with glass behind; a true north-light roof
// (steep glazed faces with mullions facing north, solid slopes, gutters, closed gable ends) over the studios; a sculptural
// coral canopy tilting out over the entrance beside a glass-block stair drum; the coral gallery box cantilevered on V-legs
// over the court behind; the school's name in big letters on the fins. Night: the studios glow through the north lights.
BUILDERS['arts-college'] = (k) => {
  const wh = 0xeeece6;
  k.flood(0.3, 8, 0);
  k.box(0, 0, 0, 120, 1.0, 44, 'concrete', 0xc9c5bd);
  pierGrid(k, rectPoly(0, 0, 118, 42), 1.0, 16, { mat: 'glass', color: 0xe6eef2, bay: 2.4, fh: 3.75, pd: 1.0, pw: 0.35, pierColor: wh, spandMat: 'concrete', spandColor: 0xdedbd4, sh: 0.6, uv: [9.6, 15] });
  k.box(0, 16, 0, 119.6, 0.9, 43.6, 'concrete', wh);
  // the north lights: the glass faces local -x (world north after the turn)
  const n = 12, p = 108 / n, h = 4.8;
  for (let i = 0; i < n; i++) {
    const x0 = -54 + i * p, x1 = x0 + p, y = 16.9;
    k.face([[x0, y + h, 20], [x1, y, 20], [x1, y, -20], [x0, y + h, -20]], 'metal', 0xd6dadc, 3, 3);
    k.face([[x0, y + h, -20], [x0, y, -20], [x0, y, 20], [x0, y + h, 20]], 'glass', 0xd8eaf2, 8, 8);
    k.face([[x1, y, 20], [x0, y + h, 20], [x0, y, 20]], 'concrete', wh, 4, 4);
    k.face([[x0, y + h, -20], [x1, y, -20], [x0, y, -20]], 'concrete', wh, 4, 4);
    if (k.q > 0) { for (let z = -20; z <= 20; z += k.q === 2 ? 2.5 : 5) k.box(x0 - 0.06, y, z, 0.12, h, 0.12, 'paint', 0x6f7a80); k.box(x1, y - 0.1, 0, 0.5, 0.3, 40, 'paint', 0x8f989c); k.box(x0 + 0.15, y + h, 0, 0.3, 0.25, 40.4, 'paint', 0xf2f2ee); }
  }
  if (k.q > 0) k.face([[-54, 16.95, -20], [-54, 16.95, 20], [-54, 21.7, 20], [-54, 21.7, -20]].reverse(), 'pane', col(0xfff0d8).multiplyScalar(0.8), 1, 1, { min: 3 });
  // the entrance: the tilted coral canopy and the glass-block stair drum
  const w = new THREE.Shape(); w.moveTo(-12, 0); w.lineTo(12, 0); w.lineTo(9, 13); w.lineTo(-14, 10); w.closePath();
  const m = new THREE.Matrix4().makeTranslation(20, 9.0, 21.6).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2 - 0.42));
  k.extrude(w, 0.9, 'stucco', C.coral, m, { bevel: 0.12 });
  if (k.q > 0) for (const x of [10, 30]) k.strut([x, 0, 29.6], [x, 9.2, 26.5], 0.22, 'paint', 0xf2f2ee);
  k.cyl(36, 0, 22, 4.2, 18, k.seg(24, 8), 'glass', 0xf2f4f2, { su: 4, sv: 4 });
  k.cyl(36, 18, 22, 4.5, 0.6, k.seg(24, 8), 'stucco', wh);
  k.face([[13, 1, 22.06], [27, 1, 22.06], [27, 5, 22.06], [13, 5, 22.06]], 'pane', col(0xfff0d8).multiplyScalar(0.7));
  k.letters('GULF SCHOOL OF ART', -22, 13.4, 23.05, 2.4, 0, col(0x2b2b2b));
  // the gallery box on V-legs behind
  k.box(-30, 10, -28, 50, 9, 14, 'stucco', C.coral);
  k.face([[-54, 12.5, -35.06], [-6, 12.5, -35.06], [-6, 16.5, -35.06], [-54, 16.5, -35.06]].reverse(), 'pane', col(0xfff0d8).multiplyScalar(0.7), 1, 1, { min: 1 });
  for (const x of [-48, -30, -12]) { k.strut([x - 3, 0, -30], [x, 10, -28], 0.4, 'paint', 0xf2f2ee); k.strut([x + 3, 0, -30], [x, 10, -28], 0.4, 'paint', 0xf2f2ee); }
};

// ================================================================================================ THE BAYFRONT AND THE KEYS
// A Mediterranean block: stucco walls, rows of windows (arched on the top floor), a hipped tile roof with deep eaves.
function medBlock(k, cx, cz, w, d, floors, fh, wall, o = {}) {
  const H = floors * fh, y0 = o.y0 || 0;
  k.box(cx, y0, cz, w, H, d, 'stucco', wall, { r: 0.25, cap: !o.roof });
  k.box(cx, y0, cz, w + 0.3, 0.9, d + 0.3, 'stucco', o.base || 0xc9a98a, { min: 1 });
  k.windowsBox(cx, cz, w, d, y0, floors - 1, fh, o.bay || 4.2, 1.5, fh * 0.55, { lit: 0.45, shutters: o.shutters, skip: o.skip, frame: o.frame });
  k.windowsBox(cx, cz, w, d, y0 + (floors - 1) * fh, 1, fh, o.bay || 4.2, 1.4, fh * 0.6, { arch: true, lit: 0.5, skip: o.skip, frame: o.frame });
  if (o.balconies && k.q > 0) for (let f = 1; f < floors; f++) { const n = Math.floor(w / (o.bay || 4.2)); for (let i = 0; i < n; i += 2) { const x = cx - (n - 1) * (o.bay || 4.2) / 2 + i * (o.bay || 4.2); k.box(x, y0 + f * fh + 0.1, cz + d / 2 + 0.6, 2.6, 0.2, 1.2, 'trim', 0xe9e2d6); k.box(x, y0 + f * fh + 0.3, cz + d / 2 + 1.15, 2.6, 0.9, 0.08, 'paint', 0x2e3b36, { min: 2 }); } }
  if (o.roof !== false) k.hipRoof(cx, y0 + H, cz, w, d, Math.min(w, d) * (o.pitch || 0.24), 'tile', C.tile, { over: o.over || 1.1, fascia: 0.35 });
  return y0 + H;
}
// A square bell tower: shaft, an open arcaded belfry, a cornice and a tiled cap or small dome.
function bellTower(k, x, z, w, hShaft, wall, o = {}) {
  k.box(x, 0, z, w, hShaft, w, 'stucco', wall, { r: 0.15 });
  cornice(k, x, hShaft - 0.4, z, w, w, o.trim || C.trim, { p: 0.4 });
  const bh = w * 1.05, y = hShaft + 0.4;
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; arcade(k, x + Math.sin(a) * (w / 2 - 0.25), y, z + Math.cos(a) * (w / 2 - 0.25), w, bh, 0.5, o.n || 2, w * 0.3, bh * 0.8, 'stucco', wall, a, {}); }
  if (k.q > 0) k.box(x, y, z, w * 0.3, bh * 0.6, w * 0.3, 'paint', 0x5a4a32);           // the bell, glimpsed
  k.box(x, y + bh, z, w + 0.5, 0.6, w + 0.5, 'trim', o.trim || C.trim);
  if (o.dome) { k.lathe([[w * 0.5, 0], [w * 0.5, w * 0.25], [0, w * 0.25]], 8, 'stucco', wall, { x, y: y + bh + 0.6, z, flat: true, phi0: Math.PI / 8 }); dome(k, x, y + bh + 0.6 + w * 0.25, z, w * 0.42, w * 0.5, 'tile', o.domeColor || C.tile, { segs: 24 }); }
  else k.hipRoof(x, y + bh + 0.6, z, w + 0.6, w + 0.6, w * 0.55, 'tile', C.tile, { over: 0.2, fascia: false });
  return y + bh + 0.6;
}
// Bellamar Grand Hotel: a pink Mediterranean beach resort on Coquina Key, facing the Gulf: a six-storey centre between two
// bell towers, long wings stepping down, an arcaded ground floor on the Gulf side, balconies, and tiled roofs.
BUILDERS['bellamar-grand'] = (k) => {
  const pink = C.pink, trim = 0xfaf1e6;
  medBlock(k, 0, 0, 40, 30, 6, 4.2, pink, { balconies: true, shutters: 0x3f6b5a, frame: trim });
  for (const sx of [-1, 1]) {
    medBlock(k, sx * 41, 0, 42, 26, 5, 4.0, pink, { balconies: true, frame: trim, skip: [sx > 0 ? 3 : 2] });
    medBlock(k, sx * 72, 0, 20, 24, 4, 4.0, pink, { frame: trim, skip: [sx > 0 ? 3 : 2] });
    bellTower(k, sx * 17, 15.5, 8, 30, pink, { dome: true, trim, domeColor: 0xffffff });
  }
  loggia(k, 0, 0, 22, 40, 14, 5.0, 7, 3.6, 4.6, 'stucco', trim, 0, { back: 0x8d6656 });
  k.letters('BELLAMAR GRAND HOTEL', 0, 26.4, 15.15, 1.5, 0, col(0x8b5a3c));
  // the lawn terrace and the pool toward the Gulf
  k.box(0, 0, 32, 70, 0.6, 22, 'concrete', 0xe8dcc6, { min: 1 });
  k.box(0, 0.45, 33, 30, 0.2, 10, 'paint', 0x3aa6c4, { min: 1 });
  k.balustrade([[-35, 43], [35, 43]], 0.6, 1.0, trim, { min: 2 });
};
// Bayfront Pavilion: an open-air concert shell in Bayfront Park, a white ribbed half-vault opening toward the lawn and the bay,
// a stage under it, a low back-of-house wall behind.
BUILDERS['bayfront-pavilion'] = (k) => {
  k.cyl(0, 0, 0, 30, 0.5, k.seg(64, 12), 'concrete', 0xd9d4ca);
  k.box(0, 0, -4, 30, 1.6, 18, 'concrete', 0xc8c2b6);
  k.box(0, 1.6, -4, 29, 0.12, 17, 'trim', 0x7a5a3c);                                   // the stage deck
  // the shell: concentric half-ellipse ribs, each a little bigger toward the front
  const n = k.q === 2 ? 7 : k.q === 1 ? 4 : 2;
  for (let i = 0; i < n; i++) {
    const t = i / Math.max(1, n - 1), R = 14 + t * 8, H = 15 + t * 7, z0 = -16 + t * 10, len = 4 + (k.q === 0 ? 7 : 0);
    const prof = []; const m = k.q === 2 ? 14 : k.q === 1 ? 8 : 5;
    for (let j = 0; j <= m; j++) { const a = Math.PI * j / m; prof.push([Math.cos(a) * R, Math.sin(a) * H]); }
    const s = new THREE.Shape(); s.moveTo(prof[0][0] + 0.9, 0);
    for (const [x, y] of prof) s.lineTo(x * (1 + 0.9 / R), y * (1 + 0.9 / H));
    s.lineTo(prof[m][0] - 0.9, 0); for (let j = m; j >= 0; j--) s.lineTo(prof[j][0], prof[j][1]); s.closePath();
    k.extrude(s, k.q === 0 ? 10 : 4.4, 'stucco', 0xf7f5f0, new THREE.Matrix4().makeTranslation(0, 0.5, z0), { bevel: 0.15 });
    if (k.q > 0 && i < n - 1) { const s2 = new THREE.Shape(); s2.moveTo(prof[0][0], 0); for (const [x, y] of prof) s2.lineTo(x, y); s2.closePath(); k.extrude(s2, 0.2, 'trim', 0xe9e4da, new THREE.Matrix4().makeTranslation(0, 0.5, z0 + 0.2)); }
  }
  // fill between the ribs: a skin
  if (k.q > 0) { const prof = []; for (let j = 0; j <= 16; j++) { const a = Math.PI * j / 16; prof.push([Math.cos(a), Math.sin(a)]); }
    for (let j = 0; j < 16; j++) { const A = prof[j], B = prof[j + 1], P = (p, t) => [p[0] * (14 + t * 8), 0.5 + p[1] * (15 + t * 7), -16 + t * 10 + 2];
      k.face([P(A, 0), P(B, 0), P(B, 1), P(A, 1)].reverse(), 'stucco', 0xf1eee8, 3, 3); k.face([P(A, 0), P(B, 0), P(B, 1), P(A, 1)], 'stucco', 0xe2ddd2, 3, 3); } }
  // stage lights along the ribs at night
  if (k.q > 0) for (let j = 1; j < 12; j++) { const a = Math.PI * j / 12; k.cyl(Math.cos(a) * 21.5, 0.5 + Math.sin(a) * 21.2, 5.2, 0.35, 0.2, 8, 'lamp', col(0xfff0c8)); }
  k.box(0, 0.5, -19, 30, 6, 4, 'stucco', 0xe9e4da);                                  // back of house
  k.letters('BAYFRONT PAVILION', 0, 2.6, 5.1, 0.7, 0, col(0x7a5a3c));
};
// Bayfront Museum of Art: a Venetian-Mediterranean mansion: rose stucco, arched windows with stone surrounds, a loggia on
// the bay side, deep tiled roofs and a tall belvedere tower; a balustraded terrace and steps down to the lawn.
BUILDERS['bayfront-museum'] = (k) => {
  const rose = 0xeab29a, trim = 0xf4eadb;
  medBlock(k, 0, -2, 72, 36, 3, 5.2, rose, { frame: trim, skip: [0], pitch: 0.2 });
  medBlock(k, 0, 0, 28, 40, 3, 5.6, rose, { frame: trim, skip: [0], pitch: 0.22 });
  loggia(k, -22, 0, 17.5, 26, 4, 5.4, 5, 3.4, 4.6, 'stucco', trim, 0, { back: 0x8a5f4f });
  loggia(k, 22, 0, 17.5, 26, 4, 5.4, 5, 3.4, 4.6, 'stucco', trim, 0, { back: 0x8a5f4f });
  k.windows([-36, 16.05], [1, 0], [0, 1], 9, 8, 0, 7.4, 1.6, 3.2, { arch: true, lit: 0.45, frame: trim, min: 1 });
  k.windows([-14, 20.05], [1, 0], [0, 1], 3, 9.3, 4.65, 1.8, 2.4, 9.0, { arch: true, lit: 0.7, frame: trim });     // the hall's tall windows
  k.windows([-14, 20.05], [1, 0], [0, 1], 3, 9.3, 4.65, 12.6, 1.6, 3.2, { arch: true, lit: 0.5, frame: trim });
  // the belvedere tower
  k.box(-24, 15.6, -10, 9, 11, 9, 'stucco', rose, { r: 0.1 });
  arcade(k, -24, 26.6, -10 + 4.3, 9, 4.2, 0.4, 3, 1.8, 3.4, 'stucco', trim, 0, {});
  arcade(k, -24, 26.6, -10 - 4.3, 9, 4.2, 0.4, 3, 1.8, 3.4, 'stucco', trim, 0, {});
  arcade(k, -24 + 4.3, 26.6, -10, 9, 4.2, 0.4, 3, 1.8, 3.4, 'stucco', trim, Math.PI / 2, {});
  arcade(k, -24 - 4.3, 26.6, -10, 9, 4.2, 0.4, 3, 1.8, 3.4, 'stucco', trim, Math.PI / 2, {});
  k.hipRoof(-24, 30.8, -10, 9.6, 9.6, 3.4, 'tile', C.tile, { over: 0.8, fascia: 0.3 });
  // the terrace
  k.box(0, 0, 24, 44, 1.4, 8, 'concrete', 0xe6dccb);
  k.balustrade([[-22, 27.8], [-4, 27.8]], 1.4, 1.0, trim); k.balustrade([[4, 27.8], [22, 27.8]], 1.4, 1.0, trim);
  steps(k, 0, 28, 8, 1.4, 4, 0.4, 0xe6dccb);
  k.letters('BAYFRONT MUSEUM OF ART', 0, 15.1, 20.1, 0.9, 0, col(0x7a4a32));
};
// Bayfront Marina's yacht club: a white two-storey clubhouse on piles at the end of its jetty: wrap-round verandas,
// a hipped standing-seam roof, a cupola and a flag mast.
BUILDERS['yacht-club'] = (k) => {
  const wh = 0xf6f4ee;
  // piles and the deck
  if (k.q > 0) for (let x = -14; x <= 14; x += 3.5) for (let z = -11; z <= 11; z += 3.5) k.cyl(x, -2, z, 0.22, 3.2, 6, 'trim', 0x6f5a44);
  k.box(0, 1.0, 0, 30, 0.4, 24, 'trim', C.deck);
  if (k.q > 0) for (let z = -84; z <= -12; z += 4) for (const x of [-2.6, 2.6]) k.cyl(x, -2, z, 0.2, 3.1, 6, 'trim', 0x6f5a44);
  k.box(0, 0.9, -48, 6, 0.3, 72, 'trim', C.deck);
  k.balustrade([[-3, -84], [-3, -12]], 1.2, 1.0, wh, { min: 2, pitch: 2 }); k.balustrade([[3, -84], [3, -12]], 1.2, 1.0, wh, { min: 2, pitch: 2 });
  // the clubhouse
  k.box(0, 1.4, 0, 20, 7.6, 15, 'stucco', wh);
  k.windowsBox(0, 0, 20, 15, 1.4, 2, 3.8, 3.0, 1.8, 2.2, { lit: 0.6, frame: 0x24324a });
  for (const y of [1.4, 5.2]) k.box(0, y, 0, 26, 0.25, 21, 'trim', wh);                  // verandas
  k.balustrade([[-13, 10.5], [13, 10.5], [13, -10.5], [-13, -10.5], [-13, 10.5]], 5.45, 1.0, wh, { min: 1, pitch: 0.6 });
  if (k.q > 0) for (let x = -12.6; x <= 12.6; x += 4.2) for (const z of [-10.2, 10.2]) k.cyl(x, 1.4, z, 0.15, 7.6, 6, 'trim', wh);
  k.hipRoof(0, 9.0, 0, 26, 21, 4.2, 'metal', 0xc8d2d6, { over: 0.5, fascia: 0.3 });
  k.box(0, 12.2, 0, 3.2, 2.4, 3.2, 'stucco', wh);
  k.hipRoof(0, 14.6, 0, 3.6, 3.6, 1.6, 'metal', 0xc8d2d6, { fascia: false });
  k.cyl(0, 16.2, 0, 0.09, 2.0, 6, 'paint', C.gold, { min: 1 });
  k.cyl(-11, 1.4, 12, 0.12, 16, 6, 'paint', wh);
  k.box(-10, 14.4, 12, 2.4, 1.4, 0.05, 'lamp', col(0x2c4e8c), { min: 1 });
  k.letters('BAYFRONT YACHT CLUB', 0, 7.6, 10.62, 0.75, 0, col(0x24324a));
};

// ================================================================================================ CHURCHES, A WATER TOWER
// St. Brendan's Church: Gothic revival in grey stone. A tall nave with a steep slate roof, lower aisles, buttresses and
// pointed windows, a rose window over the west door, and a square tower carrying an octagonal broach spire.
BUILDERS['st-brendans'] = (k) => {
  const st = 0xbdb6a8, slate = 0x4d5560;
  k.box(0, 0, -4, 16, 16, 52, 'stucco', st);                                           // nave
  k.at(0, 0, -4, Math.PI / 2); k.gableRoof(0, 16, 0, 52, 16, 10, 'paint', slate, { over: 0.5, gableMat: 'stucco', gableColor: st }); k.pop();
  for (const sx of [-1, 1]) {
    k.box(sx * 10.5, 0, -6, 5, 8, 44, 'stucco', st);                                    // aisles
    k.face([[sx * 8, 11, 16.2], [sx * 13.3, 8, 16.2], [sx * 13.3, 8, -28.2], [sx * 8, 11, -28.2]][sx > 0 ? 'slice' : 'reverse'](), 'paint', slate, 3, 3);
    k.windows([sx * 13.05, sx * 14], [0, -sx], [sx, 0], 7, 6, 3, 2.0, 1.4, 4.4, { arch: true, lit: 0.7, paneColor: undefined });
    k.windows([sx * 8.05, sx * 18], [0, -sx], [sx, 0], 7, 6, 6, 9.4, 1.6, 5.0, { arch: true, lit: 0.7 });
    if (k.q > 0) for (let i = 0; i < 8; i++) { const z = 15 - i * 6; k.box(sx * 13.4, 0, z, 1.2, 7.4, 1.0, 'stucco', st); k.face([[sx * 14.0, 7.4, z - 0.5], [sx * 14.0, 7.4, z + 0.5], [sx * 12.8, 9.0, z + 0.5], [sx * 12.8, 9.0, z - 0.5]][sx > 0 ? 'slice' : 'reverse'](), 'stucco', st); }
  }
  // the tower and spire
  k.box(0, 0, 28, 11, 30, 11, 'stucco', st);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box(sx * 5.6, 0, 28 + sz * 5.6, 1.6, 31, 1.6, 'stucco', 0xb2ab9c);
  arcade(k, 0, 0, 33.7, 11, 7.6, 0.6, 1, 3.4, 7.2, 'stucco', 0xb2ab9c, 0, { bevel: 0.06 });
  k.face([[-1.7, 0, 33.3], [1.7, 0, 33.3], [1.7, 5.5, 33.3], [-1.7, 5.5, 33.3]], 'paint', 0x5a3a24);
  // rose window
  if (k.q > 0) { const n = k.seg(24, 8), P = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; P.push([Math.cos(a) * 2.6, 13 + Math.sin(a) * 2.6, 33.55]); } k.face(P, 'pane', col(0xffb070).multiplyScalar(0.8)); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI; k.strut([Math.cos(a) * 2.6, 13 + Math.sin(a) * 2.6, 33.6], [-Math.cos(a) * 2.6, 13 - Math.sin(a) * 2.6, 33.6], 0.08, 'trim', st, { min: 2 }); } }
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; k.windows([Math.sin(a) * 5.55 - Math.cos(a) * 2, 28 + Math.cos(a) * 5.55 + Math.sin(a) * 2], [Math.cos(a), -Math.sin(a)], [Math.sin(a), Math.cos(a)], 2, 2.4, 0.8, 21, 1.1, 6, { arch: true, lit: 0.3 }); }
  k.box(0, 30, 28, 12, 0.8, 12, 'trim', 0xb2ab9c);
  if (k.q > 0) for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.lathe([[0.6, 0], [0.5, 3], [0, 4.6]], 8, 'stucco', st, { x: sx * 5.4, y: 30.8, z: 28 + sz * 5.4, flat: true });
  k.lathe([[5.2, 0], [4.6, 3], [0.2, 33], [0, 33.4]], 8, 'paint', slate, { y: 30.8, z: 28, flat: true, phi0: Math.PI / 8 });
  k.lathe([[0.15, 0], [0.15, 2.4], [0, 2.4]], 6, 'paint', C.gold, { y: 63.6, z: 28, min: 1 });
  if (k.q > 0) { k.box(0, 64.8, 28, 1.6, 0.18, 0.18, 'paint', C.gold); }
};
// San Marcos Mission Church: white stucco mission style. A curved espadaña gable, a deep-set arched door, a tile roof, and a
// three-stage bell tower with a small dome.
BUILDERS['mission-church'] = (k) => {
  const wh = 0xf6efe2;
  k.box(0, 0, -3, 16, 10, 38, 'stucco', wh);
  k.at(0, 0, -3, Math.PI / 2); k.gableRoof(0, 10, 0, 38, 16, 5.2, 'tile', C.tile, { over: 0.6, gableColor: wh }); k.pop();
  for (const sx of [-1, 1]) k.windows([sx * 8.05, sx * 14], [0, -sx], [sx, 0], 5, 6.4, 3.2, 4.0, 1.4, 3.2, { arch: true, lit: 0.6 });
  // the espadaña: a curved front gable
  const s = new THREE.Shape(); s.moveTo(-8.4, 0); s.lineTo(8.4, 0); s.lineTo(8.4, 10.5); s.quadraticCurveTo(8.4, 12.5, 6, 13); s.quadraticCurveTo(4.2, 13.6, 3.6, 15.6);
  s.lineTo(2.4, 16.2); s.quadraticCurveTo(0, 18.8, -2.4, 16.2); s.lineTo(-3.6, 15.6); s.quadraticCurveTo(-4.2, 13.6, -6, 13); s.quadraticCurveTo(-8.4, 12.5, -8.4, 10.5); s.closePath();
  const dh = new THREE.Path(); dh.moveTo(-1.9, 0.01); dh.lineTo(1.9, 0.01); dh.lineTo(1.9, 4.2); dh.absarc(0, 4.2, 1.9, 0, Math.PI, false); dh.lineTo(-1.9, 0.01); s.holes.push(dh);
  const bh = new THREE.Path(); bh.moveTo(-0.8, 13.4); bh.lineTo(0.8, 13.4); bh.lineTo(0.8, 14.6); bh.absarc(0, 14.6, 0.8, 0, Math.PI, false); bh.lineTo(-0.8, 13.4); s.holes.push(bh);
  k.extrude(s, 1.0, 'stucco', wh, new THREE.Matrix4().makeTranslation(0, 0, 16), { bevel: 0.08, curve: 14 });
  k.face([[-1.9, 0, 16.3], [1.9, 0, 16.3], [1.9, 5.6, 16.3], [-1.9, 5.6, 16.3]], 'paint', 0x6b4528);
  if (k.q > 0) { k.lathe([[0, 0], [0.55, 0], [0.4, 0.9], [0, 1.1]], 8, 'paint', 0x8a6a2a, { y: 13.6, z: 16.5 }); const n = 16, P = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; P.push([Math.cos(a) * 1.1, 9.0 + Math.sin(a) * 1.1, 17.05]); } k.face(P, 'pane', col(0xffb070).multiplyScalar(0.8)); }
  k.lathe([[0.1, 0], [0.1, 1.6], [0, 1.6]], 4, 'paint', 0x3a3a3a, { y: 17.6, z: 16.5, min: 1 }); k.box(0, 18.6, 16.5, 1.0, 0.12, 0.12, 'paint', 0x3a3a3a, { min: 1 });
  // the bell tower
  k.at(12, 0, 12, 0);
  k.box(0, 0, 0, 7, 12, 7, 'stucco', wh); cornice(k, 0, 11.6, 0, 7, 7, wh, { p: 0.3 });
  k.box(0, 12.4, 0, 5.6, 6, 5.6, 'stucco', wh);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; arcade(k, Math.sin(a) * 2.6, 12.4, Math.cos(a) * 2.6, 5.6, 6, 0.4, 1, 2.6, 4.8, 'stucco', wh, a); }
  if (k.q > 0) k.lathe([[0, 0], [1.0, 0], [0.8, 1.5], [0, 1.8]], 10, 'paint', 0x8a6a2a, { y: 14.4 });
  cornice(k, 0, 18.4, 0, 5.6, 5.6, wh, { p: 0.3 });
  k.box(0, 19.2, 0, 4.2, 3.4, 4.2, 'stucco', wh);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; arcade(k, Math.sin(a) * 1.95, 19.2, Math.cos(a) * 1.95, 4.2, 3.4, 0.3, 1, 1.6, 2.8, 'stucco', wh, a, { min: 1 }); }
  dome(k, 0, 22.6, 0, 2.3, 2.8, 'tile', C.tile, { segs: 24 });
  k.lathe([[0.08, 0], [0.08, 2.2], [0, 2.2]], 4, 'paint', 0x3a3a3a, { y: 25.6, min: 1 }); k.box(0, 26.8, 0, 0.9, 0.1, 0.1, 'paint', 0x3a3a3a, { min: 1 });
  k.pop();
};
// Riverton's water tower: a steel spheroid tank on a fluted column, the town's name round the tank, a red aircraft lamp.
BUILDERS['water-tower'] = (k) => {
  const c = 0xdfe6e8;
  k.cyl(0, 0, 0, 7.5, 0.8, k.seg(32, 8), 'concrete', 0xb8b4ac);
  k.lathe([[5.6, 0], [3.4, 3], [2.6, 8], [2.4, 26], [3.0, 30], [6, 32.5]], k.seg(24, 8), 'paint', c, { y: 0.8, flat: k.q < 2 });
  if (k.q === 2) for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; k.strut([Math.sin(a) * 2.95, 6, Math.cos(a) * 2.95], [Math.sin(a) * 2.5, 27, Math.cos(a) * 2.5], 0.12, 'paint', 0xcfd6d8, { sides: 4 }); }
  const P = []; const m = k.q === 2 ? 14 : k.q === 1 ? 8 : 4;
  for (let i = 0; i <= m; i++) { const a = -Math.PI / 2 + Math.PI * i / m; P.push([Math.max(0.01, Math.cos(a) * 9), 39 + Math.sin(a) * 6.5]); }
  P[0][0] = 0; P[P.length - 1][0] = 0;
  k.lathe(P, k.seg(36, 8), 'paint', c, { smooth: true });
  k.balustrade(circlePoly(0, 0, 8.2, k.q === 2 ? 20 : 10).concat([circlePoly(0, 0, 8.2, k.q === 2 ? 20 : 10)[0]]), 37.6, 1.0, 0xc8cfd2, { min: 2, pitch: 1.2 });
  k.lathe([[0, 0], [0.35, 0], [0.35, 1.6], [0, 1.9]], 8, 'paint', c, { y: 45.4 });
  k.lathe([[0, 0], [0.25, 0], [0.25, 0.3], [0, 0.3]], 8, 'lamp', col(0xff3020), { y: 47.3, min: 1 });
  for (const a of [0, Math.PI]) { k.at(0, 0, 0, a); k.letters('RIVERTON', 0, 39.4, 9.05, 2.6, 0, col(0x1f4f8a), { curve: 9.05 }); k.pop(); }
};

// ================================================================================================ THE AIRPORT
// Airport terminal: a long glass hall under a roof of white tensile peaks (Florida sun shades), a landside canopy, an airside
// concourse with jet bridges toward the runways (local -z), the name along the front.
BUILDERS['airport-terminal'] = (k) => {
  k.box(0, 0, 0, 230, 1.0, 46, 'concrete', 0xd2cec6);
  k.box(0, 1.0, 0, 224, 12, 40, 'glass', 0xbfd8e4, { uv: [12, 24], vy0: 1 });
  k.box(0, 13, 0, 228, 0.8, 44, 'trim', 0xe9eaeb);
  // the tensile roof: a row of tent peaks, each a square pyramid of white fabric on a mast
  const n = k.q === 0 ? 4 : 10, p = 228 / n;
  for (let i = 0; i < n; i++) {
    const x = -114 + p * (i + 0.5), y = 13.8, h = 12;
    const A = [x - p / 2, y, -22], B = [x + p / 2, y, -22], Cc = [x + p / 2, y, 22], D = [x - p / 2, y, 22], T = [x, y + h, 0];
    const sag = (a, b) => [(a[0] + b[0]) / 2, y + (k.q ? 2.2 : 0.01), (a[2] + b[2]) / 2];
    if (k.q === 0) { k.face([A, B, T], 'trim', 0xfbfbfa); k.face([B, Cc, T], 'trim', 0xf2f2f0); k.face([Cc, D, T], 'trim', 0xfbfbfa); k.face([D, A, T], 'trim', 0xf2f2f0); continue; }
    for (const [a, b, sh] of [[A, B, 0xfbfbfa], [B, Cc, 0xf0f0ee], [Cc, D, 0xfbfbfa], [D, A, 0xf0f0ee]]) { const m = sag(a, b); k.face([a, m, T], 'trim', sh); k.face([m, b, T], 'trim', sh); }
    k.cyl(x, y + h - 0.2, 0, 0.25, 3, 6, 'paint', 0xdddddd, { min: 1 });
    if (k.q > 0) k.lathe([[0, 0], [0.5, 0], [0, 0.5]], 8, 'lamp', col(0xfff2d8), { x, y: y + h - 0.5, z: 0 });
  }
  // landside canopy and the road kerb (+z), letters
  k.box(0, 6.5, 27, 200, 0.6, 10, 'trim', 0xe9eaeb);
  if (k.q > 0) for (let x = -96; x <= 96; x += 12) k.cyl(x, 0, 31, 0.3, 6.5, 8, 'paint', 0xcfd3d6);
  k.letters('TAMARIND INTERNATIONAL AIRPORT', 0, 9.6, 20.1, 2.0, 0, col(0x24324a));
  // the airside concourse and jet bridges (-z)
  k.box(0, 1.0, -40, 18, 9, 34, 'glass', 0xbfd8e4, { uv: [12, 24], vy0: 1 });
  k.box(0, 10, -40, 19, 0.8, 35, 'trim', 0xe9eaeb);
  for (const [x, z, a] of [[-9, -32, -Math.PI / 2], [9, -32, Math.PI / 2], [-9, -48, -Math.PI / 2], [9, -48, Math.PI / 2]]) {
    k.at(x, 0, z, a); k.box(0, 4.0, 9, 3.2, 3.0, 18, 'paint', 0xd8dcdf, { min: 1 }); k.cyl(0, 0, 16, 0.4, 4, 6, 'paint', 0x8a9096, { min: 1 }); k.pop();
  }
};
// The control tower: a tapered concrete shaft with a fluted face, a service floor, a flared green-glass cab and a mast.
BUILDERS['control-tower'] = (k) => {
  k.box(0, 0, 14, 20, 7, 14, 'concrete', 0xdcd9d2);
  ribbon(k, 0, 14, 20, 14, 2.4, 2.8, null, { seg: 4 });
  k.lathe([[6.5, 0], [5.0, 4], [3.6, 44], [4.0, 46]], k.seg(32, 8), 'concrete', 0xe7e4dd, { smooth: false });
  if (k.q > 0) for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; k.strut([Math.sin(a) * 5.4, 3, Math.cos(a) * 5.4], [Math.sin(a) * 3.8, 44, Math.cos(a) * 3.8], 0.35, 'concrete', 0xd2cfc8, { sides: 4 }); }
  k.cyl(0, 46, 0, 6.8, 3.2, k.seg(24, 8), 'concrete', 0xe7e4dd);
  ribbon(k, 0, 0, 13.0, 13.0, 47.0, 1.4, col(0x000000), { min: 3 });
  k.lathe([[6.4, 0], [7.6, 5.4], [6.6, 5.8]], k.seg(16, 8), 'glass', C.glassGreen, { y: 49.2, su: 12, sv: 16, flat: true });
  k.lathe([[7.8, 0], [7.8, 0.6], [0, 0.9]], k.seg(16, 8), 'paint', 0xe4e6e8, { y: 55.0, flat: true });
  k.lathe([[0.25, 0], [0.12, 6], [0, 6]], 6, 'paint', 0xcfd3d6, { y: 55.9, min: 1 });
  k.lathe([[0, 0], [0.3, 0], [0.3, 0.4], [0, 0.4]], 8, 'lamp', col(0xff3020), { y: 61.9, min: 1 });
  if (k.q > 0) k.lathe([[6.3, 0], [6.3, 0.6], [0, 0.6]], 16, 'lamp', col(0x3e8f6a).multiplyScalar(0.6), { y: 49.4 });
};
// Three steel hangars: barrel roofs, ribbed walls, tall sliding doors on the apron side (local +z).
BUILDERS['hangars'] = (k) => {
  for (const x of [-70, 0, 70]) {
    k.box(x, 0, 0, 62, 9, 50, 'metal', 0xc9d0d4, { uv: [3, 3] });
    k.at(x, 0, 0, Math.PI / 2); k.barrel(0, 9, 0, 50, 62, 11, 'metal', 0xb9c2c7, { segs: 16, su: 3, ends: false }); k.pop();
    for (const sz of [-1, 1]) { const P = []; for (let j = 0; j <= 16; j++) { const a = Math.PI * j / 16; P.push([x + Math.cos(a) * 31 * sz, 9 + Math.sin(a) * 11, sz * 25.02]); } k.face(sz > 0 ? P : P.slice().reverse(), 'metal', 0xc9d0d4, 3, 3); }
    // the doors: panels in a lighter grey with dark gaps, a lit strip
    for (let i = 0; i < 6; i++) k.face([[x - 27 + i * 9 + 0.15, 0, 25.08], [x - 27 + (i + 1) * 9 - 0.15, 0, 25.08], [x - 27 + (i + 1) * 9 - 0.15, 8.4, 25.08], [x - 27 + i * 9 + 0.15, 8.4, 25.08]], 'metal', 0xe1e5e7, 2, 2, { min: 1 });
    k.box(x, 8.6, 25.4, 60, 0.6, 1.0, 'paint', 0x2f5f8f);
    k.letters('HANGAR ' + ['A', 'B', 'C'][(x + 70) / 70], x, 15.2, 25.1, 2.4, 0, col(0x2f5f8f));
    if (k.q > 0) for (let i = 0; i < 5; i++) k.box(x - 24 + i * 12, 7.6, 25.6, 1.4, 0.3, 0.4, 'lamp', col(0xfff2d8));
  }
};

// ================================================================================================ UNION STATION
// A Mission-revival depot: a tall waiting hall under a tiled hip roof with arched windows, twin square towers with domed
// belfries, arcaded wings, and long steel platform canopies along the tracks behind (local -z).
BUILDERS['union-station'] = (k) => {
  k.flood(0.9, 14, 0);
  forecourt(k, 0, 29, 60, 30, { fountain: 3.5, palms: true, pitch: 10 });
  const wall = 0xf0dcc0, trim = 0xf7efe2;
  k.box(0, 0, 0, 96, 0.8, 26, 'concrete', 0xcabfae);
  k.box(0, 0.8, 0, 40, 14, 22, 'stucco', wall);
  k.windows([-20, 11.05], [1, 0], [0, 1], 5, 8, 4, 3.0, 4.2, 9.0, { arch: true, lit: 0.75, frame: trim });
  k.windows([20, -11.05], [-1, 0], [0, -1], 5, 8, 4, 3.0, 4.2, 9.0, { arch: true, lit: 0.75, frame: trim });
  k.hipRoof(0, 14.8, 0, 40, 22, 6, 'tile', C.tile, { over: 1.2 });
  // the curved Mission parapet over the entrance
  const s = new THREE.Shape(); s.moveTo(-12, 0); s.lineTo(12, 0); s.lineTo(12, 3); s.quadraticCurveTo(9, 3.4, 7, 5.6); s.quadraticCurveTo(0, 9.6, -7, 5.6); s.quadraticCurveTo(-9, 3.4, -12, 3); s.closePath();
  k.extrude(s, 0.8, 'stucco', wall, new THREE.Matrix4().makeTranslation(0, 14.8, 11.2), { bevel: 0.06, curve: 12 });
  k.letters('UNION STATION', 0, 16.6, 12.1, 1.4, 0, col(0x7a4a2a));
  for (const sx of [-1, 1]) {
    const tx = sx * 23;
    k.box(tx, 0.8, 0, 8, 22, 8, 'stucco', wall);
    k.windows([tx - 4, 4.05], [1, 0], [0, 1], 1, 1, 4, 10, 1.4, 3.4, { arch: true, lit: 0.6, frame: trim });
    cornice(k, tx, 22.4, 0, 8, 8, trim, { p: 0.4 });
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; arcade(k, tx + Math.sin(a) * 3.75, 23.2, Math.cos(a) * 3.75, 8, 4.4, 0.5, 2, 2.4, 3.8, 'stucco', wall, a); }
    k.box(tx, 27.6, 0, 8.6, 0.5, 8.6, 'trim', trim);
    dome(k, tx, 28.1, 0, 3.6, 3.6, 'tile', C.tile, { segs: 24 });
    k.lathe([[0.1, 0], [0.1, 1.6], [0, 1.6]], 4, 'paint', 0x3a3a3a, { x: tx, y: 31.6, min: 1 });
    // wings with an arcade along the front
    const wx = sx * 37;
    k.box(wx, 0.8, -2, 20, 7.5, 18, 'stucco', wall);
    k.hipRoof(wx, 8.3, -2, 20, 18, 3.4, 'tile', C.tile, { over: 0.8 });
    loggia(k, wx, 0.8, 9.5, 20, 4, 5.6, 4, 3.4, 4.6, 'stucco', trim, 0, { back: 0x8a6a52 });
    k.windows([wx + sx * 10.05, sx * 7], [0, -sx], [sx, 0], 3, 5, 3.5, 2.2, 1.4, 3.2, { arch: true, lit: 0.5, frame: trim });
  }
  clock(k, 0, 11.0, 11.25, 1.5);
  // the platform canopies behind, over the tracks
  for (const z of [-21, -31]) {
    k.box(0, 0, z, 120, 1.0, 6, 'concrete', 0xbab3a6);
    if (k.q > 0) for (let x = -56; x <= 56; x += 8) k.cyl(x, 1.0, z, 0.18, 4.4, 6, 'paint', 0x4b5a52);
    k.at(0, 0, z, 0); k.gableRoof(0, 5.4, 0, 120, 7.2, 0.9, 'metal', 0x6f8278, { over: 0.2, gableMat: 'paint', gableColor: 0x4b5a52 }); k.pop();
    if (k.q > 0) for (let x = -54; x <= 54; x += 12) k.box(x, 5.0, z, 1.2, 0.15, 0.3, 'lamp', col(0xfff0c8));
  }
};

// ================================================================================================ THE FAIRGROUNDS AND THE BALLPARK
// Tamarind Ballpark: a spring-training park. A horseshoe of stands round the infield under a deep roof on slim columns, a
// stuccoed outer wall with arched gates, a tiled entry tower behind home plate, six light banks and the outfield wall.
// Home plate at local (0, 0)... the field opens toward local -z (centre field); the entry tower at +z.
BUILDERS['ballpark'] = (k) => {
  const wall = 0xf1dcc0, R0 = 58, R1 = 86, a0 = -2.25, a1 = 2.25;      // the stands' arc round home plate (angle 0 = behind home, +z)
  const seg = k.seg(36, 8);
  // the field: grass, the dirt infield, the warning track (flat)
  k.flood(1.7, 3, 0);
  k.cyl(0, 0, -4, 100, 0.06, k.seg(64, 16), 'trim', 0x5e8f48, { min: 0 });
  k.at(0, 0.07, -0, Math.PI / 4); k.box(-14, 0, -14, 29, 0.03, 29, 'trim', 0xb98a5a, { min: 1 }); k.box(-14, 0.031, -14, 23, 0.02, 23, 'trim', 0x5e8f48, { min: 1 }); k.pop();
  k.flood(0.5, 12, 0);
  // the stands: a raked bowl (seat rows as steps), its back wall, the roof
  for (let j = 0; j < seg; j++) {
    const A = a0 + (a1 - a0) * j / seg, B = a0 + (a1 - a0) * (j + 1) / seg;
    const P = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r - 6];
    const rows = k.q === 2 ? 8 : k.q === 1 ? 4 : 1;
    for (let i = 0; i < rows; i++) {
      const r0 = R0 + (R1 - R0 - 4) * i / rows, r1 = R0 + (R1 - R0 - 4) * (i + 1) / rows, y0 = 1.5 + 11 * i / rows, y1 = 1.5 + 11 * (i + 1) / rows;
      k.face([P(B, r0, y0), P(A, r0, y0), P(A, r0, y1), P(B, r0, y1)], 'concrete', 0xc9c4bb, 2, 2);
      k.face([P(B, r0, y1), P(A, r0, y1), P(A, r1, y1), P(B, r1, y1)], 'paint', i % 2 ? 0x2a5f8a : 0x2f6c9c, 2, 2);
    }
    k.face([P(A, R1 - 4, 12.5), P(B, R1 - 4, 12.5), P(B, R1, 12.5), P(A, R1, 12.5)], 'concrete', 0xc9c4bb);
    // the outer wall (stucco with arched gates every few bays)
    k.face([P(A, R1, 0), P(B, R1, 0), P(B, R1, 14), P(A, R1, 14)], 'stucco', wall, 3, 3);
    k.face([P(A, R0 - 0.01, 0), P(B, R0 - 0.01, 0), P(B, R0 - 0.01, 1.5), P(A, R0 - 0.01, 1.5)].reverse(), 'trim', 0x2b4f3a);
    if (k.q > 0 && j % 2 === 0) { const M = (A + B) / 2; k.at(Math.sin(M) * (R1 + 0.05), 0, Math.cos(M) * (R1 + 0.05) - 6, M); k.face([[-1.8, 0, 0], [1.8, 0, 0], [1.8, 3.6, 0], [0, 4.6, 0], [-1.8, 3.6, 0]], 'pane', col(0xffd9a0).multiplyScalar(0.5)); k.pop(); }
    // the roof: a cantilevered shed on columns
    k.face([P(A, R1 + 1, 19), P(B, R1 + 1, 19), P(B, R0 + 14, 21.5), P(A, R0 + 14, 21.5)], 'metal', 0xe8ecee, 3, 3);
    k.face([P(A, R1 + 1, 18.6), P(B, R1 + 1, 18.6), P(B, R0 + 14, 21.1), P(A, R0 + 14, 21.1)].reverse(), 'paint', 0xd2d6d8, 3, 3, { min: 1 });
    if (k.q > 0 && j % 2 === 0) k.cyl(...P(A, R1 - 2, 0).map((v, i) => i === 1 ? 12.5 : v), 0.35, 6.5, 6, 'paint', 0x2b4f3a);
  }
  // the outfield wall with a scoreboard
  for (let j = 0; j < seg; j++) { const A = -0.8 + 1.6 * j / seg, B = -0.8 + 1.6 * (j + 1) / seg;
    const Q = (a, y) => [Math.sin(a) * 104, y, Math.cos(a) * -104 + 2]; k.face([Q(B, 0), Q(A, 0), Q(A, 3.4), Q(B, 3.4)], 'trim', 0x2b4f3a); k.face([Q(A, 0), Q(B, 0), Q(B, 3.4), Q(A, 3.4)], 'trim', 0x2b4f3a); }
  k.box(30, 0, -96, 22, 13, 1.2, 'paint', 0x24324a); k.box(30, 13, -96, 22.6, 0.6, 1.6, 'trim', 0xf1dcc0);
  k.face([[20, 4, -95.38], [40, 4, -95.38], [40, 12, -95.38], [20, 12, -95.38]], 'lamp', col(0x223355));
  // the entry tower behind home plate: stucco, arched opening, tile roof, the name
  k.box(0, 0, 88, 16, 20, 10, 'stucco', wall);
  arcade(k, 0, 0, 93.2, 16, 10, 0.6, 1, 7, 9, 'stucco', 0xf7efe2);
  k.face([[-3.5, 0, 92.85], [3.5, 0, 92.85], [3.5, 5.6, 92.85], [-3.5, 5.6, 92.85]], 'pane', col(0xffd9a0).multiplyScalar(0.7));
  cornice(k, 0, 20, 88, 16, 10, 0xf7efe2);
  k.hipRoof(0, 20.8, 88, 17, 11, 5, 'tile', C.tile, { over: 0.4, fascia: false });
  k.letters('TAMARIND BALLPARK', 0, 13.5, 93.1, 1.3, 0, col(0x2b4f3a));
  // light banks: six steel masts with lamp heads
  for (const a of [-2.1, -1.3, -0.5, 0.5, 1.3, 2.1]) {
    const x = Math.sin(a) * (R1 + 6), z = Math.cos(a) * (R1 + 6) - 6;
    k.lathe([[0.9, 0], [0.5, 34], [0, 34]], k.seg(8, 4), 'paint', 0xb5bcc0, { x, z });
    k.at(x, 33, z, a + Math.PI); k.box(0, 0, 0, 8, 4, 0.6, 'paint', 0x8a9096); k.face([[-3.8, 0.2, 0.31], [3.8, 0.2, 0.31], [3.8, 3.8, 0.31], [-3.8, 3.8, 0.31]], 'lamp', col(0xf6f2e2)); k.face([[3.8, 0.2, -0.31], [-3.8, 0.2, -0.31], [-3.8, 3.8, -0.31], [3.8, 3.8, -0.31]], 'lamp', col(0xf6f2e2)); k.pop();
    if (k.q > 0) k.strut([x * 0.97, 35, z * 0.97 - 0.2], [x * 0.25, 1, (z + 6) * 0.25 - 10], 1.2, 'beam', col(0xfff6e0).multiplyScalar(0.06), { r1: 16, open: true, sides: 12 });
  }
};
// The fairgrounds' grandstand: a timber stand under a red steel roof on white posts, a glazed press box on the roof, stairs
// at the ends, a back wall of lettered arches, concession stands, flags with pennants on the roof, its bulb-lit fascia.
BUILDERS['fair-grandstand'] = (k) => {
  k.flood(0.5, 12, 0);
  const rows = k.q === 2 ? 12 : k.q === 1 ? 6 : 1;
  for (let i = 0; i < rows; i++) {
    const z0 = 12 - 22 * i / rows, z1 = 12 - 22 * (i + 1) / rows, y0 = 1 + 9 * i / rows, y1 = 1 + 9 * (i + 1) / rows;
    k.face([[-54, y0, z0], [54, y0, z0], [54, y1, z0], [-54, y1, z0]], 'trim', 0xb9a888);
    k.face([[-54, y1, z0], [54, y1, z0], [54, y1, z1], [-54, y1, z1]], 'trim', i % 2 ? 0x8d6a48 : 0x9a7553);
  }
  if (k.q === 2) for (let i = 0; i < 12; i++) { const z = 12 - 22 * (i + 0.5) / 12, y = 1 + 9 * (i + 1) / 12; for (let x = -52; x < 53; x += 0.8) if ((x * 7 + i * 3) % 5 < 1.2) k.box(x, y, z, 0.5, 0.45, 0.5, 'paint', [0xc9473a, 0x2f6c9c, 0xe3b04a, 0xf2efe6][(i + Math.round(x)) & 3]); }
  k.box(0, 0, -12, 110, 12, 8, 'stucco', 0xf0e6d2);
  arcade(k, 0, 0, -16.2, 110, 10, 0.6, 11, 6, 8, 'stucco', 0xf0e6d2, 0, { min: 1 });
  k.box(-55, 0, -1, 1.0, 12, 26, 'trim', 0x7d5a3a); k.box(55, 0, -1, 1.0, 12, 26, 'trim', 0x7d5a3a);
  if (k.q > 0) for (let x = -50; x <= 50; x += 10) { k.cyl(x, 0, -15.5, 0.25, 20, 6, 'paint', 0xe6e6e2); k.strut([x, 10, -15.5], [x, 19.5, 12], 0.15, 'paint', 0xe6e6e2); }
  k.face([[-56, 18.5, 15], [56, 18.5, 15], [56, 20.5, -16], [-56, 20.5, -16]], 'metal', 0xc9473a, 3, 3);
  k.face([[-56, 18.3, 15], [56, 18.3, 15], [56, 20.3, -16], [-56, 20.3, -16]].reverse(), 'trim', 0xe2e2de, 3, 3, { min: 1 });
  k.box(0, 17.4, 14.6, 112, 1.8, 0.5, 'trim', 0xf2efe6);
  k.letters('COUNTY FAIR GRANDSTAND', 0, 18.3, 14.9, 1.3, 0, col(0xb8352a));
  if (k.q > 0) for (let x = -52; x <= 52; x += 2) k.lathe([[0, 0], [0.22, 0], [0, 0.3]], 6, 'lamp', col([0xffe0a0, 0xff6a5a, 0x7ab8ff, 0xffd23a][(x / 2 + 26) & 3]), { x, y: 17.1, z: 14.9 });
  // the press box on the roof
  k.box(0, 19.6, -4, 22, 4, 7, 'trim', 0xf2efe6); k.face([[-10, 20.2, -0.45], [10, 20.2, -0.45], [10, 23, -0.45], [-10, 23, -0.45]], 'pane', col(0xfff0d8).multiplyScalar(0.7)); k.box(0, 23.6, -4, 23, 0.4, 8, 'paint', 0xc9473a);
  // flags and pennants
  if (k.q > 0) for (const x of [-50, -25, 25, 50]) { k.cyl(x, 20.4, -15, 0.08, 6, 6, 'paint', 0xe6e6e2); k.face([[x, 26.2, -15], [x + 2.6, 25.6, -15], [x, 25.0, -15]], 'trim', 0xc9473a); k.face([[x, 25.0, -15], [x + 2.6, 25.6, -15], [x, 26.2, -15]], 'trim', 0xc9473a); }
  if (k.q > 0) { const P = []; for (let x = -56; x <= 56; x += 4) P.push([x, 18.0 - 0.6 * Math.abs(Math.sin(x / 4 * Math.PI / 2)), 15.3]); for (let i = 0; i < P.length - 1; i++) k.face([P[i], [P[i][0] + 2, P[i][1] - 1.2, 15.3], P[i + 1]].reverse(), 'trim', [0xc9473a, 0xe3b04a, 0x2f6c9c][i % 3]); }
  // stairs at the ends, concessions, the ticket kiosk
  for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) k.box(sx * 57.5, 0, 10 - i * 3.4, 3, 1 + i * 1.6, 3.4, 'trim', 0x8d6a48, { min: 1 });
  for (const x of [-30, 0, 30]) { k.box(x, 0, -19.5, 8, 3.4, 4, 'stucco', 0xf2d9b0, { min: 1 }); k.box(x, 2.6, -21.8, 8.6, 0.25, 1.6, 'trim', [0xc9473a, 0x2f6c9c, 0xe3b04a][(x / 30 + 1)], { min: 1 }); }
  k.box(-62, 0, 10, 5, 3.4, 4, 'stucco', 0xf2d9b0, { min: 1 });
  k.hipRoof(-62, 3.4, 10, 5, 4, 1.4, 'metal', 0xc9473a, { over: 0.4, fascia: false, min: 1 });
};
// The Ferris wheel: a 42 m wheel of white steel on A-frame legs, 24 gondolas, its rim and spokes lit at night.
BUILDERS['ferris-wheel'] = (k) => {
  const R = 21, cy = 25, n = k.q === 2 ? 24 : k.q === 1 ? 16 : 8;
  k.box(0, 0, 0, 30, 0.6, 14, 'concrete', 0xcfcac0);
  for (const sz of [-1, 1]) {
    k.strut([-9, 0.6, sz * 5], [0, cy, sz * 1.6], 0.5, 'paint', 0xf2f2ee); k.strut([9, 0.6, sz * 5], [0, cy, sz * 1.6], 0.5, 'paint', 0xf2f2ee);
    if (k.q > 0) k.strut([-5, 12, sz * 3.6], [5, 12, sz * 3.6], 0.25, 'paint', 0xf2f2ee);
  }
  k.at(0, cy, 0, 0);
  k.geom(new THREE.CylinderGeometry(1.4, 1.4, 3.6, 12).rotateX(Math.PI / 2), 'paint', 0xc9473a, null, 1);
  for (const sz of [-1.3, 1.3]) {
    const ring = [], ring2 = []; const m = k.seg(48, 12);
    for (let i = 0; i <= m; i++) { const a = i / m * Math.PI * 2; ring.push([Math.cos(a) * R, Math.sin(a) * R, sz]); ring2.push([Math.cos(a) * (R - 1.4), Math.sin(a) * (R - 1.4), sz]); }
    k.tube(ring, 0.32, 'lamp', col(0xf6f1e8).multiplyScalar(0.85), { closed: true, segs: m * 2, radial: 6 });
    if (k.q > 0) k.tube(ring2, 0.2, 'paint', 0xf2f2ee, { closed: true, segs: m, radial: 5 });
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; k.strut([0, 0, sz * 0.7], [Math.cos(a) * R, Math.sin(a) * R, sz], 0.1, 'lamp', col([0xff5a4a, 0xffb03a, 0xfff06a, 0x5adf7a, 0x4ab0ff, 0xc070ff][i % 6]).multiplyScalar(0.8), { sides: 4 }); }
  }
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, x = Math.cos(a) * R, y = Math.sin(a) * R;
    k.strut([x, y, -1.3], [x, y, 1.3], 0.1, 'paint', 0xf2f2ee, { sides: 4 });
    const c = [0xc9473a, 0x2f6c9c, 0xe3b04a, 0x3f8a5a][i % 4];
    k.at(x, y - 2.2, 0, 0); k.box(0, 0, 0, 1.8, 1.8, 1.8, 'paint', c, { r: k.q === 2 ? 0.35 : 0, rn: 2 }); k.box(0, 1.8, 0, 2.0, 0.25, 2.0, 'paint', 0xf2f2ee, { min: 1 }); k.pop();
  }
  k.pop();
};

// ================================================================================================ BAY GENERAL AND THE COLLEGE
// Bay General Hospital: a white ward slab on a three-storey podium, with two lower wings behind round a garden court. The
// slab's windows sit between white fins under deep sun shades; a curved drop-off canopy at the entrance pavilion, an
// ambulance bay with EMERGENCY, roof plant with cooling towers, a helipad with its lit ring. Night: a low wash, lit wards.
BUILDERS['hospital'] = (k) => {
  const wh = 0xf2f1ec, glassT = 0xcfe3ee;
  k.flood(0.25, 8, 0);
  // the podium
  k.box(0, 0, 0, 120, 13, 44, 'concrete', wh);
  for (let f = 0; f < 3; f++) { ribbon(k, 0, 0, 120, 44, 1.6 + f * 4.2, 2.5, null, { seg: 3 }); k.box(0, 4.3 + f * 4.2, 0, 121.6, 0.25, 45.6, 'trim', 0xe2e1dc, { min: 1 }); }
  k.box(0, 13, 0, 121, 0.7, 45, 'trim', 0xd9d8d2);
  // the slab: lit ward windows behind white fins and sun shades
  pierGrid(k, rectPoly(0, -2, 96, 22), 13.7, 51, { mat: 'win', color: 0xe8edf0, bay: 3.6, fh: 4.15, pd: 0.9, pw: 0.35, pierColor: 0xf6f6f3, spandMat: 'trim', spandColor: 0xf6f6f3, sh: 0.4 });
  k.box(0, 51, -2, 97, 0.8, 23, 'trim', 0xe0dfda);
  roofPlant(k, -24, 51.8, -2, 30, 14, { towers: 3, mast: 9 });
  // the helipad over the east end of the slab
  k.box(30, 51.8, -2, 20, 1.4, 20, 'concrete', 0x8e9196);
  if (k.q > 0) { k.lathe([[7.5, 0], [8, 0], [8, 0.05], [7.5, 0.05]], 24, 'lamp', col(0xf1f1f1), { x: 30, y: 53.22, z: -2 }); k.box(28.2, 53.22, -2, 0.9, 0.04, 6, 'lamp', col(0xffffff)); k.box(31.8, 53.22, -2, 0.9, 0.04, 6, 'lamp', col(0xffffff)); k.box(30, 53.22, -2, 4.5, 0.04, 0.9, 'lamp', col(0xffffff)); }
  if (k.q > 0) for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; k.lathe([[0, 0], [0.18, 0], [0, 0.25]], 6, 'lamp', col(0x30ff60), { x: 30 + Math.sin(a) * 9.4, y: 53.2, z: -2 + Math.cos(a) * 9.4 }); }
  // the wings behind and the garden court
  for (const sx of [-1, 1]) {
    k.box(sx * 48, 0, -42, 24, 17, 40, 'concrete', 0xeeede8);
    for (let f = 0; f < 4; f++) ribbon(k, sx * 48, -42, 24, 40, 1.6 + f * 4.2, 2.4, null, { seg: 3 });
    k.box(sx * 48, 17, -42, 24.6, 0.6, 40.6, 'trim', 0xd9d8d2);
    roofPlant(k, sx * 48, 17.6, -46, 12, 10, { towers: 1 });
  }
  k.box(0, 0, -21, 70, 0.35, 0.01, 'trim', wh, { min: 3 });
  if (k.q > 0) { k.box(0, 0, -42, 70, 0.25, 40, 'trim', 0x6f9a58); for (const [x, z] of [[-20, -34], [0, -46], [20, -34], [-12, -54], [12, -54]]) { k.cyl(x, 0, z, 0.2, 2.4, 6, 'trim', 0x6b5a46); k.lathe([[0, 0], [2.2, 0.6], [2.0, 2.6], [0, 3.4]], 8, 'trim', 0x4f7f3e, { x, y: 2.2, z, smooth: true }); } k.box(0, 0.25, -42, 3, 0.05, 38, 'concrete', 0xd8d2c4); k.box(0, 0.25, -42, 66, 0.05, 3, 'concrete', 0xd8d2c4); }
  // the entrance pavilion, the canopy, the name
  k.box(0, 0, 35, 50, 9, 26, 'glass', glassT, { uv: [12, 20] });
  if (k.q > 0) for (let x = -24; x <= 24; x += 3) k.box(x, 0, 48.1, 0.2, 9, 0.2, 'paint', 0xe8eaec);
  k.box(0, 9, 35, 51, 0.8, 27, 'trim', 0xe9e8e2);
  canopy(k, 0, 5.2, 48.2, 13, 0xf2f2ee);
  k.letters('BAY GENERAL HOSPITAL', 0, 11.4, 22.06, 1.6, 0, col(0x1f4f8a));
  // the ambulance bay on the west side
  k.box(-66, 0, 10, 12, 5.4, 20, 'concrete', 0xe9e8e2, { min: 3 });
  k.box(-67, 5.0, 10, 14, 0.6, 22, 'trim', 0xe9e8e2);
  if (k.q > 0) for (const z of [0, 20]) k.cyl(-73, 0, z, 0.2, 5.0, 8, 'paint', 0xd8dcde);
  k.at(-74.1, 0, 10, -Math.PI / 2); k.letters('EMERGENCY', 0, 5.3, 0, 1.0, 0, col(0xd0281e)); k.pop();
  k.box(-74.05, 5.65, 10, 0.12, 0.2, 9, 'lamp', col(0xff2a1a), { min: 1 });
};
// Tamarind College: collegiate Gothic in brick and stone. A long hall with a gate tower and clocks, two wings forward round a
// quad, and the library closing the quad's far side under a lantern; a cloister along the hall's court side; dormers and
// chimneys on the slate roofs; the quad's lawn with crossing paths and trees. Night: floodlit stone tower, lit windows.
BUILDERS['college'] = (k) => {
  const br = 0xb4644a, st = 0xded3bd, slate = 0x59606a;
  k.flood(0.45, 10, 0);
  k.box(0, 0, 0, 100, 13, 18, 'brick', br, { uv: [3, 3] });
  k.gableRoof(0, 13, 0, 100, 18, 6.5, 'paint', slate, { over: 0.5, gableMat: 'brick', gableColor: br });
  k.windowsBox(0, 0, 100, 18, 0, 3, 4.2, 4.0, 1.6, 2.8, { lit: 0.45, frame: st });
  if (k.q > 0) for (const sz of [-1, 1]) for (let x = -44; x <= 44; x += 11) { if (Math.abs(x) < 9) continue; k.at(x, 0, sz * 6.2, sz > 0 ? 0 : Math.PI); k.box(0, 13.6, 0, 2.6, 2.6, 2.4, 'brick', br); k.gableRoof(0, 16.2, 0, 2.6, 2.4, 1.4, 'paint', slate, { over: 0.15, gableMat: 'brick', gableColor: br }); k.face([[-0.8, 14.0, 1.25], [0.8, 14.0, 1.25], [0.8, 15.9, 1.25], [-0.8, 15.9, 1.25]], 'pane', k.R() < 0.5 ? col(0xffd9a0).multiplyScalar(0.6) : col(0)); k.pop(); }
  for (const x of [-46, -24, 24, 46]) k.box(x, 16, 0, 1.6, 5.6, 1.2, 'brick', 0x9a5440, { min: 1 });
  for (const sx of [-1, 1]) {
    k.box(sx * 38, 0, -26, 18, 11, 34, 'brick', br, { uv: [3, 3] });
    k.at(sx * 38, 0, -26, Math.PI / 2); k.gableRoof(0, 11, 0, 34, 18, 6, 'paint', slate, { over: 0.5, gableMat: 'brick', gableColor: br }); k.pop();
    k.windowsBox(sx * 38, -26, 18, 34, 0, 2, 4.6, 4.0, 1.6, 3.0, { lit: 0.45, frame: st, skip: [0] });
  }
  // the library closing the quad: tall windows, a lantern
  k.box(0, 0, -58, 58, 14, 16, 'brick', br, { uv: [3, 3] });
  k.gableRoof(0, 14, -58, 58, 16, 6, 'paint', slate, { over: 0.5, gableMat: 'brick', gableColor: br });
  k.windows([-29, -49.95], [1, 0], [0, 1], 7, 8, 5, 2.4, 2.6, 8.6, { arch: true, lit: 0.7, frame: st });
  k.windows([29, -66.05], [-1, 0], [0, -1], 7, 8, 5, 2.4, 2.6, 8.6, { arch: true, lit: 0.6, frame: st });
  k.lathe([[2.4, 0], [2.4, 3.4], [0, 3.4]], 8, 'stucco', st, { y: 19.6, z: -58, flat: true });
  k.lathe([[2.7, 0], [0.2, 4.4], [0, 4.6]], 8, 'paint', 0x6e8f86, { y: 23, z: -58, flat: true });
  // the cloister along the hall's court side
  k.at(0, 0, -11.5, 0); k.box(0, 4.6, 0, 76, 0.5, 5, 'stucco', st); k.pop();
  arcade(k, -24, 0, -13.8, 30, 4.6, 0.6, 7, 2.6, 3.8, 'stucco', st, 0, { min: 1 }); arcade(k, 24, 0, -13.8, 30, 4.6, 0.6, 7, 2.6, 3.8, 'stucco', st, 0, { min: 1 });
  // the quad
  if (k.q > 0) { k.box(0, 0, -32, 56, 0.2, 30, 'trim', 0x6f9a58); k.box(0, 0.2, -32, 2.6, 0.05, 30, 'concrete', 0xd8cdb8); k.box(0, 0.2, -32, 56, 0.05, 2.6, 'concrete', 0xd8cdb8);
    for (const [x, z] of [[-18, -24], [18, -24], [-18, -40], [18, -40]]) { k.cyl(x, 0, z, 0.3, 3, 6, 'trim', 0x5f4b3a); k.lathe([[0, 0], [3.2, 1], [3.0, 4], [0, 5.2]], 9, 'trim', 0x48703a, { x, y: 2.6, z, smooth: true }); } }
  // the gate tower
  k.flood(1.1, 24, 0);
  k.box(0, 0, 2, 14, 32, 14, 'brick', br, { uv: [3, 3] });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box(sx * 7, 0, 2 + sz * 7, 1.8, 35, 1.8, 'stucco', st);
  arcade(k, 0, 0, 9.2, 14, 9, 0.6, 1, 5, 8, 'stucco', st, 0, { bevel: 0.06 });
  k.face([[-2.5, 0, 8.85], [2.5, 0, 8.85], [2.5, 5.4, 8.85], [-2.5, 5.4, 8.85]], 'pane', col(0xffd9a0).multiplyScalar(0.5));
  k.windows([-7, 9.05], [1, 0], [0, 1], 1, 1, 7, 12, 3.2, 8, { arch: true, lit: 0.6, frame: st });
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; clock(k, Math.sin(a) * 7.08, 26, 2 + Math.cos(a) * 7.08, 2.2, a); }
  k.box(0, 32, 2, 15, 1, 15, 'stucco', st);
  if (k.q > 0) for (let x = -6.5; x <= 6.5; x += 1.3) for (const sz of [-1, 1]) k.box(x, 33, 2 + sz * 7.2, 0.7, 1.2 * ((Math.round(x / 1.3) % 2) ? 1 : 0.5), 0.6, 'stucco', st);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.lathe([[1.1, 0], [0.9, 3], [0, 5.4]], 8, 'stucco', st, { x: sx * 7, y: 35, z: 2 + sz * 7, flat: true });
  k.letters('TAMARIND COLLEGE', 0, 10.6, 9.25, 1.2, 0, col(0x4a3a24));
};

// ================================================================================================ THE WORKING WATERFRONT
// Snapper Village fish docks: a tin-roofed fish house and an ice house on pilings, a dock reaching back to the shore,
// weathered boards, a lettered gable.
BUILDERS['fish-house'] = (k) => {
  const boards = 0x9aa7a4, tin = 0xa9b3b6;
  if (k.q > 0) for (let x = -19; x <= 19; x += 3.8) for (let z = -10; z <= 10; z += 4) k.cyl(x, -2.5, z, 0.22, 4.0, 6, 'trim', 0x5f5040);
  k.box(0, 1.2, 0, 40, 0.35, 22, 'trim', C.deck);
  k.box(-6, 1.55, -1, 22, 5.2, 14, 'trim', boards);
  k.at(-6, 0, -1, 0); k.gableRoof(0, 6.75, 0, 22, 14, 3.4, 'metal', tin, { over: 0.7, gableMat: 'trim', gableColor: boards }); k.pop();
  k.box(12, 1.55, -3, 10, 7, 10, 'trim', 0xe7e2d6);                                     // the ice house
  k.hipRoof(12, 8.55, -3, 10, 10, 2.4, 'metal', tin, { over: 0.4, fascia: false });
  k.windows([-17, 6.05], [1, 0], [0, 1], 3, 7, 3, 2.6, 1.4, 1.6, { lit: 0.6, frame: 0xf2efe6 });
  k.face([[-3, 1.55, 6.06], [3, 1.55, 6.06], [3, 5.2, 6.06], [-3, 5.2, 6.06]], 'pane', col(0xffd9a0).multiplyScalar(0.6));
  k.letters('SNAPPER VILLAGE FISH CO.', -6, 7.9, 6.65, 0.75, 0, col(0x9a2a1e));
  if (k.q > 0) { k.box(0, 1.55, 10.4, 40, 1.0, 0.15, 'trim', 0xdad4c6, { min: 2 }); for (let x = -18; x <= 18; x += 6) k.cyl(x, 1.55, 10.6, 0.12, 4.2, 6, 'trim', 0x6b5a46); k.box(0, 5.6, 10.6, 37, 0.1, 0.1, 'lamp', col(0xffd9a0)); }
  // the dock back to the shore (local -z)
  k.box(0, 0.95, -40, 8, 0.3, 50, 'trim', C.deck);
  if (k.q > 0) for (let z = -64; z <= -14; z += 4) for (const x of [-3.6, 3.6]) k.cyl(x, -2.5, z, 0.2, 3.6, 6, 'trim', 0x5f5040);
};
// Port Tamarind's container cranes: three ship-to-shore gantries on rails along the quay, red-and-white, booms raised or out
// over the water (local +z), machinery houses, a lit cab.
BUILDERS['port-cranes'] = (k) => {
  k.box(0, 0, 0, 200, 0.5, 34, 'concrete', 0xb9b5ad);
  for (const z of [-14, 14]) k.box(0, 0.5, z, 200, 0.2, 0.8, 'paint', 0x5a5f63);
  [[-60, 0], [0, 1], [60, 0]].forEach(([x, up]) => {
    const red = 0xc5372c, wh = 0xf0efea;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box(x + sx * 9, 0.7, sz * 14, 1.6, 44, 1.6, 'paint', (sx + sz) % 4 === 0 ? red : wh);
    for (const sz of [-1, 1]) { k.box(x, 44.7, sz * 14, 20, 2.4, 1.8, 'paint', red); k.box(x, 12, sz * 14, 19, 1.4, 1.4, 'paint', wh); }
    for (const sx of [-1, 1]) { k.box(x + sx * 9, 44.7, 0, 1.8, 2.4, 29.6, 'paint', red); k.strut([x + sx * 9, 13, -14], [x + sx * 9, 44, 14], 0.4, 'paint', wh, { min: 1 }); }
    k.box(x, 47.1, -4, 14, 6, 12, 'paint', wh);                                         // machinery house
    // the boom: out over the water (+z), or raised
    const L = 62, a = up ? 1.15 : 0.02, y0 = 46, z0 = 8;
    const tip = [0, y0 + Math.sin(a) * L, z0 + Math.cos(a) * L];
    for (const sx of [-1.4, 1.4]) { k.strut([x + sx, y0, z0], [x + sx, tip[1], tip[2]], 0.7, 'paint', red); k.strut([x + sx, y0 - 2.4, -30], [x + sx, y0, z0], 0.7, 'paint', red); }
    if (k.q > 0) { for (let t = 0.1; t < 1; t += 0.12) { const p = [y0 + Math.sin(a) * L * t, z0 + Math.cos(a) * L * t]; k.strut([x - 1.4, p[0], p[1]], [x + 1.4, p[0], p[1]], 0.18, 'paint', wh); } }
    k.lathe([[1.4, 0], [0.4, 14], [0, 14]], 4, 'paint', wh, { x, y: 47.1 + 6, z: 2 });
    for (const sx of [-1.4, 1.4]) { k.strut([x + sx, 67, 2], [x + sx, tip[1], tip[2]], 0.12, 'paint', 0x3a3a3a, { sides: 3 }); }
    k.box(x, y0 - 4.8, up ? 14 : 26, 3, 2.6, 3, 'paint', wh, { min: 1 });               // the trolley cab
    if (k.q > 0) k.face([[x - 1.5, y0 - 4.2, (up ? 14 : 26) + 1.52], [x + 1.5, y0 - 4.2, (up ? 14 : 26) + 1.52], [x + 1.5, y0 - 2.6, (up ? 14 : 26) + 1.52], [x - 1.5, y0 - 2.6, (up ? 14 : 26) + 1.52]], 'pane', col(0xfff0d8));
    if (k.q > 0) k.lathe([[0, 0], [0.3, 0], [0.3, 0.3], [0, 0.3]], 6, 'lamp', col(0xff3020), { x, y: tip[1] + 0.8, z: tip[2] });
  });
  // a stack of containers on the quay
  if (k.q > 0) { const R = k.R; for (let i = 0; i < 14; i++) { const x = -90 + i * 13, h = 1 + Math.floor(R() * 3); for (let j = 0; j < h; j++) k.box(x, 0.7 + j * 2.6, -6 + (i % 2) * 2.5, 12.2, 2.55, 2.45, 'metal', [0xb33a2c, 0x2f5f8f, 0x3f7a4a, 0xd19a3a, 0x8a8f94][Math.floor(R() * 5)], { uv: [1, 1] }); } }
};
// Port Tamarind's power station: a brick turbine hall with tall arched windows, a boiler house, two banded concrete stacks.
BUILDERS['power-station'] = (k) => {
  const br = 0xa4553f;
  k.box(0, 0, 0, 90, 26, 34, 'brick', br, { uv: [3, 3] });
  k.windows([-45, 17.05], [1, 0], [0, 1], 9, 10, 5, 4, 3.6, 16, { arch: true, lit: 0.6, frame: 0xd8cfc0 });
  k.windows([45, -17.05], [-1, 0], [0, -1], 9, 10, 5, 4, 3.6, 16, { arch: true, lit: 0.5, frame: 0xd8cfc0 });
  k.gableRoof(0, 26, 0, 90, 34, 6, 'metal', 0x7f8b8f, { over: 0.6, gableMat: 'brick', gableColor: br });
  k.box(0, 0, -30, 70, 34, 26, 'brick', 0x8f4a37, { uv: [3, 3] });
  k.box(0, 34, -30, 70.5, 0.8, 26.5, 'trim', 0xcfc6b6);
  k.letters('PORT TAMARIND POWER', 0, 22.4, 17.1, 2.0, 0, col(0xf1e6cf));
  for (const x of [-30, 30]) {
    k.lathe([[7, 0], [6.4, 30], [4.6, 118], [4.8, 120]], k.seg(24, 8), 'concrete', 0xd6d2ca, { x, z: -45 });
    for (const y of [100, 108]) k.lathe([[5.1, 0], [5.1, 3.5], [0, 3.5]], k.seg(24, 8), 'paint', 0xc0392b, { x, z: -45, y });
    if (k.q > 0) for (const y of [90, 119]) k.lathe([[0, 0], [5.5, 0], [5.5, 0.4], [0, 0.4]], 16, 'lamp', col(0xff3020).multiplyScalar(0.4), { x, z: -45, y });
  }
};

// ================================================================================================ THE MALLS
// Riverton Outlets: an open-air outlet village: two rows of stucco shops with arcades facing a pedestrian lane, a tiled entry
// tower at each end, awnings, a fountain.
BUILDERS['outlets'] = (k) => {
  const cols = [0xf3e1c4, 0xeec3a7, 0xe8d8b8, 0xf1cfa0, 0xdfe0cf];
  for (const sz of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const x = -84 + i * 24, w = 23.4, c = cols[(i + (sz > 0 ? 2 : 0)) % 5], h = 8 + (i % 3) * 1.6;
      k.box(x, 0, sz * 33, w, h, 40, 'stucco', c, { capMat: 'concrete', capColor: 0xb3ab9e });
      if (i % 2) { k.box(x, h, sz * 33, w + 0.4, 0.5, 40.4, 'trim', 0xf7f1e6); k.hipRoof(x, h + 0.5, sz * 33, w + 0.4, 40.4, 3.2, 'tile', C.tile, { over: 0.6, fascia: false }); }
      else { cornice(k, x, h - 0.6, sz * 33, w, 40, 0xf7f1e6, { p: 0.3 }); parapet(k, x, h + 0.2, sz * 33, w, 40, 0.9, c, 'stucco'); }
      const zf = sz * 13;
      loggia(k, x, 0, sz * 13 - sz * 2.0 + sz * 0, w, 4, 4.6, 4, 4.0, 3.8, 'stucco', 0xf7f1e6, sz > 0 ? Math.PI : 0, { back: 0x7d6553 });
      k.letters(['ATLANTIC', 'PALM & CO', 'SEABREEZE', 'TIDES', 'MERIDIAN', 'COASTLINE', 'SANDBAR', 'HARBOR'][(i + (sz > 0 ? 4 : 0)) % 8], x, 6.2, zf + sz * -0.2 * 0 - sz * 0.1, 0.9, sz > 0 ? Math.PI : 0, col(0x3a3a3a), { min: 1 });
    }
  }
  for (const sx of [-1, 1]) {
    const x = sx * 92;
    k.box(x, 0, 0, 8, 18, 8, 'stucco', 0xf1cfa0);
    arcade(k, x + sx * 4.05, 0, 0, 8, 6, 0.6, 1, 4, 5.4, 'stucco', 0xf7f1e6, Math.PI / 2);
    cornice(k, x, 18, 0, 8, 8, 0xf7f1e6, { p: 0.4 });
    k.hipRoof(x, 18.8, 0, 8.8, 8.8, 3.6, 'tile', C.tile, { over: 0.3, fascia: false });
    k.at(x + sx * 4.1, 0, 0, sx * Math.PI / 2); k.letters('RIVERTON OUTLETS', 0, 12.5, 0, 0.75, 0, col(0x4a3a24)); k.pop();
  }
  k.cyl(0, 0, 0, 5, 0.8, k.seg(24, 8), 'stucco', 0xf7f1e6);
  k.cyl(0, 0.6, 0, 4.4, 0.25, k.seg(24, 8), 'paint', 0x3aa6c4, { min: 1 });
  k.lathe([[0.6, 0], [0.4, 2.4], [1.6, 2.8], [0.2, 3.2], [0, 3.6]], k.seg(12, 6), 'stucco', 0xf7f1e6, { min: 1 });
};
// Expressway Center: an enclosed regional mall: a two-storey galleria under a glass barrel vault with pyramid skylights at
// its crossings, three anchor stores with pilasters, cornices and canopies, arched glass entrance portals, rooftop units, the
// glass entry court, the car park with its light poles and cars.
BUILDERS['expressway-mall'] = (k) => {
  k.flood(0.35, 10, 0);
  k.box(0, 0, -60, 220, 13, 60, 'concrete', 0xe3ddd2);
  ribbon(k, 0, -60, 220, 60, 3.0, 3.2, null, { seg: 8 });
  k.box(0, 13, -60, 221, 1.0, 61, 'trim', 0xcac3b6);
  k.at(0, 0, -60, 0); k.barrel(0, 14, 0, 200, 16, 6, 'glass', 0xd6e6ee, { segs: 10, su: 8 }); k.pop();
  if (k.q > 0) for (let x = -90; x <= 90; x += 10) { const P = []; for (let j = 0; j <= 10; j++) { const a = Math.PI * j / 10; P.push([x, 14 + Math.sin(a) * 6.05, -60 - Math.cos(a) * 8.05]); } k.tube(P, 0.15, 'paint', 0xeeeeea, { segs: 10, radial: 4 }); }
  for (const x of [-60, 60]) k.lathe([[7, 0], [0.4, 6], [0, 6]], 4, 'glass', 0xd6e6ee, { x, y: 14, z: -60, flat: true, phi0: Math.PI / 4, su: 6, sv: 6 });
  if (k.q > 0) for (let i = 0; i < 10; i++) k.box(-100 + i * 22, 14, -82 + (i % 2) * 42, 5, 2, 3.4, 'metal', 0xb6bcc0, { uv: [2, 2] });
  const anchors = [[-128, 0xd8cdb6, 'HALLORAN\u2019S', 18], [128, 0xf3f2ee, 'BRIGHTWATER', 18], [0, 0xb8483a, 'MERCER & DALE', 16]];
  for (const [x, c, name, h] of anchors) {
    const z = x === 0 ? -112 : -60, w = x === 0 ? 70 : 44, d = x === 0 ? 34 : 70, front = x === 0 ? z - d / 2 : z + d / 2, sgn = x === 0 ? -1 : 1;
    k.box(x, 0, z, w, h, d, 'stucco', c);
    k.box(x, h, z, w + 0.6, 1.2, d + 0.6, 'trim', 0xf2efe8);
    if (k.q > 0) for (let px = -w / 2 + 2; px <= w / 2 - 2; px += 6) k.box(x + px, 0, front + sgn * 0.3, 1.2, h, 0.6, 'stucco', 0xf2efe8);
    k.box(x, 6, front + sgn * 2.5, 20, 0.5, 5, 'paint', 0x2b2b2b);
    k.face(sgn > 0 ? [[x - 8, 0, front + sgn * 0.05], [x + 8, 0, front + sgn * 0.05], [x + 8, 5.6, front + sgn * 0.05], [x - 8, 5.6, front + sgn * 0.05]] : [[x + 8, 0, front - 0.05], [x - 8, 0, front - 0.05], [x - 8, 5.6, front - 0.05], [x + 8, 5.6, front - 0.05]], 'pane', col(0xfff4e0).multiplyScalar(0.7));
    k.at(x, 0, front + sgn * 0.12, sgn > 0 ? 0 : Math.PI); k.letters(name, 0, h - 4, 0, 2.6, 0, col(x === 0 ? 0xf6efe0 : 0x2b2b2b)); k.pop();
  }
  // the entry court and its arched portals
  k.box(0, 0, -24, 40, 18, 12, 'glass', 0xd6e6ee, { uv: [12, 20] });
  k.at(0, 0, -24, Math.PI / 2); k.gableRoof(0, 18, 0, 12, 40, 4, 'glass', 0xd6e6ee, { over: 0.6, gableMat: 'glass', gableColor: 0xd6e6ee }); k.pop();
  arcade(k, 0, 0, -17.6, 40, 18, 0.8, 3, 9, 14, 'stucco', 0xeae3d6, 0, {});
  for (const x of [-80, 80]) { arcade(k, x, 0, -29.6, 16, 12, 0.8, 1, 9, 10, 'stucco', 0xeae3d6, 0, {}); k.face([[x - 4.5, 0, -29.9], [x + 4.5, 0, -29.9], [x + 4.5, 5.5, -29.9], [x - 4.5, 5.5, -29.9]], 'pane', col(0xfff4e0).multiplyScalar(0.7)); }
  k.box(0, 9, -16.0, 30, 0.6, 3.6, 'trim', 0xf2efe8);
  k.letters('EXPRESSWAY CENTER', 0, 15.6, -17.1, 1.9, 0, col(0x1f3f6a));
  carPark(k, 0, 110, 300, 190, 24);
};
function carPark(k, cx, cz, w, d, every) {
  k.face([[cx - w / 2, 0.06, cz + d / 2], [cx + w / 2, 0.06, cz + d / 2], [cx + w / 2, 0.06, cz - d / 2], [cx - w / 2, 0.06, cz - d / 2]], 'asphalt', 0xffffff, 25, 12);
  if (k.q === 0) return;
  for (let x = cx - w / 2 + every / 2; x < cx + w / 2; x += every * 2) for (let z = cz - d / 2 + every / 2; z < cz + d / 2; z += every * 2) {
    k.cyl(x, 0, z, 0.15, 10, 6, 'paint', 0x8a9096);
    k.box(x, 10, z, 1.6, 0.3, 0.6, 'lamp', col(0xfff1d0), { min: 1 });
  }
  if (k.q === 2) { const R = k.R; const cc = [0xc9c9c9, 0x2b2b2b, 0x8a1e1e, 0x1f3f6a, 0xe8e8e8, 0x5a6066]; for (let i = 0; i < Math.floor(w * d / 600); i++) { const x = cx - w / 2 + 3 + R() * (w - 6), z = cz - d / 2 + 3 + R() * (d - 6); k.at(x, 0, z, Math.floor(R() * 2) * Math.PI); k.box(0, 0.25, 0, 1.8, 0.8, 4.4, 'paint', cc[Math.floor(R() * cc.length)], { r: 0.4, rn: 1 }); k.box(0, 1.05, -0.2, 1.6, 0.5, 2.2, 'pane', col(0x000000), { min: 2 }); k.pop(); } }
}
// The big-box store: a long panel box with pilaster bands and a stepped parapet, a tall arched entrance tower with a canopy,
// a glass-roofed garden centre, cart corrals, rooftop units, loading docks behind, its car park.
BUILDERS['big-box'] = (k) => {
  const blue = 0x2f5f8f, wall = 0xdcd6c8;
  k.flood(0.35, 9, 0);
  k.box(0, 0, -50, 140, 10, 90, 'concrete', wall);
  for (let x = -66; x <= 66; x += 12) k.box(x, 0, -4.7, 1.6, 11.2, 0.8, 'stucco', 0xc9c2b2, { min: 1 });
  k.box(0, 10, -50, 140.4, 1.2, 90.4, 'trim', blue);
  for (const sx of [-1, 1]) k.box(sx * 40, 11.2, -5.6, 24, 1.6, 1.4, 'stucco', wall);
  // the entrance tower
  k.box(0, 0, -4.2, 30, 16, 3, 'stucco', blue);
  const s = new THREE.Shape(); s.moveTo(-15, 0); s.lineTo(15, 0); s.lineTo(15, 2.4); s.lineTo(0, 7); s.lineTo(-15, 2.4); s.closePath();
  k.extrude(s, 3.0, 'stucco', blue, new THREE.Matrix4().makeTranslation(0, 16, -5.7), { bevel: 0.05 });
  arcade(k, 0, 0, -2.4, 30, 16, 0.5, 1, 18, 14.5, 'stucco', 0x3a6fa0, 0, {});
  k.face([[-9, 0, -2.75], [9, 0, -2.75], [9, 8, -2.75], [-9, 8, -2.75]], 'pane', col(0xfff4e0).multiplyScalar(0.8));
  k.face([[-9, 8, -2.75], [9, 8, -2.75], [9, 11.5, -2.75], [0, 14.4, -2.75], [-9, 11.5, -2.75]], 'pane', col(0xfff4e0).multiplyScalar(0.5));
  k.box(0, 4.5, 1.0, 26, 0.6, 6, 'trim', 0xf0efea); if (k.q > 0) k.box(0, 4.4, 1, 24, 0.05, 5, 'lamp', col(0xfff4e0).multiplyScalar(0.6));
  k.letters('SOUTHGATE HOME & GARDEN', 0, 18.5, -2.1, 1.7, 0, col(0xf6efe0));
  // the garden centre: a glass-roofed shed and its fence
  k.box(56, 0, -14, 28, 4.5, 20, 'glass', 0xe4f0ec, { uv: [6, 8] });
  k.at(56, 0, -14, Math.PI / 2); k.barrel(0, 4.5, 0, 20, 28, 3.2, 'glass', 0xe4f0ec, { segs: 8, su: 6 }); k.pop();
  k.box(56, 0, -2.5, 28, 2.4, 0.3, 'paint', 0x3f7a4a, { min: 1 });
  // cart corrals, rooftop units, loading docks
  if (k.q > 0) for (const x of [-30, 30]) { k.box(x, 0, 22, 3, 1.1, 8, 'paint', 0x8a9096); k.box(x, 2.2, 22, 3.4, 0.2, 8.4, 'paint', blue); }
  if (k.q > 0) for (let i = 0; i < 6; i++) k.box(-45 + i * 18, 11.2, -55 + (i % 2) * 12, 4, 1.8, 3, 'metal', 0xb6bcc0, { uv: [2, 2] });
  for (let i = 0; i < 6; i++) { const x = -30 + i * 12; k.face([[x - 2, 0.6, -95.06], [x + 2, 0.6, -95.06], [x + 2, 4.4, -95.06], [x - 2, 4.4, -95.06]].reverse(), 'metal', 0x9aa1a6, 2, 2); k.box(x, 0, -96.4, 4.4, 1.2, 2.6, 'concrete', 0x8e8a84, { min: 1 }); }
  carPark(k, 0, 75, 170, 150, 24);
};
// Royal Palm clubhouse: a low Florida-Mediterranean clubhouse: cream stucco, deep hipped tile roofs over verandas on slim
// columns, a porte-cochère, a terrace toward the eighteenth green.
BUILDERS['golf-clubhouse'] = (k) => {
  const wall = 0xf4e4c6;
  k.box(0, 0, 0, 44, 6.5, 22, 'stucco', wall);
  k.windowsBox(0, 0, 44, 22, 0, 1, 6.5, 4.0, 2.2, 3.4, { lit: 0.6, frame: 0xf7f1e6 });
  k.hipRoof(0, 6.5, 0, 52, 30, 5.2, 'tile', C.tile, { over: 0.6 });
  if (k.q > 0) for (let x = -24; x <= 24; x += 4) for (const z of [-14.4, 14.4]) k.column(x, 0, z, 6.2, 0.22, 0xf7f1e6, k.seg(10, 5));
  k.box(0, 6.5, 2, 16, 3.4, 10, 'stucco', wall);
  k.hipRoof(0, 9.9, 2, 16, 10, 3.2, 'tile', C.tile, { over: 0.6 });
  k.box(0, 0, 17.5, 12, 5.6, 7, 'trim', 0xf7f1e6, { min: 3 });
  k.colonnade([-5, 20], [5, 20], 2, 0, 5.4, 0.3, 0xf7f1e6);
  k.hipRoof(0, 5.4, 17.5, 12, 7, 2.2, 'tile', C.tile, { over: 0.4, fascia: 0.3 });
  k.letters('ROYAL PALM', 0, 4.8, 21.1, 0.8, 0, col(0x2f5a3a));
  k.box(0, 0, -20, 40, 0.8, 8, 'concrete', 0xe3d6bf, { min: 1 });
};
// Osprey Point marina: the marina store and a harbour master's lookout tower with a wrap-round glass watch room.
BUILDERS['harbour-master'] = (k) => {
  const wh = 0xf3f1ea;
  k.box(0, 0, 0, 34, 5.6, 16, 'trim', 0xdfe7ea);
  k.windowsBox(0, 0, 34, 16, 0, 1, 5.6, 3.4, 2.2, 2.6, { lit: 0.6, frame: wh });
  k.hipRoof(0, 5.6, 0, 34, 16, 3.0, 'metal', 0x3f6a8a, { over: 0.9 });
  k.letters('OSPREY POINT MARINA', 0, 4.7, 8.1, 0.75, 0, col(0x1f3f6a));
  k.box(-24, 0, 2, 7, 18, 7, 'stucco', wh);
  k.windows([-27.5, 5.55], [1, 0], [0, 1], 2, 3, 2, 6, 1.0, 1.8, { lit: 0.5 }); k.windows([-27.5, 5.55], [1, 0], [0, 1], 2, 3, 2, 11, 1.0, 1.8, { lit: 0.5 });
  k.box(-24, 18, 2, 10, 0.4, 10, 'trim', wh);
  k.box(-24, 18.4, 2, 8.4, 3.4, 8.4, 'glass', 0xcfe3ee, { uv: [8, 12] });
  k.balustrade([[-29, 7], [-19, 7], [-19, -3], [-29, -3], [-29, 7]], 18.4, 1.0, wh, { min: 1, pitch: 0.4 });
  k.hipRoof(-24, 21.8, 2, 9.4, 9.4, 2.4, 'metal', 0x3f6a8a, { over: 0.4, fascia: false });
  k.cyl(-24, 24.2, 2, 0.08, 2.2, 6, 'paint', 0xdddddd, { min: 1 });
  if (k.q > 0) k.lathe([[0, 0], [0.25, 0], [0.25, 0.25], [0, 0.25]], 6, 'lamp', col(0x30ff60), { x: -24, y: 26.4, z: 2 });
};
// Sawgrass ranger station: a Florida cracker house on stilts above the floodplain, a tin roof, a screened porch, a stair, and a
// timber lookout tower over the preserve.
BUILDERS['ranger-station'] = (k) => {
  const wood = 0x8a7457, tin = 0xa6b0b2;
  if (k.q > 0) for (let x = -8; x <= 8; x += 4) for (let z = -6; z <= 6; z += 4) k.cyl(x, 0, z, 0.2, 3, 6, 'trim', 0x6b5a46); else k.box(0, 0, 0, 18, 3, 12, 'trim', 0x6b5a46);
  k.box(0, 3, 0, 20, 0.3, 14, 'trim', C.deck);
  k.box(0, 3.3, -1.5, 16, 3.6, 9, 'trim', wood);
  k.windowsBox(0, -1.5, 16, 9, 3.3, 1, 3.6, 3.2, 1.2, 1.6, { lit: 0.6, frame: 0xf2efe6 });
  k.hipRoof(0, 6.9, 0, 20, 14, 3.2, 'metal', tin, { over: 0.4, fascia: false });
  k.letters('SAWGRASS PRESERVE', 0, 6.2, 3.06, 0.6, 0, col(0xf2e6c8));
  if (k.q > 0) for (let i = 0; i < 6; i++) k.box(-9 - i * 0.6 * 0, 3 - i * 0.5, 7.5 + i * 0.6, 1.2, 0.2, 0.6, 'trim', C.deck);
  // the lookout tower
  const tx = 16, H = 18;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.strut([tx + sx * 3.6, 0, sz * 3.6], [tx + sx * 2.2, H, sz * 2.2], 0.18, 'trim', 0x6b5a46);
  if (k.q > 0) for (let y = 4; y < H; y += 4.5) { const r = 3.6 - 1.4 * y / H; for (const [a, b] of [[[-r, -r], [r, -r]], [[r, -r], [r, r]], [[r, r], [-r, r]], [[-r, r], [-r, -r]]]) k.strut([tx + a[0], y, a[1]], [tx + b[0], y, b[1]], 0.1, 'trim', 0x6b5a46); }
  k.box(tx, H, 0, 5.6, 0.3, 5.6, 'trim', C.deck);
  k.balustrade([[tx - 2.8, 2.8], [tx + 2.8, 2.8], [tx + 2.8, -2.8], [tx - 2.8, -2.8], [tx - 2.8, 2.8]], H + 0.3, 1.0, wood, { min: 1, pitch: 0.5 });
  if (k.q > 0) for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.cyl(tx + sx * 2.6, H + 0.3, sz * 2.6, 0.1, 2.4, 6, 'trim', wood);
  k.hipRoof(tx, H + 2.7, 0, 5.8, 5.8, 1.6, 'metal', tin, { over: 0.3, fascia: false });
};

// ================================================================================================ THE KEYS' SHORE
// Northpoint Light: a conical brick tower painted in black and white bands, an iron gallery and lantern with a lit lens, the
// keeper's cottage beside it.
BUILDERS['northpoint-light'] = (k) => {
  const bands = [0xf4f2ec, 0x202428];
  k.cyl(0, 0, 0, 4.8, 1.2, k.seg(24, 8), 'concrete', 0xb9b3a8);
  const n = 6, H = 30;
  for (let i = 0; i < n; i++) { const y0 = 1.2 + H * i / n, y1 = 1.2 + H * (i + 1) / n, r0 = 3.8 - 1.4 * i / n, r1 = 3.8 - 1.4 * (i + 1) / n; k.lathe([[r0, 0], [r1, y1 - y0]], k.seg(32, 8), 'stucco', bands[i % 2], { y: y0, su: 3 }); }
  if (k.q > 0) for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.3, y = 6 + i * 6.5, r = 3.8 - 1.4 * (y - 1.2) / H + 0.02; k.at(Math.sin(a) * r, 0, Math.cos(a) * r, a); k.face([[-0.35, y, 0], [0.35, y, 0], [0.35, y + 1.2, 0], [-0.35, y + 1.2, 0]], 'pane', col(0xffd9a0).multiplyScalar(0.4)); k.pop(); }
  k.cyl(0, 31.2, 0, 3.4, 0.5, k.seg(24, 8), 'paint', 0x202428);
  k.balustrade(circlePoly(0, 0, 3.2, k.q === 2 ? 16 : 8).concat([[3.2, 0]]), 31.7, 1.0, 0x202428, { min: 1, pitch: 0.4 });
  k.cyl(0, 31.7, 0, 1.9, 0.8, k.seg(16, 6), 'paint', 0x202428);
  k.lathe([[1.75, 0], [1.75, 3.0], [0, 3.0]], k.seg(12, 6), 'lamp', col(0xfff1c8), { y: 32.5 });
  // the beam: two long cones from the lens, turned by animate()
  for (const sx of [-1, 1]) for (let i = 0; i < 5; i++) { const t0 = i / 5, t1 = (i + 1) / 5; k.strut([sx * (1.2 + 160 * t0), 34 - 4 * t0, 0], [sx * (1.2 + 160 * t1), 34 - 4 * t1, 0], 0.5 + 8.5 * t0, 'beam', col(0xfff4d8).multiplyScalar(0.22 * (1 - t0) * (1 - t0)), { r1: 0.5 + 8.5 * t1, open: true, sides: 10 }); }
  if (k.q > 0) for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; k.cyl(Math.sin(a) * 1.8, 32.5, Math.cos(a) * 1.8, 0.06, 3, 4, 'paint', 0x202428); }
  dome(k, 0, 35.5, 0, 2.1, 2.2, 'paint', 0x202428, { segs: 16 });
  k.lathe([[0.2, 0], [0.05, 1.6], [0, 1.6]], 6, 'paint', 0x202428, { y: 37.8, min: 1 });
  // the keeper's cottage
  k.box(0, 0, -14, 12, 4.2, 8, 'stucco', 0xf4f2ec);
  k.windowsBox(0, -14, 12, 8, 0, 1, 4.2, 3.0, 1.0, 1.6, { lit: 0.7, frame: 0x202428 });
  k.at(0, 0, -14, 0); k.gableRoof(0, 4.2, 0, 12, 8, 2.6, 'paint', 0xb3362c, { over: 0.5, gableColor: 0xf4f2ec }); k.pop();
  k.box(4, 4.2, -14, 0.9, 3.2, 0.9, 'brick', C.redbrick, { min: 1 });
};
// The Coquina Beach pier: a long timber fishing pier into the Gulf (local +z), lamp posts along it, a tiled octagonal pavilion
// at its end, and a bathhouse with a snack bar on the beach where it starts.
BUILDERS['coquina-pier'] = (k) => {
  const deck = 0xa08a6c, wh = 0xf5efe2;
  k.box(0, 2.2, 0, 7, 0.35, 300, 'trim', deck);
  if (k.q > 0) for (let z = -146; z <= 146; z += 6) { for (const x of [-3.1, 3.1]) k.cyl(x, -3, z, 0.22, 5.4, 6, 'trim', 0x6b5a46); }
  k.balustrade([[-3.4, -150], [-3.4, 147]], 2.55, 1.0, wh, { min: 1, pitch: 3 }); k.balustrade([[3.4, -150], [3.4, 147]], 2.55, 1.0, wh, { min: 1, pitch: 3 });
  if (k.q > 0) for (let z = -140; z <= 140; z += 20) { k.cyl(-3.4, 2.55, z, 0.08, 4, 6, 'paint', 0x24324a); k.lathe([[0, 0], [0.25, 0], [0.18, 0.5], [0, 0.6]], 8, 'lamp', col(0xfff0c8), { x: -3.4, y: 6.5, z }); }
  // the end pavilion
  k.at(0, 0, 158, 0);
  k.cyl(0, 2.0, 0, 12, 0.5, k.seg(8, 8), 'trim', deck, { min: 0 });
  if (k.q > 0) for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2; k.column(Math.sin(a) * 7, 2.5, Math.cos(a) * 7, 3.6, 0.22, wh, k.seg(10, 5)); k.cyl(Math.sin(a) * 11, -3, Math.cos(a) * 11, 0.25, 5.2, 6, 'trim', 0x6b5a46); }
  k.lathe([[8.2, 0], [8.2, 0.6], [0.6, 4.8], [0, 5.2]], 8, 'tile', C.tile, { y: 6.1, flat: true, phi0: Math.PI / 8, su: 3 });
  k.lathe([[0.5, 0], [0.5, 1.4], [0, 1.4]], 8, 'paint', wh, { y: 11.2, min: 1 });
  k.balustrade(circlePoly(0, 0, 11.4, 8, Math.PI / 8).concat([circlePoly(0, 0, 11.4, 8, Math.PI / 8)[0]]), 2.5, 1.0, wh, { min: 1, pitch: 0.6 });
  k.pop();
  // the bathhouse on the beach
  k.box(0, 0, -164, 30, 4.6, 10, 'stucco', 0xf2d9b8);
  k.windowsBox(0, -164, 30, 10, 0, 1, 4.6, 3.2, 1.4, 1.6, { lit: 0.6, frame: wh, skip: [1] });
  k.hipRoof(0, 4.6, -164, 34, 14, 2.4, 'tile', C.tile, { over: 0.4 });
  k.letters('COQUINA BEACH PIER', 0, 5.6, -156.95, 0.9, 0, col(0x2a5f7a));
};
// Turtle Beach Park pavilion: a butterfly roof of slatted timber on white columns over picnic tables, a coquina-stone
// shower and snack block with a teal roof band, outdoor showers, a dune walkover to the sand and a red lifeguard tower.
BUILDERS['turtle-pavilion'] = (k) => {
  const wh = 0xf6f4ee, coq = 0xd9c8a6;
  k.flood(0.4, 6, 0);
  k.box(0, 0, 0, 34, 0.5, 16, 'concrete', 0xe7dfcf);
  k.box(-10, 0.5, -2, 10, 3.4, 8, 'stucco', coq);
  k.windowsBox(-10, -2, 10, 8, 0.5, 1, 3.4, 3, 1.4, 1.2, { lit: 0.6, frame: wh });
  k.box(-10, 3.9, -2, 10.4, 0.5, 8.4, 'paint', 0x3a9aa6);
  if (k.q > 0) for (let x = -15; x <= 15; x += 5) for (const z of [-6.5, 6.5]) k.cyl(x, 0.5, z, 0.16, 5.6, 8, 'paint', wh);
  k.face([[-17, 5.0, 0], [17, 5.0, 0], [17, 6.4, 8], [-17, 6.4, 8]].reverse(), 'trim', 0xeeeeea, 3, 3);
  k.face([[17, 5.0, 0], [-17, 5.0, 0], [-17, 6.4, -8], [17, 6.4, -8]].reverse(), 'trim', 0xeeeeea, 3, 3);
  k.face([[-17, 4.8, 0], [17, 4.8, 0], [17, 6.2, 8], [-17, 6.2, 8]], 'trim', 0xb08a5c, 3, 3);
  k.face([[17, 4.8, 0], [-17, 4.8, 0], [-17, 6.2, -8], [17, 6.2, -8]], 'trim', 0xb08a5c, 3, 3);
  if (k.q === 2) for (let x = -16.5; x <= 16.5; x += 0.75) for (const sz of [-1, 1]) k.strut([x, 4.72, 0], [x, 6.12, sz * 8], 0.06, 'trim', 0x8a6a46, { sides: 4 });
  k.box(0, 6.0, 8.05, 34.4, 0.6, 0.15, 'trim', wh); k.box(0, 6.0, -8.05, 34.4, 0.6, 0.15, 'trim', wh);
  k.letters('TURTLE BEACH PARK', 0, 5.45, 8.2, 0.55, 0, col(0x2a5f7a));
  if (k.q > 0) for (let x = -2; x <= 14; x += 4) { k.box(x, 0.5, 2, 2.0, 0.75, 0.8, 'trim', 0x9a7553); k.box(x, 0.5, 0.9, 2.0, 0.45, 0.3, 'trim', 0x9a7553, { min: 2 }); k.box(x, 0.5, 3.1, 2.0, 0.45, 0.3, 'trim', 0x9a7553, { min: 2 }); }
  if (k.q > 0) for (const x of [-15.5, -13.5]) { k.cyl(x, 0.5, 4, 0.08, 2.4, 6, 'paint', 0xc9cdd0); k.box(x, 2.8, 4.3, 0.2, 0.1, 0.6, 'paint', 0xc9cdd0); }
  // the dune walkover and the lifeguard tower
  k.box(0, 0.6, 14, 2.4, 0.2, 12, 'trim', 0xa08a6c);
  k.balustrade([[-1.2, 8.2], [-1.2, 19.8]], 0.8, 0.9, 0xa08a6c, { min: 2, pitch: 2 }); k.balustrade([[1.2, 8.2], [1.2, 19.8]], 0.8, 0.9, 0xa08a6c, { min: 2, pitch: 2 });
  for (const [dx, dz] of [[-1.3, -1.3], [1.3, -1.3], [1.3, 1.3], [-1.3, 1.3]]) k.cyl(24 + dx, 0, 4 + dz, 0.12, 3.2, 6, 'paint', wh);
  k.box(24, 3.2, 4, 3.4, 2.4, 3.4, 'paint', 0xd0342a);
  k.face([[22.3, 3.8, 5.72], [25.7, 3.8, 5.72], [25.7, 5.2, 5.72], [22.3, 5.2, 5.72]], 'pane', col(0));
  k.hipRoof(24, 5.6, 4, 3.6, 3.6, 1.0, 'paint', 0xf2efe6, { over: 0.3, fascia: false });
  if (k.q > 0) { k.strut([24, 0, 7.6], [24, 3.2, 5.7], 0.15, 'trim', 0xa08a6c); k.cyl(25.6, 6.6, 2.4, 0.05, 2.4, 4, 'paint', wh); k.face([[25.6, 8.9, 2.4], [26.9, 8.5, 2.4], [25.6, 8.1, 2.4]], 'trim', 0xd0342a); k.face([[25.6, 8.1, 2.4], [26.9, 8.5, 2.4], [25.6, 8.9, 2.4]], 'trim', 0xd0342a); }
};
