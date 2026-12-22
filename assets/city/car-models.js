// CITY CARS: the vehicle models, made in code (no downloads). Eighteen types: saloon, hatchback, estate, coupé, SUV, minivan,
// pickup, van, taxi, police car, ambulance, fire engine, bus, school bus, delivery lorry, box truck, motorcycle, and an older
// saloon for downtown's period variety. docs/city-traffic.md is the manual.
//
// A body is lofted: the lower body swept along the length through a section with a domed bonnet, a shoulder crease and
// tumblehome, its plan rounded at the nose and tail, its sill cut up round each wheel into arches that carry a lip; the
// greenhouse lofted on top (the glass is its own transparent mesh near the camera, so the cabin shows: dashboard, seats,
// steering wheel, a driver). Then the details: bumpers, a grille with depth, shaped lamp clusters, indicators, mirrors on
// stalks, door handles, shut lines, wipers, number plates with characters, an exhaust, and per type: roof bars, the pickup's
// bed, light bars, liveries (invented names), a ladder. Wheels: tyres with bulged sidewalls and tread grooves, and four
// designs (five-spoke and multi-spoke alloys, steel with hubcaps, truck steel with lug nuts) with a brake disc behind.
//
// ONE material for every opaque part (MeshPhysicalMaterial + onBeforeCompile): per vertex a `part` and a uv; per instance
// `paint` (rgb + metallic flag), `lamp` (headlights, brake, left, right) and `vary` (plate number, livery, dirt, flashing).
// Parts: 0 paint · 1 black trim · 2 glass (far level only) · 3 chrome · 4 headlamp · 5 tail lamp · 6/7 indicator L/R ·
// 8 lit sign · 9 number plate · 10 tyre · 11 white panel · 12 livery decal · 13 interior dark · 14 seat fabric ·
// 15/16 light bar red/blue · 17 alloy · 18 steel wheel · 19 grille mesh · 20 skin · 21 shirt (paint) · 22 hair.
// Keep 0/1/2 adjacent on the loft: the shader thresholds an interpolated value, so paint→glass passes through black frit.
// Car frame: +x forward, y up, +z the car's RIGHT; origin on the ground under the middle of the length.
import * as THREE from 'three';

export const PART = { paint: 0, trim: 1, glass: 2, chrome: 3, head: 4, tail: 5, indL: 6, indR: 7, sign: 8, plate: 9, tyre: 10, white: 11, decal: 12, dash: 13, seat: 14, barR: 15, barB: 16, alloy: 17, steel: 18, mesh: 19, skin: 20, shirt: 21, hair: 22 };

// ---- the types. x positions are fractions of the length from the TAIL (0) to the NOSE (1); heights in metres.
//   low: the lower body's top line;  bot: its bottom line;  gh: the greenhouse [from, to] and `roof` over it;  roofPanel:
//   the painted part of the roof (outside it, glass);  bPillar: black pillars on the side glass;  axles: x of the axles;
//   plan: the plan's rounding (bigger = squarer);  seat: [x, hip height] of the driver;  doors: x of the shut lines.
const CAR = { colours: 'car', wheel: 'alloy5', bumper: 'body', lamps: 'modern', grille: 'slats' };
export const TYPES = {
  saloon: { ...CAR, name: 'Saloon', L: 4.85, W: 1.85, H: 1.45, R: 0.335, tw: 0.225, axles: [0.205, 0.792], plan: 6,
    low: [[0, 0.80], [0.03, 0.93], [0.12, 0.99], [0.24, 1.00], [0.735, 0.985], [0.80, 0.94], [0.93, 0.87], [0.985, 0.77], [1, 0.62]],
    bot: [[0, 0.42], [0.04, 0.30], [0.1, 0.27], [0.9, 0.27], [0.96, 0.29], [1, 0.38]],
    gh: [0.235, 0.735], roof: [[0.235, 0.99], [0.27, 1.15], [0.33, 1.37], [0.41, 1.455], [0.52, 1.465], [0.60, 1.43], [0.665, 1.26], [0.735, 0.975]],
    roofPanel: [0.335, 0.615], bPillar: [[0.468, 0.488]], doors: [0.285, 0.475, 0.70], seat: [0.53, 0.56], mph: 120, mass: 1500, power: 140, grip: 1.0, maxSteer: 0.6 },
  hatchback: { ...CAR, name: 'Hatchback', L: 4.10, W: 1.78, H: 1.48, R: 0.315, tw: 0.205, axles: [0.175, 0.815], plan: 6, wheel: 'alloy10',
    low: [[0, 0.86], [0.02, 0.95], [0.08, 0.98], [0.66, 0.97], [0.77, 0.91], [0.92, 0.84], [0.985, 0.74], [1, 0.60]],
    bot: [[0, 0.40], [0.04, 0.30], [0.1, 0.26], [0.9, 0.26], [0.96, 0.29], [1, 0.38]],
    gh: [0.025, 0.665], roof: [[0.025, 0.97], [0.05, 1.30], [0.09, 1.44], [0.2, 1.48], [0.45, 1.48], [0.53, 1.43], [0.6, 1.24], [0.665, 0.965]],
    roofPanel: [0.1, 0.5], bPillar: [[0.40, 0.42]], doors: [0.41, 0.66], seat: [0.47, 0.57], mph: 115, mass: 1200, power: 95, grip: 1.0, maxSteer: 0.62 },
  estate: { ...CAR, name: 'Estate', L: 4.90, W: 1.86, H: 1.50, R: 0.335, tw: 0.225, axles: [0.20, 0.79], plan: 6, roofRails: true,
    low: [[0, 0.86], [0.02, 0.97], [0.08, 1.0], [0.735, 0.985], [0.80, 0.94], [0.93, 0.87], [0.985, 0.77], [1, 0.62]],
    bot: [[0, 0.42], [0.04, 0.30], [0.1, 0.27], [0.9, 0.27], [0.96, 0.29], [1, 0.38]],
    gh: [0.02, 0.735], roof: [[0.02, 0.99], [0.035, 1.30], [0.06, 1.46], [0.12, 1.49], [0.52, 1.50], [0.60, 1.45], [0.665, 1.27], [0.735, 0.975]],
    roofPanel: [0.07, 0.615], bPillar: [[0.468, 0.488], [0.255, 0.27]], doors: [0.285, 0.475, 0.70], seat: [0.53, 0.56], mph: 118, mass: 1600, power: 140, grip: 1.0, maxSteer: 0.6 },
  coupe: { ...CAR, name: 'Coupé', L: 4.55, W: 1.88, H: 1.30, R: 0.345, tw: 0.255, axles: [0.20, 0.78], plan: 5, wheel: 'alloy10', colours: 'sport',
    low: [[0, 0.78], [0.03, 0.90], [0.14, 0.93], [0.30, 0.92], [0.70, 0.88], [0.80, 0.82], [0.93, 0.74], [0.985, 0.64], [1, 0.52]],
    bot: [[0, 0.38], [0.04, 0.26], [0.1, 0.22], [0.9, 0.22], [0.96, 0.24], [1, 0.32]],
    gh: [0.16, 0.71], roof: [[0.16, 0.92], [0.22, 1.05], [0.32, 1.23], [0.44, 1.30], [0.53, 1.30], [0.60, 1.20], [0.71, 0.87]],
    roofPanel: [0.36, 0.56], bPillar: [], doors: [0.36, 0.68], seat: [0.47, 0.44], mph: 155, mass: 1450, power: 300, grip: 1.15, maxSteer: 0.58 },
  suv: { ...CAR, name: 'SUV', L: 4.75, W: 1.93, H: 1.76, R: 0.375, tw: 0.245, axles: [0.2, 0.795], plan: 7, roofRails: true, cladding: true,
    low: [[0, 0.98], [0.02, 1.10], [0.08, 1.14], [0.69, 1.13], [0.79, 1.08], [0.93, 1.03], [0.985, 0.92], [1, 0.78]],
    bot: [[0, 0.50], [0.04, 0.38], [0.1, 0.36], [0.9, 0.36], [0.96, 0.40], [1, 0.50]],
    gh: [0.03, 0.695], roof: [[0.03, 1.13], [0.05, 1.50], [0.08, 1.70], [0.15, 1.75], [0.55, 1.76], [0.6, 1.70], [0.65, 1.45], [0.695, 1.125]],
    roofPanel: [0.09, 0.59], bPillar: [[0.42, 0.44], [0.2, 0.215]], doors: [0.235, 0.43, 0.66], seat: [0.52, 0.70], mph: 112, mass: 2000, power: 190, grip: 0.92, maxSteer: 0.58 },
  minivan: { ...CAR, name: 'Minivan', L: 5.10, W: 1.97, H: 1.78, R: 0.35, tw: 0.235, axles: [0.18, 0.79], plan: 7,
    low: [[0, 0.98], [0.02, 1.05], [0.75, 1.02], [0.82, 0.98], [0.94, 0.90], [0.99, 0.78], [1, 0.62]],
    bot: [[0, 0.46], [0.04, 0.34], [0.1, 0.32], [0.9, 0.32], [0.96, 0.36], [1, 0.44]],
    gh: [0.02, 0.83], roof: [[0.02, 1.03], [0.03, 1.55], [0.06, 1.74], [0.12, 1.78], [0.62, 1.78], [0.68, 1.68], [0.76, 1.38], [0.83, 0.99]],
    roofPanel: [0.07, 0.66], bPillar: [[0.55, 0.57], [0.25, 0.265]], doors: [0.28, 0.555, 0.75], seat: [0.60, 0.62], mph: 112, mass: 2050, power: 200, grip: 0.95, maxSteer: 0.6 },
  pickup: { ...CAR, name: 'Pickup', L: 5.6, W: 2.0, H: 1.90, R: 0.40, tw: 0.27, axles: [0.19, 0.80], plan: 9, wheel: 'steel', bumper: 'chrome', cladding: true, grille: 'bars',
    low: [[0, 1.18], [0.02, 1.22], [0.40, 1.22], [0.74, 1.21], [0.80, 1.17], [0.95, 1.13], [0.99, 1.0], [1, 0.84]],
    bot: [[0, 0.60], [0.03, 0.50], [0.1, 0.46], [0.9, 0.46], [0.96, 0.50], [1, 0.58]],
    gh: [0.42, 0.745], roof: [[0.42, 1.21], [0.425, 1.70], [0.44, 1.88], [0.62, 1.90], [0.66, 1.84], [0.70, 1.55], [0.745, 1.205]],
    roofPanel: [0.44, 0.64], bPillar: [[0.56, 0.575]], doors: [0.43, 0.565, 0.74], seat: [0.60, 0.78], mph: 105, mass: 2400, power: 250, grip: 0.9, maxSteer: 0.55, bed: [0.025, 0.415] },
  van: { ...CAR, name: 'Van', L: 5.3, W: 2.02, H: 2.32, R: 0.36, tw: 0.235, axles: [0.17, 0.74], plan: 10, colours: 'fleet', wheel: 'steel', bumper: 'black', grille: 'bars',
    low: [[0, 2.12], [0.015, 2.27], [0.03, 2.30], [0.69, 2.30], [0.70, 1.15], [0.80, 1.12], [0.92, 1.06], [0.99, 0.88], [1, 0.70]],
    bot: [[0, 0.48], [0.03, 0.40], [0.1, 0.38], [0.9, 0.38], [0.96, 0.41], [1, 0.48]],
    gh: [0.67, 0.83], roof: [[0.67, 2.30], [0.73, 2.30], [0.76, 2.0], [0.80, 1.5], [0.83, 1.11]],
    roofPanel: [0.67, 0.725], bPillar: [], doors: [0.48, 0.66], seat: [0.70, 0.78], mph: 95, mass: 2600, power: 130, grip: 0.85, maxSteer: 0.55,
    livery: [0.08, 0.64, 1.05, 1.95], liveries: [0, 1, 2, 3, 4, 5, 6, 7] },
  taxi: { name: 'Taxi', base: 'saloon', paint: [0.98, 0.72, 0.05], sign: true, colours: 'taxi', wheel: 'steel' },
  police: { name: 'Police car', base: 'saloon', paint: [0.02, 0.02, 0.025], colours: 'police', lightbar: 'police', livery: [0.26, 0.72, 0.42, 0.92], liveries: [8], pushBar: true, wheel: 'steel', noPark: false },
  ambulance: { ...CAR, name: 'Ambulance', L: 6.6, W: 2.3, H: 2.85, R: 0.40, tw: 0.26, axles: [0.25, 0.80], plan: 14, colours: 'white', wheel: 'truck', bumper: 'black', grille: 'bars', noPark: true,
    low: [[0.735, 1.30], [0.75, 1.32], [0.86, 1.28], [0.97, 1.20], [0.995, 1.02], [1, 0.86]],
    bot: [[0.735, 0.50], [0.75, 0.50], [0.9, 0.48], [0.97, 0.50], [1, 0.58]],
    gh: [0.745, 0.95], roof: [[0.745, 1.32], [0.75, 2.20], [0.76, 2.30], [0.88, 2.30], [0.91, 2.10], [0.95, 1.21]],
    roofPanel: [0.76, 0.885], bPillar: [], cab: [0.735, 1], box: [0, 0.74, 0.55, 2.85], doors: [0.80], seat: [0.85, 0.85], mph: 85, mass: 4500, power: 220, grip: 0.85, maxSteer: 0.55,
    lightbar: 'ambulance', livery: [0.06, 0.66, 1.10, 1.85], liveries: [9] },
  firetruck: { ...CAR, name: 'Fire engine', L: 10.2, W: 2.5, H: 3.3, R: 0.52, tw: 0.32, axles: [0.22, 0.83], plan: 18, colours: 'fire', wheel: 'truck', bumper: 'chrome', grille: 'bars', noPark: true,
    low: [[0.80, 1.55], [0.81, 1.60], [0.97, 1.58], [0.995, 1.40], [1, 1.25]],
    bot: [[0.80, 0.60], [0.81, 0.60], [0.97, 0.60], [1, 0.68]],
    gh: [0.81, 0.985], roof: [[0.81, 1.60], [0.812, 2.85], [0.82, 3.0], [0.96, 3.0], [0.975, 2.80], [0.985, 1.56]],
    roofPanel: [0.82, 0.965], bPillar: [[0.89, 0.9]], cab: [0.80, 1], box: [0, 0.80, 0.62, 2.70], doors: [0.86, 0.93], seat: [0.93, 1.25], mph: 70, mass: 16000, power: 330, grip: 0.8, maxSteer: 0.55,
    lightbar: 'fire', livery: [0.12, 0.74, 1.35, 2.05], liveries: [10], ladder: true },
  bus: { ...CAR, name: 'Bus', L: 12.0, W: 2.55, H: 3.15, R: 0.50, tw: 0.30, axles: [0.22, 0.80], plan: 16, colours: 'bus', wheel: 'truck', bumper: 'black', grille: 'none', noPark: true,
    low: [[0, 1.25], [0.01, 1.25], [0.99, 1.18], [1, 1.10]],
    bot: [[0, 0.45], [0.01, 0.36], [0.99, 0.34], [1, 0.42]],
    gh: [0.004, 0.996], roof: [[0.004, 1.25], [0.007, 2.9], [0.015, 3.12], [0.98, 3.15], [0.99, 3.0], [0.996, 1.16]],
    roofPanel: [0.012, 0.985], bPillar: 'bus', doors: [], seat: [0.93, 1.05], mph: 62, mass: 12000, power: 220, grip: 0.8, maxSteer: 0.6, busDoors: true },
  schoolbus: { ...CAR, name: 'School bus', L: 11.0, W: 2.45, H: 3.0, R: 0.50, tw: 0.30, axles: [0.20, 0.83], plan: 16, colours: 'school', wheel: 'truck', bumper: 'black', grille: 'bars', noPark: true,
    low: [[0, 1.30], [0.005, 1.32], [0.855, 1.30], [0.86, 1.45], [0.88, 1.45], [0.97, 1.36], [0.995, 1.15], [1, 0.95]],
    bot: [[0, 0.52], [0.01, 0.48], [0.99, 0.48], [1, 0.56]],
    gh: [0.005, 0.865], roof: [[0.005, 1.32], [0.008, 2.85], [0.015, 3.0], [0.84, 3.0], [0.85, 2.9], [0.865, 1.32]],
    roofPanel: [0.013, 0.845], bPillar: 'bus', doors: [], seat: [0.80, 1.05], mph: 60, mass: 11000, power: 200, grip: 0.8, maxSteer: 0.6,
    livery: [0.05, 0.80, 1.38, 1.62], liveries: [11], busDoors: true },
  lorry: { ...CAR, name: 'Delivery lorry', L: 7.6, W: 2.45, H: 3.45, R: 0.48, tw: 0.30, axles: [0.25, 0.83], plan: 14, colours: 'fleet', wheel: 'truck', bumper: 'black', grille: 'bars', noPark: true,
    low: [[0.735, 1.35], [0.75, 1.40], [0.86, 1.36], [0.97, 1.30], [0.995, 1.10], [1, 0.95]],
    bot: [[0.735, 0.55], [0.75, 0.55], [0.9, 0.52], [0.97, 0.55], [1, 0.62]],
    gh: [0.745, 0.95], roof: [[0.745, 1.40], [0.75, 2.62], [0.76, 2.72], [0.90, 2.72], [0.93, 2.50], [0.95, 1.31]],
    roofPanel: [0.76, 0.905], bPillar: [], cab: [0.735, 1], box: [0, 0.72, 0.62, 3.45], doors: [0.79], seat: [0.86, 0.95], mph: 80, mass: 7500, power: 200, grip: 0.8, maxSteer: 0.55,
    livery: [0.04, 0.68, 1.4, 2.9], liveries: [0, 1, 2, 3, 4, 5, 6, 7] },
  boxtruck: { ...CAR, name: 'Box truck', L: 6.4, W: 2.25, H: 3.1, R: 0.42, tw: 0.27, axles: [0.24, 0.81], plan: 14, colours: 'fleet', wheel: 'truck', bumper: 'black', grille: 'bars', noPark: true,
    low: [[0.705, 1.20], [0.72, 1.24], [0.84, 1.20], [0.96, 1.14], [0.995, 0.98], [1, 0.84]],
    bot: [[0.705, 0.48], [0.72, 0.48], [0.9, 0.46], [0.97, 0.48], [1, 0.56]],
    gh: [0.715, 0.94], roof: [[0.715, 1.24], [0.72, 2.30], [0.73, 2.40], [0.88, 2.40], [0.91, 2.20], [0.94, 1.15]],
    roofPanel: [0.73, 0.885], bPillar: [], cab: [0.705, 1], box: [0, 0.70, 0.55, 3.1], doors: [0.77], seat: [0.84, 0.85], mph: 85, mass: 5500, power: 170, grip: 0.82, maxSteer: 0.55,
    livery: [0.04, 0.66, 1.2, 2.6], liveries: [0, 1, 2, 3, 4, 5, 6, 7] },
  classic: { ...CAR, name: 'Older saloon', L: 5.2, W: 1.95, H: 1.42, R: 0.36, tw: 0.21, axles: [0.22, 0.78], plan: 12, colours: 'classic', wheel: 'steel', bumper: 'chrome', lamps: 'round', grille: 'chrome',
    low: [[0, 0.88], [0.02, 0.95], [0.25, 0.97], [0.72, 0.96], [0.97, 0.93], [0.995, 0.86], [1, 0.70]],
    bot: [[0, 0.42], [0.02, 0.34], [0.1, 0.32], [0.9, 0.32], [0.97, 0.34], [1, 0.40]],
    gh: [0.27, 0.70], roof: [[0.27, 0.96], [0.29, 1.22], [0.33, 1.40], [0.40, 1.42], [0.56, 1.42], [0.61, 1.36], [0.66, 1.20], [0.70, 0.955]],
    roofPanel: [0.33, 0.62], bPillar: [[0.47, 0.49]], doors: [0.32, 0.48, 0.67], seat: [0.53, 0.55], mph: 100, mass: 1800, power: 120, grip: 0.85, maxSteer: 0.6 },
  motorcycle: { name: 'Motorcycle', moto: true, L: 2.15, W: 0.78, H: 1.15, R: 0.31, tw: 0.13, axles: [0.16, 0.84], colours: 'sport', wheel: 'moto', seat: [0.42, 0.80], mph: 120, mass: 230, power: 75, grip: 1.0, maxSteer: 0.5, gh: [0.5, 0.5], roofPanel: [0, 0], noPark: false },
};
for (const k in TYPES) { const t = TYPES[k]; if (t.base) { const b = TYPES[t.base]; Object.assign(t, { ...b, ...t, base: t.base }); } t.key = k; }
export const TYPE_KEYS = Object.keys(TYPES);

// ---- paint: real-world shares (white, black, grey, silver lead; a few colours), metallic or solid; and fleet colours
const P = (hex, share, metal) => ({ hex, share, metal });
export const PALETTES = {
  car: [P('#f3f3f0', 15, 0), P('#e9e8e2', 8, 1), P('#101113', 10, 1), P('#0b0b0c', 8, 0), P('#6c7075', 9, 1), P('#4b4f55', 7, 1), P('#b8bcc1', 10, 1),
        P('#1d3a66', 5, 1), P('#2a4f86', 3, 0), P('#8e1118', 4, 1), P('#b31a1e', 3, 0), P('#3f4a3a', 2, 1), P('#6b5843', 2, 1), P('#c7b08a', 2, 0),
        P('#5a2a2a', 2, 1), P('#2f5d6b', 2, 1), P('#d86a1c', 1, 0), P('#e2c33a', 1, 0)],
  sport: [P('#b31a1e', 4, 0), P('#101113', 4, 1), P('#f3f3f0', 3, 0), P('#1c4fa0', 3, 1), P('#e2c33a', 2, 0), P('#6c7075', 3, 1), P('#2e7d4f', 1, 1)],
  classic: [P('#7a2a22', 3, 0), P('#2f4a5e', 3, 0), P('#d8cfb0', 3, 0), P('#5e6b4a', 2, 0), P('#9aa5ad', 2, 1), P('#1d1d1f', 2, 0), P('#7f3f5a', 1, 0), P('#c9a36a', 1, 0)],
  fleet: [P('#f2f2ee', 10, 0), P('#e6e6e0', 4, 0), P('#b9bcc0', 2, 1), P('#1c3557', 1, 0), P('#7c1018', 1, 0), P('#2f4a35', 1, 0)],
  white: [P('#f4f4f1', 1, 0)], taxi: [P('#f4b20d', 1, 0)], police: [P('#0e0f11', 1, 0)], fire: [P('#b0141b', 1, 0)], school: [P('#f2a900', 1, 0)],
  bus: [P('#f2f2ee', 3, 0), P('#1f4e8c', 2, 1), P('#c0392b', 1, 0), P('#2e7d4f', 1, 0)],
};
export const paletteRGB = {};   // per palette: [r, g, b, metallic], weighted by share (an index draws a realistic mix)
for (const k in PALETTES) { const out = []; for (const p of PALETTES[k]) { const c = new THREE.Color(p.hex); for (let i = 0; i < p.share; i++) out.push([c.r, c.g, c.b, p.metal]); } paletteRGB[k] = out; }

// liveries (invented businesses; and the city's services) and plates: one atlas texture
export const LIVERIES = [
  { name: 'Palmetto Plumbing', sub: 'Repairs · Drains · Water heaters', bg: '#f2f2ee', fg: '#1d4f91', stripe: '#3aa0d8' },
  { name: 'Gulfhaven Linen Co.', sub: 'Hotels · Restaurants · Theatres', bg: '#f2f2ee', fg: '#5a2a5a', stripe: '#c9a0c9' },
  { name: 'Tamarind Bakery', sub: 'Fresh every morning since 1962', bg: '#f6efe0', fg: '#8a3b12', stripe: '#e3a44a' },
  { name: 'Coquina Couriers', sub: 'Same-day across the bay', bg: '#f2f2ee', fg: '#c0392b', stripe: '#1b1b1b' },
  { name: 'Bayside Flowers', sub: 'Weddings · Opening nights', bg: '#f2f2ee', fg: '#2e7d4f', stripe: '#e87aa4' },
  { name: 'Snapper Village Seafood', sub: 'Off the boat at the docks', bg: '#eaf3f6', fg: '#0f5f7a', stripe: '#f29f05' },
  { name: 'Riverton Movers', sub: 'Homes · Offices · Pianos', bg: '#f2f2ee', fg: '#1b1b1b', stripe: '#e3b23c' },
  { name: 'Sunrise Electric', sub: 'Licensed · Insured · 24 h', bg: '#f2f2ee', fg: '#d35400', stripe: '#f1c40f' },
  { name: 'POLICE', sub: 'CITY POLICE DEPARTMENT', bg: '#f4f4f1', fg: '#0e0f11', stripe: '#1f4e8c', police: true },
  { name: 'AMBULANCE', sub: 'Bay General Hospital', bg: '#f4f4f1', fg: '#c0392b', stripe: '#c0392b', ambulance: true },
  { name: 'FIRE RESCUE', sub: 'Engine 7', bg: '#b0141b', fg: '#f6e7b0', stripe: '#f2f2ee' },
  { name: 'SCHOOL BUS', sub: 'Tamarind County Schools', bg: '#f2a900', fg: '#111', stripe: '#111' },
];
let ATLAS = null;
export function atlasTexture() {
  if (ATLAS) return ATLAS;
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const x = c.getContext('2d');
  x.fillStyle = '#888'; x.fillRect(0, 0, 1024, 1024);
  // liveries: 2 columns × 6 rows of 512 × 128 (rows 0–5)
  LIVERIES.forEach((L, i) => {
    const cx = (i % 2) * 512, cy = Math.floor(i / 2) * 128;
    x.fillStyle = L.bg; x.fillRect(cx, cy, 512, 128);
    if (L.police) { x.fillStyle = L.stripe; x.fillRect(cx, cy + 92, 512, 10); }
    else if (L.ambulance) { x.fillStyle = L.stripe; x.fillRect(cx, cy + 96, 512, 18); }
    else { x.fillStyle = L.stripe; x.fillRect(cx, cy + 104, 512, 10); x.beginPath(); x.moveTo(cx + 380, cy + 104); x.lineTo(cx + 512, cy + 40); x.lineTo(cx + 512, cy + 104); x.fill(); }
    x.fillStyle = L.fg; x.textBaseline = 'alphabetic';
    x.font = `bold ${L.name.length > 16 ? 40 : 50}px Arial, sans-serif`; x.fillText(L.name, cx + 18, cy + 58);
    x.font = '22px Arial, sans-serif'; x.fillText(L.sub, cx + 20, cy + 88);
  });
  // plates: 8 columns × 4 rows of 128 × 64 (rows 768–1023)
  const r = (() => { let a = 99; return () => (a = (a * 16807) % 2147483647) / 2147483647; })(), A = 'ABCDEFGHJKLMNPRSTVWXYZ';
  for (let i = 0; i < 32; i++) {
    const cx = (i % 8) * 128, cy = 768 + Math.floor(i / 8) * 64;
    x.fillStyle = '#f4f2ea'; x.fillRect(cx + 2, cy + 2, 124, 60); x.strokeStyle = '#2a4f86'; x.lineWidth = 3; x.strokeRect(cx + 4, cy + 4, 120, 56);
    x.fillStyle = '#2a4f86'; x.font = 'bold 11px Arial'; x.fillText('FLORIDA', cx + 40, cy + 16);
    x.fillStyle = '#e07b00'; x.beginPath(); x.arc(cx + 64, cy + 38, 5, 0, 7); x.fill();
    const t = A[Math.floor(r() * 22)] + A[Math.floor(r() * 22)] + A[Math.floor(r() * 22)] + ' ' + String(Math.floor(r() * 900 + 100));
    x.fillStyle = '#1a2f55'; x.font = 'bold 26px Arial'; x.fillText(t.slice(0, 3), cx + 12, cy + 47); x.fillText(t.slice(4), cx + 76, cy + 47);
  }
  ATLAS = new THREE.CanvasTexture(c); ATLAS.colorSpace = THREE.SRGBColorSpace; ATLAS.anisotropy = 1;
  return ATLAS;
}

// ---- small maths
function interp(keys, x) {   // monotone cubic Hermite through [x, y] keys
  if (x <= keys[0][0]) return keys[0][1];
  const n = keys.length; if (x >= keys[n - 1][0]) return keys[n - 1][1];
  let i = 0; while (keys[i + 1][0] < x) i++;
  const [x0, y0] = keys[i], [x1, y1] = keys[i + 1], h = x1 - x0, t = (x - x0) / h;
  const sl = j => { if (j <= 0 || j >= n - 1) return 0; const a = (keys[j][1] - keys[j - 1][1]) / (keys[j][0] - keys[j - 1][0]), b = (keys[j + 1][1] - keys[j][1]) / (keys[j + 1][0] - keys[j][0]); return a * b <= 0 ? 0 : 2 / (1 / a + 1 / b); };
  const m0 = sl(i) * h, m1 = sl(i + 1) * h, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * m1;
}
const se = (c, n) => Math.sign(c) * Math.pow(Math.abs(c), 2 / n);

// A growing mesh: positions, part, ambient occlusion, uv, indices; split() separates the glass for the near level
class Mesh {
  constructor() { this.p = []; this.part = []; this.ao = []; this.uv = []; this.idx = []; }
  v(x, y, z, part, ao = 1, u = 0, w = 0) { this.p.push(x, y, z); this.part.push(part); this.ao.push(ao); this.uv.push(u, w); return this.p.length / 3 - 1; }
  tri(a, b, c) { this.idx.push(a, b, c); }
  quad(a, b, c, d) { this.idx.push(a, b, c, a, c, d); }
  grid(rows, closed, flip = false) {
    const base = this.p.length / 3, nc = rows[0].length;
    for (const r of rows) for (const q of r) this.v(q[0], q[1], q[2], q[3], q[4] ?? 1);
    const cols = closed ? nc : nc - 1;
    for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j < cols; j++) {
      const a = base + i * nc + j, b = base + i * nc + (j + 1) % nc, c = base + (i + 1) * nc + (j + 1) % nc, d = base + (i + 1) * nc + j;
      if (flip) this.quad(a, d, c, b); else this.quad(a, b, c, d);
    }
  }
  cap(row, flip) {
    let cx = 0, cy = 0, cz = 0; for (const q of row) { cx += q[0]; cy += q[1]; cz += q[2]; }
    const c = this.v(cx / row.length, cy / row.length, cz / row.length, row[0][3], 0.7), base = this.p.length / 3;
    for (const q of row) this.v(q[0], q[1], q[2], q[3], 0.7);
    for (let j = 0; j < row.length; j++) { const a = base + j, b = base + (j + 1) % row.length; if (flip) this.tri(c, b, a); else this.tri(c, a, b); }
  }
  add(geo, part, mat4, ao = 1) {
    const g = geo.index ? geo.toNonIndexed() : geo, pos = g.attributes.position, uv = g.attributes.uv, v = new THREE.Vector3(), base = this.p.length / 3;
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); if (mat4) v.applyMatrix4(mat4); this.v(v.x, v.y, v.z, part, ao, uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0); }
    for (let i = 0; i < pos.count; i += 3) this.tri(base + i, base + i + 1, base + i + 2);
  }
  // move the triangles that are wholly glass into a second mesh (and turn the glass vertices left in this one to black frit)
  split() {
    const glass = new Mesh(), keep = [], map = new Map();
    for (let i = 0; i < this.idx.length; i += 3) {
      const t = [this.idx[i], this.idx[i + 1], this.idx[i + 2]];
      if (t.every(k => this.part[k] === PART.glass)) { const o = t.map(k => { let m = map.get(k); if (m == null) { m = glass.v(this.p[k * 3], this.p[k * 3 + 1], this.p[k * 3 + 2], PART.glass); map.set(k, m); } return m; }); glass.tri(...o); }
      else keep.push(...t);
    }
    this.idx = keep;
    for (let k = 0; k < this.part.length; k++) if (this.part[k] === PART.glass) this.part[k] = PART.trim;
    return glass;
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('part', new THREE.Float32BufferAttribute(this.part, 1));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    const col = []; for (const a of this.ao) col.push(a, a, a);
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(this.idx); g.computeVertexNormals(); g.computeBoundingSphere();
    return g;
  }
}
const M4 = () => new THREE.Matrix4();
function trs(x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) { return M4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz)); }
function halfW(t, xf) { const u = Math.abs(2 * xf - 1); return t.W / 2 * Math.pow(Math.max(0, 1 - Math.pow(u, t.plan)), 1 / t.plan); }
function endX(t, z, end) { const u = Math.pow(Math.max(0, 1 - Math.pow(Math.min(0.999, z / (t.W / 2)), t.plan)), 1 / t.plan); return end ? (1 + u) / 2 : (1 - u) / 2; }
function roundedBox(w, h, d, r, seg = 3) {
  const g = new THREE.BoxGeometry(w, h, d, seg * 2, seg * 2, seg * 2), p = g.attributes.position, v = new THREE.Vector3();
  const hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const c = new THREE.Vector3(Math.max(-hx, Math.min(hx, v.x)), Math.max(-hy, Math.min(hy, v.y)), Math.max(-hz, Math.min(hz, v.z)));
    const dl = v.clone().sub(c); if (dl.lengthSq() > 1e-12) dl.setLength(r);
    p.setXYZ(i, c.x + dl.x, c.y + dl.y, c.z + dl.z);
  }
  return g;
}
const plateGeo = () => new THREE.PlaneGeometry(0.52, 0.12);

// ---- the lower body: a section with a domed top, a shoulder crease and tumblehome; arches cut up round the wheels
function lowerBody(m, t, x0, x1, nSt, nSec, lowKeys, botKeys, opts = {}) {
  const L = t.L, rows = [], archR = t.R * 1.12, archY = t.R;
  const st0 = []; for (let i = 0; i <= nSt; i++) { const u = i / nSt; st0.push(x0 + (x1 - x0) * (0.5 - 0.5 * Math.cos(Math.PI * u))); }
  const ak = opts.archK ?? 6; for (const a of t.axles) for (let k = -ak; k <= ak; k++) { const xf = a + k / ak * archR / L; if (xf > x0 && xf < x1) st0.push(xf); }
  st0.sort((a, b) => a - b); const st = st0.filter((s, i) => i === 0 || s - st0[i - 1] > 1e-4);
  for (const xf of st) {
    const hw = Math.max(opts.plan ? opts.plan(xf) : halfW(t, xf), 0.004);
    let top = interp(lowKeys, xf), bot = interp(botKeys, xf); const sill = bot;
    for (const a of t.axles) { const dx = (xf - a) * L; if (Math.abs(dx) < archR) bot = Math.max(bot, archY + Math.sqrt(archR * archR - dx * dx)); }
    bot = Math.min(bot, top - 0.04);
    const yc = (top + bot) / 2, hh = (top - bot) / 2, row = [];
    for (let j = 0; j < nSec; j++) {
      const th = j / nSec * Math.PI * 2, c = Math.cos(th), s = Math.sin(th);
      const n = s >= 0 ? 7 : 4;
      let z = hw * se(c, n), y = yc + hh * se(s, n);
      const k = (y - sill) / Math.max(0.01, top - sill);
      // the shoulder crease (a sharp little bulge at 70 % of the height) and tumblehome above it
      z *= 1 + 0.022 * Math.exp(-Math.pow((k - 0.70) / 0.07, 2)) + 0.012 * Math.exp(-Math.pow((k - 0.40) / 0.2, 2)) - 0.045 * Math.pow(Math.max(0, k - 0.74) / 0.26, 1.6);
      let part = opts.part ?? PART.paint; const ao = s < -0.2 ? 0.35 : 1;
      if (opts.part == null && y < sill + 0.10 && (t.cladding || xf < 0.05 || xf > 0.95)) part = PART.trim;
      if (opts.part == null && t.cladding && y < sill + 0.22) part = PART.trim;
      row.push([(xf - 0.5) * L, y, z, part, ao]);
    }
    rows.push(row);
  }
  m.grid(rows, true, true); m.cap(rows[0], false); m.cap(rows[rows.length - 1], true);
}

// ---- the greenhouse: glass, pillars, roof (detail: 1 near, 0 far)
const TALL = ['bus', 'schoolbus', 'lorry', 'van', 'ambulance', 'firetruck', 'boxtruck'];
function greenhouse(m, t, nSt, detail) {
  const L = t.L, [g0, g1] = t.gh, rows = [], tall = TALL.includes(t.key);
  for (let i = 0; i <= nSt; i++) {
    const xf = g0 + (g1 - g0) * i / nSt, hw = halfW(t, xf);
    const yb = interp(t.low, xf) - 0.03, yt = Math.max(yb + 0.002, interp(t.roof, xf));
    const hwb = hw * (tall ? 0.97 : 0.88), hwt = hw * (tall ? 0.95 : 0.72);
    const inRoof = xf >= t.roofPanel[0] && xf <= t.roofPanel[1];
    let pillar = false;
    if (t.bPillar === 'bus') { const xm = (xf - g0) * L; pillar = (xm % 1.45) < 0.12; }
    else for (const [a, b] of t.bPillar) if (xf >= a && xf <= b) pillar = true;
    const h = yt - yb, r = Math.min(0.09, h * 0.4), side = pillar ? PART.trim : PART.glass, pts = [];
    pts.push([-hwb, yb, PART.trim]);
    const nS = detail ? 3 : 1;
    pts.push([-(hwb - (hwb - hwt) * 0.03), yb + h * 0.03, side]);
    for (let k = 1; k <= nS; k++) { const f = 0.03 + 0.97 * k / (nS + 1); pts.push([-(hwb - (hwb - hwt) * f), yb + (h - r) * f, side]); }
    const nArc = detail ? 6 : 2;
    for (let k = 0; k <= nArc; k++) { const a = Math.PI - k / nArc * Math.PI / 2, cx = -(hwt - r), cy = yt - r; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a), (detail ? k <= 2 : k <= 1) ? PART.paint : (inRoof ? PART.paint : PART.glass)]); }
    const nR = detail ? 4 : 2;
    for (let k = 1; k < nR; k++) { const z = -(hwt - r) + 2 * (hwt - r) * k / nR; pts.push([z, yt + (tall ? 0 : 0.014 * Math.sin(Math.PI * k / nR)), inRoof ? PART.paint : PART.glass]); }
    for (let k = 0; k <= nArc; k++) { const a = Math.PI / 2 - k / nArc * Math.PI / 2, cx = hwt - r, cy = yt - r; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a), (detail ? k >= nArc - 2 : k >= nArc - 1) ? PART.paint : (inRoof ? PART.paint : PART.glass)]); }
    for (let k = nS; k >= 1; k--) { const f = 0.03 + 0.97 * k / (nS + 1); pts.push([hwb - (hwb - hwt) * f, yb + (h - r) * f, side]); }
    pts.push([hwb - (hwb - hwt) * 0.03, yb + h * 0.03, side]);
    pts.push([hwb, yb, PART.trim]);
    rows.push(pts.map(([z, y, part]) => [(xf - 0.5) * L, y, z, part, 1]));
  }
  m.grid(rows, false, false);
}

// ---- the wheels: one wheel, axle along z, outer face toward +z
export function wheelGeometry(t, detail = 1) {
  const m = new Mesh(), R = t.R, w = t.tw, seg = detail ? 30 : 10, kind = t.wheel || 'alloy5';
  const ri = R * (kind === 'truck' ? 0.70 : kind === 'moto' ? 0.78 : 0.66);
  // the tyre: bead, a bulged sidewall, shoulders, a tread with three grooves
  const prof = [], sh = Math.min(0.05, w * 0.25);
  prof.push([ri, -w * 0.42]);
  for (let k = 1; k <= 4; k++) { const f = k / 5; prof.push([ri + (R - sh - ri) * f, -w / 2 - 0.012 * Math.sin(Math.PI * f)]); }
  for (let k = 0; k <= 3; k++) { const a = -Math.PI / 2 + k / 3 * Math.PI / 2; prof.push([R - sh + sh * Math.cos(a), -w / 2 + sh + sh * Math.sin(a)]); }
  if (detail) for (const g of [-0.25, 0, 0.25]) { const z = g * w; prof.push([R, z - 0.012], [R - 0.008, z - 0.008], [R - 0.008, z + 0.008], [R, z + 0.012]); }
  for (let k = 0; k <= 3; k++) { const a = k / 3 * Math.PI / 2; prof.push([R - sh + sh * Math.cos(a), w / 2 - sh + sh * Math.sin(a)]); }
  for (let k = 4; k >= 1; k--) { const f = k / 5; prof.push([ri + (R - sh - ri) * f, w / 2 + 0.012 * Math.sin(Math.PI * f)]); }
  prof.push([ri, w * 0.42]);
  m.add(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), seg), PART.tyre, trs(0, 0, 0, Math.PI / 2, 0, 0));
  const face = w * 0.42;
  m.add(new THREE.CylinderGeometry(ri, ri, w * 0.8, seg, 1, true), PART.steel, trs(0, 0, 0, Math.PI / 2, 0, 0), 0.4);
  if (kind !== 'moto') m.add(new THREE.CylinderGeometry(ri * 0.82, ri * 0.82, 0.03, seg, 1), PART.steel, trs(0, 0, face - 0.10, Math.PI / 2, 0, 0), 0.6);
  const rimPart = kind === 'steel' || kind === 'truck' ? PART.steel : PART.alloy;
  m.add(new THREE.TorusGeometry(ri - 0.01, 0.018, 6, seg), rimPart, trs(0, 0, face - 0.006));
  if (kind === 'alloy5' || kind === 'alloy10' || kind === 'moto') {
    const n = kind === 'alloy5' ? 5 : kind === 'alloy10' ? 10 : 6, sw = kind === 'alloy5' ? 0.05 : 0.026;
    m.add(new THREE.CylinderGeometry(R * 0.16, R * 0.19, 0.06, 14, 1), PART.alloy, trs(0, 0, face - 0.03, Math.PI / 2, 0, 0));
    m.add(new THREE.CircleGeometry(R * 0.08, 12), PART.chrome, trs(0, 0, face + 0.002));
    for (let k = 0; k < n && detail; k++) {
      const a = k / n * Math.PI * 2, rr = (ri + R * 0.16) / 2;
      m.add(roundedBox(ri - R * 0.15, sw, 0.04, 0.01, 1), PART.alloy, trs(Math.cos(a) * rr, Math.sin(a) * rr, face - 0.035, 0, 0, a));
      if (kind === 'alloy5') m.add(roundedBox(ri - R * 0.15, sw * 0.6, 0.03, 0.008, 1), PART.alloy, trs(Math.cos(a + 0.3) * rr, Math.sin(a + 0.3) * rr, face - 0.04, 0, 0, a + 0.3));
    }
  } else {   // steel: a dished disc with ventilation holes and a hubcap; truck: deep dish, eight lug nuts
    m.add(new THREE.CylinderGeometry(ri - 0.01, ri * 0.7, 0.05, seg, 1), PART.steel, trs(0, 0, face - 0.04, Math.PI / 2, 0, 0), 0.8);
    if (detail) for (let k = 0; k < (kind === 'truck' ? 8 : 6); k++) {
      const a = k / (kind === 'truck' ? 8 : 6) * Math.PI * 2, rr = kind === 'truck' ? R * 0.24 : ri * 0.72;
      if (kind === 'truck') m.add(new THREE.CylinderGeometry(0.018, 0.018, 0.04, 6), PART.chrome, trs(Math.cos(a) * rr, Math.sin(a) * rr, face - 0.005, Math.PI / 2, 0, 0));
      else m.add(new THREE.CircleGeometry(0.035, 8), PART.trim, trs(Math.cos(a) * rr, Math.sin(a) * rr, face - 0.012), 0.4);
    }
    m.add(new THREE.SphereGeometry(kind === 'truck' ? R * 0.18 : R * 0.33, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), kind === 'truck' ? PART.steel : PART.chrome, trs(0, 0, face - 0.03, Math.PI / 2, 0, 0, 1, 0.35, 1));
  }
  return m.build();
}

// ---- the seated figure (a driver, or a rider): hip point at the origin, facing +x; shirt in the instance's paint
export function driverGeometry() {
  const m = new Mesh();
  m.add(roundedBox(0.46, 0.15, 0.36, 0.06, 2), PART.dash, trs(0.17, 0.03, 0));             // thighs on the seat
  for (const s of [-1, 1]) m.add(roundedBox(0.13, 0.42, 0.13, 0.05, 1), PART.dash, trs(0.42, -0.17, s * 0.1, 0, 0, 0.25));   // shins
  m.add(roundedBox(0.24, 0.52, 0.38, 0.09, 2), PART.shirt, trs(-0.06, 0.32, 0, 0, 0, -0.12));   // torso, leaning back a little
  for (const s of [-1, 1]) {   // arms out to the wheel
    m.add(roundedBox(0.30, 0.09, 0.09, 0.04, 1), PART.shirt, trs(0.07, 0.40, s * 0.21, 0, 0, -0.55));
    m.add(roundedBox(0.30, 0.08, 0.08, 0.035, 1), PART.shirt, trs(0.28, 0.36, s * 0.18, 0, 0, 0.15));
    m.add(new THREE.SphereGeometry(0.045, 8, 6), PART.skin, trs(0.43, 0.38, s * 0.17));
  }
  m.add(new THREE.CylinderGeometry(0.05, 0.055, 0.08, 8), PART.skin, trs(-0.08, 0.62, 0));   // neck
  m.add(new THREE.SphereGeometry(0.105, 14, 10), PART.skin, trs(-0.07, 0.75, 0, 0, 0, 0, 1, 1.15, 0.92));   // head
  m.add(new THREE.SphereGeometry(0.112, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), PART.hair, trs(-0.09, 0.775, 0, 0, 0, 0.35, 1, 1.08, 0.95));
  return m.build();
}

// ---- a whole body (near: detail 1, the glass separate; far: detail 0, glass in, wheels baked) → { body, glass }
export function carGeometry(t, detail = 1) {
  if (t.moto) return motoGeometry(t, detail);
  const m = new Mesh(), L = t.L, W = t.W, nSt = detail ? 56 : 10, nSec = detail ? 34 : 8, tall = TALL.includes(t.key);
  if (t.box) {   // a cab and a body behind it
    const [bx0, bx1, by0, by1] = t.box, cx = (t.cab[0] + t.cab[1]) / 2, ch = (t.cab[1] - t.cab[0]) / 2;
    lowerBody(m, t, t.cab[0], t.cab[1], Math.round(nSt * 0.5), nSec, t.low, t.bot, { archK: detail ? 6 : 1, plan: xf => t.W / 2 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs((xf - cx) / ch), 8)), 1 / 8) });
    const boxPart = t.key === 'firetruck' ? PART.paint : PART.white;
    m.add(roundedBox((bx1 - bx0) * L, by1 - by0, W, 0.07, detail ? 2 : 1), boxPart, trs(((bx0 + bx1) / 2 - 0.5) * L, (by0 + by1) / 2, 0));
    m.add(new THREE.BoxGeometry((bx1 - bx0) * L, 0.22, W * 0.7), PART.trim, trs(((bx0 + bx1) / 2 - 0.5) * L, by0 - 0.1, 0), 0.5);
    m.add(roundedBox(0.18, 0.16, W * 0.96, 0.03, 1), PART.trim, trs(-0.5 * L + 0.05, by0 + 0.02, 0));
    if (detail) {
      m.add(new THREE.BoxGeometry(0.03, by1 - by0 - 0.2, 0.025), PART.trim, trs(-0.5 * L - 0.005, (by0 + by1) / 2, 0));   // rear doors' seam
      for (const s of [-1, 1]) m.add(new THREE.BoxGeometry(0.04, by1 - by0 - 0.3, 0.04), PART.chrome, trs(-0.5 * L - 0.01, (by0 + by1) / 2, s * W * 0.3));
      for (let x = bx0 * L + 0.6; x < bx1 * L - 0.4; x += 1.2) for (const s of [-1, 1]) m.add(new THREE.BoxGeometry(0.03, 0.05, 0.03), PART.trim, trs(x - 0.5 * L, by1 - 0.06, s * (W / 2 + 0.005)));
    }
    if (t.key === 'firetruck') {   // lockers, a ladder on top
      if (detail) for (let k = 0; k < 4; k++) for (const s of [-1, 1]) m.add(new THREE.BoxGeometry(1.4, 0.5, 0.02), PART.trim, trs((0.08 + k * 0.17 - 0.5) * L + 0.7, 0.9, s * (W / 2 + 0.006)), 0.8);
      for (const z of [-0.45, 0.45]) m.add(new THREE.BoxGeometry((bx1 - bx0) * L * 0.95, 0.06, 0.06), PART.chrome, trs(((bx0 + bx1) / 2 - 0.5) * L, by1 + 0.25, z));
      for (let x = bx0 * L + 0.3; x < bx1 * L; x += 0.45) m.add(new THREE.BoxGeometry(0.04, 0.04, 0.9), PART.chrome, trs(x - 0.5 * L, by1 + 0.25, 0));
    }
  } else lowerBody(m, t, 0, 1, nSt, nSec, t.low, t.bot, { archK: detail ? 6 : 1 });
  // the greenhouse; near the camera its glass becomes its own transparent mesh
  const gm = new Mesh(); greenhouse(gm, t, detail ? 34 : 6, detail);
  const glass = detail ? gm.split() : null;
  appendMesh(m, gm);
  // arch liners (dark between the wheels so you cannot see through) and lips
  for (const a of t.axles) {
    m.add(new THREE.BoxGeometry(t.R * 2.25, t.R * 0.9, W - 2 * t.tw - 0.16), PART.trim, trs((a - 0.5) * L, t.R * 1.35, 0), 0.15);
    if (detail) for (const s of [-1, 1]) m.add(new THREE.TorusGeometry(t.R * 1.12, 0.04, 6, 22, Math.PI), t.cladding || tall ? PART.trim : PART.paint, trs((a - 0.5) * L, t.R, s * (halfW(t, a) - 0.012), 0, 0, 0, 1, 1, 0.5));
  }
  if (!detail) for (const a of t.axles) for (const s of [-1, 1]) {   // baked wheels for the far level
    m.add(new THREE.CylinderGeometry(t.R, t.R, t.tw, 8, 1, true), PART.tyre, trs((a - 0.5) * L, t.R, s * (W / 2 - t.tw / 2 - 0.06), Math.PI / 2, 0, 0));
    m.add(new THREE.CircleGeometry(t.R * 0.62, 8), PART.alloy, trs((a - 0.5) * L, t.R, s * (W / 2 - 0.06), 0, s > 0 ? 0 : Math.PI, 0));
  }
  details(m, t, detail, tall);
  if (detail) interior(m, t);
  return { body: m.build(), glass: glass ? glassBuild(glass) : null };
}
function appendMesh(m, o) { const base = m.p.length / 3; for (let i = 0; i < o.part.length; i++) m.v(o.p[i * 3], o.p[i * 3 + 1], o.p[i * 3 + 2], o.part[i], o.ao[i], o.uv[i * 2], o.uv[i * 2 + 1]); for (const k of o.idx) m.idx.push(base + k); }
function glassBuild(gm) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(gm.p, 3)); g.setIndex(gm.idx); g.computeVertexNormals(); g.computeBoundingSphere(); return g; }
export function bodyGeometry(t, detail = 1) { return carGeometry(t, detail).body; }   // (the old name)

// lamps, grille, bumpers, plates, mirrors, handles, shut lines, wipers, exhaust, liveries, signs and bars
function details(m, t, detail, tall) {
  const L = t.L, W = t.W, nose = (endX(t, 0.05, 1) - 0.5) * L, tail = (endX(t, 0.05, 0) - 0.5) * L;
  const frontY = tall ? (t.key === 'bus' ? 0.75 : interp(t.low, 0.99) - 0.22) : interp(t.low, 0.99) - 0.13, rearY = tall ? 1.0 : interp(t.low, 0.01) - 0.12;
  const bot = interp(t.bot, 0.5), lamp = () => detail ? new THREE.SphereGeometry(1, 8, 6) : new THREE.BoxGeometry(1.6, 1.6, 1.6);
  const hz = W / 2 - (tall ? 0.30 : 0.27);
  for (const s of [-1, 1]) {
    const fx = (endX(t, hz, 1) - 0.5) * L - 0.04, ry = s * (tall ? 0 : 0.32);
    if (t.lamps === 'round') {   // the older car: round lamps in chrome rings
      m.add(new THREE.CylinderGeometry(0.085, 0.085, 0.05, 18), PART.head, trs(fx + 0.01, frontY, s * hz, 0, 0, Math.PI / 2));
      if (detail) m.add(new THREE.TorusGeometry(0.09, 0.014, 6, 18), PART.chrome, trs(fx + 0.035, frontY, s * hz, 0, Math.PI / 2, 0));
    } else {   // a shaped cluster: a lens over a chrome reflector, set into the corner
      if (detail) m.add(roundedBox(0.05, 0.09, tall ? 0.24 : 0.30, 0.02, 1), PART.chrome, trs(fx - 0.03, frontY, s * hz, 0, ry, 0));
      m.add(roundedBox(0.08, tall ? 0.15 : 0.11, tall ? 0.28 : 0.36, 0.035, detail ? 2 : 1), PART.head, trs(fx, frontY, s * hz, 0, ry, 0));
    }
    const iz = Math.min(hz + (tall ? 0.14 : 0.2), W / 2 - 0.04), ix = (endX(t, iz, 1) - 0.5) * L - 0.03;
    m.add(lamp(), s < 0 ? PART.indL : PART.indR, trs(ix, frontY - (tall ? 0.12 : 0.02), s * iz, 0, ry * 1.6, 0, 0.035, 0.035, 0.07));
    const tz = W / 2 - (tall ? 0.16 : 0.26), tx = (endX(t, tz, 0) - 0.5) * L + 0.045, ty = tall ? 0.95 : rearY;
    m.add(roundedBox(0.07, tall ? 0.40 : 0.12, tall ? 0.16 : 0.34, 0.03, detail ? 2 : 1), PART.tail, trs(tx, ty, s * tz, 0, -s * (tall ? 0 : 0.30), 0));
    if (!tall && detail) m.add(roundedBox(0.26, 0.10, 0.05, 0.02, 1), PART.tail, trs(tx + 0.14, ty, s * (halfW(t, 0.04) - 0.015), 0, -s * 0.12, 0));
    m.add(lamp(), s < 0 ? PART.indL : PART.indR, trs(tx + 0.005, ty - (tall ? 0.3 : 0.1), s * tz, 0, 0, 0, 0.035, 0.03, 0.07));
    if (!detail) continue;
    if (!['bus', 'schoolbus'].includes(t.key)) {   // a mirror on a stalk, its glass facing back
      const mxf = t.gh[1] - (tall ? 0.03 : 0.07), mx = (mxf - 0.5) * L, my = interp(t.low, mxf) + (tall ? 0.45 : 0.12), mz = halfW(t, mxf) * (tall ? 0.97 : 0.9);
      m.add(new THREE.BoxGeometry(0.05, 0.04, 0.16), PART.trim, trs(mx, my - 0.03, s * (mz + 0.07)));
      m.add(roundedBox(0.11, tall ? 0.28 : 0.13, tall ? 0.16 : 0.21, 0.04, 2), tall ? PART.trim : PART.paint, trs(mx - 0.03, my, s * (mz + 0.21)));
      m.add(new THREE.PlaneGeometry(tall ? 0.14 : 0.18, tall ? 0.24 : 0.10), PART.chrome, trs(mx - 0.09, my, s * (mz + 0.21), 0, -Math.PI / 2, 0));
    } else {
      m.add(new THREE.BoxGeometry(0.06, 0.04, 0.30), PART.trim, trs(L / 2 - 0.1, 2.2, s * (W / 2 + 0.13)));
      m.add(roundedBox(0.08, 0.36, 0.16, 0.03, 1), PART.trim, trs(L / 2 - 0.05, 2.0, s * (W / 2 + 0.27)));
    }
    for (const xf of t.doors) {   // door shut lines
      const z = halfW(t, xf), top = interp(t.low, xf) - 0.04, b0 = interp(t.bot, xf) + 0.1;
      m.add(new THREE.BoxGeometry(0.012, top - b0, 0.01), PART.trim, trs((xf - 0.5) * L, (top + b0) / 2, s * (z * 1.012 + 0.006)), 0.5);
    }
    for (let k = 0; k + 1 < t.doors.length; k++) {   // door handles
      const xf = t.doors[k + 1] - 0.03, z = halfW(t, xf), y = interp(t.low, xf) - 0.12;
      m.add(roundedBox(0.14, 0.03, 0.03, 0.012, 1), PART.chrome, trs((xf - 0.5) * L, y, s * (z * 1.01 + 0.012)));
    }
    if (t.livery) {   // liveries on both sides, reading front to back
      const [x0, x1, y0, y1] = t.livery, g = new THREE.PlaneGeometry((x1 - x0) * L, y1 - y0);
      const zs = s * ((t.box ? W / 2 : halfW(t, (x0 + x1) / 2) * 1.022) + 0.03);
      m.add(g, PART.decal, trs(((x0 + x1) / 2 - 0.5) * L, (y0 + y1) / 2, zs, 0, s > 0 ? 0 : Math.PI, 0));
    }
  }
  // grille (with depth), bumpers, plates
  const gy = t.key === 'bus' ? 0.6 : frontY - (tall ? 0.15 : 0.05), gw = tall ? W * 0.55 : W * 0.42, gh = t.grille === 'bars' ? (tall ? 0.45 : 0.28) : 0.16;
  if (t.grille !== 'none') {
    m.add(new THREE.BoxGeometry(0.05, gh, gw), PART.mesh, trs(nose - 0.005, gy, 0), 0.4);
    if (detail) {
      const frame = t.grille === 'chrome' || t.bumper === 'chrome' ? PART.chrome : PART.trim;
      for (const sy of [-1, 1]) m.add(roundedBox(0.03, 0.025, gw + 0.03, 0.01, 1), frame, trs(nose + 0.02, gy + sy * gh / 2, 0));
      for (const sz of [-1, 1]) m.add(roundedBox(0.03, gh + 0.03, 0.025, 0.01, 1), frame, trs(nose + 0.02, gy, sz * gw / 2));
      const nb = t.grille === 'slats' ? 2 : 3; for (let k = 1; k <= nb; k++) m.add(new THREE.BoxGeometry(0.02, 0.018, gw), frame, trs(nose + 0.012, gy - gh / 2 + gh * k / (nb + 1), 0));
    }
  }
  const bp = t.bumper === 'chrome' ? PART.chrome : t.bumper === 'black' ? PART.trim : PART.paint;
  const fby = interp(t.bot, 0.97) + 0.09, rby = interp(t.bot, 0.03) + 0.09;
  const bwF = t.box ? W * 0.96 : halfW(t, 0.985) * 1.96, bwR = t.box ? W * 0.96 : halfW(t, 0.015) * 1.96;
  m.add(roundedBox(0.2, 0.16, bwF, 0.075, detail ? 2 : 1), bp, trs(nose - 0.08, fby, 0));
  m.add(roundedBox(0.2, 0.16, bwR, 0.075, detail ? 2 : 1), bp, trs(tail + 0.08, rby, 0));
  if (detail) {
    m.add(new THREE.BoxGeometry(0.12, 0.05, bwF * 0.85), PART.trim, trs(nose - 0.09, fby - 0.1, 0), 0.6);
    m.add(new THREE.BoxGeometry(0.12, 0.05, bwR * 0.85), PART.trim, trs(tail + 0.09, rby - 0.1, 0), 0.6);
    m.add(plateGeo(), PART.plate, trs(nose + 0.025, fby + 0.01, 0, 0, Math.PI / 2, 0));
    m.add(plateGeo(), PART.plate, trs(tail - 0.025, tall ? 0.72 : rby + 0.17, 0, 0, -Math.PI / 2, 0));
    m.add(new THREE.CylinderGeometry(0.035, 0.035, 0.18, 10, 1, true), PART.chrome, trs(tail + 0.12, bot + 0.04, W * 0.28, 0, 0, Math.PI / 2));   // exhaust
    if (!tall || t.box) for (const s of [-0.25, 0.25]) { const xf = t.gh[1] - 0.012; m.add(new THREE.BoxGeometry(0.02, 0.015, W * 0.34), PART.trim, trs((xf - 0.5) * L - 0.02, interp(t.low, xf) + 0.01, s * W, 0, s > 0 ? 0.35 : -0.35, 0.3)); }   // wipers
    if (!tall) {   // the bonnet's front shut line and the fuel filler
      m.add(new THREE.BoxGeometry(0.01, 0.01, W * 0.82), PART.trim, trs((0.965 - 0.5) * L, interp(t.low, 0.965) + 0.003, 0));
      m.add(new THREE.CylinderGeometry(0.08, 0.08, 0.01, 14), PART.trim, trs((0.15 - 0.5) * L, interp(t.low, 0.15) - 0.12, halfW(t, 0.15) * 1.005 + 0.004, Math.PI / 2, 0, 0), 0.6);
    }
  }
  if (t.bed) {
    const [b0, b1] = t.bed, top = interp(t.low, 0.2);
    m.add(new THREE.BoxGeometry((b1 - b0) * L, 0.02, W - 0.2), PART.trim, trs(((b0 + b1) / 2 - 0.5) * L, top + 0.004, 0), 0.4);
    m.add(new THREE.BoxGeometry(0.06, 0.02, W - 0.2), PART.chrome, trs((b0 - 0.5) * L + 0.03, top + 0.01, 0));
  }
  if (t.roofRails) for (const s of [-1, 1]) m.add(roundedBox((t.roofPanel[1] - t.roofPanel[0]) * L, 0.04, 0.04, 0.015, 1), PART.chrome, trs(((t.roofPanel[0] + t.roofPanel[1]) / 2 - 0.5) * L, t.H + 0.02, s * (halfW(t, 0.4) * 0.6)));
  if (t.sign) m.add(roundedBox(0.28, 0.2, 0.9, 0.05, detail ? 2 : 1), PART.sign, trs(((t.roofPanel[0] + t.roofPanel[1]) / 2 - 0.5) * L, t.H + 0.1, 0));
  if (t.lightbar) {   // red/blue (police), red (ambulance, fire): the flashing is the shader's
    const x = (t.box ? (t.cab[0] + t.cab[1]) / 2 + 0.02 : (t.roofPanel[0] + t.roofPanel[1]) / 2) - 0.5, y = t.box ? interp(t.roof, (t.cab[0] + t.cab[1]) / 2 + 0.02) : t.H, len = t.box ? W * 0.85 : 1.15;
    m.add(roundedBox(0.28, 0.1, len / 2, 0.04, detail ? 2 : 1), PART.barR, trs(x * L, y + 0.06, -len / 4));
    m.add(roundedBox(0.28, 0.1, len / 2, 0.04, detail ? 2 : 1), t.lightbar === 'police' ? PART.barB : PART.barR, trs(x * L, y + 0.06, len / 4));
    if (t.box && detail) for (const s of [-1, 1]) m.add(roundedBox(0.12, 0.12, 0.12, 0.03, 1), PART.barR, trs(-0.5 * L + 0.1, t.box[3] - 0.1, s * (W / 2 - 0.1)));
  }
  if (t.pushBar && detail) m.add(roundedBox(0.08, 0.35, W * 0.55, 0.03, 1), PART.trim, trs(nose + 0.12, fby + 0.1, 0));
  if (t.busDoors && detail) {
    m.add(new THREE.BoxGeometry(1.1, 2.0, 0.02), PART.trim, trs(L / 2 - 1.2, 1.35, W / 2 + 0.006));
    if (t.key === 'bus') m.add(new THREE.BoxGeometry(1.1, 2.0, 0.02), PART.trim, trs(-0.5, 1.35, W / 2 + 0.006));
    m.add(new THREE.BoxGeometry(0.02, 0.22, W * 0.7), PART.sign, trs(L / 2 - 0.02, interp(t.roof, 0.99) - 0.2, 0));
  }
  if (t.key === 'schoolbus' && detail) {   // the black rub rails and the stop arm
    for (const y of [0.85, 1.25, 1.75]) for (const s of [-1, 1]) m.add(new THREE.BoxGeometry(L * 0.85, 0.05, 0.02), PART.trim, trs(-0.06 * L, y, s * (W / 2 + 0.008)));
    m.add(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 8), PART.barR, trs(L * 0.3, 1.6, -(W / 2 + 0.06), Math.PI / 2, 0, Math.PI / 8));
  }
}
// the cabin you see through the glass: dashboard, steering wheel, seats
function interior(m, t) {
  if (t.gh[1] - t.gh[0] < 0.05) return;
  const L = t.L, W = t.W, xs = (t.gh[1] - 0.5) * L - 0.35, belt = interp(t.low, t.gh[1] - 0.05), [sx, sy] = t.seat, seatX = (sx - 0.5) * L;
  const iw = Math.min(W * 0.84, 2.0), dz = -W * 0.21;
  m.add(roundedBox(0.5, 0.22, iw, 0.06, 2), PART.dash, trs(xs - 0.05, belt - 0.08, 0), 0.6);
  m.add(new THREE.TorusGeometry(0.18, 0.022, 8, 22), PART.dash, trs(seatX + 0.48, sy + 0.38, dz, 0, Math.PI / 2, 0.45), 0.6);
  m.add(new THREE.CylinderGeometry(0.025, 0.025, 0.3, 6), PART.dash, trs(seatX + 0.58, sy + 0.33, dz, 0, 0, 1.1), 0.6);
  for (const s of [-1, 1]) {
    m.add(roundedBox(0.5, 0.14, 0.5, 0.06, 2), PART.seat, trs(seatX + 0.05, sy - 0.05, s * Math.abs(dz)), 0.7);
    m.add(roundedBox(0.14, 0.66, 0.5, 0.06, 2), PART.seat, trs(seatX - 0.25, sy + 0.28, s * Math.abs(dz), 0, 0, -0.18), 0.7);
    m.add(roundedBox(0.1, 0.18, 0.3, 0.05, 1), PART.seat, trs(seatX - 0.32, sy + 0.70, s * Math.abs(dz), 0, 0, -0.18), 0.7);
  }
  if (t.gh[1] - t.gh[0] > 0.3 && !t.box && !['bus', 'schoolbus', 'van'].includes(t.key)) {   // the back bench
    const bx = seatX - 0.95;
    if ((bx / L + 0.5) > t.gh[0] + 0.05) { m.add(roundedBox(0.5, 0.14, iw * 0.9, 0.06, 2), PART.seat, trs(bx, sy - 0.05, 0), 0.6); m.add(roundedBox(0.14, 0.6, iw * 0.9, 0.06, 2), PART.seat, trs(bx - 0.28, sy + 0.25, 0, 0, 0, -0.2), 0.6); }
  }
  if (['bus', 'schoolbus'].includes(t.key)) for (let x = -L / 2 + 1.0; x < L / 2 - 2.2; x += 0.85) for (const s of [-1, 1]) {
    m.add(roundedBox(0.45, 0.12, 0.9, 0.04, 1), PART.seat, trs(x, 0.95, s * 0.6), 0.6); m.add(roundedBox(0.1, 0.55, 0.9, 0.04, 1), PART.seat, trs(x - 0.22, 1.25, s * 0.6), 0.6);
  }
}
// the motorcycle: a frame, tank, seat, forks, bars, lamps; its two wheels are instanced as for cars
function motoGeometry(t, detail) {
  const m = new Mesh(), L = t.L, R = t.R, fx = (t.axles[1] - 0.5) * L, rx = (t.axles[0] - 0.5) * L;
  m.add(roundedBox(0.55, 0.26, 0.32, 0.1, detail ? 3 : 1), PART.paint, trs(0.12, 0.92, 0, 0, 0, -0.08));
  m.add(roundedBox(0.62, 0.1, 0.28, 0.05, 2), PART.dash, trs(-0.32, 0.86, 0, 0, 0, 0.05));
  m.add(roundedBox(0.5, 0.32, 0.26, 0.06, 2), PART.steel, trs(-0.02, 0.55, 0));
  m.add(roundedBox(0.45, 0.12, 0.2, 0.05, 2), PART.paint, trs(-0.68, 0.86, 0, 0, 0, 0.2));
  for (const s of [-1, 1]) m.add(new THREE.CylinderGeometry(0.022, 0.022, 0.78, 8), PART.chrome, trs(fx - 0.17, R + 0.36, s * 0.09, 0, 0, 0.42));
  m.add(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 8), PART.trim, trs(rx * 0.5, R + 0.05, 0.1, 0, 0, Math.PI / 2 + 0.15));
  m.add(new THREE.CylinderGeometry(0.018, 0.018, 0.68, 8), PART.trim, trs(fx - 0.33, 1.08, 0, Math.PI / 2, 0, 0));
  m.add(new THREE.SphereGeometry(0.09, 12, 8), PART.head, trs(fx - 0.18, 0.98, 0, 0, 0, 0, 0.7, 1, 1));
  m.add(roundedBox(0.06, 0.06, 0.14, 0.02, 1), PART.tail, trs(-L / 2 + 0.15, 0.82, 0));
  for (const s of [-1, 1]) { m.add(new THREE.SphereGeometry(0.03, 6, 4), s < 0 ? PART.indL : PART.indR, trs(fx - 0.2, 0.95, s * 0.16)); m.add(new THREE.SphereGeometry(0.03, 6, 4), s < 0 ? PART.indL : PART.indR, trs(-L / 2 + 0.2, 0.82, s * 0.12)); }
  m.add(new THREE.CylinderGeometry(0.04, 0.03, 0.5, 8), PART.chrome, trs(-0.4, 0.42, 0.16, 0, 0, Math.PI / 2 - 0.15));
  m.add(new THREE.TorusGeometry(R * 1.05, 0.03, 4, 16, Math.PI * 0.9), PART.paint, trs(fx, R, 0, 0, 0, 0.2));
  if (detail) m.add(plateGeo().scale(0.5, 0.9, 1), PART.plate, trs(-L / 2 + 0.07, 0.66, 0, 0, -Math.PI / 2, 0));
  if (!detail) for (const a of t.axles) m.add(new THREE.CylinderGeometry(R, R, 0.12, 8), PART.tyre, trs((a - 0.5) * L, R, 0, Math.PI / 2, 0, 0));
  return { body: m.build(), glass: null };
}

// ---- the materials: one physical material for every opaque part, and the glass
export const carUniforms = { uTime: { value: 0 } };
export function carMaterial(envMap) {
  const mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.06, envMap: envMap || null, envMapIntensity: 1.0, map: atlasTexture() });
  mat.onBeforeCompile = sh => {
    sh.uniforms.uTime = carUniforms.uTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float part;\nattribute vec4 paint;\nattribute vec4 lamp;\nattribute vec4 vary;\nvarying float vPart;\nvarying vec4 vPaint;\nvarying vec4 vLamp;\nvarying vec4 vVary;\nvarying vec2 vUv2;\nvarying float vLy;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPart = part; vPaint = paint; vLamp = lamp; vVary = vary; vUv2 = uv; vLy = position.y;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nvarying float vPart;\nvarying vec4 vPaint;\nvarying vec4 vLamp;\nvarying vec4 vVary;\nvarying vec2 vUv2;\nvarying float vLy;\nvec3 cEmis; float cRough; float cMetal; float cCoat;')
      .replace('#include <map_fragment>', '')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float pp = vPart; vec3 pc; cEmis = vec3(0.0); cCoat = 0.0;
        // the atlas, sampled outside the branches (inside them the mip level is undefined: the text turned to noise)
        float pli = floor(vVary.x + 0.5), lli = floor(vVary.y + 0.5);   // rounded: interpolated, they land a hair either side of the whole number and floor() flickered between rows
        vec3 plateC = texture2D(map, vec2((mod(pli, 8.0) + vUv2.x) / 8.0, 1.0 - (0.75 + (floor(pli / 8.0) + 1.0 - vUv2.y) * 0.0625)), 0.5).rgb;
        vec3 decalC = texture2D(map, vec2((mod(lli, 2.0) + vUv2.x) * 0.5, 1.0 - (floor(lli / 2.0) + 1.0 - vUv2.y) * 0.125), 0.5).rgb;
        float flash = vVary.w > 0.5 ? step(0.0, sin(uTime * 13.0)) : -1.0;
        if (pp < 0.5) { pc = vPaint.rgb; cMetal = vPaint.a > 0.5 ? 0.62 : 0.0; cRough = vPaint.a > 0.5 ? 0.32 : 0.38; cCoat = 1.0;
          float dirt = vVary.z * (1.0 - smoothstep(0.2, 0.95, vLy)); pc = mix(pc, vec3(0.16, 0.13, 0.09), dirt * 0.55); cCoat *= 1.0 - dirt; }
        else if (pp < 1.5) { pc = vec3(0.022); cRough = 0.62; cMetal = 0.0; }
        else if (pp < 2.5) { pc = vec3(0.02, 0.028, 0.035); cRough = 0.04; cMetal = 0.9; }
        else if (pp < 3.5) { pc = vec3(0.70, 0.71, 0.73); cRough = 0.12; cMetal = 1.0; }
        else if (pp < 4.5) { pc = vec3(0.72, 0.74, 0.77); cRough = 0.06; cMetal = 0.5; cCoat = 1.0; cEmis = vec3(1.0, 0.93, 0.78) * (vLamp.x * 6.0); }
        else if (pp < 5.5) { pc = vec3(0.30, 0.01, 0.01); cRough = 0.12; cMetal = 0.2; cCoat = 1.0; cEmis = vec3(1.0, 0.03, 0.02) * (vLamp.x * 1.2 + vLamp.y * 5.0); }
        else if (pp < 6.5) { pc = vec3(0.45, 0.22, 0.02); cRough = 0.2; cMetal = 0.2; cEmis = vec3(1.0, 0.42, 0.0) * (vLamp.z * 5.0); }
        else if (pp < 7.5) { pc = vec3(0.45, 0.22, 0.02); cRough = 0.2; cMetal = 0.2; cEmis = vec3(1.0, 0.42, 0.0) * (vLamp.w * 5.0); }
        else if (pp < 8.5) { pc = vec3(0.92, 0.88, 0.62); cRough = 0.4; cMetal = 0.0; cEmis = vec3(1.0, 0.8, 0.35) * (0.15 + vLamp.x * 2.5); }
        else if (pp < 9.5) { pc = plateC; cRough = 0.45; cMetal = 0.0; }
        else if (pp < 10.5) { pc = vec3(0.025); cRough = 0.88; cMetal = 0.0; }
        else if (pp < 11.5) { pc = vec3(0.86, 0.86, 0.84); cRough = 0.45; cMetal = 0.0; cCoat = 0.5; }
        else if (pp < 12.5) { pc = decalC; cRough = 0.4; cMetal = 0.0; cCoat = 0.8; }
        else if (pp < 13.5) { pc = vec3(0.035, 0.035, 0.04); cRough = 0.7; cMetal = 0.0; }
        else if (pp < 14.5) { pc = vec3(0.16, 0.15, 0.14); cRough = 0.95; cMetal = 0.0; }
        else if (pp < 15.5) { pc = vec3(0.5, 0.02, 0.02); cRough = 0.2; cMetal = 0.1; cEmis = vec3(1.0, 0.05, 0.03) * (flash > -0.5 ? flash * 6.0 : 0.2); }
        else if (pp < 16.5) { pc = vec3(0.02, 0.05, 0.5); cRough = 0.2; cMetal = 0.1; cEmis = vec3(0.1, 0.25, 1.0) * (flash > -0.5 ? (1.0 - flash) * 6.0 : 0.2); }
        else if (pp < 17.5) { pc = vec3(0.55, 0.56, 0.58); cRough = 0.28; cMetal = 0.9; cCoat = 0.6; }
        else if (pp < 18.5) { pc = vec3(0.12, 0.12, 0.13); cRough = 0.5; cMetal = 0.5; }
        else if (pp < 19.5) { pc = vec3(0.012); cRough = 0.8; cMetal = 0.2; }
        else if (pp < 20.5) { pc = mix(vec3(0.93, 0.74, 0.60), vec3(0.33, 0.20, 0.13), vVary.z); cRough = 0.7; cMetal = 0.0; }
        else if (pp < 21.5) { pc = vPaint.rgb; cRough = 0.85; cMetal = 0.0; }
        else { pc = mix(vec3(0.05, 0.035, 0.025), vec3(0.45, 0.33, 0.2), vVary.y); cRough = 0.8; cMetal = 0.0; }
        diffuseColor.rgb = pc * vColor;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = cRough;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = cMetal;')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat = cCoat;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += cEmis;');
  };
  mat.customProgramCacheKey = () => 'city-car-v2';
  return mat;
}
export function glassMaterial(envMap) {
  return new THREE.MeshPhysicalMaterial({ color: 0x0b1218, roughness: 0.04, metalness: 0.15, transparent: true, opacity: 0.55, envMap: envMap || null, envMapIntensity: 1.3, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.02 });
}
// the per-instance attributes the material needs, sized for `count` instances
export function instanceAttrs(geo, count) {
  const mk = () => { const a = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4); a.setUsage(THREE.DynamicDrawUsage); return a; };
  const paint = mk(), lamp = mk(), vary = mk();
  geo.setAttribute('paint', paint); geo.setAttribute('lamp', lamp); geo.setAttribute('vary', vary);
  return { paint, lamp, vary };
}
