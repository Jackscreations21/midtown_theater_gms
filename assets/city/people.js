// assets/city/people.js — THE CITY'S PEOPLE: a better people model for Midtown (a preview module: not wired into midtown.html yet).
//
// One realistic, skinned human (Quaternius's Universal Base Characters, CC0: two base bodies, a woman and a man, with a sculpted
// head, eyes, brows, hands with fingers, a 65-joint UE5-style skeleton) driven by Quaternius's Universal Animation Library clips
// (CC0, the same skeleton) and dressed in code: every person is made from a SEED — sex, age, height, build, skin, face, hair
// (11 styles, facial hair), clothes for the context (Florida summer, office, an evening at the theatre, uniforms: usher,
// stagehand blacks, police, waiter, bus driver), accessories (glasses, hats, bags). The clothes are painted by one shader on
// the body's own bind-pose coordinates (sleeves, hems, necklines, collars, belts, ties, prints) with real geometry where a
// silhouette needs it (skirts, hats, glasses, bags), so thousands differ for the cost of a few numbers each.
//
// LEVELS OF DETAIL (docs/city-people.md has the measured costs):
//   near  — makePerson(): a THREE.SkinnedMesh on the full 65-joint skeleton (fingers), three draws (the body; a per-person "kit"
//           of hair, eyes, brows, hats, glasses, bag, props; the tailored clothes — garments draped and cut by geometry at load,
//           see TAILORED CLOTHES), any clip, blends, IK clapping, head-led turns, setPose().
//   mid   — crowd(): instanced, skinned on the GPU from a baked bone texture (23 joints, the clips baked at 30 fps), ~3.1k tris.
//   far   — crowd(): the same, ~0.8k tris. Mid and far cross-fade by a screen-door dither (complementary, so no popping or holes).
//   seated audience — crowd(n, { mode: 'seated' }): 2,500 seated people with their own idle, talking, applause and a standing
//           ovation, drawn by the same instanced path (one draw per sex × hair style × level, whatever n is).
// API: loadPeople(opts) → lib; makePerson(seed, opts) → Person; crowd(n, opts) → Crowd; person.setAnimation(name, opts);
//      person.setPose(pose, weight); person.update(dt, camera); crowd.update(dt, camera); dispose() on each.
// Rules kept from the game: time comes only from update(dt) (never setTimeout); everything is deterministic from the seed;
// nothing is allocated per frame; every mesh carries userData.rig / noCollide / body as the game's people do.
import { MOVES as VR, figure as vrFigure, lift as vrLift } from '../trapdoor/vr/moves.js';
import { AXE_DUR, AXE_KEYS, DART_DUR, DART_KEYS } from '../trapdoor/axe/moves.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export const PEOPLE_VERSION = 'city-people/1';
const FPS = 30;

// ------------------------------------------------------------------------------------------------------------ small helpers
export function rng(seed) {                                  // mulberry32, the game's own (vwAudRng)
  let a = (typeof seed === 'string' ? hashStr(seed) : seed >>> 0) || 1;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const pick = (r, list) => list[Math.floor(r() * list.length) % list.length];
function wpick(r, pairs) { let s = 0; for (const p of pairs) s += p[1]; let x = r() * s; for (const p of pairs) { x -= p[1]; if (x <= 0) return p[0]; } return pairs[pairs.length - 1][0]; }
const lin = hex => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };   // sRGB hex → linear (three's colour management)
const mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const scalec = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

// quaternion helpers on flat arrays (x, y, z, w) — the per-frame code uses only these and preallocated scratch
function qmul(o, oi, a, ai, b, bi) {
  const ax = a[ai], ay = a[ai + 1], az = a[ai + 2], aw = a[ai + 3], bx = b[bi], by = b[bi + 1], bz = b[bi + 2], bw = b[bi + 3];
  o[oi] = ax * bw + aw * bx + ay * bz - az * by; o[oi + 1] = ay * bw + aw * by + az * bx - ax * bz;
  o[oi + 2] = az * bw + aw * bz + ax * by - ay * bx; o[oi + 3] = aw * bw - ax * bx - ay * by - az * bz;
}
function nlerpInto(o, oi, a, ai, b, bi, t) {               // o = normalize(lerp(a, ±b, t))
  const d = a[ai] * b[bi] + a[ai + 1] * b[bi + 1] + a[ai + 2] * b[bi + 2] + a[ai + 3] * b[bi + 3], s = d < 0 ? -t : t, u = 1 - t;
  const x = a[ai] * u + b[bi] * s, y = a[ai + 1] * u + b[bi + 1] * s, z = a[ai + 2] * u + b[bi + 2] * s, w = a[ai + 3] * u + b[bi + 3] * s;
  const n = 1 / (Math.hypot(x, y, z, w) || 1); o[oi] = x * n; o[oi + 1] = y * n; o[oi + 2] = z * n; o[oi + 3] = w * n;
}

// ------------------------------------------------------------------------------------------------------------ the skeleton
// The library skeleton (UE5 mannequin style, 65 joints) — the order is the bodies' own skin order, read at load.
// CJ: the 23 joints the instanced crowds are skinned on (fingers folded into the hand).
const CJ = ['root', 'pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'Head', 'clavicle_l', 'upperarm_l', 'lowerarm_l', 'hand_l',
  'clavicle_r', 'upperarm_r', 'lowerarm_r', 'hand_r', 'thigh_l', 'calf_l', 'foot_l', 'ball_l', 'thigh_r', 'calf_r', 'foot_r', 'ball_r'];
const ZONE = { head: 0, torso: 1, arm: 2, hand: 3, leg: 4, foot: 5 };
function jointZone(n) {
  if (n === 'Head' || n === 'neck_01') return ZONE.head;
  if (/^(root|pelvis|spine_0[123])$/.test(n)) return ZONE.torso;
  if (/^(clavicle|upperarm|lowerarm)_/.test(n)) return ZONE.arm;
  if (/^(thigh|calf)_/.test(n)) return ZONE.leg;
  if (/^(foot|ball)_/.test(n)) return ZONE.foot;
  return ZONE.hand;                                          // hand_* and every finger
}
// part kinds (the kit and crowd geometry carry one per vertex; the shader paints and shows/hides by it)
const K = { shell: 26, prog: 25, shoe: 23, boot: 24, body: 0, hair1: 1, hair2: 2, eye: 3, brow1: 4, brow2: 5, beard: 6, moust: 7, goatee: 8, frame: 9, lens: 10, cap: 11,
  sunhat: 12, fedora: 13, police: 14, band: 15, skirt: 16, backpack: 17, sbag: 18, handbag: 19, phone: 20, box: 21, headset: 22 };
// head-item flags (appearance row A9.x) — which kinds a person shows
const F = { prog: 262144, shoe: 65536, boot: 131072, beard: 1, moust: 2, goatee: 4, glasses: 8, sun: 16, cap: 32, sunhat: 64, fedora: 128, police: 256, backpack: 512,
  sbag: 1024, headset: 2048, skirt: 4096, phone: 8192, box: 16384, handbag: 32768 };
// clothing flags (A3.w)
const C = { belt: 1, tie: 2, badge: 4, apron: 8, nametag: 16, strap: 32, untucked: 64, lapel: 128, tights: 256, collar: 512, shoulder: 1024 };
const TOP = { none: 0, tee: 1, shirt: 2, tank: 3, blazer: 4, dress: 5, sweater: 6, polo: 7, vest: 8, uniform: 9, gown: 10, hoodie: 11, blouse: 12 };
const BOT = { none: 0, trousers: 1, jeans: 2, shorts: 3, skirt: 4, leggings: 5 };
const SHOE = { sneaker: 0, dress: 1, sandal: 2, boot: 3, heel: 4, loafer: 5 };
const PAT = { plain: 0, stripes: 1, plaid: 2, tropical: 3, pinstripe: 4, dots: 5, floral: 6 };
const NECK = { crew: 0, v: 1, deepv: 2, collar: 3, scoop: 4, turtle: 5 };
export const HAIR_STYLES = ['none', 'buzzed', 'pixie', 'parted', 'long', 'bob', 'buns', 'ponytail', 'bun', 'curly', 'balding', 'lob', 'thinning'];
const NA = 12;                                               // appearance rows per person (vec4)
const ND = 4;                                                // dynamic rows per person (vec4)

// ------------------------------------------------------------------------------------------------------------ the animations
// Friendly names → how they are played. loco: speed-driven gait (stride matched to speed: the feet do not slide).
export const ANIMS = {
  idle: { clip: 'Idle_Loop' }, talk: { clip: 'Idle_Talking_Loop' }, phone: { clip: 'Idle_TalkingPhone_Loop', prop: 'phone' },
  fold_arms: { clip: 'Idle_FoldArms_Loop' }, yes: { clip: 'Yes', once: true, next: 'idle' }, no: { clip: 'Idle_No_Loop' },
  lean_rail: { clip: 'Idle_Rail_Loop' }, crouch: { clip: 'Crouch_Idle_Loop' }, dance: { clip: 'Dance_Loop' },
  walk: { loco: 'Walk_Loop', speed: 1.3 }, stroll: { loco: 'Walk_Loop', speed: 0.85 }, walk_formal: { loco: 'Walk_Formal_Loop', speed: 1.2 },
  jog: { loco: 'Jog_Fwd_Loop', speed: 2.6 }, run: { loco: 'Sprint_Loop', speed: 4.6 },
  carry: { loco: 'Walk_Carry_Loop', speed: 0.9, prop: 'box' }, push: { loco: 'Push_Loop', speed: 0.7 },
  stairs_up: { loco: 'Stairs_Up_Loop', speed: 0.55 }, stairs_down: { loco: 'Stairs_Down_Loop', speed: 0.6 },
  queue: { special: 'queue' },
  sit_down: { clip: 'Sitting_Enter', once: true, next: 'sit' }, sit: { clip: 'Sitting_Rest_Loop' }, sit_talk: { clip: 'Sitting_Talking_Loop' },
  stand_up: { clip: 'Sitting_Exit', once: true, next: 'idle' }, sit_armrest: { clip: 'Sitting_Armrest_Loop' }, sit_lean: { clip: 'Sitting_Lean_Loop' },
  sit_programme: { clip: 'Sitting_Programme_Loop', prop: 'prog' }, sit_crossed: { clip: 'Sitting_Crossed_Loop' }, applaud_seated: { clip: 'Sitting_Clap_Loop' }, applaud: { clip: 'Clap_Loop' },
  car_in: { special: 'car_in', next: 'drive' }, drive: { clip: 'Driving_Loop' }, car_out: { special: 'car_out', next: 'idle' },
  door: { clip: 'Interact', once: true, next: 'idle' }, pickup: { clip: 'PickUp_Table', once: true, next: 'idle' },
  drink: { clip: 'Consume', once: true, next: 'idle' },
};
// The gait family: the walk, the library's 'jog' (in place its planted foot travels ~5.4 m a cycle: really a run) and the sprint.
// For a speed v (m/s, at body scale 1) the two neighbouring clips are mixed with the weight w whose blended stride over blended
// cycle time is v, both played at the same phase: the feet stay planted and the cadence rises naturally with speed.
const GAIT = new Set(['Walk_Loop', 'Jog_Fwd_Loop', 'Sprint_Loop']);
const GAIT_ORDER = ['Walk_Loop', 'Jog_Fwd_Loop', 'Sprint_Loop'];
export function gaitBlend(S, v, out = {}) {
  const c = GAIT_ORDER.map(n => S.clips[n]), vn = c.map(x => x.stride / x.dur);
  if (v <= vn[0] * 1.55) { out.a = GAIT_ORDER[0]; out.b = GAIT_ORDER[1]; out.w = 0; out.dur = c[0].stride / Math.max(v, 0.05); return out; }   // walk, up to ~1.5 m/s by rate
  const lo = v < vn[1] ? 0 : 1, A = c[lo], B = c[lo + 1];
  // from the walk at its fastest rate (1.55×) to the jog at its natural speed, then jog → sprint
  const Ad = lo === 0 ? A.dur / 1.55 : A.dur, va = A.stride / Ad;
  const w = clamp((v * Ad - A.stride) / ((B.stride - A.stride) - v * (B.dur - Ad)), 0, 1);
  out.a = GAIT_ORDER[lo]; out.b = GAIT_ORDER[lo + 1]; out.w = v > vn[2] ? 1 : w; out.dur = v > vn[2] ? B.stride / v : lerp(Ad, B.dur, w);
  return out;
}

// The game's 15-part rig (THE AUTOMATIC ACTORS), for setPose(): its parts in RIG_NAMES order, parents and REST joints (world,
// metres, identity rest rotations; assets/understudy/body/smooth-body.json "joints"). A pose is either the DANCE vector (DV:
// 15 × Euler XYZ + pelvis offset + body offset + yaw) or the clips.json / lifeWrite form (15 quaternions + pelvis offset).
export const RIG_NAMES = ['pelvis', 'spine', 'head', 'thigh_L', 'shin_L', 'foot_L', 'thigh_R', 'shin_R', 'foot_R', 'upperarm_L', 'forearm_L', 'hand_L', 'upperarm_R', 'forearm_R', 'hand_R'];
const RIG_PARENT = [-1, 0, 1, 0, 3, 4, 0, 6, 7, 1, 9, 10, 1, 12, 13];
const RIG_J = {
  pelvis: [0.0004, 0.845, 0.006], spine: [0.0, 0.985, -0.0024], head: [-0.0024, 1.4325, 0.0004], thigh_L: [0.1061, 0.845, -0.0021], shin_L: [0.0901, 0.43, -0.0591],
  foot_L: [0.1063, 0.095, -0.054], thigh_R: [-0.1052, 0.845, 0.014], shin_R: [-0.099, 0.44, -0.0384], foot_R: [-0.1148, 0.1, -0.0461], upperarm_L: [0.1354, 1.3225, -0.051],
  forearm_L: [0.1672, 1.045, -0.0401], hand_L: [0.187, 0.8075, -0.0303], upperarm_R: [-0.1469, 1.3275, -0.0092], forearm_R: [-0.182, 1.0562, -0.0078], hand_R: [-0.1938, 0.82, 0.0174],
};
// body joint ← game part (the world rotation of the part, applied to the body joint's own "game rest" orientation).
// share: the part's LOCAL rotation is spread over a chain (spine over three joints, head over the neck and the head).
const RIG_MAP = [
  ['pelvis', 'pelvis', 1], ['spine_01', 'spine', 1 / 3], ['spine_02', 'spine', 1 / 3], ['spine_03', 'spine', 1 / 3], ['neck_01', 'head', 0.4], ['Head', 'head', 0.6],
  ['thigh_l', 'thigh_L', 1], ['calf_l', 'shin_L', 1], ['foot_l', 'foot_L', 1], ['thigh_r', 'thigh_R', 1], ['calf_r', 'shin_R', 1], ['foot_r', 'foot_R', 1],
  ['upperarm_l', 'upperarm_L', 1], ['lowerarm_l', 'forearm_L', 1], ['hand_l', 'hand_L', 1], ['upperarm_r', 'upperarm_R', 1], ['lowerarm_r', 'forearm_R', 1], ['hand_r', 'hand_R', 1],
];

// ------------------------------------------------------------------------------------------------------------ loading
let LIB = null, LOADING = null;
export function peopleLib() { return LIB; }
// THE WORK IN SLICES (2026-12-24: the street froze up to 3.4 s when he first came near anybody). What takes long here is written as generators: each
// yield is a place to stop. whole(g) runs one through; sliced(g) runs it a few ms a frame, or at full pace behind the loading screen. Yield only between
// steps: the scratch objects below are shared. (A hidden tab gets no frames, so a timer backs the wait: a load wait, not game timing)
const whole = g => { let q; while (!(q = g.next()).done); return q.value; };
const covered = () => typeof document !== 'undefined' && ['load', 'side-card'].some(i => { const e = document.getElementById(i); return e && !e.hidden; });
const nextFrame = () => new Promise(r => { requestAnimationFrame(r); setTimeout(r, 250); });
// (holding: the page asks for no such work just now, while a show plays in front of him: midtownHoldWork, midtown.html, wwShowing)
const holding = () => { const h = globalThis.midtownHoldWork; return !!(h && h()) && !covered(); };
async function sliced(g) { let q, t = performance.now(); while (!(q = g.next()).done) if (performance.now() - t > (covered() ? 40 : 7)) { do await nextFrame(); while (holding()); t = performance.now(); } return q.value; }

// everybody who asks while it loads waits for the same one, and nobody is given it half made
export function loadPeople(opts = {}) { return LIB ? Promise.resolve(LIB) : LOADING ??= loadLib(opts).finally(() => { LOADING = null; }); }
async function loadLib(opts) {
  const base = opts.base || new URL('./people/', import.meta.url).href;
  const t0 = performance.now();
  const loader = new GLTFLoader();
  const tl = new THREE.TextureLoader();
  const tex = (name, srgb) => new Promise((res, rej) => tl.load(base + name, t => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.flipY = false; t.anisotropy = 4; res(t); }, undefined, rej));
  const [gBodies, gClips, skinF, skinM, normF, normM, hair1, hair2, hairn1, hairn2, eye, lods] = await Promise.all([
    loader.loadAsync(base + 'people.glb'), loader.loadAsync(base + 'people-clips.glb'),
    tex('skin_f.jpg', true), tex('skin_m.jpg', true), tex('norm_f.jpg'), tex('norm_m.jpg'), tex('hair1.jpg', true), tex('hair2.jpg', true),
    tex('hairn1.jpg'), tex('hairn2.jpg'), tex('eye.png', true),
    fetch(base + 'people-lods.json').then(r => r.ok ? r.json() : null).catch(() => null)]);
  const L = { base, sexes: {}, tex: { skin: { f: skinF, m: skinM }, norm: { f: normF, m: normM }, hair1, hair2, hairn1, hairn2, eye }, mats: new Set(), stats: {}, lods };
  L.ref = { f: imageMeanLinear(skinF.image, true), m: imageMeanLinear(skinM.image, true), hair1: imageMeanLinear(hair1.image), hair2: imageMeanLinear(hair2.image), eye: imageMeanLinear(eye.image) };
  await sliced(prepLib(L, gBodies, gClips));
  L.stats.loadMs = Math.round(performance.now() - t0);
  return LIB = L;
}
function* prepLib(L, gBodies, gClips) {
  gBodies.scene.updateMatrixWorld(true);
  for (const key of TYPES) L.sexes[key] = yield* prepSex(L, gBodies.scene, key);
  L.clipSkel = readClipSkeleton(gClips.scene);
  for (const key of TYPES) {
    const S = L.sexes[key];
    S.clips = {};
    for (const a of gClips.animations) { S.clips[a.name] = retarget(L, S, a); yield; }
    measureLoco(S); yield;
    yield* deriveClips(S);
    prepGameRest(S); yield;
  }
  yield* buildHair(L);
  yield* bakeBones(L);
}

function imageMeanLinear(img, skinOnly) {                      // the texture's mean colour (linear), over saturated pixels for skin
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.drawImage(img, 0, 0, 64, 64);
  const d = g.getImageData(0, 0, 64, 64).data; let r = 0, gg = 0, b = 0, n = 0;
  const L = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  for (let i = 0; i < d.length; i += 4) {
    const R = d[i], G = d[i + 1], B = d[i + 2], mx = Math.max(R, G, B), mn = Math.min(R, G, B);
    if (skinOnly && (mx - mn < 30 || mx < 90)) continue;     // the underwear is grey: not skin
    if (!skinOnly && d[i + 3] < 128) continue;
    r += L(R); gg += L(G); b += L(B); n++;
  }
  return n ? [r / n, gg / n, b / n] : [0.5, 0.5, 0.5];
}

// The body types: the two bases, made ordinary, and a girl and a boy made from them. A type is the base with its skeleton's
// rest edited (each bone segment scaled, the shoulders brought in, the feet put back on the floor) and every vertex of every
// mesh carried to the new rest by its own skin weights, each segment's flesh scaled with it (so children are children, not
// small adults: shorter legs and arms, a narrower trunk, an adult-sized head).
export const TYPES = ['f', 'm', 'fc', 'mc'];
const KID_K = { leg: 0.79, foot: 0.84, pelvis: 0.8, spine: 0.84, arm: 0.81, hand: 0.84, neck: 0.8, head: 0.96 };
const VARIANT = { f: { shoulder: 0.028, k: {} }, m: { shoulder: 0.05, k: {} }, fc: { shoulder: 0.03, k: KID_K, kid: true }, mc: { shoulder: 0.05, k: KID_K, kid: true } };
function jointGroup(n) {
  if (/^(thigh|calf)_/.test(n)) return 'leg'; if (/^(foot|ball)/.test(n)) return 'foot'; if (n === 'pelvis') return 'pelvis'; if (/^spine_/.test(n)) return 'spine';
  if (/^(clavicle|upperarm|lowerarm)_/.test(n)) return 'arm'; if (n === 'neck_01') return 'neck'; if (n === 'Head') return 'head'; if (n === 'root') return 'root'; return 'hand';
}
function fkRest(S, pos) {                                     // rest-pose world matrices from local positions and the rest rotations
  const out = [], q = new THREE.Quaternion(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < S.nJ; i++) { const m = new THREE.Matrix4().compose(v.fromArray(pos, i * 3), q.fromArray(S.restQuat, i * 4), one); out[i] = S.parent[i] < 0 ? m : out[S.parent[i]].clone().multiply(m); }
  return out;
}
// one body type: its skeleton (canonical joint order), rest pose, bind matrices, landmarks and the processed body / head geometry
function* prepSex(L, scene, key) {
  const sex = key[0], V = VARIANT[key];
  const body0 = scene.getObjectByName('body_' + sex + '_0');
  const sk = body0.skeleton;
  const names = sk.bones.map(b => stripDup(b.name));
  const S = { key, sex, kid: !!V.kid, names, idx: Object.fromEntries(names.map((n, i) => [n, i])), nJ: names.length, arm: body0.parent };
  S.parent = new Int16Array(S.nJ); S.restPos = new Float32Array(S.nJ * 3); S.restQuat = new Float32Array(S.nJ * 4);
  sk.bones.forEach((b, i) => { S.parent[i] = b.parent && b.parent.isBone ? S.idx[stripDup(b.parent.name)] : -1; b.position.toArray(S.restPos, i * 3); b.quaternion.toArray(S.restQuat, i * 4); });
  const bind0 = sk.boneInverses.map(m => m.clone().invert()), inv0 = sk.boneInverses.map(m => m.clone());
  S.jpos = i => new THREE.Vector3().setFromMatrixPosition(S.bindWorld[i]);
  S.rootBone = sk.bones[0];
  // rest world quaternions (bind)
  S.restWorldQ = []; for (let i = 0; i < S.nJ; i++) { const q = new THREE.Quaternion().fromArray(S.restQuat, i * 4); S.restWorldQ[i] = S.parent[i] < 0 ? q : S.restWorldQ[S.parent[i]].clone().multiply(q); }
  S.cjMap = new Int16Array(S.nJ);                            // full joint → crowd joint
  for (let i = 0; i < S.nJ; i++) { let j = i; while (j >= 0 && CJ.indexOf(S.names[j]) < 0) j = S.parent[j]; S.cjMap[i] = j < 0 ? 0 : CJ.indexOf(S.names[j]); }
  S.cjFull = CJ.map(n => S.idx[n]);
  // ---- the type's rest: segments scaled, shoulders in, feet back on the floor
  const kOf = i => V.k[jointGroup(S.names[i])] ?? 1;
  const F0 = fkRest(S, S.restPos);
  for (let i = 0; i < S.nJ; i++) { const p = S.parent[i]; if (p < 0) continue; const k = kOf(p); if (k !== 1 && S.names[i] !== 'pelvis') for (let a = 0; a < 3; a++) S.restPos[i * 3 + a] *= k; }
  for (const side of ['l', 'r']) {
    const sgn = side === 'l' ? 1 : -1, ua = S.idx['upperarm_' + side], cl = S.idx['clavicle_' + side];
    const dL = new THREE.Vector3(-sgn * V.shoulder, -0.01, 0).applyQuaternion(S.restWorldQ[cl].clone().invert());
    S.restPos[ua * 3] += dL.x; S.restPos[ua * 3 + 1] += dL.y; S.restPos[ua * 3 + 2] += dL.z;
  }
  let F1 = fkRest(S, S.restPos);
  { const bi = S.idx.ball_l, dy = new THREE.Vector3().setFromMatrixPosition(F1[bi]).y - new THREE.Vector3().setFromMatrixPosition(F0[bi]).y, pi = S.idx.pelvis;
    const dL = new THREE.Vector3(0, -dy, 0).applyQuaternion(S.restWorldQ[S.parent[pi]].clone().invert());
    S.restPos[pi * 3] += dL.x; S.restPos[pi * 3 + 1] += dL.y; S.restPos[pi * 3 + 2] += dL.z; F1 = fkRest(S, S.restPos); }
  // the deformation of each joint's flesh: carried rigidly by the new rest, scaled about its joint by its segment's factor
  S.bindWorld = []; S.boneInv = []; const D = [];
  for (let i = 0; i < S.nJ; i++) {
    const R = F1[i].clone().multiply(F0[i].clone().invert());   // the rigid move of this joint
    S.bindWorld[i] = R.clone().multiply(bind0[i]); S.boneInv[i] = S.bindWorld[i].clone().invert();
    const k = kOf(i); D[i] = S.bindWorld[i].clone().multiply(new THREE.Matrix4().makeScale(k, k, k)).multiply(inv0[i]);
  }
  S.deform = D;
  // every mesh of this base, carried to the type's rest
  S.proxies = {};
  for (const o of scene.getObjectByName('arm_' + sex).children) {
    if (!o.isSkinnedMesh) continue;
    const g = o.geometry.clone(), P = g.attributes.position, N = g.attributes.normal, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, remap = boneRemap(S, o.skeleton);
    const v = new THREE.Vector3(), n = new THREE.Vector3(), acc = new THREE.Vector3(), an = new THREE.Vector3(), t = new THREE.Vector3(), nm = new THREE.Matrix3();
    for (let i = 0; i < P.count; i++) {
      if (i % 1000 === 999) yield; v.fromBufferAttribute(P, i); n.fromBufferAttribute(N, i); acc.set(0, 0, 0); an.set(0, 0, 0);
      for (let k = 0; k < 4; k++) { const w = SW.getComponent(i, k); if (!w) continue; const M = D[remap[SI.getComponent(i, k)]]; acc.addScaledVector(t.copy(v).applyMatrix4(M), w); an.addScaledVector(t.copy(n).applyMatrix3(nm.getNormalMatrix(M)), w); }
      P.setXYZ(i, acc.x, acc.y, acc.z); an.normalize(); N.setXYZ(i, an.x, an.y, an.z);
    }
    S.proxies[o.name.replace('_' + sex + '_', '_')] = { name: o.name, skeleton: o.skeleton, geometry: g }; yield;
  }
  // landmarks (bind space, metres)
  const J = n => S.jpos(S.idx[n]);
  const geo = S.proxies.body_0.geometry, P = geo.attributes.position, SI = geo.attributes.skinIndex, SW = geo.attributes.skinWeight;
  const remap = boneRemap(S, body0.skeleton);
  const zoneOf = i => { const acc = [0, 0, 0, 0, 0, 0]; for (let k = 0; k < 4; k++) acc[jointZone(S.names[remap[SI.getComponent(i, k)]])] += SW.getComponent(i, k); let z = 0; for (let k = 1; k < 6; k++) if (acc[k] > acc[z]) z = k; return z; };
  let crotch = 9, chin = 9, nose = null, top = 0, headHalfW = 0, mouth = 0;
  const hj = J('Head');
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), zn = zoneOf(i);
    if (Math.abs(x) < 0.025 && (zn === ZONE.torso || zn === ZONE.leg) && y > 0.5 && y < 1.1 && z > -0.05 && z < 0.08) crotch = Math.min(crotch, y);
    if (zn === ZONE.head) {
      if (z > 0.03 && y > hj.y - 0.02) chin = Math.min(chin, y);
      if (y > hj.y && (!nose || z > nose.z)) nose = new THREE.Vector3(x, y, z);
      top = Math.max(top, y); if (y > hj.y + 0.06 && y < hj.y + 0.14) headHalfW = Math.max(headHalfW, Math.abs(x));
    }
  }
  mouth = nose.y - 0.032;
  crotch = Math.max(crotch, J('thigh_l').y - 0.125);          // (the lowest middle vertex can be the male base's bulge)
  S.lm = { ankle: J('foot_l').y, knee: J('calf_l').y, crotch, hip: J('thigh_l').y, waist: J('pelvis').y + 0.075, chest: J('spine_03').y + 0.05,
    shoulder: J('upperarm_l').y, neck: J('neck_01').y - 0.012, chin, headJ: hj, top, headHalfW, nose, mouth,
    shX: J('upperarm_l').x, elX: J('lowerarm_l').x, wrX: J('hand_l').x, pelvisY: J('pelvis').y, height: top };
  // the processed body at each level
  // (the middle and far bodies are the full one with fewer triangles, people-lods.json: people.glb's own were cut in islands and gaped at the waist and shoulders)
  yield; S.body = [yield* prepBody(L, S, S.proxies.body_0, 0)]; for (const l of [1, 2]) { yield; S.body[l] = lodBody(L, S, l) || (yield* prepBody(L, S, S.proxies['body_' + l], l)); }
  { // the chest's half-width and depth (for shirts hanging straight) and the thigh's radius (for trousers), from the smoothed body
    const g = S.body[0].g; let rx = 0, z0 = 9, z1 = -9, tr = 0; const a0 = S.jpos(S.idx.thigh_l), a1 = S.jpos(S.idx.foot_l), ax = a1.clone().sub(a0).normalize(), v = new THREE.Vector3();
    for (let i = 0; i < g.n; i++) { const x = g.p[i * 3], y = g.p[i * 3 + 1], z = g.p[i * 3 + 2], zn = g.zk[i * 2];
      if (zn === ZONE.torso && Math.abs(y - S.lm.chest) < 0.03) { rx = Math.max(rx, Math.abs(x)); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
      if (zn === ZONE.leg && x > 0 && Math.abs(y - (S.lm.crotch - 0.06)) < 0.02) { v.set(x, y, z).sub(a0); const h = v.dot(ax); tr = Math.max(tr, v.sub(ax.clone().multiplyScalar(h)).length()); } }
    Object.assign(S.lm, { chestRx: rx + 0.012, chestRz: (z1 - z0) / 2 + 0.015, chestCz: (z0 + z1) / 2, thighR: tr * 0.92, hemR: (S.sex === 'f' ? 0.058 : 0.068) * (S.kid ? 0.8 : 1) });
  }
  yield; yield* prepCloth(S);                                // the tailored clothes' base: the trunk's slice hulls, the limbs' tubes, the shell
  S.headSrc = {};                                            // eyes, brows, the hair pieces made on this base (head-local later)
  for (const [k, o] of Object.entries(S.proxies)) if (!/^body_/.test(k)) S.headSrc[k] = o;
  return S;
}
function stripDup(n) {                                       // GLTFLoader renames the second skeleton's joints 'root_1', 'spine_01_1'…
  const m = /^(.*)_(\d+)$/.exec(n); if (!m) return n;
  const known = /^(root|pelvis|spine_0\d|neck_01|Head|clavicle_[lr]|upperarm_[lr]|lowerarm_[lr]|hand_[lr]|thigh_[lr]|calf_[lr]|foot_[lr]|ball_[lr]|ball_leaf_[lr]|(index|middle|ring|pinky|thumb)_0\d(_leaf)?_[lr])$/;
  if (known.test(n)) return n; return known.test(m[1]) ? m[1] : n;
}
function boneRemap(S, skel) { return skel.bones.map(b => S.idx[stripDup(b.name)]); }

// --------------------------------------------------------------- geometry in plain arrays (G) and its conversion
function gFromMesh(S, mesh) {
  const g = mesh.geometry, n = g.attributes.position.count, remap = boneRemap(S, mesh.skeleton);
  const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { si[i * 4 + k] = remap[g.attributes.skinIndex.getComponent(i, k)]; sw[i * 4 + k] = g.attributes.skinWeight.getComponent(i, k); }
  const idx = g.index ? Uint32Array.from(g.index.array) : Uint32Array.from({ length: n }, (_, i) => i);
  return { n, p: Float32Array.from(g.attributes.position.array), nr: Float32Array.from(g.attributes.normal.array), uv: g.attributes.uv ? Float32Array.from(g.attributes.uv.array) : new Float32Array(n * 2),
    si, sw, zk: new Float32Array(n * 2), hv: new Float32Array(n * 3), th: new Float32Array(n * 3), sk: new Float32Array(n * 4), zw: new Float32Array(n * 4), idx };
}
function gEmpty() { return { n: 0, p: new Float32Array(0), nr: new Float32Array(0), uv: new Float32Array(0), si: new Uint16Array(0), sw: new Float32Array(0), zk: new Float32Array(0), hv: new Float32Array(0), th: new Float32Array(0), sk: new Float32Array(0), zw: new Float32Array(0), idx: new Uint32Array(0) }; }
function gMerge(list) {
  list = list.filter(g => g && g.n); let n = 0, m = 0; for (const g of list) { n += g.n; m += g.idx.length; }
  const o = { n, p: new Float32Array(n * 3), nr: new Float32Array(n * 3), uv: new Float32Array(n * 2), si: new Uint16Array(n * 4), sw: new Float32Array(n * 4), zk: new Float32Array(n * 2), hv: new Float32Array(n * 3), th: new Float32Array(n * 3), sk: new Float32Array(n * 4), zw: new Float32Array(n * 4), idx: new Uint32Array(m) };
  let v = 0, f = 0;
  for (const g of list) {
    o.p.set(g.p, v * 3); o.nr.set(g.nr, v * 3); o.uv.set(g.uv, v * 2); o.si.set(g.si, v * 4); o.sw.set(g.sw, v * 4); o.zk.set(g.zk, v * 2); o.hv.set(g.hv, v * 3); o.th.set(g.th, v * 3); o.sk.set(g.sk, v * 4); if (g.zw) o.zw.set(g.zw, v * 4);
    for (let i = 0; i < g.idx.length; i++) o.idx[f + i] = g.idx[i] + v;
    v += g.n; f += g.idx.length;
  }
  return o;
}
function gSubset(g, keepTri) {                               // keep the triangles keepTri(i0, i1, i2) says, drop unused vertices
  const used = new Int32Array(g.n).fill(-1), tris = []; let n = 0;
  for (let t = 0; t < g.idx.length; t += 3) { const a = g.idx[t], b = g.idx[t + 1], c = g.idx[t + 2]; if (!keepTri(a, b, c)) continue; for (const v of [a, b, c]) if (used[v] < 0) used[v] = n++; tris.push(used[a], used[b], used[c]); }
  const o = { n, p: new Float32Array(n * 3), nr: new Float32Array(n * 3), uv: new Float32Array(n * 2), si: new Uint16Array(n * 4), sw: new Float32Array(n * 4), zk: new Float32Array(n * 2), hv: new Float32Array(n * 3), th: new Float32Array(n * 3), sk: new Float32Array(n * 4), zw: new Float32Array(n * 4), idx: Uint32Array.from(tris) };
  for (let i = 0; i < g.n; i++) { const j = used[i]; if (j < 0) continue;
    for (let k = 0; k < 3; k++) { o.p[j * 3 + k] = g.p[i * 3 + k]; o.nr[j * 3 + k] = g.nr[i * 3 + k]; o.hv[j * 3 + k] = g.hv[i * 3 + k]; o.th[j * 3 + k] = g.th[i * 3 + k]; }
    for (let k = 0; k < 2; k++) { o.uv[j * 2 + k] = g.uv[i * 2 + k]; o.zk[j * 2 + k] = g.zk[i * 2 + k]; }
    for (let k = 0; k < 4; k++) { o.si[j * 4 + k] = g.si[i * 4 + k]; o.sw[j * 4 + k] = g.sw[i * 4 + k]; o.sk[j * 4 + k] = g.sk[i * 4 + k]; if (g.zw) o.zw[j * 4 + k] = g.zw[i * 4 + k]; } }
  return o;
}
function gClone(g) { return gMerge([g]); }
function gSmoothNormals(g) {                                   // vertex normals averaged over coincident positions
  if (!g || !g.n) return g; const { wid, nW } = weld(g, 1e-4), acc = new Float32Array(nW * 3);
  for (let t = 0; t < g.idx.length; t += 3) { const a = g.idx[t], b = g.idx[t + 1], c = g.idx[t + 2];
    const ux = g.p[b * 3] - g.p[a * 3], uy = g.p[b * 3 + 1] - g.p[a * 3 + 1], uz = g.p[b * 3 + 2] - g.p[a * 3 + 2], vx = g.p[c * 3] - g.p[a * 3], vy = g.p[c * 3 + 1] - g.p[a * 3 + 1], vz = g.p[c * 3 + 2] - g.p[a * 3 + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; for (const v of [a, b, c]) { const w = wid[v]; acc[w * 3] += nx; acc[w * 3 + 1] += ny; acc[w * 3 + 2] += nz; } }
  for (let i = 0; i < g.n; i++) { const w = wid[i], l = Math.hypot(acc[w * 3], acc[w * 3 + 1], acc[w * 3 + 2]) || 1; g.nr[i * 3] = acc[w * 3] / l; g.nr[i * 3 + 1] = acc[w * 3 + 1] / l; g.nr[i * 3 + 2] = acc[w * 3 + 2] / l; }
  return g;
}
function gSetKind(g, kind, zone = 0) { for (let i = 0; i < g.n; i++) { g.zk[i * 2] = zone; g.zk[i * 2 + 1] = kind; } return g; }
function gRigid(g, joint, w2, joint2) {                       // every vertex on one joint (or two, weights w2)
  for (let i = 0; i < g.n; i++) { g.si[i * 4] = joint; g.sw[i * 4] = w2 ? 1 - w2[i] : 1; g.si[i * 4 + 1] = joint2 || 0; g.sw[i * 4 + 1] = w2 ? w2[i] : 0; for (let k = 2; k < 4; k++) { g.si[i * 4 + k] = 0; g.sw[i * 4 + k] = 0; } }
  return g;
}
function gFromThree(geo) {                                    // a THREE primitive → G (non-skinned; set kind/joint after)
  const g = geo.index ? geo : geo; const n = g.attributes.position.count;
  const idx = g.index ? Uint32Array.from(g.index.array) : Uint32Array.from({ length: n }, (_, i) => i);
  const o = { n, p: Float32Array.from(g.attributes.position.array), nr: Float32Array.from(g.attributes.normal.array), uv: g.attributes.uv ? Float32Array.from(g.attributes.uv.array) : new Float32Array(n * 2),
    si: new Uint16Array(n * 4), sw: new Float32Array(n * 4), zk: new Float32Array(n * 2), hv: new Float32Array(n * 3), th: new Float32Array(n * 3), sk: new Float32Array(n * 4), zw: new Float32Array(n * 4), idx };
  geo.dispose(); return o;
}
function gApply(g, m4) {                                      // transform positions and normals by a Matrix4
  const v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m4);
  for (let i = 0; i < g.n; i++) { v.fromArray(g.p, i * 3).applyMatrix4(m4).toArray(g.p, i * 3); v.fromArray(g.nr, i * 3).applyMatrix3(nm).normalize().toArray(g.nr, i * 3); }
  return g;
}
function gToGeometry(g, crowdS) {                             // → BufferGeometry; crowdS: remap joints to the 23 crowd joints
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(g.p, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(g.nr, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(g.uv, 2));
  let si = g.si;
  if (crowdS) { si = new Uint16Array(g.si.length); for (let i = 0; i < si.length; i++) si[i] = crowdS.cjMap[g.si[i]]; }
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(g.sw, 4));
  geo.setAttribute('aZK', new THREE.BufferAttribute(g.zk, 2)); geo.setAttribute('aZW', new THREE.BufferAttribute(g.zw || new Float32Array(g.n * 4), 4)); geo.setAttribute('aHeavy', new THREE.BufferAttribute(g.hv, 3)); geo.setAttribute('aThin', new THREE.BufferAttribute(g.th, 3)); geo.setAttribute('aSkirt', new THREE.BufferAttribute(g.sk, 4));
  geo.setIndex(new THREE.BufferAttribute(g.n > 65535 ? g.idx : Uint16Array.from(g.idx), 1));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.6);
  geo.boundingBox = new THREE.Box3(new THREE.Vector3(-1, -0.1, -1), new THREE.Vector3(1, 2.1, 1));
  return geo;
}

// --------------------------------------------------------------- the body: zones, "everyday" smoothing, build morphs, normals
function weld(g, eps = 1e-5) {
  const map = new Map(), wid = new Int32Array(g.n); let nW = 0; const inv = 1 / eps;
  for (let i = 0; i < g.n; i++) { const k = Math.round(g.p[i * 3] * inv) + ',' + Math.round(g.p[i * 3 + 1] * inv) + ',' + Math.round(g.p[i * 3 + 2] * inv); let w = map.get(k); if (w === undefined) { w = nW++; map.set(k, w); } wid[i] = w; }
  return { wid, nW };
}
// a lighter body made of the full one's own vertices, by its list of triangles (tools/city-people-lods.js): closed, and the same figure
function lodBody(L, S, lod) {
  const f = S.body[0].g, D = L.lods; if (!D || !D.n || D.n[S.sex] !== f.n || !D[S.sex]) return null; const raw = atob(D[S.sex][lod - 1].idx), u8 = Uint8Array.from(raw, c => c.charCodeAt(0)), src = new Uint16Array(u8.buffer), map = new Map(), idx = new Uint32Array(src.length);
  for (let i = 0; i < src.length; i++) { let v = map.get(src[i]); if (v === undefined) { v = map.size; map.set(src[i], v); } idx[i] = v; } const from = [...map.keys()], g = { ...f, n: from.length, idx };
  for (const k of Object.keys(f)) { const a = f[k]; if (!ArrayBuffer.isView(a) || k === 'idx' || a.length % f.n) continue; const w = a.length / f.n, b = new a.constructor(from.length * w); from.forEach((s, i) => { for (let j = 0; j < w; j++) b[i * w + j] = a[s * w + j]; }); g[k] = b; }
  return { g, geo: gToGeometry(g), tris: idx.length / 3 };
}
function* prepBody(L, S, mesh, lod) {
  const g = gFromMesh(S, mesh), lm = S.lm;
  // zones
  for (let i = 0; i < g.n; i++) { const acc = [0, 0, 0, 0, 0, 0]; for (let k = 0; k < 4; k++) acc[jointZone(S.names[g.si[i * 4 + k]])] += g.sw[i * 4 + k]; let z = 0; for (let k = 1; k < 6; k++) if (acc[k] > acc[z]) z = k; g.zk[i * 2] = z; g.zk[i * 2 + 1] = K.body;
    // the zone weights, smooth across the mesh (the shader takes the largest per pixel: clean clothing edges at zone borders)
    g.zw[i * 4] = acc[ZONE.head]; g.zw[i * 4 + 1] = acc[ZONE.arm]; g.zw[i * 4 + 2] = acc[ZONE.leg]; g.zw[i * 4 + 3] = acc[ZONE.hand] + acc[ZONE.foot]; }
  yield; const { wid, nW } = weld(g); yield;
  const wp = new Float64Array(nW * 3), wz = new Int8Array(nW), cnt = new Float32Array(nW);
  for (let i = 0; i < g.n; i++) { const w = wid[i]; wp[w * 3] = g.p[i * 3]; wp[w * 3 + 1] = g.p[i * 3 + 1]; wp[w * 3 + 2] = g.p[i * 3 + 2]; wz[w] = g.zk[i * 2]; }
  // adjacency (CSR)
  const deg = new Int32Array(nW), T = g.idx;
  for (let t = 0; t < T.length; t += 3) for (let e = 0; e < 3; e++) { deg[wid[T[t + e]]] += 2; }
  const off = new Int32Array(nW + 1); for (let i = 0; i < nW; i++) off[i + 1] = off[i] + deg[i];
  const adj = new Int32Array(off[nW]), fill = off.slice(0, nW);
  for (let t = 0; t < T.length; t += 3) for (let e = 0; e < 3; e++) { const a = wid[T[t + e]], b = wid[T[t + (e + 1) % 3]], c = wid[T[t + (e + 2) % 3]]; adj[fill[a]++] = b; adj[fill[a]++] = c; }
  // mask: smooth the trunk and limbs (the superhero's muscle relief), not the head, hands or feet; fade near them
  const mask = new Float32Array(nW); for (let w = 0; w < nW; w++) mask[w] = (wz[w] === ZONE.head || wz[w] === ZONE.hand || wz[w] === ZONE.foot) ? 0 : 1;
  for (let it = 0; it < 3; it++) { const m2 = mask.slice(); for (let w = 0; w < nW; w++) { let s = 0, c = 0; for (let k = off[w]; k < off[w + 1]; k++) { s += mask[adj[k]]; c++; } m2[w] = Math.min(mask[w], c ? s / c : mask[w]); } mask.set(m2); }
  const iters = [22, 8, 2][lod], tmp = new Float64Array(nW * 3);
  const step = lam => { for (let w = 0; w < nW; w++) { let sx = 0, sy = 0, sz = 0, c = 0; for (let k = off[w]; k < off[w + 1]; k++) { const a = adj[k]; sx += wp[a * 3]; sy += wp[a * 3 + 1]; sz += wp[a * 3 + 2]; c++; } const f = lam * mask[w];
    tmp[w * 3] = wp[w * 3] + (c ? sx / c - wp[w * 3] : 0) * f; tmp[w * 3 + 1] = wp[w * 3 + 1] + (c ? sy / c - wp[w * 3 + 1] : 0) * f; tmp[w * 3 + 2] = wp[w * 3 + 2] + (c ? sz / c - wp[w * 3 + 2] : 0) * f; } wp.set(tmp); };
  for (let it = 0; it < iters; it++) { step(0.5); step(-0.53); yield; }
  // welded normals
  const wn = new Float64Array(nW * 3);
  const normals = () => { wn.fill(0);
    for (let t = 0; t < T.length; t += 3) { const a = wid[T[t]], b = wid[T[t + 1]], c = wid[T[t + 2]];
      const ux = wp[b * 3] - wp[a * 3], uy = wp[b * 3 + 1] - wp[a * 3 + 1], uz = wp[b * 3 + 2] - wp[a * 3 + 2], vx = wp[c * 3] - wp[a * 3], vy = wp[c * 3 + 1] - wp[a * 3 + 1], vz = wp[c * 3 + 2] - wp[a * 3 + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; wn[a * 3] += nx; wn[a * 3 + 1] += ny; wn[a * 3 + 2] += nz; wn[b * 3] += nx; wn[b * 3 + 1] += ny; wn[b * 3 + 2] += nz; wn[c * 3] += nx; wn[c * 3 + 1] += ny; wn[c * 3 + 2] += nz; }
    for (let w = 0; w < nW; w++) { const l = Math.hypot(wn[w * 3], wn[w * 3 + 1], wn[w * 3 + 2]) || 1; wn[w * 3] /= l; wn[w * 3 + 1] /= l; wn[w * 3 + 2] /= l; } };
  normals(); yield;
  // "everyday": the base meshes are superheroes — take the muscle mass off (deltoids, lats, biceps, quads, traps), along the normals
  for (let w = 0; w < nW; w++) {
    const d = everydayAmount(S, wz[w], wp[w * 3], wp[w * 3 + 1], wp[w * 3 + 2], wn[w * 3], wn[w * 3 + 1], wn[w * 3 + 2]);
    for (let k = 0; k < 3; k++) wp[w * 3 + k] -= wn[w * 3 + k] * d;
  }
  // the groin smoothed flat (the bases are anatomical under their underwear): a local Laplacian, front and middle only
  { const gm = new Float32Array(nW); for (let w = 0; w < nW; w++) { const x = wp[w * 3], y = wp[w * 3 + 1], z = wp[w * 3 + 2]; const d = Math.hypot(x / 0.07, (y - (lm.crotch + 0.03)) / 0.07); gm[w] = (wz[w] === ZONE.torso || wz[w] === ZONE.leg) && z > -0.02 ? Math.exp(-d * d) : 0; }
    for (let it = 0; it < [40, 14, 3][lod]; it++) { yield; for (let w = 0; w < nW; w++) { if (gm[w] < 0.01) { tmp[w * 3] = wp[w * 3]; tmp[w * 3 + 1] = wp[w * 3 + 1]; tmp[w * 3 + 2] = wp[w * 3 + 2]; continue; } let sx = 0, sy = 0, sz = 0, c = 0; for (let k = off[w]; k < off[w + 1]; k++) { const a = adj[k]; sx += wp[a * 3]; sy += wp[a * 3 + 1]; sz += wp[a * 3 + 2]; c++; } const f = 0.6 * gm[w];
      tmp[w * 3] = wp[w * 3] + (sx / c - wp[w * 3]) * f; tmp[w * 3 + 1] = wp[w * 3 + 1] + (sy / c - wp[w * 3 + 1]) * f; tmp[w * 3 + 2] = wp[w * 3 + 2] + (sz / c - wp[w * 3 + 2]) * f; } wp.set(tmp); } }
  // shoes: the toes melted into one smooth foot (plain Laplacian on the feet), the sole flattened
  const fm = new Float32Array(nW); for (let w = 0; w < nW; w++) fm[w] = wz[w] === ZONE.foot ? 1 : (wz[w] === ZONE.leg && wp[w * 3 + 1] < lm.ankle + 0.05 ? 0.5 : 0);
  const fiters = [90, 25, 5][lod];
  for (let it = 0; it < fiters; it++) { yield; for (let w = 0; w < nW; w++) { if (!fm[w]) { tmp[w * 3] = wp[w * 3]; tmp[w * 3 + 1] = wp[w * 3 + 1]; tmp[w * 3 + 2] = wp[w * 3 + 2]; continue; } let sx = 0, sy = 0, sz = 0, c = 0; for (let k = off[w]; k < off[w + 1]; k++) { const a = adj[k]; sx += wp[a * 3]; sy += wp[a * 3 + 1]; sz += wp[a * 3 + 2]; c++; } const f = 0.5 * fm[w];
    tmp[w * 3] = wp[w * 3] + (sx / c - wp[w * 3]) * f; tmp[w * 3 + 1] = wp[w * 3 + 1] + (sy / c - wp[w * 3 + 1]) * f; tmp[w * 3 + 2] = wp[w * 3 + 2] + (sz / c - wp[w * 3 + 2]) * f; } wp.set(tmp); }
  normals();
  for (let w = 0; w < nW; w++) if (fm[w] === 1) { for (let k = 0; k < 3; k++) wp[w * 3 + k] += wn[w * 3 + k] * 0.007; if (wp[w * 3 + 1] < 0.012) wp[w * 3 + 1] = Math.max(-0.004, wp[w * 3 + 1] - 0.006); }
  normals(); yield;
  for (let i = 0; i < g.n; i++) { const w = wid[i]; for (let k = 0; k < 3; k++) { g.p[i * 3 + k] = wp[w * 3 + k]; g.nr[i * 3 + k] = wn[w * 3 + k]; } }
  // build morphs (the same analytic field at every level, so changing level does not change the figure)
  for (let i = 0; i < g.n; i++) {
    const x = g.p[i * 3], y = g.p[i * 3 + 1], z = g.p[i * 3 + 2], nx = g.nr[i * 3], ny = g.nr[i * 3 + 1], nz = g.nr[i * 3 + 2], zn = g.zk[i * 2];
    const [h, t] = buildAmount(S, zn, x, y, z, nx, ny, nz);
    g.hv[i * 3] = nx * h; g.hv[i * 3 + 1] = ny * h * 0.5; g.hv[i * 3 + 2] = nz * h;
    g.th[i * 3] = -nx * t; g.th[i * 3 + 1] = -ny * t * 0.5; g.th[i * 3 + 2] = -nz * t;
  }
  yield; const geo = gToGeometry(g), cgeo = null;
  return { g, geo, tris: g.idx.length / 3 };
}
function everydayAmount(S, zn, x, y, z, nx, ny, nz) {          // metres taken off along the normal (always)
  const lm = S.lm, g = (c, w, v) => Math.exp(-((v - c) * (v - c)) / (2 * w * w)), fem = S.sex === 'f', k = (fem ? 0.8 : 1.15) * (S.kid ? 0.6 : 1);
  if (zn === ZONE.arm) { const t = (Math.abs(x) - lm.shX) / (lm.wrX - lm.shX); return k * (0.022 * g(0.02, 0.12, t) + 0.016 * g(0.33, 0.16, t) + 0.01 * g(0.62, 0.12, t)) * (0.6 + 0.4 * Math.abs(ny) + 0.3 * Math.abs(nz)); }   // (round three: slimmer still)
  if (zn === ZONE.torso) {
    const lats = 0.04 * Math.abs(nx) * g(lm.chest - 0.06, 0.09, y) * smooth(0.07, 0.14, Math.abs(x));
    const pecs = fem && !S.kid ? 0.01 * Math.max(0, nz) * g(lm.chest - 0.01, 0.05, y) * smooth(0.02, 0.06, Math.abs(x)) : 0.022 * Math.max(0, nz) * g(lm.chest + 0.02, 0.06, y);   // (women: a little less bust)
    const bust = fem && S.kid ? 0.04 * Math.max(0, nz) * g(lm.chest - 0.01, 0.06, y) * smooth(0.0, 0.05, Math.abs(x)) : 0;
    const traps = 0.032 * g(lm.shoulder + 0.03, 0.045, y) * smooth(0.04, 0.1, Math.abs(x)) * Math.max(0, ny + 0.3);
    const abs = 0.006 * Math.max(0, nz) * g(lm.waist + 0.08, 0.1, y);
    return k * (lats + pecs + traps + abs) + bust;
  }
  if (zn === ZONE.leg) { const t = (lm.crotch - y) / (lm.crotch - lm.ankle); return k * (0.014 * g(0.3, 0.2, t) + 0.008 * g(0.7, 0.12, t)); }
  if (zn === ZONE.head) return (fem ? 0.5 : 1) * (0.018 * g(lm.headJ.y - 0.07, 0.04, y) * smooth(0.03, 0.07, Math.abs(x)) + 0.006 * g(lm.headJ.y - 0.04, 0.035, y));   // the neck: traps and girth
  return 0;
}
function buildAmount(S, zn, x, y, z, nx, ny, nz) {             // metres along the normal for 'heavy' (+) and 'thin' (−)
  const lm = S.lm, g = (c, w, v) => Math.exp(-((v - c) * (v - c)) / (2 * w * w));
  const fem = S.sex === 'f';
  if (zn === ZONE.torso) {
    const belly = 0.075 * Math.pow(Math.max(0, nz), 0.8) * g(lm.waist + 0.02, 0.11, y);
    const hips = (fem ? 0.04 : 0.025) * g(lm.crotch + 0.06, 0.09, y) * (0.5 + 0.5 * Math.abs(nx) + Math.max(0, -nz) * 0.6);
    const chest = 0.018 * g(lm.chest, 0.08, y) * (fem ? 1.2 : 1);
    const back = 0.02 * Math.max(0, -nz) * g(lm.waist + 0.1, 0.12, y);
    const sides = 0.025 * Math.abs(nx) * g(lm.waist, 0.1, y);
    return [0.008 + belly + hips + chest + back + sides, 0.012 + 0.012 * g(lm.waist, 0.12, y)];
  }
  if (zn === ZONE.leg) { const t = clamp((lm.crotch - y) / (lm.crotch - lm.ankle), 0, 1); return [lerp(fem ? 0.04 : 0.03, 0.008, smooth(0, 0.75, t)), lerp(0.018, 0.006, t)]; }
  if (zn === ZONE.arm) { const t = clamp((Math.abs(x) - lm.shX) / (lm.wrX - lm.shX), -0.3, 1); return [lerp(0.022, 0.007, smooth(0, 1, t)), lerp(0.012, 0.004, t)]; }
  if (zn === ZONE.head) { const neck = g(lm.neck, 0.04, y) * 0.02; const jowl = (y < lm.mouth + 0.01 && z > 0.0) ? 0.012 * g(lm.chin + 0.02, 0.03, y) : 0; const cheek = 0.006 * g(lm.mouth + 0.02, 0.025, y) * Math.abs(nx); return [neck + jowl + cheek, 0.004 * g(lm.neck, 0.04, y)]; }
  if (zn === ZONE.hand) return [0.003, 0.001];
  return [0.002, 0];
}

// --------------------------------------------------------------- clips: the library skeleton, retargeting, strides
function readClipSkeleton(scene) {
  const out = { names: [], parent: [], q: [], p: {} };
  const bones = []; scene.traverse(o => { if (o !== scene && o.name !== 'Armature') bones.push(o); });
  for (const b of bones) { out.names.push(b.name); }
  out.idx = Object.fromEntries(out.names.map((n, i) => [n, i]));
  bones.forEach((b, i) => { out.parent[i] = out.idx[b.parent && b.parent.name] ?? -1; out.q[i] = b.quaternion.clone(); out.p[b.name] = b.position.clone(); });
  out.restWorldQ = []; for (let i = 0; i < bones.length; i++) out.restWorldQ[i] = out.parent[i] < 0 ? out.q[i].clone() : out.restWorldQ[out.parent[i]].clone().multiply(out.q[i]);
  return out;
}
// The clip drives the body by WORLD rotation, with each joint's rest offset kept (the two rests are both T-poses, but the
// bones' own axes differ by up to 17°): W_body(t) = W_clip(t) · W_clip(rest)⁻¹ · W_body(rest); local = W_parent⁻¹ · W.
// The pelvis travel is the clip's, scaled by the ratio of the pelvis heights.
function retarget(L, S, anim) {
  const CS = L.clipSkel, n = Math.round(anim.duration * FPS) + 1, nJ = S.nJ;
  const loop = /_Loop$/.test(anim.name);
  const Q = new Float32Array(n * nJ * 4), P = new Float32Array(n * 3);
  const tracks = {}; for (const t of anim.tracks) { const [node, prop] = t.name.split('.'); tracks[node + '.' + prop] = t; }
  const ci = S.names.map(nm => CS.idx[nm]);
  const off = S.names.map((nm, i) => CS.restWorldQ[ci[i]].clone().invert().multiply(S.restWorldQ[i]));
  const cq = new Array(CS.names.length), cw = new Array(CS.names.length);
  for (let i = 0; i < CS.names.length; i++) { cq[i] = new THREE.Quaternion(); cw[i] = new THREE.Quaternion(); }
  const bw = S.names.map(() => new THREE.Quaternion()), tmp = new THREE.Quaternion();
  const pelRestC = CS.p.pelvis, pelRestB = new THREE.Vector3().fromArray(S.restPos, S.idx.pelvis * 3);
  const armIn = GRIP.has(anim.name) || /^Sitting|Driving/.test(anim.name) ? 0 : 0.06;
  const inArm = i => { let j = i; while (j >= 0 && !/^upperarm_/.test(S.names[j])) j = S.parent[j]; return j >= 0 ? S.names[j].slice(-1) : null; };
  const adduct = S.names.map((n, i) => { if (/^(thigh|calf)_[lr]$/.test(n)) return new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), n.endsWith('_l') ? -0.045 : 0.045);
    const a = inArm(i); return a && armIn ? new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), a === 'l' ? -armIn : armIn) : null; });
  const relax = GRIP.has(anim.name) ? null : relaxedHands(S);
  const k = pelRestB.z / pelRestC.z;                         // root space is Z-up (the root joint turns it Y-up)
  for (let f = 0; f < n; f++) {
    for (let i = 0; i < CS.names.length; i++) {
      const tr = tracks[CS.names[i] + '.quaternion'];
      if (tr) { const kk = Math.min(f, tr.times.length - 1); cq[i].fromArray(tr.values, kk * 4); } else cq[i].copy(CS.q[i]);
      cw[i].copy(CS.parent[i] < 0 ? cq[i] : cw[CS.parent[i]].clone().multiply(cq[i]));
    }
    for (let i = 0; i < nJ; i++) {
      bw[i].copy(cw[ci[i]]).multiply(off[i]);
      if (adduct[i]) bw[i].premultiply(adduct[i]);              // everyday stance: the legs a little closer (not the feet: they stay flat)
      if (S.parent[i] < 0) tmp.copy(bw[i]); else tmp.copy(bw[S.parent[i]]).invert().multiply(bw[i]);
      tmp.normalize().toArray(Q, (f * nJ + i) * 4);
      if (relax && relax.w[i] > 0) { nlerpInto(Q, (f * nJ + i) * 4, Q, (f * nJ + i) * 4, relax.q, i * 4, relax.w[i]); _q.fromArray(Q, (f * nJ + i) * 4); bw[i].copy(S.parent[i] < 0 ? _q : bw[S.parent[i]].clone().multiply(_q)); }
    }
    const pt = tracks['pelvis.position'];
    const pv = pt ? new THREE.Vector3().fromArray(pt.values, Math.min(f, pt.times.length - 1) * 3) : pelRestC.clone();
    pv.sub(pelRestC).multiplyScalar(k).add(pelRestB).toArray(P, f * 3);
  }
  return { name: anim.name, n, dur: (n - 1) / FPS, loop, Q, P };
}

// relaxed hands: the clips' idle fists opened to a natural half-curl (the grips — wheel, box, phone, rail — keep the clip's fingers)
const GRIP = new Set(['Driving_Loop', 'Walk_Carry_Loop', 'Push_Loop', 'Idle_TalkingPhone_Loop', 'PickUp_Table', 'Consume', 'Interact', 'Idle_Rail_Loop', 'Crouch_Idle_Loop']);
function relaxedHands(S) {
  if (S.relaxed) return S.relaxed;
  const q = new Float32Array(S.restQuat), w = new Float32Array(S.nJ);
  for (let i = 0; i < S.nJ; i++) {
    const m = /^(index|middle|ring|pinky|thumb)_0([123])_([lr])$/.exec(S.names[i]); if (!m) continue;
    const thumb = m[1] === 'thumb', seg = +m[2], side = m[3] === 'l' ? -1 : 1;
    const ang = thumb ? [0, 0.15, 0.2, 0.15][seg] : ({ index: 0.25, middle: 0.32, ring: 0.38, pinky: 0.44 }[m[1]]) * [0, 1.0, 1.15, 0.8][seg];
    const axis = thumb ? new THREE.Vector3(0, 1, 0.4).normalize() : new THREE.Vector3(0, 0, 1);
    const Wr = S.restWorldQ[i], R = new THREE.Quaternion().setFromAxisAngle(axis, side * ang);
    const delta = Wr.clone().invert().multiply(R).multiply(Wr);   // the world bend, in the joint's own frame
    new THREE.Quaternion().fromArray(S.restQuat, i * 4).multiply(delta).normalize().toArray(q, i * 4);
    w[i] = thumb ? 0.65 : 0.85;
  }
  return (S.relaxed = { q, w });
}
// sample a clip at t seconds into a pose buffer (nJ×4 quats + pelvis xyz)
function poseSize(S) { return S.nJ * 4 + 3; }
function sampleClip(S, c, t, out) {
  let f;
  if (c.loop) { const u = ((t / c.dur) % 1 + 1) % 1; f = u * (c.n - 1); } else f = clamp(t * FPS, 0, c.n - 1);
  const f0 = Math.floor(f), f1 = Math.min(f0 + 1, c.n - 1), a = f - f0, nJ = S.nJ, Q = c.Q;
  for (let i = 0; i < nJ; i++) nlerpInto(out, i * 4, Q, (f0 * nJ + i) * 4, Q, (f1 * nJ + i) * 4, a);
  const pb = nJ * 4; for (let k = 0; k < 3; k++) out[pb + k] = lerp(c.P[f0 * 3 + k], c.P[f1 * 3 + k], a);
  return out;
}
function blendPose(S, out, a, b, w) {                          // out = mix(a, b, w)
  const nJ = S.nJ; for (let i = 0; i < nJ; i++) nlerpInto(out, i * 4, a, i * 4, b, i * 4, w);
  const pb = nJ * 4; for (let k = 0; k < 3; k++) out[pb + k] = lerp(a[pb + k], b[pb + k], w);
}

// forward kinematics of a pose buffer → world matrices (Float32Array nJ×16), skeleton space (the person's own frame)
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _s1 = new THREE.Vector3(1, 1, 1);
function fk(S, pose, out) {
  const nJ = S.nJ, pb = nJ * 4;
  for (let i = 0; i < nJ; i++) {
    _q.fromArray(pose, i * 4);
    if (S.names[i] === 'pelvis') _v.set(pose[pb], pose[pb + 1], pose[pb + 2]); else _v.fromArray(S.restPos, i * 3);
    _m.compose(_v, _q, _s1);
    const p = S.parent[i];
    if (p >= 0) { const M = _mw; M.fromArray(out, p * 16); M.multiply(_m); M.toArray(out, i * 16); } else _m.toArray(out, i * 16);
  }
  return out;
}
const _mw = new THREE.Matrix4();
function jointWorldPos(S, W, name, v = new THREE.Vector3()) { const i = S.idx[name]; return v.set(W[i * 16 + 12], W[i * 16 + 13], W[i * 16 + 14]); }

// the locomotion clips: stride (m per cycle at scale 1, the planted foot's travel) and the phase of the left foot's contact
function measureLoco(S) {
  const W = new Float32Array(S.nJ * 16), pose = new Float32Array(poseSize(S)), v = new THREE.Vector3();
  S.loco = {};
  for (const nm of ['Walk_Loop', 'Walk_Formal_Loop', 'Walk_Carry_Loop', 'Jog_Fwd_Loop', 'Sprint_Loop', 'Push_Loop']) {
    const c = S.clips[nm]; if (!c) continue;
    const m = c.n - 1, L = [], R = [];
    for (let f = 0; f < m; f++) { sampleClip(S, c, f / FPS, pose); fk(S, pose, W); L.push(jointWorldPos(S, W, 'ball_l', v).clone()); R.push(jointWorldPos(S, W, 'ball_r', v).clone()); }
    let minY = Infinity; for (const p of [...L, ...R]) minY = Math.min(minY, p.y);
    // the planted foot: the lower one, its ball within 15 mm of its own lowest; its mean backward speed in place is the
    // speed that keeps it still on the ground
    const lmin = Math.min(...L.map(p => p.y)), rmin = Math.min(...R.map(p => p.y));
    let D = 0, cnt = 0;
    for (let f = 0; f < m; f++) { const g = (f + 1) % m;
      for (const [F2, fm, O] of [[L, lmin, R], [R, rmin, L]]) if (F2[f].y < fm + 0.015 && F2[f].y <= O[f].y + 0.004) { D += -(F2[g].z - F2[f].z); cnt++; } }
    const vz = cnt ? D / cnt * FPS : 1, segs = { length: cnt }, best = 0;
    let fmax = 0; for (let f = 0; f < m; f++) if (L[f].z > L[fmax].z) fmax = f;   // the left foot farthest forward: its strike
    c.stride = vz * c.dur; c.speed = vz; c.phase0 = fmax / m; c.footY = minY; c.stances = segs.length; c.slide0 = best;
    S.loco[nm] = { stride: c.stride, speed: c.speed, phase0: c.phase0 };
  }
}

// --------------------------------------------------------------- derived clips: applause (seated, standing), stairs
// Clapping by two-bone IK on each arm toward hand targets in front of the chest, on top of the idle (the free library has no clap)
function* deriveClips(S) {
  const nJ = S.nJ;
  const make = (srcName, name, claps, opts = {}) => {
    const src = S.clips[srcName], n = src.n, Q = new Float32Array(src.Q), P = new Float32Array(src.P);
    const c = { name, n, dur: src.dur, loop: true, Q, P };
    const pose = new Float32Array(poseSize(S)), W = new Float32Array(nJ * 16);
    for (let f = 0; f < n; f++) {
      for (let i = 0; i < nJ * 4; i++) pose[i] = Q[f * nJ * 4 + i]; for (let k = 0; k < 3; k++) pose[nJ * 4 + k] = P[f * 3 + k];
      const ph = (f / (n - 1)) * claps;                      // integer claps per loop: the seam is clean
      const u = 0.5 + 0.5 * Math.cos(ph * Math.PI * 2);      // 1 = hands together
      clapIK(S, pose, W, Math.pow(u, 3), opts);
      for (let i = 0; i < nJ * 4; i++) Q[f * nJ * 4 + i] = pose[i];
    }
    S.clips[name] = c;
  };
  yield* restPoses(S);
  make('Sitting_Rest_Loop', 'Sitting_Clap_Loop', 5, { seated: true }); yield;
  make('Idle_Loop', 'Clap_Loop', 8, {}); yield;
  yield* trapdoorPoses(S);
  // stairs: the walk with the swing leg lifted (hip and knee flexed by the swing phase) and its stride halved
  for (const [name, dir] of [['Stairs_Up_Loop', 1], ['Stairs_Down_Loop', -1]]) {
    yield; const src = S.clips.Walk_Loop, idle = S.clips.Idle_Loop, n = src.n, Q = new Float32Array(src.Q), P = new Float32Array(src.P);
    const ipose = sampleClip(S, idle, 0, new Float32Array(poseSize(S)));
    const tq = new THREE.Quaternion(), ax = new THREE.Vector3(), lq = new THREE.Quaternion(), wq = new THREE.Quaternion();
    const W = new Float32Array(nJ * 16), pose = new Float32Array(poseSize(S));
    for (let f = 0; f < n; f++) {
      const u = f / (n - 1), ph = ((u - src.phase0) % 1 + 1) % 1;
      for (let i = 0; i < nJ; i++) { const nm = S.names[i]; if (/^(thigh|calf|foot)_/.test(nm)) nlerpInto(Q, (f * nJ + i) * 4, Q, (f * nJ + i) * 4, ipose, i * 4, 0.45); }
      for (let i = 0; i < nJ * 4; i++) pose[i] = Q[f * nJ * 4 + i]; for (let k = 0; k < 3; k++) pose[nJ * 4 + k] = P[f * 3 + k];
      fk(S, pose, W);
      for (const [side, off] of [['l', 0], ['r', 0.5]]) {
        const s = ((ph - off) % 1 + 1) % 1;                   // 0 = this foot strikes; swing roughly 0.55..1
        const lift = Math.pow(Math.max(0, Math.sin(clamp((s - 0.5) / 0.5, 0, 1) * Math.PI)), 1.2) * (dir > 0 ? 1 : 0.7);
        // flex the hip about the body's left-right axis (world X), the knee the other way
        for (const [jn, ang] of [['thigh_' + side, -0.55 * lift], ['calf_' + side, 0.95 * lift], ['foot_' + side, -0.25 * lift]]) {
          const i = S.idx[jn], p = S.parent[i];
          _m.fromArray(W, p * 16); wq.setFromRotationMatrix(_m);                        // parent world rotation
          lq.fromArray(Q, (f * nJ + i) * 4); const w = wq.clone().multiply(lq);
          tq.setFromAxisAngle(ax.set(1, 0, 0), ang); w.premultiply(tq);
          lq.copy(wq).invert().multiply(w).normalize().toArray(Q, (f * nJ + i) * 4);
          for (let k = 0; k < nJ * 4; k++) pose[k] = Q[f * nJ * 4 + k]; fk(S, pose, W);
        }
      }
      P[f * 3 + 2] += 0.02 * dir;                             // a little forward lean of the hips going up
    }
    S.clips[name] = { name, n, dur: src.dur, loop: true, Q, P, stride: 0.56, speed: 0.56 / src.dur, phase0: src.phase0 };
    S.loco[name] = { stride: 0.56, speed: 0.56 / src.dur, phase0: src.phase0 };
  }
}
// a copy of a clip, every frame changed by fn(pose, W, frame, u)
function* modClip(S, srcName, name, fn) {
  const src = S.clips[srcName], nJ = S.nJ, n = src.n, Q = new Float32Array(src.Q), P = new Float32Array(src.P);
  const pose = new Float32Array(poseSize(S)), W = new Float32Array(nJ * 16);
  for (let f = 0; f < n; f++) {
    for (let i = 0; i < nJ * 4; i++) pose[i] = Q[f * nJ * 4 + i]; for (let k = 0; k < 3; k++) pose[nJ * 4 + k] = P[f * 3 + k];
    if (f % 16 === 15) yield; fk(S, pose, W); fn(pose, W, f, f / (n - 1));
    for (let i = 0; i < nJ * 4; i++) Q[f * nJ * 4 + i] = pose[i]; for (let k = 0; k < 3; k++) P[f * 3 + k] = pose[nJ * 4 + k];
  }
  const c = Object.assign({}, src, { name, Q, P }); S.clips[name] = c; return c;
}
const _v3 = () => new THREE.Vector3();
// standing at ease: feet under the hips, toes less turned out; arms hanging at the sides, elbows soft, palms in (the library's
// idles stand like the mannequin: wide, arms held out)
function relaxStand(S, pose, W, arms, u) {
  { // the library's idles stand with soft, bent knees (a fighter's stance): the legs straightened by raising the pelvis, feet kept
    const ank = {}, gain = []; for (const side of ['l', 'r']) { const hip = jointWorldPos(S, W, 'thigh_' + side, _v3()), kn = jointWorldPos(S, W, 'calf_' + side, _v3()), a = jointWorldPos(S, W, 'foot_' + side, _v3());
      a.z = lerp(a.z, hip.z + 0.035, 0.8); ank[side] = a;          // (the feet drawn back under the hips: the library stands with its hips sat back)
      const L = hip.distanceTo(kn) + kn.distanceTo(a), h = Math.hypot(hip.x - a.x, hip.z - a.z); gain.push(Math.sqrt(Math.max(0, (L * 0.996) ** 2 - h * h)) - (hip.y - a.y)); }
    const up = Math.max(0, Math.min(...gain) * 0.6 + Math.max(...gain) * 0.4), pb = S.nJ * 4;   // (the straighter leg's foot may lift a few mm: the IK clamps)
    pose[pb + 2] += up; fk(S, pose, W); for (const side of ['l', 'r']) legIK(S, pose, W, side, ank[side]);
  }
  for (const side of ['l', 'r']) {
    const s = side === 'l' ? 1 : -1, hip = jointWorldPos(S, W, 'thigh_' + side, _v3()), ank = jointWorldPos(S, W, 'foot_' + side, _v3());
    // the whole leg swung in about the hip (knee and foot keep their bend; the foot stays flat)
    const iT = S.idx['thigh_' + side], iF0 = S.idx['foot_' + side], footW = worldQ(W, iF0, new THREE.Quaternion()), len = Math.max(0.3, hip.y - ank.y);
    const want = lerp(ank.x, hip.x * 0.8, 0.9), ang = -Math.atan2(ank.x - want, len);
    const tq = worldQ(W, iT, new THREE.Quaternion()).premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), ang)); setWorldQ(S, pose, W, iT, tq); fk(S, pose, W);
    setWorldQ(S, pose, W, iF0, footW); fk(S, pose, W);
    // the toes turned in a little toward forward
    const iF = S.idx['foot_' + side], ball = jointWorldPos(S, W, 'ball_' + side, _v3()), a2 = jointWorldPos(S, W, 'foot_' + side, _v3());
    const yaw = Math.atan2(ball.x - a2.x, ball.z - a2.z), fq = worldQ(W, iF, new THREE.Quaternion()).premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -yaw * 0.55));
    setWorldQ(S, pose, W, iF, fq); fk(S, pose, W);
  }
  if (!arms) return;
  for (const side of ['l', 'r']) {
    const s = side === 'l' ? 1 : -1, sh = jointWorldPos(S, W, 'upperarm_' + side, _v3()), el = jointWorldPos(S, W, 'lowerarm_' + side, _v3()), wr = jointWorldPos(S, W, 'hand_' + side, _v3());
    const len = sh.distanceTo(el) + el.distanceTo(wr), sway = 0.015 * Math.sin(u * Math.PI * 2 + (s > 0 ? 0 : 1.3));
    const T = sh.clone().add(new THREE.Vector3(s * 0.042, -len * 0.96, 0.015 + sway));
    T.lerp(wr, 0.12);
    armIK(S, pose, W, side, T, new THREE.Vector3(s * 0.25, 0, -1), new THREE.Vector3(s * 0.06, -1, 0.1), new THREE.Vector3(-s, 0, 0.2));
  }
}
// seated at rest, by variant: 'lap' (hands on the thighs), 'armrest', 'lean' (toward a neighbour), 'programme' (one hand holds it
// up), 'crossed' (right leg over the left)
function relaxSeat(S, pose, W, kind, u) {
  const turn = (j, axis, ang) => { const i = S.idx[j], q = worldQ(W, i, new THREE.Quaternion()).premultiply(new THREE.Quaternion().setFromAxisAngle(axis, ang)); setWorldQ(S, pose, W, i, q); fk(S, pose, W); };
  const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
  if (kind === 'lean') { const b = 0.07 + 0.01 * Math.sin(u * Math.PI * 2); turn('spine_02', Z, -b); turn('spine_03', Z, -b); turn('neck_01', Z, 0.1); turn('Head', Y, -0.35); turn('Head', Z, -0.12); }
  if (kind === 'programme') { turn('neck_01', X, 0.18); turn('Head', X, 0.22); }
  if (kind === 'crossed') {
    const kl = jointWorldPos(S, W, 'calf_l', _v3()), T = kl.clone().add(new THREE.Vector3(0.11, 0.13, 0.05)); legIK(S, pose, W, 'r', T);
    const iF = S.idx.foot_r, fq = worldQ(W, iF, new THREE.Quaternion()).premultiply(new THREE.Quaternion().setFromAxisAngle(X, 0.35)); setWorldQ(S, pose, W, iF, fq); fk(S, pose, W);
  }
  for (const side of ['l', 'r']) {
    const s = side === 'l' ? 1 : -1, hip = jointWorldPos(S, W, 'thigh_' + side, _v3()), knee = jointWorldPos(S, W, 'calf_' + side, _v3()), pel = jointWorldPos(S, W, 'pelvis', _v3());
    const thigh = knee.clone().sub(hip).normalize();
    if (kind === 'programme' && side === 'l') {
      const ch = jointWorldPos(S, W, 'spine_03', _v3());
      armIK(S, pose, W, side, new THREE.Vector3(0.05, ch.y - 0.16, ch.z + 0.27), new THREE.Vector3(0.6, -0.6, -0.3), new THREE.Vector3(-0.3, 0.5, 0.8), new THREE.Vector3(0.1, 0.6, -0.8));
      continue;
    }
    if (kind === 'armrest') { armIK(S, pose, W, side, new THREE.Vector3(pel.x + s * 0.29, pel.y + 0.13, pel.z + 0.2), new THREE.Vector3(s * 0.5, -0.5, -0.7), new THREE.Vector3(s * 0.1, -0.25, 1), new THREE.Vector3(0, -1, 0)); continue; }
    // the hand on the thigh, a little to the inside, fingers toward the knee, palm down (both on the crossed knee when crossed)
    let T = hip.clone().lerp(knee, 0.5).add(new THREE.Vector3(-s * 0.02, 0.085, 0));
    if (kind === 'crossed') { const kr = jointWorldPos(S, W, 'calf_r', _v3()); T = kr.clone().add(new THREE.Vector3(s * 0.07, 0.07, -0.06)); }
    armIK(S, pose, W, side, T, new THREE.Vector3(s * 0.7, 0, -0.7), thigh.clone().add(new THREE.Vector3(-s * 0.15, -0.3, 0)), new THREE.Vector3(0, -1, 0));
  }
}
function* restPoses(S) {
  yield* modClip(S, 'Idle_Loop', 'Idle_Loop', (p, W, f, u) => relaxStand(S, p, W, true, u));
  for (const n of ['Idle_Talking_Loop', 'Idle_TalkingPhone_Loop', 'Idle_FoldArms_Loop', 'Idle_No_Loop', 'Yes', 'Consume']) yield* modClip(S, n, n, (p, W, f, u) => relaxStand(S, p, W, false, u));
  yield* modClip(S, 'Sitting_Idle_Loop', 'Sitting_Rest_Loop', (p, W, f, u) => relaxSeat(S, p, W, 'lap', u));
  yield* modClip(S, 'Sitting_Idle_Loop', 'Sitting_Armrest_Loop', (p, W, f, u) => relaxSeat(S, p, W, 'armrest', u));
  yield* modClip(S, 'Sitting_Idle_Loop', 'Sitting_Lean_Loop', (p, W, f, u) => relaxSeat(S, p, W, 'lean', u));
  yield* modClip(S, 'Sitting_Idle_Loop', 'Sitting_Programme_Loop', (p, W, f, u) => relaxSeat(S, p, W, 'programme', u));
  yield* modClip(S, 'Sitting_Idle_Loop', 'Sitting_Crossed_Loop', (p, W, f, u) => relaxSeat(S, p, W, 'crossed', u));
}
// THE TRAPDOOR's three (assets/trapdoor/folk.js: bowl, putt, aim; docs/trapdoor/floor-module.md): a bowler's swing, slide and release (once, 2.2 s,
// the ball away at 1.15 s, the right hand then 0.25 m right, 0.35 m forward, 0.35 m up), a putting stroke along the body's left-right line (once,
// 1.6 s, the ball struck at 0.8 s going to the left), a phaser held up in both hands (a loop). Body frame: +z ahead, +x its left, y up.
function* trapdoorPoses(S) {
  const nJ = S.nJ, pb = nJ * 4, base = sampleClip(S, S.clips.Idle_Loop, 0, new Float32Array(poseSize(S))), V = (x, y, z) => new THREE.Vector3(x, y, z), X = V(1, 0, 0), Y = V(0, 1, 0), W = new Float32Array(nJ * 16), pose = new Float32Array(poseSize(S));
  fk(S, base, W); const k = jointWorldPos(S, W, 'neck_01', _v3()).y / 1.5, aL = jointWorldPos(S, W, 'foot_l', _v3()), aR = jointWorldPos(S, W, 'foot_r', _v3());
  const turn = (j, axis, ang) => { if (Math.abs(ang) < 1e-4) return; const i = S.idx[j], q = worldQ(W, i, new THREE.Quaternion()).premultiply(new THREE.Quaternion().setFromAxisAngle(axis, ang)); setWorldQ(S, pose, W, i, q); fk(S, pose, W); };
  const key = (K, t) => { let i = 0; while (i < K.length - 2 && K[i + 1][0] < t) i++; const a = K[i], b = K[i + 1], u = smooth(0, 1, clamp((t - a[0]) / (b[0] - a[0]), 0, 1)); return a.slice(1).map((v, j) => v + (b[j + 1] - v) * u); };
  const make = function* (name, dur, loop, fn) { const n = Math.round(dur * FPS) + 1, Q = new Float32Array(n * nJ * 4), P = new Float32Array(n * 3); for (let f = 0; f < n; f++) { if (f % 16 === 15) yield; pose.set(base); fk(S, pose, W); fn(f / FPS, f / (n - 1)); for (let i = 0; i < nJ * 4; i++) Q[f * nJ * 4 + i] = pose[i]; for (let j = 0; j < 3; j++) P[f * 3 + j] = pose[pb + j]; } S.clips[name] = { name, n, dur, loop, Q, P }; };
  const feet = (drop, l, r) => { pose[pb + 2] -= drop * k; fk(S, pose, W); legIK(S, pose, W, 'l', V(aL.x + l[0] * k, aL.y + l[1] * k, aL.z + l[2] * k)); fk(S, pose, W); legIK(S, pose, W, 'r', V(aR.x + r[0] * k, aR.y + r[1] * k, aR.z + r[2] * k)); fk(S, pose, W); };
  const lean = a => { turn('spine_01', X, a * 0.35); turn('spine_02', X, a * 0.35); turn('spine_03', X, a * 0.3); turn('neck_01', X, -a * 0.45); };
  yield* make('TD_Bowl', 2.2, false, t => {        // [time, drop, lean, left foot ahead, right foot back, right hand x y z, left hand x y z]
    const q = key([[0, 0.03, 0.08, 0, 0, -0.18, 0.98, 0.46, -0.02, 0.98, 0.46], [0.22, 0.08, 0.2, 0.08, 0, -0.27, 0.62, 0.16, 0.2, 0.95, 0.35], [0.5, 0.14, 0.45, 0.22, -0.12, -0.27, 0.88, -0.58, 0.44, 1.0, 0.18], [1.15, 0.3, 0.62, 0.46, -0.42, -0.25, 0.35, 0.35, 0.5, 0.86, 0.05], [1.5, 0.26, 0.42, 0.46, -0.42, -0.14, 1.45, 0.46, 0.45, 0.9, 0.0], [1.8, 0.14, 0.2, 0.3, -0.2, -0.16, 1.3, 0.4, 0.36, 0.86, 0.05], [2.2, 0.02, 0.05, 0, 0, -0.24, 0.84, 0.05, 0.24, 0.84, 0.05]], t);
    feet(q[0], [0.02, 0, q[2]], [q[3] < -0.2 ? 0.14 : 0, q[3] < -0.2 ? 0.05 : 0, q[3]]); lean(q[1]); armIK(S, pose, W, 'r', V(q[4] * k, q[5] * k, q[6] * k), V(-0.2, 0, -1), V(0, -0.5, 1), V(0, 0.4, 1)); armIK(S, pose, W, 'l', V(q[7] * k, q[8] * k, q[9] * k), V(0.4, -0.4, -1), V(0.4, 0, 1), V(0, -1, 0)); });
  yield* make('TD_Putt', 1.6, false, t => { const q = key([[0, 0.0], [0.5, -0.24], [0.8, 0.0], [1.1, 0.3], [1.6, 0.16]], t)[0]; feet(0.06, [0.05, 0, 0], [-0.05, 0, 0]); lean(0.62); turn('spine_02', Y, q * 0.5); for (const [s, side] of [[1, 'l'], [-1, 'r']]) armIK(S, pose, W, side, V((q + s * 0.025) * k, (0.8 - s * -0.045) * k, 0.4 * k), V(s * 0.8, 0, -0.6), V(0, -1, 0.2), V(-s, 0, 0)); });
  yield* make('TD_Aim', 2, true, (t, u) => { const w = 0.008 * Math.sin(u * Math.PI * 2); feet(0.05, [0.02, 0, 0.12], [-0.04, 0, -0.12]); lean(0.08); for (const [s, side] of [[1, 'l'], [-1, 'r']]) armIK(S, pose, W, side, V((s > 0 ? 0.03 : -0.05) * k, (1.36 + w) * k, (s > 0 ? 0.46 : 0.34) * k), V(s * 0.7, -0.9, -0.2), V(0, 0, 1), V(-s, 0, 0)); });
  for (const [name, dur, K] of [['TD_AxeThrow', AXE_DUR, AXE_KEYS], ['TD_DartThrow', DART_DUR, DART_KEYS]]) yield* make(name, dur, false, t => { const q = key(K, t); feet(q[0], [0.02, 0, q[2]], [q[3] < -0.02 ? -0.02 : 0, 0, q[3]]); lean(q[1]); armIK(S, pose, W, 'r', V(q[4] * k, q[5] * k, q[6] * k), V(-0.7, -0.5, -0.5), V(0, 0.75, 0.6), V(0.9, 0, 0.2)); armIK(S, pose, W, 'l', V(q[7] * k, q[8] * k, q[9] * k), V(0.7, -0.6, -0.4), V(0, -0.1, 1), V(0, -1, 0)); });
  for (const n in VR) { const m = VR[n], q = []; yield* make(m.clip, m.dur, !!m.loop, t => { vrFigure(n, t, q); const [l, r] = vrLift(n, t); feet(q[0], [0.03, l, q[3]], [-0.03, r, -q[4]]); lean(q[1]); turn('spine_02', Y, q[2]); armIK(S, pose, W, 'r', V(q[5] * k, q[6] * k, q[7] * k), V(-0.7, -0.8, -0.3), V(0, 0.25, 1), V(1, 0, 0)); armIK(S, pose, W, 'l', V(q[8] * k, q[9] * k, q[10] * k), V(0.7, -0.8, -0.3), V(0, 0.25, 1), V(-1, 0, 0)); }); if (m.stride) S.clips[m.clip].stride = m.stride; }
}
const _ik = { S: new THREE.Vector3(), E: new THREE.Vector3(), Wr: new THREE.Vector3(), T: new THREE.Vector3(), d: new THREE.Vector3(), pole: new THREE.Vector3(), nrm: new THREE.Vector3(),
  q: new THREE.Quaternion(), wq: new THREE.Quaternion(), pq: new THREE.Quaternion(), a: new THREE.Vector3(), b: new THREE.Vector3(), M: new THREE.Matrix4() };
function worldQ(W, i, out) { _ik.M.fromArray(W, i * 16); return out.setFromRotationMatrix(_ik.M); }
// set joint i's local rotation so its world rotation becomes wq (parent's world from W)
function setWorldQ(S, pose, W, i, wq) { const p = S.parent[i]; worldQ(W, p, _ik.pq); _ik.q.copy(_ik.pq).invert().multiply(wq).normalize().toArray(pose, i * 4); }
// two-bone IK on one arm: wrist to T, elbow toward pole; then the hand turned so the fingers point along fdir, palm along pdir
function armIK(S, pose, W, side, T, pole, fdir, pdir) {
  const iu = S.idx['upperarm_' + side], il = S.idx['lowerarm_' + side], ih = S.idx['hand_' + side];
  fk(S, pose, W);
  const Sv = jointWorldPos(S, W, 'upperarm_' + side, _ik.S), E = jointWorldPos(S, W, 'lowerarm_' + side, _ik.E).clone(), Wr = jointWorldPos(S, W, 'hand_' + side, _ik.Wr).clone();
  const a = E.distanceTo(Sv), b = Wr.distanceTo(E);
  const d = _ik.d.copy(T).sub(Sv); let dl = d.length(); const dir = d.clone().normalize(); dl = clamp(dl, Math.abs(a - b) + 1e-3, a + b - 1e-3);
  const ca = clamp((a * a + dl * dl - b * b) / (2 * a * dl), -1, 1), sa = Math.sqrt(1 - ca * ca);
  const pn = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir))).normalize();
  const Enew = Sv.clone().addScaledVector(dir, a * ca).addScaledVector(pn, a * sa);
  // upper arm: swing current direction → new
  const wq = worldQ(W, iu, new THREE.Quaternion()); const cur = E.clone().sub(Sv).normalize(), want = Enew.clone().sub(Sv).normalize();
  wq.premultiply(new THREE.Quaternion().setFromUnitVectors(cur, want)); setWorldQ(S, pose, W, iu, wq); fk(S, pose, W);
  const E2 = jointWorldPos(S, W, 'lowerarm_' + side, new THREE.Vector3()), W2 = jointWorldPos(S, W, 'hand_' + side, new THREE.Vector3());
  const lq = worldQ(W, il, new THREE.Quaternion()); const c2 = W2.clone().sub(E2).normalize(), w2 = T.clone().sub(E2).normalize();
  lq.premultiply(new THREE.Quaternion().setFromUnitVectors(c2, w2)); setWorldQ(S, pose, W, il, lq); fk(S, pose, W);
  if (fdir) {                                                // the hand: map its bind (finger, palm) axes onto (fdir, pdir)
    const rest = S.restWorldQ[ih], sgn = side === 'l' ? 1 : -1;
    const f0 = new THREE.Vector3(sgn, 0, 0), p0 = new THREE.Vector3(0, -1, 0);   // T-pose: fingers out along the arm, palms down
    const m0 = new THREE.Matrix4().makeBasis(f0, p0, f0.clone().cross(p0)), f1 = fdir.clone().normalize(), p1 = pdir.clone().sub(f1.clone().multiplyScalar(pdir.dot(f1))).normalize();
    const m1 = new THREE.Matrix4().makeBasis(f1, p1, f1.clone().cross(p1));
    const R = new THREE.Quaternion().setFromRotationMatrix(m1.multiply(m0.transpose()));
    setWorldQ(S, pose, W, ih, R.multiply(rest));
  }
}
// two-bone IK on one leg: the ankle to T, the knee kept in the plane it bends in now; the foot keeps its world rotation
const _fl = { inv: new THREE.Matrix4(), b: new THREE.Vector3(), w: new THREE.Vector3(), d: new THREE.Vector3(), a: new THREE.Vector3(),
  H: new THREE.Vector3(), K: new THREE.Vector3(), A: new THREE.Vector3(), q: new THREE.Quaternion(), f: new THREE.Quaternion(), u: new THREE.Vector3(), v: new THREE.Vector3(), n: new THREE.Vector3(), s: new THREE.Quaternion() };
function legIK(S, pose, W, side, T) {
  const it = S.idx['thigh_' + side], ic = S.idx['calf_' + side], iff = S.idx['foot_' + side];
  const H = jointWorldPos(S, W, 'thigh_' + side, _fl.H), K = jointWorldPos(S, W, 'calf_' + side, _fl.K), A = jointWorldPos(S, W, 'foot_' + side, _fl.A);
  const footW = worldQ(W, iff, _fl.f.clone());
  const a = K.distanceTo(H), b = A.distanceTo(K), d = _fl.u.copy(T).sub(H); let dl = d.length(); d.normalize(); dl = clamp(dl, Math.abs(a - b) + 1e-3, a + b - 1e-3);
  const pole = _fl.v.copy(K).sub(H); const pn = _fl.n.copy(pole).addScaledVector(d, -pole.dot(d)); if (pn.lengthSq() < 1e-10) pn.set(0, 0, 1); pn.normalize();
  const ca = clamp((a * a + dl * dl - b * b) / (2 * a * dl), -1, 1), sa = Math.sqrt(1 - ca * ca);
  const Kn = H.clone().addScaledVector(d, a * ca).addScaledVector(pn, a * sa);
  const tq = worldQ(W, it, new THREE.Quaternion()).premultiply(_fl.s.setFromUnitVectors(K.clone().sub(H).normalize(), Kn.clone().sub(H).normalize()));
  setWorldQ(S, pose, W, it, tq); fk(S, pose, W);
  const K2 = jointWorldPos(S, W, 'calf_' + side, new THREE.Vector3()), A2 = jointWorldPos(S, W, 'foot_' + side, new THREE.Vector3());
  const cq = worldQ(W, ic, new THREE.Quaternion()).premultiply(_fl.s.setFromUnitVectors(A2.sub(K2).normalize(), T.clone().sub(K2).normalize()));
  setWorldQ(S, pose, W, ic, cq); fk(S, pose, W);
  setWorldQ(S, pose, W, iff, footW); fk(S, pose, W);
}
function clapIK(S, pose, W, together, opts) {
  fk(S, pose, W);
  const chest = jointWorldPos(S, W, 'spine_03', new THREE.Vector3()), neck = jointWorldPos(S, W, 'neck_01', new THREE.Vector3());
  const c = chest.clone().lerp(neck, 0.15).add(new THREE.Vector3(0, -0.06, opts.seated ? 0.30 : 0.32));
  const gap = lerp(0.20, 0.075, together);                   // wrist to wrist (the palms meet with the wrists ~7 cm apart)
  for (const side of ['l', 'r']) {
    const s = side === 'l' ? 1 : -1;
    const T = c.clone().add(new THREE.Vector3(s * gap / 2, 0, 0));
    const pole = new THREE.Vector3(s * 0.6, -0.8, -0.3);
    const fdir = new THREE.Vector3(-s * 0.25, 0.55, 0.8), pdir = new THREE.Vector3(-s, 0, 0);
    armIK(S, pose, W, side, T, pole, fdir, pdir);
  }
}

// --------------------------------------------------------------- setPose: the game's 15-part rig onto this skeleton
// The game's rest is arms down (identity rotations). For each mapped joint: W_body = G_part · W_body(gameRest), where gameRest is
// this body bent from its T-pose to the game's rest directions (upper arm, forearm, thigh, shin from the RIG_J joints).
function prepGameRest(S) {
  const nJ = S.nJ, pose = new Float32Array(poseSize(S)), W = new Float32Array(nJ * 16);
  pose.set(S.restQuat); const pr = S.idx.pelvis; for (let k = 0; k < 3; k++) pose[nJ * 4 + k] = S.restPos[pr * 3 + k];
  const dirOf = (a, b) => new THREE.Vector3().fromArray(RIG_J[b]).sub(new THREE.Vector3().fromArray(RIG_J[a])).normalize();
  const chain = [['upperarm_l', 'lowerarm_l', 'upperarm_L', 'forearm_L'], ['lowerarm_l', 'hand_l', 'forearm_L', 'hand_L'], ['upperarm_r', 'lowerarm_r', 'upperarm_R', 'forearm_R'], ['lowerarm_r', 'hand_r', 'forearm_R', 'hand_R'],
    ['thigh_l', 'calf_l', 'thigh_L', 'shin_L'], ['calf_l', 'foot_l', 'shin_L', 'foot_L'], ['thigh_r', 'calf_r', 'thigh_R', 'shin_R'], ['calf_r', 'foot_r', 'shin_R', 'foot_R']];
  for (const [j0, j1, g0, g1] of chain) {
    fk(S, pose, W);
    const a = jointWorldPos(S, W, j0, new THREE.Vector3()), b = jointWorldPos(S, W, j1, new THREE.Vector3());
    const cur = b.sub(a).normalize(), want = dirOf(g0, g1);
    const i = S.idx[j0], wq = worldQ(W, i, new THREE.Quaternion()).premultiply(new THREE.Quaternion().setFromUnitVectors(cur, want));
    setWorldQ(S, pose, W, i, wq);
  }
  fk(S, pose, W);
  S.gameRestPose = pose;
  S.gameRestW = S.names.map((_, i) => worldQ(W, i, new THREE.Quaternion()));
  S.rigJ = S.names.map(() => ({ mode: 0, part: -1, share: 1 }));
  for (const [j, part, share] of RIG_MAP) S.rigJ[S.idx[j]] = { mode: share === 1 ? 1 : 2, part: RIG_NAMES.indexOf(part), share: j === 'spine_01' ? 1 / 3 : j === 'spine_02' ? 2 / 3 : j === 'spine_03' ? 1 : j === 'neck_01' ? 0.4 : 1 };
  // (spine_03 and Head take the whole local: mode 2 with share 1 is the part's own world rotation)
  for (const j of ['spine_03', 'Head']) S.rigJ[S.idx[j]].mode = 2;
}
const _gp = { G: Array.from({ length: 15 }, () => new THREE.Quaternion()), L: Array.from({ length: 15 }, () => new THREE.Quaternion()), e: new THREE.Euler(),
  W: Array.from({ length: 80 }, () => new THREE.Quaternion()), t: new THREE.Quaternion(), u: new THREE.Quaternion(), id: new THREE.Quaternion() };
// pose: { dv } (the DANCE vector: 15×3 Euler XYZ + pelvis offset 3 + body offset 3 + yaw) or { quats (15×4), pelvis [3] } or
// a plain array (52 = dv, 63 = quats + pelvis). Writes the body's pose buffer `out`. Joints the game has no part for (clavicles,
// fingers, balls) keep their game-rest relation to their parent.
function gamePoseToBody(S, pose, out) {
  let pel = _gp.pel || (_gp.pel = [0, 0, 0]);
  if (Array.isArray(pose) || ArrayBuffer.isView(pose)) { if (pose.length >= 63) { for (let p = 0; p < 15; p++) _gp.L[p].fromArray(pose, p * 4); pel[0] = pose[60]; pel[1] = pose[61]; pel[2] = pose[62]; } else dvRead(pose, pel); }
  else if (pose.dv) dvRead(pose.dv, pel);
  else { for (let p = 0; p < 15; p++) _gp.L[p].fromArray(pose.quats, p * 4); const q = pose.pelvis || [0, 0, 0]; pel[0] = q[0]; pel[1] = q[1]; pel[2] = q[2]; }
  for (let p = 0; p < 15; p++) { if (RIG_PARENT[p] < 0) _gp.G[p].copy(_gp.L[p]); else _gp.G[p].copy(_gp.G[RIG_PARENT[p]]).multiply(_gp.L[p]); }
  const W = _gp.W, M = S.rigJ;
  for (let i = 0; i < S.nJ; i++) {
    const p = S.parent[i], m = M[i];
    if (m.mode === 1) W[i].copy(_gp.G[m.part]).multiply(S.gameRestW[i]);
    else if (m.mode === 2) { const gp = RIG_PARENT[m.part]; _gp.u.copy(_gp.id).slerp(_gp.L[m.part], m.share); W[i].copy(gp < 0 ? _gp.id : _gp.G[gp]).multiply(_gp.u).multiply(S.gameRestW[i]); }
    else { _gp.t.fromArray(S.gameRestPose, i * 4); if (p < 0) W[i].copy(_gp.t); else W[i].copy(W[p]).multiply(_gp.t); }
    if (p < 0) _gp.t.copy(W[i]); else _gp.t.copy(W[p]).invert().multiply(W[i]);
    _gp.t.normalize().toArray(out, i * 4);
  }
  const pb = S.nJ * 4, k = S.lm.pelvisY / RIG_J.pelvis[1], pr = S.idx.pelvis;
  // the pelvis offset is in the game's world frame (Y up); the pelvis joint's parent (root) is Z-up: (x, y, z) → (x, −z, y)
  out[pb] = S.restPos[pr * 3] + pel[0] * k; out[pb + 1] = S.restPos[pr * 3 + 1] - pel[2] * k; out[pb + 2] = S.restPos[pr * 3 + 2] + pel[1] * k;
  return out;
}
function dvRead(dv, pel) { for (let p = 0; p < 15; p++) { _gp.e.set(dv[p * 3], dv[p * 3 + 1], dv[p * 3 + 2], 'XYZ'); _gp.L[p].setFromEuler(_gp.e); } pel[0] = dv[45]; pel[1] = dv[46]; pel[2] = dv[47]; }
// the game rig's world rotations for a pose (for checks): part p → quaternion
export function gameRigWorld(pose) { gamePoseToBody(LIB.sexes.f, pose, new Float32Array(poseSize(LIB.sexes.f))); return _gp.G.map(q => q.clone()); }

// --------------------------------------------------------------- hair and head items (bind space of each sex)
function headLocal(S) { return S.bindWorld[S.idx.Head]; }
function headExtent(S) {                                       // head size in head-local axes, from the body's head vertices
  const g = S.body[0].g, inv = S.boneInv[S.idx.Head], v = new THREE.Vector3(), lo = new THREE.Vector3(1e9, 1e9, 1e9), hi = new THREE.Vector3(-1e9, -1e9, -1e9), hi_ = S.idx.Head;
  for (let i = 0; i < g.n; i++) { let w = 0; for (let k = 0; k < 4; k++) if (g.si[i * 4 + k] === hi_) w += g.sw[i * 4 + k]; if (w < 0.9) continue; v.fromArray(g.p, i * 3).applyMatrix4(inv); lo.min(v); hi.max(v); }
  return { lo, hi, size: hi.clone().sub(lo) };
}
function* buildHair(L) {
  const sx = { f: L.sexes.f, m: L.sexes.m };
  for (const S of Object.values(L.sexes)) S.hext = headExtent(S);
  // a piece made on sex A, moved to sex B through head-local space, fitted to B's head size
  const move = (gsrc, A, B) => {
    const g = gClone(gsrc);
    const fit = new THREE.Vector3(B.hext.size.x / A.hext.size.x, B.hext.size.y / A.hext.size.y, B.hext.size.z / A.hext.size.z);
    const M = new THREE.Matrix4().copy(headLocal(B)).multiply(new THREE.Matrix4().makeScale(fit.x, fit.y, fit.z)).multiply(A.boneInv[A.idx.Head]);
    gApply(g, M); gRigid(g, B.idx.Head); return g;
  };
  const src = (S, nm, lod) => { const o = S.headSrc[nm + '_' + lod]; return o ? gFromMesh(S, o) : null; };
  for (const B of Object.values(L.sexes)) {
    B.hair = {}; B.items = {};
    const get = (nm, A, lod) => { const g = src(A, nm, lod); return g ? (A === B ? gRigid(gClone(g), B.idx.Head) : move(g, A, B)) : null; };
    const hj = B.lm.headJ, top = B.lm.top;
    for (const lod of [0, 1, 2]) {
      yield; const H = {}; const kindOf = A => (A === sx.f ? K.hair2 : K.hair1);   // the female-made pieces use hair texture 2
      const long = get('hair_Long', sx.f, lod), buns = get('hair_Buns', sx.f, lod), pix = get('hair_BuzzedFemale', sx.f, lod);
      const buzz = get('hair_Buzzed', sx.m, lod), parted = get('hair_SimpleParted', sx.m, lod), beard = get('hair_Beard', sx.m, lod);
      H.none = gEmpty();
      H.buzzed = gSetKind(buzz, K.hair1); H.pixie = gSetKind(pix, K.hair1); H.parted = gSetKind(parted, K.hair1);
      // long hair falls over the shoulders, not into them: below the chin it is kept outside a cone round the neck
      { const cz = hj.z - 0.02, y0 = B.lm.chin, y1 = B.lm.shoulder - 0.03;
        for (let i = 0; i < long.n; i++) { const y = long.p[i * 3 + 1]; if (y > y0) continue; const x = long.p[i * 3], z = long.p[i * 3 + 2] - cz, r = Math.hypot(x, z) || 1e-6;
          const rmin = lerp(0.085, B.lm.shX * 1.05 + 0.03, smooth(y0, y1, y)) * (z < 0 ? 0.9 : 1); if (r < rmin) { long.p[i * 3] = x / r * rmin; long.p[i * 3 + 2] = cz + z / r * rmin; } } }
      H.long = gSetKind(long, K.hair2); H.buns = gSetKind(buns, K.hair2);
      // lob: the long hair cut at the shoulder
      const lob = gClone(long); { const cut = B.lm.shoulder + 0.03; for (let i = 0; i < lob.n; i++) { const y = lob.p[i * 3 + 1]; if (y < cut) lob.p[i * 3 + 1] = cut + (y - cut) * 0.2; } }
      H.lob = gSetKind(lob, K.hair2);
      // thinning: the parted cut, sparse over the crown
      H.thinning = gSetKind(gSubset(parted, (a, b, c) => { const y = (parted.p[a * 3 + 1] + parted.p[b * 3 + 1] + parted.p[c * 3 + 1]) / 3, z = (parted.p[a * 3 + 2] + parted.p[b * 3 + 2] + parted.p[c * 3 + 2]) / 3; return !(y > top - 0.06 && z > hj.z - 0.05 && noise3(a * 0.37, b * 0.11, 3) > -0.2); }), K.hair1);
      // bob: the long hair cut at the jaw (lengths below pulled up)
      const bob = gClone(long); const cut = B.lm.chin + 0.01;
      for (let i = 0; i < bob.n; i++) { const y = bob.p[i * 3 + 1]; if (y < cut) { bob.p[i * 3 + 1] = cut + (y - cut) * 0.18; bob.p[i * 3] *= 0.97; bob.p[i * 3 + 2] = lerp(bob.p[i * 3 + 2], hj.z - 0.02, 0.15); } }
      H.bob = gSetKind(bob, K.hair2);
      // curly: the short crop pushed out along its normals with lumps (a short afro / curls)
      const cur = gClone(pix);
      for (let i = 0; i < cur.n; i++) { const x = cur.p[i * 3], y = cur.p[i * 3 + 1], z = cur.p[i * 3 + 2]; const nz = noise3(x * 38, y * 38, z * 38);
        const k = (0.022 + 0.012 * nz) * smooth(B.lm.nose.y - 0.03, B.lm.nose.y + 0.04, y); for (let a = 0; a < 3; a++) cur.p[i * 3 + a] += cur.nr[i * 3 + a] * k; }
      H.curly = gSetKind(cur, K.hair1);
      // balding: the crop without its crown
      H.balding = gSetKind(gSubset(buzz, (a, b, c) => { const y = (buzz.p[a * 3 + 1] + buzz.p[b * 3 + 1] + buzz.p[c * 3 + 1]) / 3, z = (buzz.p[a * 3 + 2] + buzz.p[b * 3 + 2] + buzz.p[c * 3 + 2]) / 3; return !(y > top - 0.075 && z > hj.z - 0.07); }), K.hair1);
      // ponytail and top bun: the close crop plus a tail / a bun (generated, on the hair texture)
      const seg = [10, 6, 4][lod], rings = [9, 5, 3][lod];
      const back = new THREE.Vector3(0, B.lm.nose.y + 0.02, B.hext.lo.z + hj.z - 0.005);
      H.ponytail = gMerge([gSetKind(gClone(pix), K.hair1), gSetKind(tube(back, [0, -1, -0.35], 0.24, 0.028, 0.012, seg, rings, B.idx.Head), K.hair1)]);
      H.bun = gMerge([gSetKind(gClone(pix), K.hair1), gSetKind(gRigid(gFromThree(new THREE.SphereGeometry(0.045, seg + 2, Math.max(4, seg - 2)).scale(1, 0.85, 1).translate(0, top + 0.012, hj.z - 0.045)), B.idx.Head), K.hair1)]);
      yield; for (const g of Object.values(H)) { gSmoothNormals(g); yield; }         // (decimated hair had hard facets)
      B.hair[lod] = H;
      // facial hair (shown per person by flags)
      const mouthY = B.lm.mouth;
      const I = {};
      I.beard = gSetKind(gClone(beard), K.beard);
      I.moust = gSetKind(gSubset(beard, (a, b, c) => { const y = (beard.p[a * 3 + 1] + beard.p[b * 3 + 1] + beard.p[c * 3 + 1]) / 3, x = Math.abs(beard.p[a * 3] + beard.p[b * 3] + beard.p[c * 3]) / 3; return y > mouthY - 0.004 && x < 0.04; }), K.moust);
      I.goatee = gSetKind(gSubset(beard, (a, b, c) => { const y = (beard.p[a * 3 + 1] + beard.p[b * 3 + 1] + beard.p[c * 3 + 1]) / 3, x = Math.abs(beard.p[a * 3] + beard.p[b * 3] + beard.p[c * 3]) / 3; return (y > mouthY - 0.004 && x < 0.04) || (x < 0.028 && y < mouthY); }), K.goatee);
      // brows and eyes (their own)
      const brows = src(B, 'brows', lod === 2 ? 1 : lod); I.brows = brows ? gSetKind(gRigid(brows, B.idx.Head), B.sex === 'f' ? K.brow2 : K.brow1) : gEmpty();
      const eyes = lod === 0 ? src(B, 'eyes', 0) : null; I.eyes = eyes ? gSetKind(gRigid(eyes, B.idx.Head), K.eye) : gEmpty();
      if (eyes) { // the left eye's centre and size, the mouth's corners (for expressions, blinking and glances)
        let sx2 = 0, sy = 0, n = 0, z0 = 9, z1 = -9, x0 = 9, x1 = -9; for (let i = 0; i < eyes.n; i++) { if (eyes.p[i * 3] <= 0) continue; const x = eyes.p[i * 3], y = eyes.p[i * 3 + 1], z = eyes.p[i * 3 + 2]; sx2 += x; sy += y; n++; z0 = Math.min(z0, z); z1 = Math.max(z1, z); x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
        const r = Math.max(z1 - z0, (x1 - x0) / 2) * 0.5; B.lm.eyeC = [sx2 / n, sy / n, z1, Math.max(0.009, r)];
        const g0 = B.body[0].g; let mz = -9; for (let i = 0; i < g0.n; i++) { if (g0.zk[i * 2] !== ZONE.head || Math.abs(g0.p[i * 3]) > 0.006 || Math.abs(g0.p[i * 3 + 1] - B.lm.mouth) > 0.006) continue; mz = Math.max(mz, g0.p[i * 3 + 2]); }
        B.lm.mouthV = [0.022 * (B.hext.size.x / 0.16), B.lm.mouth, mz - 0.006, B.lm.chin];
      }
      // glasses, hats, headset (on the head), bags (on the body), props (in the hands), the skirt
      Object.assign(I, headItems(B, lod), bodyItems(B, lod));
      B.items[lod] = I; yield;
    }
  }
}
function tube(start, dir, len, r0, r1, seg, rings, joint) {    // a tapered, gently curved tube (a ponytail)
  const d = new THREE.Vector3(...dir).normalize(), pts = [], P = [], N = [], U = [], I = [];
  for (let r = 0; r <= rings; r++) { const t = r / rings; pts.push(start.clone().addScaledVector(d, len * t).add(new THREE.Vector3(0, 0, -0.05 * Math.sin(t * Math.PI * 0.8)))); }
  for (let r = 0; r <= rings; r++) {
    const t = r / rings, rad = lerp(r0, r1, t) * (r === rings ? 0.3 : 1), c = pts[r];
    const tan = (r < rings ? pts[r + 1].clone().sub(c) : c.clone().sub(pts[r - 1])).normalize(), a = new THREE.Vector3(1, 0, 0), b = tan.clone().cross(a).normalize();
    for (let s = 0; s <= seg; s++) { const th = s / seg * Math.PI * 2, n = a.clone().multiplyScalar(Math.cos(th)).addScaledVector(b, Math.sin(th)); const p = c.clone().addScaledVector(n, rad); P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); U.push(0.45 + 0.1 * s / seg, 0.2 + 0.6 * t); }
  }
  for (let r = 0; r < rings; r++) for (let s = 0; s < seg; s++) { const a = r * (seg + 1) + s, b = a + seg + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setIndex(I);
  return gRigid(gFromThree(geo), joint);
}
function noise3(x, y, z) {                                    // small value noise, deterministic
  const h = (i, j, k) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 2147483647); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi, s = t => t * t * (3 - 2 * t);
  const u = s(xf), v = s(yf), w = s(zf);
  const l = (a, b, t) => a + (b - a) * t;
  return l(l(l(h(xi, yi, zi), h(xi + 1, yi, zi), u), l(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), u), v), l(l(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), u), l(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), u), v), w) * 2 - 1;
}
function headItems(S, lod) {
  const lm = S.lm, hj = lm.headJ, H = S.idx.Head, ext = S.hext, I = {};
  const seg = [24, 12, 8][lod];
  const front = lm.nose.z, eyeY = lm.nose.y + 0.028, skullR = Math.max(ext.size.x, ext.size.z) / 2 + 0.012, crownY = lm.top - 0.055;
  const cz = hj.z + (ext.lo.z + ext.hi.z) / 2;
  const rig = (geo, kind) => gSetKind(gRigid(gFromThree(geo), H), kind);
  if (lod < 2) {                                               // glasses: two rims, a bridge, the arms; lenses
    const rimR = 0.021, eyeX = 0.031, ez = front - 0.012, parts = [];
    for (const s of [-1, 1]) {
      parts.push(new THREE.TorusGeometry(rimR, 0.0022, 5, seg + 4).scale(1.18, 0.86, 1).translate(s * eyeX, eyeY, ez));
      parts.push(new THREE.BoxGeometry(0.003, 0.004, 0.11).translate(s * (eyeX + rimR * 1.15), eyeY + 0.004, ez - 0.058));
    }
    parts.push(new THREE.CylinderGeometry(0.0018, 0.0018, 0.016, 5).rotateZ(Math.PI / 2).translate(0, eyeY + 0.006, ez + 0.001));
    I.frame = gMerge(parts.map(p => rig(p, K.frame)));
    I.lens = gMerge([-1, 1].map(s => rig(new THREE.CircleGeometry(rimR, seg).scale(1.18, 0.86, 1).translate(s * eyeX, eyeY, ez + 0.0005), K.lens)));
  } else { I.frame = gEmpty(); I.lens = gEmpty(); }
  // hats sit on the crown; their brims clear the long hair
  const hatY = crownY;
  const cap = [new THREE.SphereGeometry(skullR + 0.008, seg, Math.max(4, seg / 2), 0, Math.PI * 2, 0, Math.PI * 0.5).scale(1, 0.78, 1.06).translate(0, hatY, cz),
    new THREE.CylinderGeometry(0.075, 0.075, 0.006, seg, 1, false, -Math.PI * 0.5, Math.PI).scale(1, 1, 0.9).translate(0, hatY - 0.004, cz + skullR * 0.9)];
  I.cap = gMerge(cap.map(g => rig(g, K.cap)));
  I.sunhat = gMerge([rig(new THREE.SphereGeometry(skullR + 0.012, seg, Math.max(4, seg / 2), 0, Math.PI * 2, 0, Math.PI * 0.5).scale(1, 0.9, 1.05).translate(0, hatY, cz), K.sunhat),
    rig(new THREE.CylinderGeometry(0.21, 0.215, 0.006, seg * 2).translate(0, hatY - 0.002, cz), K.sunhat), rig(new THREE.CylinderGeometry(skullR + 0.014, skullR + 0.014, 0.02, seg, 1, true).translate(0, hatY + 0.01, cz), K.band)]);
  I.fedora = gMerge([rig(new THREE.CylinderGeometry(skullR * 0.86, skullR + 0.012, 0.11, seg, 1, false).translate(0, hatY + 0.045, cz), K.fedora),
    rig(new THREE.SphereGeometry(skullR * 0.86, seg, 3, 0, Math.PI * 2, 0, Math.PI * 0.5).scale(1, 0.25, 1).translate(0, hatY + 0.1, cz), K.fedora),
    rig(new THREE.CylinderGeometry(0.15, 0.155, 0.006, seg * 2).translate(0, hatY - 0.005, cz), K.fedora), rig(new THREE.CylinderGeometry(skullR + 0.014, skullR + 0.014, 0.024, seg, 1, true).translate(0, hatY + 0.012, cz), K.band)]);
  I.police = gMerge([rig(new THREE.CylinderGeometry(skullR + 0.03, skullR + 0.006, 0.085, seg).translate(0, hatY + 0.035, cz), K.police),
    rig(new THREE.CylinderGeometry(skullR + 0.03, skullR + 0.03, 0.006, seg).translate(0, hatY + 0.078, cz), K.police),
    rig(new THREE.CylinderGeometry(0.075, 0.075, 0.005, seg, 1, false, -Math.PI * 0.5, Math.PI).scale(1, 1, 0.7).rotateX(0.25).translate(0, hatY - 0.008, cz + skullR * 0.85), K.police),
    rig(new THREE.CylinderGeometry(skullR + 0.01, skullR + 0.01, 0.022, seg, 1, true).translate(0, hatY + 0.005, cz), K.band)]);
  I.headset = gMerge([rig(new THREE.TorusGeometry(skullR + 0.01, 0.005, 4, seg, Math.PI).scale(1, 1.05, 1).translate(0, eyeY - 0.005, cz - 0.005), K.headset),
    rig(new THREE.CylinderGeometry(0.03, 0.03, 0.02, seg).rotateZ(Math.PI / 2).translate(ext.hi.x + 0.012, eyeY - 0.03, cz), K.headset),
    rig(new THREE.CylinderGeometry(0.003, 0.003, 0.12, 4).rotateX(Math.PI / 2).rotateY(-0.5).translate(ext.hi.x - 0.01, eyeY - 0.055, cz + 0.06), K.headset)]);
  return I;
}
function bodyItems(S, lod) {
  const lm = S.lm, I = {}, seg = [16, 8, 6][lod];
  const at = n => S.jpos(S.idx[n]);
  const sp3 = at('spine_03'), pel = at('pelvis'), hr = at('hand_r'), hl = at('hand_l');
  // backpack on the upper back (spine_03), a shoulder bag at the left hip (pelvis), a handbag in the left hand
  const backZ = -0.15;
  const bp = new THREE.BoxGeometry(0.30, 0.38, 0.14, 2, 2, 1); roundBox(bp, 0.05);
  I.backpack = gSetKind(gRigid(gFromThree(bp.translate(0, sp3.y - 0.06, backZ - 0.07)), S.idx.spine_03), K.backpack);
  const sb = new THREE.BoxGeometry(0.06, 0.20, 0.26, 1, 2, 2); roundBox(sb, 0.03);
  I.sbag = gSetKind(gRigid(gFromThree(sb.translate(0.21, lm.crotch + 0.02, 0.02)), S.idx.pelvis), K.sbag);
  // in the hands the hand is in T-pose (fingers along ±x), so the props are placed along the hand's bind axes
  const hb = new THREE.BoxGeometry(0.2, 0.075, 0.27, 2, 1, 2); roundBox(hb, 0.03);
  I.handbag = gSetKind(gRigid(gFromThree(hb.translate(hl.x + 0.2, hl.y + 0.01, hl.z)), S.idx.hand_l), K.handbag);
  I.prog = gSetKind(gRigid(gFromThree(new THREE.BoxGeometry(0.16, 0.007, 0.22).translate(hl.x + 0.1, hl.y + 0.012, hl.z + 0.02)), S.idx.hand_l), K.prog);
  I.phone = gSetKind(gRigid(gFromThree(new THREE.BoxGeometry(0.075, 0.008, 0.15).translate(hr.x - 0.085, hr.y - 0.022, hr.z + 0.02)), S.idx.hand_r), K.phone);
  const bx = new THREE.BoxGeometry(0.42, 0.30, 0.34); I.box = gSetKind(gRigid(gFromThree(bx.translate(0, sp3.y - 0.25, 0.32)), S.idx.spine_03), K.box);
  I.skirt = lod < 3 ? skirtGeo(S, lod) : gEmpty();
  I.shoe = shoeGeo(S, lod, false); I.boot = shoeGeo(S, lod, true);
  return I;
}
// shoes: a loaf on each foot (rounded toe box, flat sole, heel counter), skinned to the foot and the ball; the foot under it shrinks
function shoeGeo(S, lod, boot) {
  const g = S.body[0].g, parts = [];
  for (const side of ['l', 'r']) {
    const sgn = side === 'l' ? 1 : -1, fj = S.idx['foot_' + side], bj = S.idx['ball_' + side], ball = S.jpos(bj);
    let x0 = 9, x1 = -9, z0 = 9, z1 = -9;
    for (let i = 0; i < g.n; i++) { if (g.zk[i * 2] !== ZONE.foot || Math.sign(g.p[i * 3]) !== sgn) continue; const x = g.p[i * 3], z = g.p[i * 3 + 2]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    const cx = (x0 + x1) / 2, W = (x1 - x0) + 0.02, Lz = (z1 - z0) + 0.025, cz = (z0 + z1) / 2 + 0.004;
    const geo = new THREE.SphereGeometry(1, [22, 12, 8][lod], [14, 8, 5][lod]);
    const P = geo.attributes.position, wts = new Float32Array(P.count);
    for (let i = 0; i < P.count; i++) {
      const sx = P.getX(i), sy = P.getY(i), sz = P.getZ(i), u = (sz + 1) / 2;   // u: 0 heel → 1 toe
      const taper = 1 - 0.32 * Math.pow(Math.max(0, sz), 3), hTop = boot ? lerp(0.24, 0.07, smooth(0.25, 0.8, u)) : lerp(0.095, 0.055, smooth(0.3, 0.95, u));
      const y = sy < -0.25 ? 0.0 + (sy + 1) * 0.004 : lerp(0.003, hTop, Math.pow((sy + 0.25) / 1.25, 0.8));
      const x = cx + sx * W / 2 * taper * (sy < -0.25 ? 1.04 : 1), z = cz + sz * Lz / 2;
      P.setXYZ(i, x, y, z); wts[i] = smooth(ball.z - 0.03, ball.z + 0.02, z);
    }
    geo.computeVertexNormals();
    parts.push(gSetKind(gRigid(gFromThree(geo), fj, wts, bj), boot ? K.boot : K.shoe));
  }
  return gMerge(parts);
}
function roundBox(geo, r) {                                    // soften a box's corners (spherify toward an inner box)
  const P = geo.attributes.position; geo.computeBoundingBox(); const bb = geo.boundingBox, c = bb.getCenter(new THREE.Vector3()), h = bb.getSize(new THREE.Vector3()).multiplyScalar(0.5), v = new THREE.Vector3(), q = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).sub(c); q.set(clamp(v.x, -h.x + r, h.x - r), clamp(v.y, -h.y + r, h.y - r), clamp(v.z, -h.z + r, h.z - r)); const d = v.clone().sub(q); if (d.lengthSq() > 1e-9) v.copy(q.add(d.setLength(r))); P.setXYZ(i, v.x + c.x, v.y + c.y, v.z + c.z); }
  geo.computeVertexNormals(); return geo;
}
// the skirt: rings from the waist down to the ankle, each enclosing the body there (+ ease and an A-line flare below the hip);
// weights pelvis → half the thighs at the hem. aSkirt = (the column's hip-ring point, t): the shader cuts any length.
function skirtGeo(S, lod) {
  const lm = S.lm, g = S.body[0].g, rings = [16, 9, 5][lod], seg = [36, 18, 10][lod];
  const yTop = lm.waist + 0.012, yBot = lm.ankle + 0.03;
  const prof = y => {                                         // body half-width, front, back at height y (torso + legs, near the middle)
    let xm = 0.05, zf = 0.05, zb = -0.05;
    for (let i = 0; i < g.n; i++) { const vy = g.p[i * 3 + 1]; if (Math.abs(vy - y) > 0.025) continue; const z = g.zk[i * 2]; if (z !== ZONE.torso && z !== ZONE.leg) continue; const x = g.p[i * 3], vz = g.p[i * 3 + 2]; if (Math.abs(x) > 0.3) continue; xm = Math.max(xm, Math.abs(x) + 0.03); zf = Math.max(zf, vz + 0.05); zb = Math.min(zb, vz - 0.025); }
    return [xm, zf, zb];
  };
  const tHip = (yTop - (lm.crotch - 0.02)) / (yTop - yBot);
  // round three: each ring is the trunk's own slice hull (+ a little ease), so the skirt's top sits just inside a dress's bodice
  // (no gap, no step) and no hip or thigh can poke through between the old ellipse's axes; below the hip ring an A-line flare
  const Cl = S.cloth; Cl.skirtY = [yTop, yBot]; const hullR = (y, th) => { const fb = clamp((y - Cl.y0) / Cl.dy, 0, Cl.ny - 1.001), b0 = Math.floor(fb), u = fb - b0, fk = ((th / (Math.PI * 2)) % 1 + 1) % 1 * CL_K, k0 = Math.floor(fk) % CL_K, k1 = (k0 + 1) % CL_K, w = fk - Math.floor(fk);
    return (Cl.R[b0 * CL_K + k0] * (1 - w) + Cl.R[b0 * CL_K + k1] * w) * (1 - u) + (Cl.R[(b0 + 1) * CL_K + k0] * (1 - w) + Cl.R[(b0 + 1) * CL_K + k1] * w) * u; };
  const yHip = lerp(yTop, yBot, tHip), ringR = Cl.skirtR = (t, th) => { const y = lerp(yTop, yBot, t), c = Math.cos(th), fl = 0.16 * Math.abs(Math.sin(th)) + (c > 0 ? 0.14 : 0.1) * Math.abs(c);
    let m = 0; for (let yy = yTop; yy >= Math.max(y, yHip) - 1e-6; yy -= 0.005) m = Math.max(m, hullR(yy, th));   // hangs from the widest above
    return m + 0.006 + Math.max(0, t - tHip) * fl; };
  const P = [], N = [], U = [], SI = [], SW = [], SK = [], I = [];
  const ip = S.idx.pelvis, il = S.idx.thigh_l, ir = S.idx.thigh_r;
  for (let r = 0; r <= rings; r++) {
    const t = r / rings, y = lerp(yTop, yBot, t);
    for (let s = 0; s <= seg; s++) {
      const th = s / seg * Math.PI * 2, R = ringR(t, th), x = Math.sin(th) * R, z = Cl.cz + Math.cos(th) * R, xm = 0.2;
      // the hip ring point of this column (for the hem cut)
      const Rh = ringR(tHip, th), hx = Math.sin(th) * Rh, hz = Cl.cz + Math.cos(th) * Rh, hy = yHip;
      P.push(x, y, z); const nn = new THREE.Vector3(Math.sin(th), 0.05, Math.cos(th)).normalize(); N.push(nn.x, nn.y, nn.z); U.push(s / seg, t);
      const u = smooth(tHip - 0.16, tHip + 0.03, t), side = clamp(0.5 + x / (2 * xm) * 2.4, 0, 1);
      SI.push(ip, il, ir, 0); SW.push(1 - 0.55 * u, 0.55 * u * side, 0.55 * u * (1 - side), 0);
      SK.push(hx, hy, hz, t);
    }
  }
  for (let r = 0; r < rings; r++) for (let s = 0; s < seg; s++) { const a = r * (seg + 1) + s, b = a + seg + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const n = P.length / 3;
  const o = { n, p: Float32Array.from(P), nr: Float32Array.from(N), uv: Float32Array.from(U), si: Uint16Array.from(SI), sw: Float32Array.from(SW), zk: new Float32Array(n * 2), hv: new Float32Array(n * 3), th: new Float32Array(n * 3), sk: Float32Array.from(SK), zw: new Float32Array(n * 4), idx: Uint32Array.from(I) };
  triNormals(o.p, o.idx, n, o.nr);                             // (true normals: the skirt's shading matches the bodice's at the join)
  for (let r = 0; r <= rings; r++) { const a = r * (seg + 1), b = a + seg; for (let k = 0; k < 3; k++) { const m = (o.nr[a * 3 + k] + o.nr[b * 3 + k]) / 2; o.nr[a * 3 + k] = o.nr[b * 3 + k] = m; } }
  for (let i = 0; i < n; i++) { o.zk[i * 2] = ZONE.torso; o.zk[i * 2 + 1] = K.skirt; const k = 0.035 * clamp(o.sk[i * 4 + 3] * 2, 0, 1); o.hv[i * 3] = o.nr[i * 3] * k; o.hv[i * 3 + 2] = o.nr[i * 3 + 2] * k; }
  o.tHip = tHip;
  return o;
}

// --------------------------------------------------------------- TAILORED CLOTHES (the near level): garments cut from the body
// Round three. A garment is the body's trunk, limbs and neck (welded), DRAPED in bind space — each trunk slice replaced by its
// convex hull (cloth bridges the bust, the navel, the groin), the hull carried straight down from the bust (shirts, jackets and
// dresses hang; a tucked shirt or a fitted dress tapers in), the sleeves and trouser legs made smooth tubes round their bones —
// then CUT by geometry: every garment line (neckline, V, lapel, cuff, hem, armhole, waistband, trouser hem) is a smooth function
// of the body's bind position and the mesh is split exactly along its zero line (edge loops on the line, no per-pixel cut), the
// boundary loops smoothed, and a rim of real thickness added at every edge. Layers keep their order per vertex (a jacket outside
// the shirt, an untucked shirt outside the trousers, a lapel outside the jacket). Built once per (body type, outfit) and cached.
const CL_K = 96;                                               // angular samples round a trunk slice
function hull2(pts) {                                          // 2-D convex hull (monotone chain), CCW
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (pts.length < 3) return pts;
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
  for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  up.pop(); lo.pop(); return lo.concat(up);
}
function polarOf(h, cx, cz, out, o) {                          // the hull's radius along CL_K rays from (cx, cz); θ = 0 is +z (front), π/2 is +x
  for (let k = 0; k < CL_K; k++) {
    const th = k / CL_K * Math.PI * 2, dx = Math.sin(th), dz = Math.cos(th); let best = 0;
    for (let i = 0; i < h.length; i++) { const a = h[i], b = h[(i + 1) % h.length], ex = b[0] - a[0], ez = b[1] - a[1], det = ex * dz - dx * ez; if (Math.abs(det) < 1e-12) continue;
      const ax = a[0] - cx, az = a[1] - cz, t = (ex * az - ax * ez) / det, u = (dx * az - dz * ax) / det; if (u >= -1e-6 && u <= 1 + 1e-6 && t > best) best = t; }
    out[o + k] = best;
  }
}
function* prepCloth(S) {
  const g = S.body[0].g, lm = S.lm, C = S.cloth = { cz: lm.chestCz, y0: lm.ankle + 0.02, dy: 0.01 };   // (down to the ankles: a skirt clears the legs)
  C.ny = Math.ceil((lm.shoulder + 0.08 - C.y0) / C.dy) + 1; C.R = new Float32Array(C.ny * CL_K);
  // the trunk's slices (torso and legs; not the arms, head, hands, feet): their convex hulls, as radii round the chest's centre
  const bins = Array.from({ length: C.ny }, () => []);
  for (let i = 0; i < g.n; i++) { const wH = g.zw[i * 4], wA = g.zw[i * 4 + 1], wF = g.zw[i * 4 + 3]; if (wA > 0.5 || wH > 0.5 || wF > 0.5) continue;
    const y = g.p[i * 3 + 1], b = Math.round((y - C.y0) / C.dy); for (let bb = b - 1; bb <= b + 1; bb++) if (bb >= 0 && bb < C.ny && Math.abs(y - (C.y0 + bb * C.dy)) <= C.dy * 0.9) bins[bb].push([g.p[i * 3], g.p[i * 3 + 2]]); }
  for (let b = 0; b < C.ny; b++) { if (bins[b].length >= 3) polarOf(hull2(bins[b]), 0, C.cz, C.R, b * CL_K); yield; }
  { const R0 = C.R.slice(); for (let b = 1; b < C.ny - 1; b++) for (let k = 0; k < CL_K; k++) { const i = b * CL_K + k; C.R[i] = Math.max(R0[i], Math.min(R0[i - CL_K], R0[i + CL_K])); } }   // (a sparse slice's hull: no dip)
  for (let b = 1; b < C.ny; b++) if (!C.R[b * CL_K]) C.R.copyWithin(b * CL_K, (b - 1) * CL_K, b * CL_K);
  for (let b = C.ny - 2; b >= 0; b--) if (!C.R[b * CL_K]) C.R.copyWithin(b * CL_K, (b + 1) * CL_K, (b + 2) * CL_K);
  // the limbs: per arm / leg, the largest radius round the bone's axis in slices along it
  C.limb = {};
  for (const [kind, j0, j1, zi] of [['arm', 'upperarm', 'hand', 1], ['leg', 'thigh', 'foot', 2]]) for (const s of ['l', 'r']) {
    const a = S.jpos(S.idx[j0 + '_' + s]), b = S.jpos(S.idx[j1 + '_' + s]), ax = b.clone().sub(a), len = ax.length(); ax.normalize();
    const nb = 46, R = new Float32Array(nb + 1), t0 = -0.15, t1 = 1.08, v = new THREE.Vector3(), O = new Float32Array((nb + 1) * 3), cnt = new Float32Array(nb + 1), pts = [];
    for (let i = 0; i < g.n; i++) { if (g.zw[i * 4 + zi] < 0.5 || (s === 'l') !== (g.p[i * 3] > 0)) continue;
      v.fromArray(g.p, i * 3).sub(a); const t = v.dot(ax) / len, k = Math.round((t - t0) / (t1 - t0) * nb);
      if (t < (kind === 'arm' ? 0.1 : 0.16) || k < 0 || k > nb) continue;   // (not the shoulder's or the hip's flesh: the limb's own girth)
      v.addScaledVector(ax, -t * len); O[k * 3] += v.x; O[k * 3 + 1] += v.y; O[k * 3 + 2] += v.z; cnt[k]++; pts.push(k, v.x, v.y, v.z); }
    // each slice's centre (off the axis, perpendicular to it), smoothed along the limb; the radius about it
    for (let k = 0; k <= nb; k++) if (cnt[k]) for (let c = 0; c < 3; c++) O[k * 3 + c] /= cnt[k];
    for (let k = 1; k <= nb; k++) if (!cnt[k] && cnt[k - 1]) { O.copyWithin(k * 3, (k - 1) * 3, k * 3); cnt[k] = 1e-3; }
    for (let k = nb - 1; k >= 0; k--) if (!cnt[k] && cnt[k + 1]) { O.copyWithin(k * 3, (k + 1) * 3, (k + 2) * 3); cnt[k] = 1e-3; }
    for (let it = 0; it < 3; it++) { const o2 = O.slice(); for (let k = 0; k <= nb; k++) for (let c = 0; c < 3; c++) o2[k * 3 + c] = (O[clamp(k - 1, 0, nb) * 3 + c] + 2 * O[k * 3 + c] + O[clamp(k + 1, 0, nb) * 3 + c]) / 4; O.set(o2); }
    const Rm = new Float32Array(nb + 1);                      // the girth used: between the slice's mean radius and its largest
    for (let j = 0; j < pts.length; j += 4) { const k = pts[j], r = Math.hypot(pts[j + 1] - O[k * 3], pts[j + 2] - O[k * 3 + 1], pts[j + 3] - O[k * 3 + 2]); R[k] = Math.max(R[k], r); Rm[k] += r / Math.max(1, cnt[k]); }
    for (let k = 0; k <= nb; k++) R[k] = R[k] ? 0.35 * R[k] + 0.65 * Rm[k] : 0;
    for (let k = 1; k <= nb; k++) if (!R[k]) R[k] = R[k - 1]; for (let k = nb - 1; k >= 0; k--) if (!R[k]) R[k] = R[k + 1];
    const Rs = R.slice(); for (let k = 0; k <= nb; k++) { let m = 0; for (let d = -1; d <= 1; d++) m = Math.max(m, R[clamp(k + d, 0, nb)]); Rs[k] = m; }   // (a little bridging along)
    C.limb[kind + s] = { a, ax, len, R: Rs, O, nb, t0, t1 };
  }
  // the base: the body's trunk, limbs and neck, welded (no seams), with the body's skinning, zones and build offsets
  const nk = lm.neck + 0.085, keep = v => { const z = g.zk[v * 2]; return z === ZONE.torso || z === ZONE.arm || z === ZONE.leg || (z === ZONE.head && g.p[v * 3 + 1] < nk) || (z === ZONE.foot && g.p[v * 3 + 1] > lm.ankle - 0.045); };
  const sh = gSubset(g, (a, b, c) => keep(a) && keep(b) && keep(c)), { wid, nW } = weld(sh, 1e-5);
  const B = C.base = { n: nW, p: new Float32Array(nW * 3), nr: new Float32Array(nW * 3), si: new Uint16Array(nW * 4), sw: new Float32Array(nW * 4), zw: new Float32Array(nW * 4), hv: new Float32Array(nW * 3), th: new Float32Array(nW * 3), zone: new Uint8Array(nW) };
  const seen = new Uint8Array(nW);
  for (let i = 0; i < sh.n; i++) { const w = wid[i]; if (seen[w]) continue; seen[w] = 1;
    for (let k = 0; k < 3; k++) { B.p[w * 3 + k] = sh.p[i * 3 + k]; B.hv[w * 3 + k] = sh.hv[i * 3 + k]; B.th[w * 3 + k] = sh.th[i * 3 + k]; }
    for (let k = 0; k < 4; k++) { B.si[w * 4 + k] = sh.si[i * 4 + k]; B.sw[w * 4 + k] = sh.sw[i * 4 + k]; B.zw[w * 4 + k] = sh.zw[i * 4 + k]; } B.zone[w] = sh.zk[i * 2]; }
  const tris = []; for (let t = 0; t < sh.idx.length; t += 3) { const a = wid[sh.idx[t]], b = wid[sh.idx[t + 1]], c = wid[sh.idx[t + 2]]; if (a !== b && b !== c && a !== c) tris.push(a, b, c); }
  B.tris = Uint32Array.from(tris); triNormals(B.p, B.tris, nW, B.nr);
  B.adj = adjacency(B.tris, nW);
}
function triNormals(p, tris, n, out) {
  out.fill(0);
  for (let t = 0; t < tris.length; t += 3) { const a = tris[t] * 3, b = tris[t + 1] * 3, c = tris[t + 2] * 3;
    const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; for (const o of [a, b, c]) { out[o] += nx; out[o + 1] += ny; out[o + 2] += nz; } }
  for (let i = 0; i < n; i++) { const l = Math.hypot(out[i * 3], out[i * 3 + 1], out[i * 3 + 2]) || 1; out[i * 3] /= l; out[i * 3 + 1] /= l; out[i * 3 + 2] /= l; }
  return out;
}
function adjacency(tris, n) {
  const sets = Array.from({ length: n }, () => new Set());
  for (let t = 0; t < tris.length; t += 3) for (let e = 0; e < 3; e++) { const a = tris[t + e], b = tris[t + (e + 1) % 3]; sets[a].add(b); sets[b].add(a); }
  const off = new Int32Array(n + 1); for (let i = 0; i < n; i++) off[i + 1] = off[i] + sets[i].size;
  const adj = new Int32Array(off[n]); for (let i = 0; i < n; i++) { let k = off[i]; for (const j of sets[i]) adj[k++] = j; }
  return { off, adj };
}
function smoothPos(p, adj, n, iters, mask) {                   // Taubin smoothing (no shrinking), weighted by mask (0..1)
  const { off, adj: A } = adj, tmp = new Float32Array(p.length);
  const step = lam => { for (let i = 0; i < n; i++) { const f = lam * (mask ? mask[i] : 1); let sx = 0, sy = 0, sz = 0; const c = off[i + 1] - off[i];
      if (!c || !f) { tmp[i * 3] = p[i * 3]; tmp[i * 3 + 1] = p[i * 3 + 1]; tmp[i * 3 + 2] = p[i * 3 + 2]; continue; }
      for (let k = off[i]; k < off[i + 1]; k++) { const j = A[k] * 3; sx += p[j]; sy += p[j + 1]; sz += p[j + 2]; }
      tmp[i * 3] = p[i * 3] + (sx / c - p[i * 3]) * f; tmp[i * 3 + 1] = p[i * 3 + 1] + (sy / c - p[i * 3 + 1]) * f; tmp[i * 3 + 2] = p[i * 3 + 2] + (sz / c - p[i * 3 + 2]) * f; }
    p.set(tmp); };
  for (let it = 0; it < iters; it++) { step(0.55); step(-0.58); }
}
// the drape of one layer over the whole base (bind space): spec { off, trunk: { ease, easeF, taper, hangTop, hangBot }, arms: { ease }, legs: { ease, hemR, tight }, collar }
function drapeLayer(S, spec) {
  const C = S.cloth, B = C.base, lm = S.lm, n = B.n, P = B.p, N = B.nr, out = new Float32Array(n * 3), K2 = CL_K;
  let H = null;
  if (spec.trunk) {                                            // the hang: each slice's hull carried down from the bust, tapering
    const T = spec.trunk; H = new Float32Array(C.R);
    const bt = clamp(Math.round((T.hangTop - C.y0) / C.dy), 1, C.ny - 1), bb = T.hangBot !== undefined ? Math.round((T.hangBot - C.y0) / C.dy) : 0;
    for (let b = bt - 1; b >= Math.max(0, bb); b--) for (let k = 0; k < K2; k++) H[b * K2 + k] = Math.max(C.R[b * K2 + k], H[(b + 1) * K2 + k] - T.taper * C.dy);
    if (T.hang2) { const t2 = Math.round((T.hang2[0] - C.y0) / C.dy), b2 = Math.round((T.hang2[1] - C.y0) / C.dy);   // a second hang (from the waist: over the lower belly)
      for (let b = Math.min(t2, C.ny - 1) - 1; b >= Math.max(0, b2); b--) for (let k = 0; k < K2; k++) H[b * K2 + k] = Math.max(H[b * K2 + k], H[(b + 1) * K2 + k] - T.hang2[2] * C.dy); }
    const tmp = new Float32Array(H.length);                    // smoothed round and down (never inside the hull)
    for (let it = 0; it < 8; it++) { for (let b = 0; b < C.ny; b++) for (let k = 0; k < K2; k++) { let s = 0; for (let d = -2; d <= 2; d++) s += H[b * K2 + (k + d + K2) % K2]; let sv = 0; for (let d = -2; d <= 2; d++) sv += H[clamp(b + d, 0, C.ny - 1) * K2 + k]; const v = (s / 5 + sv / 5) / 2; tmp[b * K2 + k] = Math.max(C.R[b * K2 + k], v); } H.set(tmp); }
  }
  const grid = (y, th) => { const fb = clamp((y - C.y0) / C.dy, 0, C.ny - 1.001), b0 = Math.floor(fb), u = fb - b0, fk = ((th / (Math.PI * 2)) % 1 + 1) % 1 * K2, k0 = Math.floor(fk) % K2, k1 = (k0 + 1) % K2, w = fk - Math.floor(fk);
    const r0 = H[b0 * K2 + k0] * (1 - w) + H[b0 * K2 + k1] * w, r1 = H[(b0 + 1) * K2 + k0] * (1 - w) + H[(b0 + 1) * K2 + k1] * w; return r0 * (1 - u) + r1 * u; };
  // the legs' hang: the largest radius carried down the leg, tapering to the hem
  const legH = {};
  if (spec.legs) for (const s of ['l', 'r']) { const Lb = C.limb['leg' + s], nb = Lb.nb, R = new Float32Array(nb + 1), dt = (Lb.t1 - Lb.t0) / nb;
    const kTop = Math.round((0.17 - Lb.t0) / dt), kAnk = Math.round((1 - Lb.t0) / dt), top = Lb.R[kTop] + spec.legs.ease, hem = Math.min(top, spec.legs.hemR), taper = (top - hem) / Math.max(1, kAnk - kTop);
    for (let k = 0; k <= nb; k++) R[k] = Lb.R[k] + spec.legs.ease;
    if (!spec.legs.tight) for (let k = kTop + 1; k <= nb; k++) { const t = Lb.t0 + k * dt; R[k] = Math.max(R[k], lerp(top, hem, smooth(0.17, 0.55, t))); }   // fitted at the thigh, straight from the knee
    legH[s] = R; }
  const v = new THREE.Vector3(), q = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], wH = B.zw[i * 4], wA = B.zw[i * 4 + 1], wL = B.zw[i * 4 + 2], wF = B.zw[i * 4 + 3];
    let off = spec.off;
    { const a = C.limb['arm' + (x > 0 ? 'l' : 'r')].a, d2 = (x - a.x) ** 2 + (y - a.y) ** 2 + (z - a.z) ** 2; off += 0.007 * Math.exp(-d2 / (0.09 * 0.09)); }   // (room round the shoulder joint)
    if (spec.collar && wH > 0.2) off += spec.collar * smooth(lm.neck - 0.02, lm.neck + 0.025, y) * wH;
    let dx = N[i * 3] * off, dy = N[i * 3 + 1] * off, dz = N[i * 3 + 2] * off;
    const sc = spec.crotch ? smooth(lm.crotch - 0.065, lm.crotch - 0.025, y) : smooth(lm.crotch - 0.035, lm.crotch + 0.025, y);   // (trousers: bridged across the crotch's front)
    if (H) { const wT = clamp(1 - wA - wH - wF - wL * (1 - sc), 0, 1);
      if (wT > 0) { const rx = x, rz = z - C.cz, r = Math.hypot(rx, rz) || 1e-6, th = Math.atan2(rx, rz), c = Math.cos(th);
        const R = grid(y, th) + spec.trunk.ease + spec.trunk.easeF * Math.max(0, c) + (spec.trunk.easeB || 0) * Math.max(0, -c), push = R - r - off;
        const face = (1 - smooth(0.45, 0.85, -N[i * 3 + 1]) * smooth(lm.crotch + 0.06, lm.crotch - 0.01, y)) * smooth(-0.35, 0.15, (N[i * 3] * rx + N[i * 3 + 2] * rz) / r) * smooth(lm.crotch - 0.07, lm.crotch - 0.025, y);   // (not the crotch's underside)
        if (push > 0) { dx += rx / r * push * wT * face; dz += rz / r * push * wT * face; } } }
    for (const [kind, w, H2, ease] of [['arm', spec.arms ? wA : 0, null, spec.arms && spec.arms.ease], ['leg', spec.legs ? wL * (1 - sc) : 0, legH, 0]]) {
      if (w <= 0) continue;
      const Lb = C.limb[kind + (x > 0 ? 'l' : 'r')]; v.set(x, y, z).sub(Lb.a); const t = v.dot(Lb.ax) / Lb.len; q.copy(v).addScaledVector(Lb.ax, -t * Lb.len);
      const fk = clamp((t - Lb.t0) / (Lb.t1 - Lb.t0) * Lb.nb, 0, Lb.nb - 0.001), k0 = Math.floor(fk), u = fk - k0;
      q.x -= Lb.O[k0 * 3] * (1 - u) + Lb.O[k0 * 3 + 3] * u; q.y -= Lb.O[k0 * 3 + 1] * (1 - u) + Lb.O[k0 * 3 + 4] * u; q.z -= Lb.O[k0 * 3 + 2] * (1 - u) + Lb.O[k0 * 3 + 5] * u;
      const r = q.length() || 1e-6;
      const RR = H2 ? H2[x > 0 ? 'l' : 'r'] : Lb.R, Rt = RR[k0] * (1 - u) + RR[k0 + 1] * u + (ease || 0), push = (Rt - r - off) * (kind === 'arm' ? 0.65 : 0.92) * (kind === 'leg' ? smooth(0.0, 0.12, t) : smooth(0.05, 0.2, t));
      if (push > 0) { dx += q.x / r * push * w; dy += q.y / r * push * w; dz += q.z / r * push * w; }
    }
    if (spec.hood) { const k = spec.hood * smooth(lm.neck - 0.13, lm.neck - 0.05, y) * smooth(lm.neck + 0.06, lm.neck + 0.0, y) * smooth(C.cz + 0.0, C.cz - 0.06, z); dx += N[i * 3] * k; dy += N[i * 3 + 1] * k; dz += N[i * 3 + 2] * k; }
    out[i * 3] = x + dx; out[i * 3 + 1] = y + dy; out[i * 3 + 2] = z + dz;
  }
  smoothPos(out, B.adj, n, spec.smooth ?? 6);
  unfold(S, out);
  if (spec.crotch) {                                           // the groin: cloth falls across it (its creases filled), not into them
    const mask = new Float32Array(n); for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; mask[i] = Math.exp(-((x / 0.12) ** 2) - ((y - lm.crotch - 0.0) / 0.11) ** 2) * smooth(C.cz - 0.06, C.cz + 0.0, z); }
    const { off: O2, adj: A2 } = B.adj, tmp = new Float32Array(out.length);
    for (let it = 0; it < 20; it++) { for (let i = 0; i < n; i++) { const f = 0.6 * mask[i]; let sx = 0, sy = 0, sz = 0; const c = O2[i + 1] - O2[i]; for (let k = O2[i]; k < O2[i + 1]; k++) { const j = A2[k] * 3; sx += out[j]; sy += out[j + 1]; sz += out[j + 2]; }
      tmp[i * 3] = out[i * 3] + (sx / c - out[i * 3]) * f; tmp[i * 3 + 1] = out[i * 3 + 1] + (sy / c - out[i * 3 + 1]) * f; tmp[i * 3 + 2] = out[i * 3 + 2] + (sz / c - out[i * 3 + 2]) * f; } out.set(tmp); keepOut(S, out, (spec.minOff ?? spec.off * 0.8) + 0.004 * 0); }
    // the fly: the cloth across the crotch's front kept forward, a shallow arc from one thigh's front to the other (no pocket)
    const y0 = lm.crotch - 0.1, nb = 20, zf = new Float32Array(nb).fill(-9);
    for (let i = 0; i < n; i++) { const y = P[i * 3 + 1], b = Math.round((y - y0) / 0.01), ax = Math.abs(out[i * 3]); if (b < 0 || b >= nb || P[i * 3 + 2] < C.cz - 0.03 || ax < 0.035 || ax > 0.12) continue; zf[b] = Math.max(zf[b], out[i * 3 + 2]); }
    for (let b = 1; b < nb; b++) if (zf[b] < -8) zf[b] = zf[b - 1];
    for (let i = 0; i < n; i++) { const y = P[i * 3 + 1], fb = (y - y0) / 0.01; if (fb < 7 || fb > nb - 1 || P[i * 3 + 2] < C.cz - 0.03 || N[i * 3 + 2] < 0.3) continue; const x = out[i * 3], b = Math.round(fb);
      const w = Math.exp(-((x / 0.075) ** 2)) * smooth(7, 10, fb) * smooth(nb - 1, nb - 6, fb), tz = zf[b] - 0.01 - 2.2 * x * x; if (out[i * 3 + 2] < tz) out[i * 3 + 2] = lerp(out[i * 3 + 2], tz, w); }
    unfold(S, out);
  }
  return keepOut(S, out, spec.minOff ?? spec.off * 0.8);
}
function unfold(S, out) {                                      // triangles the drape turned over (crossed folds): their region smoothed flat
  const B = S.cloth.base, T = B.tris, n = B.n, P = B.p, bad = new Float32Array(n);
  for (let t = 0; t < T.length; t += 3) { const a = T[t] * 3, b = T[t + 1] * 3, c = T[t + 2] * 3;
    const n0 = cross3(P, a, b, c), n1 = cross3(out, a, b, c); if (n0[0] * n1[0] + n0[1] * n1[1] + n0[2] * n1[2] <= 0.15 * Math.hypot(...n0) * Math.hypot(...n1)) { bad[T[t]] = bad[T[t + 1]] = bad[T[t + 2]] = 1; } }
  const { off, adj } = B.adj; for (let d = 0; d < 1; d++) { const b2 = bad.slice(); for (let i = 0; i < n; i++) if (!bad[i]) for (let k = off[i]; k < off[i + 1]; k++) if (bad[adj[k]]) { b2[i] = 0.6 + 0 * d; break; } bad.set(b2); }
  let any = 0; for (let i = 0; i < n; i++) any += bad[i]; if (!any) return;
  const tmp = new Float32Array(out.length);
  for (let it = 0; it < 25; it++) { for (let i = 0; i < n; i++) { const f = 0.6 * bad[i], c = off[i + 1] - off[i]; let sx = 0, sy = 0, sz = 0; for (let k = off[i]; k < off[i + 1]; k++) { const j = adj[k] * 3; sx += out[j]; sy += out[j + 1]; sz += out[j + 2]; }
    tmp[i * 3] = out[i * 3] + (c ? sx / c - out[i * 3] : 0) * f; tmp[i * 3 + 1] = out[i * 3 + 1] + (c ? sy / c - out[i * 3 + 1] : 0) * f; tmp[i * 3 + 2] = out[i * 3 + 2] + (c ? sz / c - out[i * 3 + 2] : 0) * f; } out.set(tmp); }
}
function nearestBase(S) {                                     // → (x, y, z, fallback) the nearest base vertex (a 2 cm grid)
  const C = S.cloth; if (C.near) return C.near;
  const B = C.base, h = 0.02, grid = new Map(), key = (a, b, c) => (a * 73856093) ^ (b * 19349663) ^ (c * 83492791);
  for (let i = 0; i < B.n; i++) { const k = key(Math.floor(B.p[i * 3] / h), Math.floor(B.p[i * 3 + 1] / h), Math.floor(B.p[i * 3 + 2] / h)); let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(i); }
  return (C.near = (x, y, z, fb) => { const gx = Math.floor(x / h), gy = Math.floor(y / h), gz = Math.floor(z / h); let best = fb, bd = 1e9;
    for (let r = 1; r <= 2 && bd > 1e8; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (let c = -r; c <= r; c++) { const l = grid.get(key(gx + a, gy + b, gz + c)); if (!l) continue;
      for (const i of l) { const d = (B.p[i * 3] - x) ** 2 + (B.p[i * 3 + 1] - y) ** 2 + (B.p[i * 3 + 2] - z) ** 2; if (d < bd) { bd = d; best = i; } } }
    return best; });
}
function cross3(p, a, b, c) { const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2]; return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; }
function keepOut(S, out, minOff, ref, gap = 0) {             // every vertex at least minOff (or ref + gap) out along the body's normal
  const B = S.cloth.base, P = B.p, N = B.nr;
  for (let i = 0; i < B.n; i++) { const o = i * 3; let m = minOff; if (ref) m = Math.max(m, (ref[o] - P[o]) * N[o] + (ref[o + 1] - P[o + 1]) * N[o + 1] + (ref[o + 2] - P[o + 2]) * N[o + 2] + gap);
    const s = (out[o] - P[o]) * N[o] + (out[o + 1] - P[o + 1]) * N[o + 1] + (out[o + 2] - P[o + 2]) * N[o + 2]; if (s < m) { out[o] += N[o] * (m - s); out[o + 1] += N[o + 1] * (m - s); out[o + 2] += N[o + 2] * (m - s); } }
  return out;
}
// one garment: the base draped (pos), kept where every cut function is ≤ 0 (functions of the body's bind position), exact edges,
// smoothed boundary loops, a rim of thickness `rim` turned in at every edge. → G (kind 26, aSkirt.x = garment id, .y = rim)
function cutGarment(S, pos, fns, gid, rim, rigid, opt = {}) {
  const B = S.cloth.base, n0 = B.n, nf = fns.length;
  // vertex arrays (grown by the cuts); rigid(i) → 0..1: that much of the vertex carried by the pelvis alone (cloth under a skirt's
  // waistband moves with the skirt, not with the thighs)
  // each cloth vertex skinned like the body where the drape put it (the nearest body vertex: a sleeve's cap moved over the shoulder
  // follows the shoulder, not the arm it was smoothed off)
  const si0 = Array.from(B.si), sw0 = Array.from(B.sw), near = nearestBase(S);
  for (let i = 0; i < n0; i++) { const j = near(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], i); if (j !== i) for (let k = 0; k < 4; k++) { si0[i * 4 + k] = B.si[j * 4 + k]; sw0[i * 4 + k] = B.sw[j * 4 + k]; } }
  if (rigid) { const pel = S.idx.pelvis; for (let i = 0; i < n0; i++) { const w = rigid(i); if (w <= 0) continue; let has = -1;
    for (let k = 0; k < 4; k++) { sw0[i * 4 + k] *= 1 - w; if (si0[i * 4 + k] === pel) has = k; }
    if (has < 0) { let m = 0; for (let k = 1; k < 4; k++) if (sw0[i * 4 + k] < sw0[i * 4 + m]) m = k; has = m; const lost = sw0[i * 4 + m]; si0[i * 4 + m] = pel; sw0[i * 4 + m] = 0; const s = 1 - lost; if (s > 1e-6) for (let k = 0; k < 4; k++) if (k !== m) sw0[i * 4 + k] /= s; for (let k = 0; k < 4; k++) if (k !== m) sw0[i * 4 + k] *= 1 - w; }
    sw0[i * 4 + has] += w; } }
  let V = { p: Array.from(pos), b: Array.from(B.p), si: si0, sw: sw0, zw: Array.from(B.zw), hv: Array.from(B.hv), th: Array.from(B.th), zone: Array.from(B.zone), f: [] };
  for (let i = 0; i < n0; i++) for (let k = 0; k < nf; k++) V.f.push(fns[k](B.p[i * 3], B.p[i * 3 + 1], B.p[i * 3 + 2], i));
  let nV = n0, T = Array.from(B.tris);
  const lerpV = (a, b, t) => {                                 // a new vertex on edge a–b at t
    for (const [arr, d] of [[V.p, 3], [V.b, 3], [V.zw, 4], [V.hv, 3], [V.th, 3]]) for (let k = 0; k < d; k++) arr.push(arr[a * d + k] * (1 - t) + arr[b * d + k] * t);
    for (let k = 0; k < nf; k++) V.f.push(V.f[a * nf + k] * (1 - t) + V.f[b * nf + k] * t);
    const m = new Map(); for (const [v, w] of [[a, 1 - t], [b, t]]) for (let k = 0; k < 4; k++) { const j = V.si[v * 4 + k], ww = V.sw[v * 4 + k] * w; if (ww > 0) m.set(j, (m.get(j) || 0) + ww); }
    const top = [...m.entries()].sort((x, y) => y[1] - x[1]).slice(0, 4), s = top.reduce((u, e) => u + e[1], 0) || 1;
    for (let k = 0; k < 4; k++) { V.si.push(top[k] ? top[k][0] : 0); V.sw.push(top[k] ? top[k][1] / s : 0); }
    V.zone.push(t < 0.5 ? V.zone[a] : V.zone[b]); return nV++;
  };
  for (let k = 0; k < nf; k++) {
    const val = i => { const f = V.f[i * nf + k]; return Math.abs(f) < 1e-7 ? 1e-7 : f; }, cache = new Map(), NT = [];
    const ev = (a, b) => { const key = a < b ? a * 1e7 + b : b * 1e7 + a; let r = cache.get(key); if (r === undefined) { const fa = val(a), fb = val(b); r = lerpV(a, b, fa / (fa - fb)); cache.set(key, r); } return r; };
    for (let t = 0; t < T.length; t += 3) {
      const tri = [T[t], T[t + 1], T[t + 2]], ins = tri.map(i => val(i) <= 0), c = ins.filter(Boolean).length;
      if (c === 0) continue; if (c === 3) { NT.push(...tri); continue; }
      for (let r = 0; r < 3; r++) {                            // rotate so the odd one is first
        const a = tri[r], b = tri[(r + 1) % 3], cc = tri[(r + 2) % 3], ia = ins[r], ib = ins[(r + 1) % 3], ic = ins[(r + 2) % 3];
        if (c === 1 && ia) { NT.push(a, ev(a, b), ev(a, cc)); break; }
        if (c === 2 && !ia) { const ab = ev(a, b), ca = ev(cc, a); NT.push(ab, b, cc, ab, cc, ca); break; }
      }
    }
    T = NT;
  }
  // compact
  const used = new Int32Array(nV).fill(-1); let m = 0; for (const i of T) if (used[i] < 0) used[i] = m++;
  const g = { n: m, p: new Float32Array(m * 3), nr: new Float32Array(m * 3), uv: new Float32Array(m * 2), si: new Uint16Array(m * 4), sw: new Float32Array(m * 4), zk: new Float32Array(m * 2), hv: new Float32Array(m * 3), th: new Float32Array(m * 3), sk: new Float32Array(m * 4), zw: new Float32Array(m * 4), idx: Uint32Array.from(T, i => used[i]) };
  for (let i = 0; i < nV; i++) { const j = used[i]; if (j < 0) continue;
    for (let k = 0; k < 3; k++) { g.p[j * 3 + k] = V.p[i * 3 + k]; g.hv[j * 3 + k] = V.hv[i * 3 + k]; g.th[j * 3 + k] = V.th[i * 3 + k]; }
    for (let k = 0; k < 4; k++) { g.si[j * 4 + k] = V.si[i * 4 + k]; g.sw[j * 4 + k] = V.sw[i * 4 + k]; g.zw[j * 4 + k] = V.zw[i * 4 + k]; }
    g.zk[j * 2] = V.zone[i]; g.zk[j * 2 + 1] = K.shell; g.sk[j * 4] = gid;
    g.uv[j * 2] = (V.b[i * 3] + 0.6 * V.b[i * 3 + 2]) * 4; g.uv[j * 2 + 1] = V.b[i * 3 + 1] * 4; }   // (a tangent frame for the weave)
  if (!m) return g;
  // the boundary: edges used by one triangle; its loops smoothed along themselves (the cut is exact; the drape can wiggle it)
  const ec = new Map(); for (let t = 0; t < g.idx.length; t += 3) for (let e = 0; e < 3; e++) { const a = g.idx[t + e], b = g.idx[t + (e + 1) % 3], key = a < b ? a * 1e7 + b : b * 1e7 + a; const r = ec.get(key); if (r) r.c++; else ec.set(key, { a, b, c: 1, t }); }
  const bnd = [...ec.values()].filter(e => e.c === 1), nb = new Map();
  for (const e of bnd) { for (const [x, y] of [[e.a, e.b], [e.b, e.a]]) { if (!nb.has(x)) nb.set(x, []); nb.get(x).push(y); } }
  for (let it = 0; it < 4; it++) { const np = new Map(); for (const [i, ns] of nb) { if (ns.length !== 2) continue; const o = [0, 1, 2].map(k => (g.p[ns[0] * 3 + k] + g.p[ns[1] * 3 + k]) / 2); np.set(i, o); }
    for (const [i, o] of np) for (let k = 0; k < 3; k++) g.p[i * 3 + k] = g.p[i * 3 + k] * 0.5 + o[k] * 0.5; }
  triNormals(g.p, g.idx, g.n, g.nr);
  if (opt.loopBelow !== undefined) {                             // the hem loop a skirt is sewn on: collected, and given no rim
    const yl = opt.loopBelow, inLoop = e => g.p[e.a * 3 + 1] < yl && g.p[e.b * 3 + 1] < yl, set = new Set();
    const nbr = new Map(); for (const e of bnd) if (inLoop(e)) { set.add(e.a); set.add(e.b); for (const [x, y] of [[e.a, e.b], [e.b, e.a]]) { if (!nbr.has(x)) nbr.set(x, []); nbr.get(x).push(y); } }
    // walk the loop in its own order (sorting by angle can cross where the hem doubles back)
    let start = null; for (const v of set) { if (start === null || g.p[v * 3 + 2] > g.p[start * 3 + 2]) start = v; }
    const walk = []; if (start !== null) { let prev = -1, cur = start; for (let k = 0; k < set.size + 2; k++) { walk.push(cur); const ns = (nbr.get(cur) || []).filter(x => x !== prev); if (!ns.length) break; const nx = ns[0]; if (nx === start) break; prev = cur; cur = nx; } }
    opt.loop = walk.length > set.size * 0.9 ? walk : [...set]; opt.walked = walk.length > set.size * 0.9; opt.g = g; for (let i = bnd.length - 1; i >= 0; i--) if (inLoop(bnd[i])) bnd.splice(i, 1);
  }
  if (!rim) return g;
  // the rim: each boundary vertex doubled — on the edge (normal pointing out of the cloth) and `rim` inside it — and quads between
  const out = new Map(), vv = new THREE.Vector3(), nn = new THREE.Vector3(), ee = new THREE.Vector3();
  for (const e of bnd) {                                       // the outward direction in the cloth's plane at each boundary vertex
    const t = e.t, third = [g.idx[t], g.idx[t + 1], g.idx[t + 2]].find(i => i !== e.a && i !== e.b);
    ee.fromArray(g.p, e.b * 3).sub(vv.fromArray(g.p, e.a * 3)); nn.fromArray(g.nr, e.a * 3); const d = ee.clone().cross(nn).normalize(); vv.fromArray(g.p, third * 3).sub(new THREE.Vector3().fromArray(g.p, e.a * 3)); if (d.dot(vv) > 0) d.negate();
    for (const i of [e.a, e.b]) { const o = out.get(i) || new THREE.Vector3(); out.set(i, o.add(d)); }
  }
  const map = new Map(), P2 = [], N2 = [], src = [];
  for (const [i, d] of out) { d.normalize(); const k = P2.length / 3; map.set(i, k);
    const px = g.p[i * 3], py = g.p[i * 3 + 1], pz = g.p[i * 3 + 2], nx = g.nr[i * 3], ny = g.nr[i * 3 + 1], nz = g.nr[i * 3 + 2];
    P2.push(px + d.x * 0.0008, py + d.y * 0.0008, pz + d.z * 0.0008, px - nx * rim + d.x * 0.0005, py - ny * rim + d.y * 0.0005, pz - nz * rim + d.z * 0.0005);
    N2.push(d.x, d.y, d.z, d.x, d.y, d.z); src.push(i, i); }
  const R = []; for (const e of bnd) { const a = map.get(e.a) + g.n, b = map.get(e.b) + g.n; R.push(a, b, b + 1, a, b + 1, a + 1); }
  const add = P2.length / 3, o = gMerge([g, { n: add, p: Float32Array.from(P2), nr: Float32Array.from(N2), uv: new Float32Array(add * 2), si: new Uint16Array(add * 4), sw: new Float32Array(add * 4), zk: new Float32Array(add * 2), hv: new Float32Array(add * 3), th: new Float32Array(add * 3), sk: new Float32Array(add * 4), zw: new Float32Array(add * 4), idx: new Uint32Array(0) }]);
  for (let j = 0; j < add; j++) { const i = src[j], k = g.n + j;
    for (let c = 0; c < 4; c++) { o.si[k * 4 + c] = g.si[i * 4 + c]; o.sw[k * 4 + c] = g.sw[i * 4 + c]; o.zw[k * 4 + c] = g.zw[i * 4 + c]; } for (let c = 0; c < 3; c++) { o.hv[k * 3 + c] = g.hv[i * 3 + c]; o.th[k * 3 + c] = g.th[i * 3 + c]; }
    o.zk[k * 2] = g.zk[i * 2]; o.zk[k * 2 + 1] = K.shell; o.sk[k * 4] = gid; o.sk[k * 4 + 1] = 1; }
  const idx = new Uint32Array(o.idx.length + R.length); idx.set(o.idx); idx.set(R, o.idx.length); o.idx = idx;
  return o;
}
// a skirt sewn on a hem loop (a dress's bodice, a skirt's yoke): rings hanging from the loop's own vertices (no seam can open: the top
// ring IS the loop, carried by the pelvis like it), an A-line flare, the hem at hemY, weights easing from the pelvis to the thighs
function skirtFromLoop(S, src, loop, hemY, flare, gid, walked) {
  const lm = S.lm, cz = S.cloth.cz, ip = S.idx.pelvis, il = S.idx.thigh_l, ir = S.idx.thigh_r;
  let cols = loop.map(i => ({ i, th: Math.atan2(src.p[i * 3], src.p[i * 3 + 2] - cz) }));
  if (!walked) cols.sort((a, b) => a.th - b.th);
  else { let s2 = 0; for (let j = 0; j < cols.length; j++) { let d = cols[(j + 1) % cols.length].th - cols[j].th; d = Math.atan2(Math.sin(d), Math.cos(d)); s2 += d; } if (s2 < 0) cols.reverse();
    // the rings below hang at angles spaced by the loop's own length (always increasing: no column crosses its neighbour)
    const L = [0]; for (let j = 1; j <= cols.length; j++) { const a = cols[j - 1].i, b = cols[j % cols.length].i; L.push(L[j - 1] + Math.hypot(src.p[a * 3] - src.p[b * 3], src.p[a * 3 + 2] - src.p[b * 3 + 2])); }
    cols.forEach((c, j) => { c.th = cols[0].th + 2 * Math.PI * L[j] / L[cols.length]; }); }
  const M = cols.length;
  if (M < 8) return null;
  const y0 = cols.reduce((s, c) => s + src.p[c.i * 3 + 1], 0) / M, rings = 16, n = M * (rings + 1);
  const g = { n, p: new Float32Array(n * 3), nr: new Float32Array(n * 3), uv: new Float32Array(n * 2), si: new Uint16Array(n * 4), sw: new Float32Array(n * 4), zk: new Float32Array(n * 2), hv: new Float32Array(n * 3), th: new Float32Array(n * 3), sk: new Float32Array(n * 4), zw: new Float32Array(n * 4), idx: null };
  const C = S.cloth, hullAt = (y, th) => { const fb = clamp((y - C.y0) / C.dy, 0, C.ny - 1.001), b0 = Math.floor(fb), u = fb - b0, fk = ((th / (Math.PI * 2)) % 1 + 1) % 1 * CL_K, k0 = Math.floor(fk) % CL_K; return C.R[b0 * CL_K + k0] * (1 - u) + C.R[(b0 + 1) * CL_K + k0] * u; };
  for (let r = 0; r <= rings; r++) for (let j = 0; j < M; j++) {
    const c = cols[j], k = r * M + j, sx = src.p[c.i * 3], sy = src.p[c.i * 3 + 1], sz = src.p[c.i * 3 + 2], f = r / rings;
    if (r === 0) {                                                // the loop itself (exactly the bodice's vertex: position, skin, build offsets)
      for (let a = 0; a < 3; a++) { g.p[k * 3 + a] = src.p[c.i * 3 + a]; g.hv[k * 3 + a] = src.hv[c.i * 3 + a]; g.th[k * 3 + a] = src.th[c.i * 3 + a]; }
      for (let a = 0; a < 4; a++) { g.si[k * 4 + a] = src.si[c.i * 4 + a]; g.sw[k * 4 + a] = src.sw[c.i * 4 + a]; }
    } else {
      const y = lerp(sy, hemY, f), drop = sy - y, s = Math.sin(c.th), co = Math.cos(c.th), r0 = Math.hypot(sx, sz - cz);
      const fl = flare * (0.19 * Math.abs(s) + (co > 0 ? 0.15 : 0.11) * Math.abs(co));
      const Rt = Math.max(r0 + fl * drop * smooth(0, 0.4, drop), (y > C.y0 ? hullAt(y, c.th) + 0.006 + 0.036 * smooth(lm.crotch, lm.crotch - 0.25, y) : 0)), R = lerp(r0, Rt, smooth(0, 0.07, drop));   // (eased in from the loop: no ledge)
      g.p[k * 3] = s * R; g.p[k * 3 + 1] = y; g.p[k * 3 + 2] = cz + co * R;
      const u = (flare < 0.6 ? 0.8 : 0.4) * smooth(0.05, 0.5, drop), side = clamp(0.5 + s * R / 0.4 * 2.4, 0, 1);
      g.si[k * 4] = ip; g.si[k * 4 + 1] = il; g.si[k * 4 + 2] = ir; g.sw[k * 4] = 1 - u; g.sw[k * 4 + 1] = u * side; g.sw[k * 4 + 2] = u * (1 - side);
      const hk = 0.035 * smooth(0, 0.3, drop); g.hv[k * 3] = s * hk; g.hv[k * 3 + 2] = co * hk;   // (heavier people: a fuller skirt)
      g.sk[k * 4 + 2] = (drop / 0.8) ** 2;                         // the sway's share
    }
    g.zk[k * 2] = ZONE.torso; g.zk[k * 2 + 1] = K.shell; g.sk[k * 4] = gid; g.uv[k * 2] = c.th; g.uv[k * 2 + 1] = g.p[k * 3 + 1] * 4;
  }
  for (let r = 1; r <= rings; r++) for (let it = 0; it < 10; it++) {   // each ring smoothed round (no pleats from an uneven loop)
    const rr = new Float32Array(M); for (let j = 0; j < M; j++) { const k = r * M + j; rr[j] = Math.hypot(g.p[k * 3], g.p[k * 3 + 2] - cz); }
    for (let j = 0; j < M; j++) { const k = r * M + j, a = rr[(j + M - 1) % M], b = rr[(j + 1) % M], nr = Math.max(rr[j] * 0.985, (a + 2 * rr[j] + b) / 4), th = cols[j].th; g.p[k * 3] = Math.sin(th) * nr; g.p[k * 3 + 2] = cz + Math.cos(th) * nr; } }
  const I = []; for (let r = 0; r < rings; r++) for (let j = 0; j < M; j++) { const a = r * M + j, b = r * M + (j + 1) % M, c2 = a + M, d = b + M; I.push(a, c2, b, b, c2, d); }
  g.idx = Uint32Array.from(I); triNormals(g.p, g.idx, n, g.nr);
  if (g.nr[M * 3 + 2] * Math.cos(cols[0].th) + g.nr[M * 3] * Math.sin(cols[0].th) < 0) { for (let t = 0; t < I.length; t += 3) { const x = g.idx[t + 1]; g.idx[t + 1] = g.idx[t + 2]; g.idx[t + 2] = x; } triNormals(g.p, g.idx, n, g.nr); }
  for (let j = 0; j < M; j++) { const sn = src.nr, i = cols[j].i; let x = g.nr[j * 3] + sn[i * 3], y = Math.max(0, g.nr[j * 3 + 1] + sn[i * 3 + 1]), z = g.nr[j * 3 + 2] + sn[i * 3 + 2]; const l = Math.hypot(x, y, z) || 1; g.nr[j * 3] = x / l; g.nr[j * 3 + 1] = y / l; g.nr[j * 3 + 2] = z / l; }   // (the join: between the two, never facing down)
  // the hem's rim (a turned-in edge)
  const hb = rings * M, rim = 0.003, P2 = [], ext = { n: M, p: new Float32Array(M * 3), nr: new Float32Array(M * 3), uv: new Float32Array(M * 2), si: new Uint16Array(M * 4), sw: new Float32Array(M * 4), zk: new Float32Array(M * 2), hv: new Float32Array(M * 3), th: new Float32Array(M * 3), sk: new Float32Array(M * 4), zw: new Float32Array(M * 4), idx: new Uint32Array(0) };
  for (let j = 0; j < M; j++) { const k = hb + j; for (let a = 0; a < 3; a++) { ext.p[j * 3 + a] = g.p[k * 3 + a] - g.nr[k * 3 + a] * rim; ext.hv[j * 3 + a] = g.hv[k * 3 + a]; } ext.p[j * 3 + 1] += 0.004; ext.nr[j * 3 + 1] = -1;
    for (let a = 0; a < 4; a++) { ext.si[j * 4 + a] = g.si[k * 4 + a]; ext.sw[j * 4 + a] = g.sw[k * 4 + a]; ext.sk[j * 4 + a] = g.sk[k * 4 + a]; } ext.sk[j * 4 + 1] = 1; ext.zk[j * 2] = ZONE.torso; ext.zk[j * 2 + 1] = K.shell; }
  const o = gMerge([g, ext]), R2 = []; for (let j = 0; j < M; j++) { const a = hb + j, b = hb + (j + 1) % M, a2 = n + j, b2 = n + (j + 1) % M; R2.push(a, b, b2, a, b2, a2); }
  const idx = new Uint32Array(o.idx.length + R2.length); idx.set(o.idx); idx.set(R2, o.idx.length); o.idx = idx;
  return o;
}
// the garments a look wears, as one geometry (cached by body type and the quantised outfit)
const CLOTH_CACHE = new Map();
function clothKey(S, lk) {
  const q = (v, s) => Math.round(v / s);
  return [S.key, lk.top, lk.neck, q(lk.sleeve, 0.02), q(lk.topHem, 0.05), lk.bot, q(lk.legCut, 0.02), lk.cloth & (C.collar | C.untucked | C.lapel), lk.bot === BOT.skirt ? 1 : 0, q(lk.skirtHem, 0.02), lk.context === 'office' ? 'o' : ''].join('/');
}
function clothGeometry(L, S, lk) { const g = CLOTH_CACHE.get(clothKey(S, lk)); return g !== undefined ? g : whole(clothSteps(L, S, lk)); }
// are somebody's clothes made? If not they are started, a few ms a frame
const CLOTH_WAIT = new Set();
function clothReady(L, lk) {
  const S = L.sexes[lk.body], key = clothKey(S, lk); if (CLOTH_CACHE.has(key)) return true;
  if (!CLOTH_WAIT.has(key)) { CLOTH_WAIT.add(key); sliced(clothSteps(L, S, { ...lk })).catch(e => console.error('city people: clothes', e)).then(() => CLOTH_WAIT.delete(key)); } return false;
}
function* clothSteps(L, S, lk) {
  const key = clothKey(S, lk); let geo = CLOTH_CACHE.get(key); if (geo !== undefined) return geo;
  const t0 = performance.now(), lm = S.lm, cz = S.cloth.cz, neckZ = S.jpos(S.idx.neck_01).z, kid = S.kid;
  const top = lk.top, bot = lk.bot, cl = lk.cloth, parts = [];
  const hasTop = top !== TOP.none, hasBot = bot === BOT.trousers || bot === BOT.jeans || bot === BOT.shorts || bot === BOT.leggings;
  const jacket = top === TOP.blazer, vest = top === TOP.vest, hoodie = top === TOP.hoodie, dress = top === TOP.dress || top === TOP.gown;
  // what the inner top is: under a jacket or vest it is a shirt with a collar, tucked
  const innerCollar = (cl & C.collar) || jacket || vest, tucked = !dress && (bot === BOT.skirt || lk.topHem > 0.55 || jacket || vest || ((cl & C.collar) && !(cl & C.untucked) && top !== TOP.polo));
  const hemY = dress ? lm.crotch + 0.12 : tucked ? lm.waist - 0.035 : lerp(lm.waist - 0.01, lm.crotch + 0.12, clamp(1 - lk.topHem, 0, 1));   // (dresses and tops worn with a skirt: under its waistband)
  const skirtHemY = lerp(lm.waist + 0.012, lm.ankle + 0.03, clamp(lk.skirtHem, 0.32, 0.99)), flare = top === TOP.gown ? 1.15 : lk.context === 'office' ? 0.45 : 1;
  // the garment lines (bind space). Helpers: the arm's distance along its axis from the shoulder joint, the leg's fraction
  const armD = (x, y, z) => { const Lb = S.cloth.limb['arm' + (x > 0 ? 'l' : 'r')]; return (x - Lb.a.x) * Lb.ax.x + (y - Lb.a.y) * Lb.ax.y + (z - Lb.a.z) * Lb.ax.z; };
  const armLen = S.cloth.limb.arml.len, legT = y => (lm.crotch - y) / (lm.crotch - lm.ankle);
  const front = (x, z) => { const a = Math.atan2(x, z - neckZ); return Math.pow((1 + Math.cos(a)) / 2, 1.5); };
  const fz = z => smooth(neckZ - 0.01, neckZ + 0.03, z);     // 1 in front of the neck
  const nl = lm.neck, ch = lm.chest;
  const away = (x, z) => 2 * Math.max(0, Math.hypot(x, (z - neckZ) * 0.8) - (kid ? 0.07 : 0.088));   // (a neckline is round the neck: never across a shoulder's top)
  const necklines = {
    [NECK.crew]: (x, y, z) => y - (nl + 0.014 - 0.03 * front(x, z)),
    [NECK.turtle]: (x, y, z) => y - (nl + 0.065 - 0.01 * front(x, z)),
    [NECK.v]: (x, y, z) => y - Math.min(nl + 0.014 - 0.03 * front(x, z), lerp(9, nl - 0.012 - 0.075 * (1 - Math.abs(x) / 0.075), fz(z))),
    [NECK.deepv]: (x, y, z) => y - Math.min(nl + 0.014 - 0.03 * front(x, z), lerp(9, nl - 0.012 - 0.15 * (1 - Math.abs(x) / 0.095), fz(z))),
    [NECK.collar]: (x, y, z) => y - Math.min(nl + 0.04 - 0.016 * front(x, z), lerp(9, nl + 0.005 - 0.06 * (1 - Math.abs(x) / 0.04), fz(z))),
    [NECK.scoop]: (x, y, z) => y - Math.min(nl + 0.014 - 0.03 * front(x, z), lerp(ch + 0.15, ch + 0.065 - 0.06 * Math.max(0, 1 - (x / 0.125) ** 2), fz(z))),
  };
  const smin = (a, b, k) => { const h = clamp(0.5 + 0.5 * (b - a) / k, 0, 1); return lerp(b, a, h) - k * h * (1 - h); };   // a smooth union of two cuts
  const pit = lm.shoulder - (kid ? 0.07 : 0.095);              // the armpit's height: below it the trunk's side is never cut away
  const sleeveCut = (sl, d0) => sl > 0.05 ? (x, y, z) => (Math.abs(x) < lm.shX * 0.55 ? -1 : armD(x, y, z) - sl * armLen) : (x, y, z) => (Math.abs(x) < lm.shX * 0.45 ? -1 : smin(armD(x, y, z) - d0, y - pit, 0.025));
  const ord = {};                                              // the layers' drapes (full base), in order, each kept outside the one under it
  const ease = kid ? 0.7 : 1, B = S.cloth.base;
  if (hasBot) {
    const tight = bot === BOT.leggings;
    ord.bot = drapeLayer(S, { crotch: !tight, off: tight ? 0.0025 : 0.004, trunk: { ease: (tight ? 0.002 : 0.006) * ease, easeF: tight ? 0 : 0.004, taper: tight ? 0 : 0.45, hangTop: lm.waist + 0.01, hangBot: tight ? lm.waist + 0.01 : lm.crotch - 0.06 },   // (hung from the belly and seat: no shape of the groin)
      legs: { ease: tight ? 0.002 : (bot === BOT.jeans ? 0.008 : 0.014) * ease, hemR: tight ? 0 : lm.hemR * (bot === BOT.jeans ? 0.92 : bot === BOT.shorts ? 1.25 : 1.0), tight }, smooth: tight ? 3 : 6 });
  }
  yield; if (hasTop) {
    const knit = top === TOP.sweater || top === TOP.hoodie, taper = dress ? 0.55 : tucked ? 0.3 : knit ? 0.12 : top === TOP.blouse || top === TOP.tank ? 0.18 : 0.08;
    ord.top = drapeLayer(S, { off: 0.0035, collar: innerCollar && lk.neck === NECK.collar ? 0.007 : lk.neck === NECK.turtle ? 0.005 : 0, trunk: { ease: (dress ? 0.004 : 0.008) * ease, easeF: (dress ? 0.004 : 0.01) * ease, easeB: 0.006 * ease, taper, hangTop: ch + (S.sex === 'f' ? 0.0 : 0.04), hang2: dress ? [lm.waist, lm.crotch - 0.04, 0.4] : null },
      arms: { ease: (knit ? 0.01 : 0.005) * ease }, smooth: dress ? 14 : 8 });
    yield; if (ord.bot) { if (tucked) keepOut(S, ord.bot, 0, ord.top, 0.003); else keepOut(S, ord.top, 0, ord.bot, 0.004); }

  }
  yield; if (bot === BOT.skirt && !dress) {                            // a skirt's yoke (waist to hip), over the top tucked into it
    ord.yoke = drapeLayer(S, { off: 0.004, trunk: { ease: 0.006 * ease, easeF: 0.004, taper: 0, hangTop: lm.waist + 0.03, hangBot: lm.waist + 0.03 }, smooth: 8 });
    if (ord.top) keepOut(S, ord.yoke, 0, ord.top, 0.003);
  }
  yield; if (jacket || vest) {
    ord.out = drapeLayer(S, { off: 0.009, trunk: { ease: 0.014, easeF: 0.012, easeB: 0.008, taper: 0.1, hangTop: ch + 0.03 }, arms: jacket ? { ease: 0.012 } : null, collar: 0.006, smooth: 8 });
    yield; keepOut(S, ord.out, 0.008, ord.top, 0.006); if (ord.bot) keepOut(S, ord.out, 0.008, ord.bot, 0.007);
    if (jacket) { ord.lap = new Float32Array(ord.out); keepOut(S, ord.lap, 0, ord.out, 0.0035); }
  }
  yield; if (hoodie) { ord.hood = drapeLayer(S, { off: 0.008, hood: 0.03, trunk: { ease: 0.012, easeF: 0.01, taper: 0.12, hangTop: ch + 0.03 }, arms: { ease: 0.014 }, smooth: 8 }); keepOut(S, ord.hood, 0, ord.top, 0.006); }
  // the cuts
  yield; if (hasBot) {
    const full = lk.legCut > 0.95, cutT = full ? 1.035 : lk.legCut;
    parts.push(cutGarment(S, ord.bot, [(x, y, z) => y - (lm.waist + 0.014), (x, y, z) => legT(y) - cutT - (full ? 0.02 * smooth(0.0, -0.04, z - S.cloth.limb.legl.a.z) : 0)], 2, 0.003));
  }
  yield; if (hasTop) {
    const fns = [];
    if (top === TOP.gown) fns.push((x, y, z) => y - lerp(ch + 0.02, ch + 0.05 + 0.012 * Math.min(1, Math.abs(x) / 0.07), smooth(cz - 0.02, cz + 0.04, z)));
    else if (top === TOP.tank) fns.push((x, y, z) => y - lerp(lerp(ch, nl, 0.8), lerp(ch, nl, 0.55) - 0.035 * Math.max(0, 1 - (x / 0.09) ** 2), fz(z)));
    else { const nf = necklines[innerCollar ? NECK.collar : lk.neck] || necklines[NECK.crew]; fns.push((x, y, z) => nf(x, y, z) - away(x, z)); }
    const sleeveless = top === TOP.tank || top === TOP.gown || lk.sleeve < 0.05;
    fns.push(sleeveCut(jacket ? 0.985 : lk.sleeve, top === TOP.tank ? -0.05 : top === TOP.gown ? -0.008 : -0.03));
    fns.push((x, y, z) => hemY - y - (tucked || dress ? 0 : 0.012 * Math.abs(Math.cos(Math.atan2(x, z - cz)))));
    const rigid = dress ? i => smooth(lm.waist + 0.02, lm.waist - 0.04, B.p[i * 3 + 1]) : null, opt = dress ? { loopBelow: hemY + 0.025 } : {};
    const topG = cutGarment(S, ord.top, fns, hoodie ? 4 : 1, 0.0028, rigid, opt); parts.push(topG);
    if (tucked && (hasBot || bot === BOT.skirt)) for (let i = 0; i < topG.n; i++) topG.sk[i * 4 + 3] = 1;          // (tucked in: under the trousers or the skirt)
    if (dress && opt.loop) parts.push(skirtFromLoop(S, opt.g, opt.loop, skirtHemY, flare, 1, opt.walked));
  }
  yield; if (jacket || vest) {
    const open = jacket ? ch - 0.07 : ch + 0.0, hw = y => 0.012 + (jacket ? 0.105 : 0.09) * clamp((y - open) / (nl - open), 0, 1);
    const dV = (x, y, z) => Math.max(Math.abs(x) - hw(y), open - y, cz - 0.02 - z);       // < 0 inside the opening
    const fns = [(x, y, z) => y - (nl + 0.022 - 0.01 * front(x, z)) - away(x, z), (x, y, z) => -dV(x, y, z), sleeveCut(jacket ? 0.955 : 0, -0.03)];
    if (jacket) { fns.push((x, y, z) => (lm.crotch - 0.015) - y);
      fns.push((x, y, z) => -Math.max(Math.abs(x) - (open - y) * 0.42 - 0.004, y - open, cz - 0.02 - z)); }    // the cutaway below the button
    else fns.push((x, y, z) => (lm.waist - 0.05 - 0.045 * fz(z) * Math.max(0, 1 - Math.abs(x) / 0.11)) - y);
    parts.push(cutGarment(S, ord.out, fns, 3, 0.005));
    if (jacket && (cl & C.lapel)) {                            // the lapels: a band beside the opening, folded back (a second, thicker layer)
      const wl = y => 0.058 * smooth(open, open + 0.1, y) * (1 - 0.45 * smooth(nl - 0.07, nl - 0.01, y)) + 0.004;
      parts.push(cutGarment(S, ord.lap, [(x, y, z) => -dV(x, y, z), (x, y, z) => dV(x, y, z) - wl(y), (x, y, z) => open - y, (x, y, z) => cz + 0.0 - z, (x, y, z) => y - (nl + 0.0)], 5, 0.004));
    }
  }
  yield; if (ord.yoke) { const opt = { loopBelow: lm.crotch + 0.085 };
    parts.push(cutGarment(S, ord.yoke, [(x, y, z) => y - (lm.waist + 0.012), (x, y, z) => (lm.crotch + 0.06) - y], 2, 0.003, () => 1, opt));
    if (opt.loop) parts.push(skirtFromLoop(S, opt.g, opt.loop, skirtHemY, flare, 2, opt.walked)); }
  if (hoodie) parts.push(cutGarment(S, ord.hood, [(x, y, z) => (lm.neck - 0.125) - y, (x, y, z) => y - (lm.neck + 0.055), (x, y, z) => z - (neckZ - 0.005), (x, y, z) => Math.abs(x) - 0.13], 4, 0.004));
  yield; const g = gMerge(parts.filter(p => p && p.n));
  geo = CLOTH_CACHE.get(key); if (geo !== undefined) return geo;      // (made in one go meanwhile, for somebody who could not wait)
  geo = g.n ? gToGeometry(g) : null; if (geo) { geo.userData.shared = true; geo.userData.tris = g.idx.length / 3; geo.userData.ms = performance.now() - t0; }
  CLOTH_CACHE.set(key, geo); return geo;
}

// --------------------------------------------------------------- bake the clips to a bone texture (the crowds' skinning)
function* bakeBones(L) {
  const names = Object.keys(L.sexes.f.clips);
  let rows = 0; for (const key of TYPES) for (const nm of names) rows += L.sexes[key].clips[nm].n;
  const w = CJ.length * 3, data = new Float32Array(w * rows * 4);
  const M = new THREE.Matrix4(), B = new THREE.Matrix4();
  let row = 0;
  const bake = (S, c, W, pose) => {                          // (one clip; a function of its own: the loop runs several times slower inside a generator)
      for (let f = 0; f < c.n; f++, row++) {
        for (let i = 0; i < S.nJ * 4; i++) pose[i] = c.Q[f * S.nJ * 4 + i]; for (let k = 0; k < 3; k++) pose[S.nJ * 4 + k] = c.P[f * 3 + k];
        fk(S, pose, W);
        for (let j = 0; j < CJ.length; j++) {
          const i = S.cjFull[j]; M.fromArray(W, i * 16).multiply(B.copy(S.boneInv[i])); const e = M.elements, o = (row * w + j * 3) * 4;
          // three rows of the 3×4 matrix (e is column-major)
          data[o] = e[0]; data[o + 1] = e[4]; data[o + 2] = e[8]; data[o + 3] = e[12];
          data[o + 4] = e[1]; data[o + 5] = e[5]; data[o + 6] = e[9]; data[o + 7] = e[13];
          data[o + 8] = e[2]; data[o + 9] = e[6]; data[o + 10] = e[10]; data[o + 11] = e[14];
        }
      }
  };
  for (const key of TYPES) {
    const S = L.sexes[key], W = new Float32Array(S.nJ * 16), pose = new Float32Array(poseSize(S)); S.clipRow = {};
    for (const nm of names) { S.clipRow[nm] = row; yield; bake(S, S.clips[nm], W, pose); }
  }
  const t = new THREE.DataTexture(data, w, rows, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; t.magFilter = t.minFilter = THREE.NearestFilter;
  L.boneTex = t; L.boneRows = rows; L.stats.boneTexKB = Math.round(data.byteLength / 1024);
}

// ------------------------------------------------------------------------------------------------------------ looks
const SKIN = ['#e9c4ab', '#e2b598', '#d8a684', '#cc9572', '#bb8160', '#a56d4e', '#8c5a3e', '#744832', '#5c3826', '#45291b'].map(lin);
const HAIRC = { black: '#16110e', dkbrown: '#2f2118', brown: '#4d3423', chestnut: '#6b4027', auburn: '#7a3420', ginger: '#a8522a', dkblonde: '#8d6a40', blonde: '#c9a468', platinum: '#ddd2bb', grey: '#8d8a85', white: '#d8d6d1', blue: '#2b4f9a', pink: '#c0587f', purple: '#5b3a8c' };
const EYEC = ['#5a3a1e', '#3b2614', '#6d5a32', '#3e5f7a', '#4f6f4a', '#7a8590'].map(lin);
const PAL = {
  summer: ['#ffffff', '#f4efe2', '#e8d9b5', '#9fc7d9', '#4f8fbf', '#1f4d7a', '#f29b84', '#e7637a', '#f2c94c', '#7fbf7f', '#2f7f6f', '#c26b3a', '#8f6fb0', '#3b3b3b', '#e0e0e0'],
  neutral: ['#1d1d1f', '#2e3440', '#3f4752', '#5b6470', '#8a8f98', '#c9c6bf', '#e9e5dc', '#7a5c44', '#4a3a2c', '#2c3e50', '#6b4e3d', '#a3a08f'],
  office: ['#ffffff', '#e8eef6', '#cfdcec', '#f1e8dd', '#d8d0e8', '#f5d7d7'],
  suit: ['#1c2230', '#23272e', '#3a3f47', '#2b2f3a', '#4a4f55', '#5a4a3a', '#1f2a44'],
  evening: ['#0e0e12', '#1a1430', '#5a0f1e', '#0f2c4a', '#3a0f3a', '#0f3a2c', '#c2a14a', '#7a1424', '#1c1c1c', '#e8e0cf', '#4a1a5a', '#8a6a2a'],
  denim: ['#2d3f5f', '#3c5278', '#4b6890', '#1f2c45', '#6d84a6'],
  shorts: ['#d8c9a3', '#8a7a5a', '#2d3f5f', '#c9d3c0', '#3e4a3a', '#a89f8a', '#e7e2d6', '#4a6a8a'],
  shoe: ['#f2f2f2', '#1b1b1b', '#5a3a24', '#2a2a2a', '#c8b89a', '#3a5a8a', '#8a2a2a'],
};
const AGE = { child: [5, 12], teen: [13, 19], adult: [20, 64], elderly: [65, 88] };
// makeLook(seed, opts) → everything about a person that is not motion: the appearance rows the shader reads, plus the choices
export function makeLook(seed, opts = {}) {
  const r = rng(typeof seed === 'string' ? hashStr(seed) : (seed * 2654435761) >>> 0);
  const ctx = opts.context || 'city';
  let age = opts.age;
  if (age === undefined) { const grp = opts.ageGroup || wpick(r, [['child', 0.12], ['teen', 0.1], ['adult', 0.6], ['elderly', 0.18]]); const [a, b] = AGE[grp]; age = Math.round(lerp(a, b, r())); } else r();
  const sex = opts.sex || (r() < 0.5 ? 'f' : 'm');
  const uni = opts.uniform || null;
  const kid = age < 13, teen = age >= 13 && age < 20, old = age >= 65;
  // body
  const hAdult = sex === 'f' ? 1.62 + 0.07 * gauss(r) : 1.76 + 0.075 * gauss(r);
  const height = opts.height || (kid ? lerp(1.05, 1.52, (age - 5) / 7) + 0.04 * gauss(r) : teen ? lerp(1.52, hAdult, (age - 13) / 6) : hAdult - (old ? 0.03 : 0));
  let build = opts.build !== undefined ? opts.build : clamp(0.15 * gauss(r) + (old ? 0.18 : 0) + (age > 40 ? 0.1 : 0) - (kid || teen ? 0.15 : 0) + (r() < 0.22 ? 0.45 : 0), -0.6, 1);
  const heavy = Math.max(0, build), thin = Math.max(0, -build) + (kid ? 0.25 : teen ? 0.35 : 0.15);
  const headScale = kid ? lerp(1.06, 1.0, (age - 5) / 7) : teen ? 1.03 : 1;   // (children have their own body type)
  // skin, eyes, hair
  const tone = opts.skin !== undefined ? opts.skin : Math.floor(Math.pow(r(), 0.9) * SKIN.length);
  const skinC = mixc(SKIN[clamp(tone, 0, 9)], SKIN[clamp(tone + 1, 0, 9)], r() * 0.6);
  const darkSkin = tone >= 6;
  const eye = darkSkin ? (r() < 0.9 ? 0 : 1) : Math.floor(r() * EYEC.length);
  let hairName = darkSkin ? wpick(r, [['black', 6], ['dkbrown', 3], ['brown', 1]]) : wpick(r, [['black', 2], ['dkbrown', 3], ['brown', 3], ['chestnut', 2], ['auburn', 1], ['ginger', 0.7], ['dkblonde', 1.5], ['blonde', 1.5], ['platinum', 0.4]]);
  if (old) hairName = r() < 0.6 ? 'grey' : r() < 0.6 ? 'white' : hairName; else if (age > 45 && r() < 0.35) hairName = 'grey';
  if ((teen || (age < 35 && !old)) && r() < 0.05) hairName = pick(r, ['blue', 'pink', 'purple']);
  const hairC = lin(HAIRC[hairName]), dyed = hairName === 'blue' || hairName === 'pink' || hairName === 'purple';
  let style = opts.hair || (sex === 'f'
    ? wpick(r, [['long', 4], ['lob', 2.5], ['bob', 3], ['ponytail', 3], ['bun', 2], ['buns', kid ? 2 : 0.5], ['pixie', 1.5], ['curly', darkSkin ? 3 : 0.8], ['parted', 0.4]])
    : wpick(r, [['parted', 4], ['buzzed', 4], ['curly', darkSkin ? 2.5 : 0.6], ['none', age > 30 ? 1.2 : 0.2], ['balding', age > 40 ? 2.5 : 0], ['thinning', age > 45 ? 2 : 0], ['pixie', 1], ['long', 0.3], ['ponytail', 0.2]]));
  let flags = 0, cloth = 0;
  if (sex === 'm' && !kid && !teen && !opts.noBeard) { const f = wpick(r, [['none', 5], ['beard', 2], ['moust', 0.8], ['goatee', 0.8], ['stubble', 2]]); if (f === 'beard') flags |= F.beard; else if (f === 'moust') flags |= F.moust; else if (f === 'goatee') flags |= F.goatee; else if (f === 'stubble') cloth |= 0; }
  const stubble = sex === 'm' && !kid && !teen && !(flags & (F.beard)) ? r() * 0.7 : 0;
  if (r() < (old ? 0.45 : age > 40 ? 0.25 : 0.1)) flags |= F.glasses;
  // face
  const nose = gauss(r) * 0.6, jaw = gauss(r) * 0.6 + (sex === 'm' ? 0.2 : -0.1), cheek = gauss(r) * 0.6, faceLen = gauss(r) * 0.5;
  // clothes
  const P = PAL, c = {};
  let top = TOP.tee, bot = BOT.trousers, shoe = SHOE.sneaker, pat = PAT.plain, neck = NECK.crew, sleeve = 0.25, legCut = 1, topHem = 0.0, skirtHem = 0.5;
  let topC = lin(pick(r, P.summer)), botC = lin(pick(r, P.shorts)), accC = lin(pick(r, P.neutral)), shoeC = lin(pick(r, P.shoe)), itemC = lin(pick(r, P.neutral)), patC = lin(pick(r, P.summer)), sockC = lin('#f2f2f2');
  const ctxPick = uni ? 'uniform' : ctx === 'city' ? wpick(r, [['summer', 6], ['office', 2], ['beach', 1], ['sport', 1]]) : ctx;
  if (ctxPick === 'summer' || ctxPick === 'beach' || ctxPick === 'sport') {
    top = sex === 'f' ? wpick(r, [[TOP.tee, 3], [TOP.tank, 2.5], [TOP.blouse, 2], [TOP.dress, 2.5], [TOP.polo, 0.6]]) : wpick(r, [[TOP.tee, 4], [TOP.polo, 2], [TOP.shirt, 2.2], [TOP.tank, ctxPick === 'beach' ? 2 : 0.6]]);
    sleeve = top === TOP.tank || top === TOP.dress && r() < 0.6 ? 0 : top === TOP.shirt && r() < 0.3 ? 0.98 : lerp(0.2, 0.32, r());
    if (top === TOP.shirt) { pat = wpick(r, [[PAT.plain, 2], [PAT.tropical, 2.5], [PAT.plaid, 1], [PAT.stripes, 0.7], [PAT.floral, sex === 'f' ? 1 : 0.3]]); neck = NECK.collar; cloth |= C.untucked | C.collar; }
    else if (top === TOP.polo) { neck = NECK.collar; cloth |= C.collar; }
    else if (top === TOP.blouse || top === TOP.dress) { neck = r() < 0.5 ? NECK.scoop : NECK.v; pat = wpick(r, [[PAT.plain, 3], [PAT.floral, 2], [PAT.dots, 0.8], [PAT.stripes, 0.8]]); }
    else { neck = r() < 0.75 ? NECK.crew : NECK.v; pat = wpick(r, [[PAT.plain, 5], [PAT.stripes, 1.2], [PAT.dots, 0.3]]); }
    bot = top === TOP.dress ? BOT.skirt : sex === 'f' ? wpick(r, [[BOT.shorts, 3], [BOT.skirt, 2], [BOT.jeans, 1.5], [BOT.leggings, 1], [BOT.trousers, 1]]) : wpick(r, [[BOT.shorts, 5], [BOT.jeans, 2], [BOT.trousers, 1.2]]);
    legCut = bot === BOT.shorts ? lerp(0.22, 0.48, r()) : bot === BOT.skirt ? 0 : bot === BOT.leggings ? lerp(0.75, 1, r()) : 1;
    skirtHem = top === TOP.dress ? lerp(0.32, 0.85, r()) : lerp(0.28, 0.62, r());
    shoe = wpick(r, [[SHOE.sneaker, 4], [SHOE.sandal, ctxPick === 'beach' ? 6 : 3], [SHOE.loafer, 0.8]]);
    if (bot === BOT.jeans) botC = lin(pick(r, P.denim)); else if (bot === BOT.leggings) botC = lin(pick(r, ['#1b1b1b', '#2b2b38', '#3a3a3a']));
    if (top === TOP.dress) botC = topC;
    if (r() < 0.25) flags |= wpick(r, [[F.cap, sex === 'm' ? 3 : 1], [F.sunhat, sex === 'f' ? 2 : 0.4], [F.fedora, 0.6]]);
    if (r() < (ctxPick === 'beach' ? 0.5 : 0.18) && !(flags & F.glasses)) flags |= F.sun;
    if (r() < 0.22) flags |= wpick(r, [[F.backpack, kid || teen ? 4 : 1.5], [F.sbag, 1.5], [F.handbag, sex === 'f' ? 2 : 0]]);
  } else if (ctxPick === 'office') {
    top = sex === 'f' ? wpick(r, [[TOP.blouse, 3], [TOP.blazer, 2], [TOP.shirt, 1.5], [TOP.dress, 1.5]]) : wpick(r, [[TOP.shirt, 4], [TOP.blazer, 2.5], [TOP.polo, 1]]);
    topC = lin(pick(r, P.office)); accC = lin(pick(r, P.suit)); botC = top === TOP.blazer ? accC : lin(pick(r, P.suit.concat(['#6a6255', '#8a8070'])));
    sleeve = top === TOP.polo ? 0.25 : r() < 0.25 && top === TOP.shirt ? 0.62 : 0.98; neck = top === TOP.blouse ? NECK.v : NECK.collar;
    if (top === TOP.shirt || top === TOP.blazer) { cloth |= C.collar | C.belt; if (sex === 'm' && r() < 0.55) cloth |= C.tie; if (r() < 0.25) pat = PAT.pinstripe; }
    if (top === TOP.blazer) cloth |= C.lapel;
    bot = top === TOP.dress ? BOT.skirt : sex === 'f' && r() < 0.4 ? BOT.skirt : BOT.trousers; legCut = bot === BOT.skirt ? 0 : 1; skirtHem = lerp(0.45, 0.7, r());
    if (top === TOP.dress) botC = topC = lin(pick(r, P.suit.concat(['#7a2a3a', '#2a4a6a'])));
    if (bot === BOT.skirt && r() < 0.5) cloth |= C.tights;
    shoe = sex === 'f' ? wpick(r, [[SHOE.heel, 2], [SHOE.loafer, 2], [SHOE.dress, 1]]) : wpick(r, [[SHOE.dress, 3], [SHOE.loafer, 2]]); shoeC = lin(pick(r, ['#1b1b1b', '#3a2416', '#5a3a24']));
    itemC = lin(pick(r, ['#7a1f2b', '#1f3a6a', '#2a2a2a', '#4a5a2a', '#6a4a8a']));
    if (r() < 0.35) flags |= wpick(r, [[F.sbag, 2], [F.handbag, sex === 'f' ? 3 : 0], [F.backpack, 1]]);
  } else if (ctxPick === 'theatre' || ctxPick === 'evening') {
    const formal = r() < 0.55;
    if (sex === 'f') {
      top = formal ? wpick(r, [[TOP.gown, 2], [TOP.dress, 3], [TOP.blazer, 1]]) : wpick(r, [[TOP.dress, 3], [TOP.blouse, 2], [TOP.sweater, 1]]);
      topC = lin(pick(r, P.evening)); bot = top === TOP.blouse || top === TOP.sweater || top === TOP.blazer ? (r() < 0.5 ? BOT.skirt : BOT.trousers) : BOT.skirt; botC = top === TOP.dress || top === TOP.gown ? topC : lin(pick(r, P.suit));
      sleeve = top === TOP.gown ? 0 : top === TOP.dress ? (r() < 0.5 ? 0 : lerp(0.2, 0.98, r())) : 0.98; neck = top === TOP.gown ? NECK.scoop : r() < 0.5 ? NECK.v : NECK.scoop;
      skirtHem = top === TOP.gown ? 0.98 : lerp(0.45, 0.85, r()); legCut = bot === BOT.skirt ? 0 : 1; if (bot === BOT.skirt && r() < 0.5) cloth |= C.tights;
      shoe = wpick(r, [[SHOE.heel, 4], [SHOE.dress, 1]]); shoeC = lin(pick(r, ['#0e0e0e', '#2a1a10', '#c2a14a', '#5a0f1e']));
      if (top === TOP.blazer) { accC = lin(pick(r, P.suit)); cloth |= C.lapel; topC = lin(pick(r, ['#ffffff', '#efe6d8', '#0e0e12'])); }
      if (r() < 0.6) flags |= F.handbag; itemC = lin(pick(r, ['#0e0e0e', '#c2a14a', '#7a1424', '#d8d0c0']));
    } else {
      top = formal ? TOP.blazer : wpick(r, [[TOP.blazer, 2], [TOP.shirt, 2], [TOP.sweater, 1], [TOP.polo, 0.6]]);
      topC = lin(pick(r, formal ? ['#ffffff', '#f4f1ea', '#e8eef6'] : P.office.concat(['#2a2a2a', '#3a4a6a']))); accC = lin(pick(r, formal ? ['#0e0e12', '#1c2230', '#23272e', '#2a1a30'] : P.suit));
      bot = BOT.trousers; botC = top === TOP.blazer && (formal || r() < 0.6) ? accC : lin(pick(r, P.suit.concat(['#6a6255']))); sleeve = top === TOP.polo ? 0.25 : 0.98;
      neck = top === TOP.sweater ? NECK.crew : NECK.collar; cloth |= C.belt | (top !== TOP.sweater ? C.collar : 0); if (top === TOP.blazer) cloth |= C.lapel;
      if ((formal || r() < 0.4) && top !== TOP.polo && top !== TOP.sweater) cloth |= C.tie; itemC = lin(pick(r, formal ? ['#0e0e0e', '#7a1424', '#1a1430', '#c2a14a'] : ['#7a1f2b', '#1f3a6a', '#2a2a2a']));
      shoe = wpick(r, [[SHOE.dress, 4], [SHOE.loafer, 2]]); shoeC = lin(pick(r, ['#0e0e0e', '#2a1a10', '#3a2416']));
    }
    if (flags & F.glasses && r() < 0.1) flags = (flags & ~F.glasses) | F.sun;
  } else if (ctxPick === 'uniform') {
    ({ top, bot, shoe, topC, botC, accC, shoeC, itemC, sleeve, neck, cloth, flags } = uniformLook(uni, sex, r, flags));
    legCut = 1; pat = PAT.plain;
  }
  if (kid) { if (top === TOP.blazer || top === TOP.gown) top = TOP.tee; cloth &= ~(C.tie | C.lapel); if (r() < 0.5) topC = lin(pick(r, P.summer)); flags &= ~(F.handbag | F.sbag | F.glasses * (r() < 0.6 ? 1 : 0)); }
  if (top !== TOP.dress && top !== TOP.gown && bot !== BOT.skirt) flags &= ~F.skirt; else if (bot === BOT.skirt) flags |= F.skirt;
  // hats: short hair only under them (the long styles keep their length below the brim)
  if (flags & (F.cap | F.sunhat | F.fedora | F.police) && (style === 'buns' || style === 'bun' || style === 'curly')) style = sex === 'f' ? 'long' : 'buzzed';
  if (flags & (F.cap | F.sunhat | F.fedora | F.police) && style === 'ponytail') style = 'long';
  topHem = (cloth & C.untucked) || top === TOP.tee || top === TOP.tank || top === TOP.hoodie || top === TOP.sweater || top === TOP.polo ? lerp(0.0, 0.25, r()) : 1;
  if (top === TOP.blazer) topHem = 0.0;
  if (sex === 'f' && (top === TOP.tank || top === TOP.blouse)) topHem = Math.max(topHem, 0.6);
  if (shoe !== SHOE.sandal) flags |= shoe === SHOE.boot ? F.boot : F.shoe;
  // the face's resting expression: neutral, a slight smile, smiling, attentive (+ its strength in the fraction)
  const expr = (opts.expr ?? wpick(r, [[0, 3], [1, 4], [2, 1.2], [3, 1.8]])) + Math.min(0.99, 0.3 + 0.6 * r());
  const look = {
    seed, sex, body: sex + (kid ? 'c' : ''), expr, age, height, build, heavy, thin, headScale, tone, eye, hairName, style, flags, cloth, uniform: uni, context: ctxPick,
    top, bot, shoe, pat, neck, sleeve, legCut, topHem, skirtHem, nose, jaw, cheek, faceLen, stubble,
    colors: { skin: skinC, top: topC, bottom: botC, accent: accC, shoe: shoeC, hair: hairC, item: itemC, pattern: patC, sock: sockC },
  };
  look.rows = lookRows(look);
  look.sig = sigOf(look.rows);
  return look;
}
function gauss(r) { let s = 0; for (let i = 0; i < 4; i++) s += r(); return (s - 2) * 1.73; }
function uniformLook(uni, sex, r, flags) {
  const o = { top: TOP.shirt, bot: BOT.trousers, shoe: SHOE.dress, sleeve: 0.98, neck: NECK.collar, cloth: C.belt | C.collar, flags: flags & ~(F.sun | F.handbag | F.sbag | F.backpack) };
  const L = lin;
  switch (uni) {
    case 'usher': Object.assign(o, { top: TOP.vest, topC: L('#f4f1ea'), accC: L('#5a1020'), botC: L('#111114'), shoeC: L('#0e0e0e'), itemC: L('#2a0810') }); o.cloth |= C.nametag | C.tie; break;
    case 'stagehand': Object.assign(o, { top: TOP.tee, topC: L('#141416'), accC: L('#141416'), botC: L('#121214'), shoeC: L('#0e0e0e'), itemC: L('#1a1a1a'), sleeve: 0.98, neck: NECK.crew, shoe: SHOE.boot }); o.cloth = C.belt; o.flags |= F.headset; break;
    case 'police': Object.assign(o, { top: TOP.uniform, topC: L('#1d2a44'), accC: L('#1d2a44'), botC: L('#18213a'), shoeC: L('#0e0e0e'), itemC: L('#18213a'), sleeve: 0.26 }); o.cloth |= C.badge; o.flags |= F.police; break;
    case 'waiter': Object.assign(o, { top: TOP.vest, topC: L('#ffffff'), accC: L('#121214'), botC: L('#121214'), shoeC: L('#0e0e0e'), itemC: L('#121214') }); o.cloth |= C.apron | C.tie; break;
    case 'bus': Object.assign(o, { top: TOP.uniform, topC: L('#a9c4dc'), accC: L('#1f2f4f'), botC: L('#1f2f4f'), shoeC: L('#1b1b1b'), itemC: L('#1f2f4f'), sleeve: 0.26 }); o.cloth |= C.badge; o.flags |= F.cap; break;
    default: Object.assign(o, { topC: L('#ffffff'), accC: L('#222222'), botC: L('#222222'), shoeC: L('#111111'), itemC: L('#222222') });
  }
  return o;
}
function lookRows(L) {
  const c = L.colors, a = new Float32Array(NA * 4);
  const set = (k, rgb, w) => { a[k * 4] = rgb[0]; a[k * 4 + 1] = rgb[1]; a[k * 4 + 2] = rgb[2]; a[k * 4 + 3] = w; };
  set(0, c.skin, L.stubble);
  set(1, c.top, L.top * 64 + L.pat * 8 + L.neck);
  set(2, c.bottom, L.bot * 8 + L.shoe);
  set(3, c.accent, L.cloth);
  set(4, c.shoe, L.sleeve);
  set(5, c.hair, L.legCut);
  set(6, c.item, L.topHem);
  a.set([L.heavy, L.thin, L.headScale, clamp((L.age - 20) / 60, 0, 1)], 28);
  a.set([L.nose, L.jaw, L.cheek, L.faceLen], 32);
  a.set([L.flags, L.skirtHem, L.eye, L.age], 36);
  set(10, c.pattern, 1);
  set(11, c.sock, L.expr);
  return a;
}
function sigOf(rows) { let h = 2166136261; for (let i = 0; i < rows.length; i++) { const v = Math.round(rows[i] * 1000); h ^= v & 0xffff; h = Math.imul(h, 16777619); h ^= v >>> 16; h = Math.imul(h, 16777619); } return h >>> 0; }

// ------------------------------------------------------------------------------------------------------------ the shader
// One shader for every level: MeshStandardMaterial (so the game's lights, shadows and fog work) with the person's look painted
// in, from uniforms (near: a SkinnedMesh) or from two data textures (crowds: an instanced mesh skinned from the bone texture).
const GLSL_COMMON = /* glsl */`
uniform vec4 uLm0; uniform vec4 uLm1; uniform vec4 uLm2; uniform vec4 uLm3; uniform vec3 uHeadJ; uniform float uSkirtHip; uniform float uShoes; uniform vec3 uLegA; uniform vec3 uLegB; uniform vec2 uLegR; uniform vec3 uChest;
uniform float uShell; uniform float uLayer; uniform float uTime; uniform float uSway; uniform vec4 uEyeC; uniform vec4 uMouth; uniform float uLaugh;
#ifdef CP_INSTANCED
  uniform highp sampler2D uApp; uniform highp sampler2D uDyn; uniform float uLodSide;
  flat varying float vId;
  vec4 cpA(int k) { int i = int(vId + 0.5) * ${NA} + k; return texelFetch(uApp, ivec2(i % 1020, i / 1020), 0); }
#else
  uniform vec4 uApp[${NA}]; uniform float uFade;
  vec4 cpA(int k) { return uApp[k]; }
#endif
varying vec3 vBind; flat varying vec2 vZK; varying vec4 vZW; varying vec4 vCl;
`;
const GLSL_VERT_PARS = /* glsl */`
attribute vec2 aZK; attribute vec4 aZW; attribute vec3 aHeavy; attribute vec3 aThin; attribute vec4 aSkirt;
#ifdef CP_INSTANCED
  attribute float aId; uniform highp sampler2D uBones;
  #ifndef USE_SKINNING
  attribute vec4 skinIndex; attribute vec4 skinWeight;
  #endif
  vec4 cpD(int k) { int i = int(aId + 0.5) * ${ND} + k; return texelFetch(uDyn, ivec2(i % 1024, i / 1024), 0); }
  mat4 cpBoneAt(float row, float b) { int x = int(b) * 3, y = int(row); vec4 r0 = texelFetch(uBones, ivec2(x, y), 0), r1 = texelFetch(uBones, ivec2(x + 1, y), 0), r2 = texelFetch(uBones, ivec2(x + 2, y), 0);
    return mat4(r0.x, r1.x, r2.x, 0.0, r0.y, r1.y, r2.y, 0.0, r0.z, r1.z, r2.z, 0.0, r0.w, r1.w, r2.w, 1.0); }
  vec4 cpAnimA; vec4 cpAnimB;
#ifdef CP_FAR
  // far: the nearer of the two frames, and the second clip only when it outweighs the first (a quarter of the reads)
  mat4 cpBone(float b) { return cpAnimA.w > 0.5 ? cpBoneAt(cpAnimB.z < 0.5 ? cpAnimB.x : cpAnimB.y, b) : cpBoneAt(cpAnimA.z < 0.5 ? cpAnimA.x : cpAnimA.y, b); }
#else
  mat4 cpBone(float b) { mat4 m = cpBoneAt(cpAnimA.x, b) * (1.0 - cpAnimA.z) + cpBoneAt(cpAnimA.y, b) * cpAnimA.z;
    if (cpAnimA.w > 0.001) { mat4 n = cpBoneAt(cpAnimB.x, b) * (1.0 - cpAnimB.z) + cpBoneAt(cpAnimB.y, b) * cpAnimB.z; m = m * (1.0 - cpAnimA.w) + n * cpAnimA.w; } return m; }
#endif
#endif
float cpHeadW() { float w = 0.0; ${'' /* the Head joint's index differs: full skeleton vs the crowd's 23 */}
  #ifdef CP_INSTANCED
  const float HJ = 6.0;
  #else
  float HJ = uLm3.w;
  #endif
  w += abs(skinIndex.x - HJ) < 0.5 ? skinWeight.x : 0.0; w += abs(skinIndex.y - HJ) < 0.5 ? skinWeight.y : 0.0; w += abs(skinIndex.z - HJ) < 0.5 ? skinWeight.z : 0.0; w += abs(skinIndex.w - HJ) < 0.5 ? skinWeight.w : 0.0; return w; }
bool cpHide = false;                                   // a part this person does not wear: collapsed to one point after skinning
bool cpShown(float kind, int fl) {
  if (kind < 5.5) return true;                                                          // body, hair, eyes, brows
  if (kind == 6.0) return (fl & 1) != 0; if (kind == 7.0) return (fl & 2) != 0; if (kind == 8.0) return (fl & 4) != 0;
  if (kind == 9.0) return (fl & (8 | 16)) != 0; if (kind == 10.0) return (fl & (8 | 16)) != 0;
  if (kind == 11.0) return (fl & 32) != 0; if (kind == 12.0) return (fl & 64) != 0; if (kind == 13.0) return (fl & 128) != 0; if (kind == 14.0) return (fl & 256) != 0;
  if (kind == 15.0) return (fl & (64 | 128 | 256)) != 0; if (kind == 16.0) return (fl & 4096) != 0; if (kind == 17.0) return (fl & 512) != 0;
  if (kind == 18.0) return (fl & 1024) != 0; if (kind == 19.0) return (fl & 32768) != 0; if (kind == 20.0) return (fl & 8192) != 0; if (kind == 21.0) return (fl & 16384) != 0;
  if (kind == 22.0) return (fl & 2048) != 0; if (kind == 25.0) return (fl & 262144) != 0; if (kind == 23.0) return (fl & 65536) != 0 || (uShoes > 1.5 && (fl & 131072) != 0); if (kind == 24.0) return (fl & 131072) != 0; return true; }
`;
const GLSL_DISPLACE = /* glsl */`
{
  vBind = transformed; vZK = aZK; vZW = aZW; vCl = aSkirt;
  vec4 A7 = cpA(7), A8 = cpA(8), A9 = cpA(9);
  int fl = int(A9.x + 0.5); float kind = aZK.y;
  if (!cpShown(kind, fl)) cpHide = true;
  else {
    // the skirt cut to its hem (columns are straight below the hip ring)
    if (kind == 16.0) { float t = aSkirt.w, hem = clamp(A9.y, uSkirtHip + 0.03, 1.0); if (t > hem) transformed = aSkirt.xyz + (transformed - aSkirt.xyz) * (hem - uSkirtHip) / max(t - uSkirtHip, 0.001);
      float sw = max(t - uSkirtHip, 0.0); sw *= sw; float ph = uTime * 5.3 + A8.x * 3.0;   // a cheap pendulum sway, larger walking
      transformed += vec3(sin(ph) * 0.6, 0.0, sin(ph * 0.5 + 1.0)) * sw * uSway; }
    if (kind == 26.0 && aSkirt.z > 0.0) { float ph = uTime * 5.3 + A8.x * 3.0; transformed += vec3(sin(ph) * 0.6, 0.0, sin(ph * 0.5 + 1.0)) * aSkirt.z * uSway * 0.7; }
    transformed += aHeavy * A7.x + aThin * A7.y;
    // clothes stand off the body: shirts hang straight from the chest (filling the waist), jackets more, trousers a little
    // (the near level's tailored clothes, kind 26, are draped and cut at load: nothing to do here)
    if (kind < 0.5) {
      vec4 A1 = cpA(1), A2 = cpA(2), A4 = cpA(4), A5 = cpA(5), A6 = cpA(6);
      int topT = int(A1.w + 0.5) / 64, botT = int(A2.w + 0.5) / 8; float zone = aZK.x; vec3 P = transformed; float ease = 0.0;
      float hemY = mix(uLm0.w - 0.01, uLm0.z + 0.14, clamp(1.0 - A6.w, 0.0, 1.0)); if (topT == 0) hemY = 9.0; if (topT == 5 || topT == 10) hemY = uLm0.w - 0.03;
      if (zone > 0.5 && zone < 1.5) {
        if (P.y > hemY && topT != 0) { float w = exp(-pow((P.y - uLm0.w - 0.04) / 0.13, 2.0)); ease = (topT == 4 ? 0.013 : 0.007) + (topT == 10 ? 0.004 : 0.024) * w * (0.35 + 0.65 * abs(normal.x)) + 0.014 * w * max(0.0, -normal.z) + 0.01 * w * max(0.0, normal.z);
          if (P.y > uLm1.x + 0.05) ease *= 0.55; }
        else if (botT != 0 && botT != 4) ease = botT == 5 ? 0.002 : 0.008;
        if (topT == 4 && P.y <= hemY && P.y > uLm0.z - 0.01) ease = 0.017;
      } else if (zone > 1.5 && zone < 2.5) { float armT = (abs(P.x) - uLm2.x) / (uLm2.z - uLm2.x); if (topT != 0 && topT != 3 && topT != 10 && armT < A4.w) ease = (topT == 4 ? 0.011 : 0.005) + 0.006 * clamp(1.0 - armT, 0.0, 1.0); }
      else if (zone > 3.5 && zone < 4.5) { float legT = (uLm0.z - P.y) / (uLm0.z - uLm0.x); if (botT != 0 && botT != 4 && legT < A5.w) ease = botT == 5 ? 0.001 : botT == 2 ? 0.006 : 0.010 + 0.008 * smoothstep(0.55, 1.0, legT); }
#ifdef CP_FAR
      bool under = true; ease *= 1.4;                          // (far: the ease alone; no fill)
#else
      bool under = kind < 0.5 && uShell > 0.5;
#endif                 // the body under a near person's clothes: just inside them
#ifndef CP_FAR
      if (under) { vec2 ds = vec2(abs(P.x) - uLm2.x, P.y - uLm1.y); ease = ease > 0.0 ? -0.003 - 0.009 * exp(-dot(ds, ds) / (0.075 * 0.075)) : 0.0; }   // (more round the shoulder joint, smoothly: it bulges as the arm hangs)
#endif
      transformed += normal * ease;
      if (!under) {
      // trousers hang straight (filled toward a tube round the leg's axis); shirts and jackets hang straight from the chest
      P = transformed;
      if (zone > 3.5 && zone < 4.5 && (botT == 1 || botT == 2) && (uLm0.z - P.y) / (uLm0.z - uLm0.x) < A5.w) {
        float sx = sign(P.x); vec3 a0 = vec3(sx * uLegA.x, uLegA.y, uLegA.z), a1 = vec3(sx * uLegB.x, uLegB.y, uLegB.z), ax = normalize(a1 - a0);
        vec3 rel = P - a0; float h = dot(rel, ax); vec3 rad = rel - ax * h; float r = length(rad), t = clamp(h / length(a1 - a0), 0.0, 1.0);
        float rT = mix(uLegR.x, uLegR.y, smoothstep(0.0, 0.9, t)) * (botT == 2 ? 0.9 : 1.0) * (1.0 + 0.25 * A7.x);
        if (r > 0.001 && r < rT) transformed = a0 + ax * h + rad / r * mix(r, rT, 0.8);
      }
      if (zone > 0.5 && zone < 1.5 && topT != 0 && topT != 10 && P.y > hemY && P.y < uLm1.x + 0.03) {
        float k = smoothstep(uLm0.w - 0.06, uLm1.x, P.y); vec2 R = uChest.xy * mix(topT == 4 ? 0.98 : 0.93, 1.0, k) * (1.0 + 0.3 * A7.x);
        vec2 q = vec2(P.x, P.z - uChest.z); float e = length(q / R);
        if (e > 0.001 && e < 1.0) { vec2 q2 = q / e * mix(e, 1.0, 0.85); transformed.x = q2.x; transformed.z = q2.y + uChest.z; }
      }
      }
    }
    if (kind < 0.5 && aZW.w > 0.3 && transformed.y < 0.45 && (fl & (65536 | 131072)) != 0) transformed -= normal * 0.012 * aZW.w * uShoes;
    if (kind < 0.5 && (fl & 131072) != 0 && aZW.z > 0.5 && transformed.y < uLm0.y - 0.05) transformed -= normal * 0.006;
    if (kind < 0.5 && (fl & 4096) != 0 && aZW.z + (1.0 - aZW.x - aZW.y - aZW.z - aZW.w) > 0.5 && transformed.y < uLm0.w && transformed.y > uLm0.z - (uLm0.z - uLm0.x) * (A9.y * 1.25 - 0.3)) transformed -= normal * 0.016;   // legs under a skirt: inside it
#ifndef CP_FAR
    // the face: nose, jaw, cheeks, length (bind space, around the head)
    if (aZK.x < 0.5 && kind < 0.5) {
      vec3 n = uLm3.xyz; vec3 d = transformed - n; float g = exp(-dot(d, d) / (2.0 * 0.016 * 0.016));
      transformed += vec3(d.x * 0.18 * A8.x, -0.003 * A8.x, 0.006 * A8.x) * g;
      float below = smoothstep(uLm1.w + 0.05, uLm1.w, transformed.y) * step(0.0, transformed.z - uHeadJ.z + 0.02);
      transformed.x += transformed.x * 0.10 * A8.y * below;
      float ch = exp(-pow((transformed.y - (uLm3.y - 0.005)) / 0.025, 2.0)) * step(0.02, abs(transformed.x));
      transformed.x += sign(transformed.x) * 0.006 * A8.z * ch;
      transformed.y -= 0.012 * A8.w * smoothstep(uLm3.y, uLm1.w, transformed.y);
    }
    // the face's expression (neutral, a slight smile, smiling / laughing, attentive), blinking and the eyes' glances
    if ((aZK.x < 0.5 && kind < 0.5) || kind == 3.0) {
      vec4 A11 = cpA(11); float ex = floor(A11.w), inten = fract(A11.w) * 1.4 + 0.3;
      float sd = fract(sin(dot(A8.xy + A8.zw, vec2(12.9898, 78.233))) * 43758.5453), per = 3.0 + 2.5 * sd, ph = fract(uTime / per + sd);
      float blink = 1.0 - smoothstep(0.0, 0.022, abs(ph - 0.5));
      float smile = ex == 1.0 ? 0.55 * inten : ex == 2.0 ? inten : 0.0, open = ex == 2.0 ? 0.35 * inten + uLaugh * inten * (0.5 + 0.5 * sin(uTime * 8.0 + sd * 20.0)) : 0.0, att = ex == 3.0 ? inten : 0.0;
      vec3 Pq = transformed; float side = sign(Pq.x);
      if (kind < 0.5) {
        vec3 dc = Pq - vec3(side * uMouth.x, uMouth.y, uMouth.z); float gc = exp(-dot(dc, dc) / (2.0 * 0.012 * 0.012));
        transformed += vec3(side * 0.003, 0.0045, -0.002) * gc * smile;
        vec3 dk = Pq - vec3(side * (uMouth.x + 0.014), uMouth.y + 0.024, uMouth.z - 0.01); transformed.y += 0.0025 * exp(-dot(dk, dk) / (2.0 * 0.014 * 0.014)) * smile;
        float jaw = step(Pq.y, uMouth.y - 0.002) * smoothstep(uMouth.w - 0.03, uMouth.w + 0.01, Pq.y) * smoothstep(0.06, 0.02, abs(Pq.x)) * step(uHeadJ.z, Pq.z);
        transformed.y -= 0.009 * jaw * open;
        vec3 db = Pq - vec3(side * (uEyeC.x + 0.004), uEyeC.y + 0.02, uEyeC.z); transformed.y += 0.0035 * exp(-dot(db, db) / (2.0 * 0.014 * 0.014)) * att;
        vec3 dl = Pq - vec3(side * uEyeC.x, uEyeC.y + 0.006, uEyeC.z + 0.004); float gl = exp(-dot(dl.xy, dl.xy) / (2.0 * 0.009 * 0.009)) * step(uEyeC.y, Pq.y) * step(uEyeC.z - 0.012, Pq.z);
        transformed.y -= gl * (blink * 0.0085 - att * 0.0012);
      } else {
        vec3 c = vec3(side * uEyeC.x, uEyeC.y, uEyeC.z - uEyeC.w);              // the eyeball's centre
        float g1 = fract(sin(floor(uTime / 1.9 + sd) * 91.7 + sd) * 4375.5) - 0.5, g2 = fract(sin(floor(uTime / 2.3 + sd * 3.0) * 53.1) * 2375.5) - 0.5;
        float yw = g1 * 0.35, pt = g2 * 0.12; vec3 d = transformed - c;
        d = vec3(d.x * cos(yw) + d.z * sin(yw), d.y, -d.x * sin(yw) + d.z * cos(yw)); d = vec3(d.x, d.y * cos(pt) - d.z * sin(pt), d.y * sin(pt) + d.z * cos(pt));
        d.y *= 1.0 - 0.85 * blink; transformed = c + d;
      }
    }
#endif
    // head size (children): about the head joint, by the vertex's head weight
    float hw = cpHeadW(); if (A7.z != 1.0 && hw > 0.0) transformed = uHeadJ + (transformed - uHeadJ) * (1.0 + (A7.z - 1.0) * hw);
  }
}
`;
const GLSL_FRAG = /* glsl */`
uniform sampler2D uSkinTex; uniform sampler2D uNormTex; uniform sampler2D uHair1; uniform sampler2D uHair2; uniform sampler2D uHairN1; uniform sampler2D uHairN2; uniform sampler2D uEye;
uniform vec3 uSkinRef; uniform vec3 uHairRef1; uniform vec3 uHairRef2;
float cpH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float cpN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(cpH(i), cpH(i + vec2(1, 0)), f.x), mix(cpH(i + vec2(0, 1)), cpH(i + vec2(1, 1)), f.x), f.y); }
float cpBayer(vec2 p) { ivec2 q = ivec2(mod(p, 4.0)); int i = q.x + q.y * 4;
  float m[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0); return (m[i] + 0.5) / 16.0; }
vec3 cpRough; // x roughness, y normal strength, z sheen
int cpWhat = -1;
vec3 cpPattern(vec3 base, int pat, vec3 P, vec3 alt) {
  if (pat == 1) return mix(base, alt, step(0.5, fract(P.y * 22.0)));
  if (pat == 2) { float a = step(0.62, fract(P.y * 14.0)), b = step(0.62, fract(P.x * 14.0 + 0.3)); return base * (1.0 - 0.28 * a) * (1.0 - 0.28 * b) + alt * 0.18 * a * b; }
  if (pat == 3) { float n = cpN(P.xy * 26.0 + P.z * 9.0), m = cpN(P.yz * 31.0 + 4.0); vec3 c = base; c = mix(c, alt, smoothstep(0.55, 0.6, n)); c = mix(c, vec3(0.9, 0.85, 0.7) * 0.8, smoothstep(0.7, 0.74, m)); c = mix(c, base * 0.45, smoothstep(0.62, 0.66, cpN(P.xy * 40.0 + 9.0))); return c; }
  if (pat == 4) return mix(base, base * 1.6 + 0.05, step(0.92, fract(P.x * 70.0)));
  if (pat == 5) { vec2 g = fract(P.xy * vec2(30.0, 30.0)) - 0.5; return mix(base, alt, step(length(g), 0.22)); }
  if (pat == 6) { float n = cpN(P.xy * 34.0 + P.z * 12.0); return mix(mix(base, alt, smoothstep(0.62, 0.66, n)), vec3(0.95, 0.92, 0.85), smoothstep(0.78, 0.8, cpN(P.yx * 47.0))); }
  return base;
}
// the far level's paint: flat colours by region, a handful of reads, no textures
vec3 cpPaintFar() {
  vec3 P = vBind; float kind = floor(vZK.y + 0.5); cpRough = vec3(0.75, 0.0, 0.0);
  vec4 A0 = cpA(0), A1 = cpA(1), A2 = cpA(2), A4 = cpA(4), A5 = cpA(5), A6 = cpA(6);
  int topT = int(A1.w + 0.5) / 64, botT = int(A2.w + 0.5) / 8;
  if (kind > 0.5) { if (kind < 8.5) return A5.rgb; if (kind == 16.0) return (topT == 5 || topT == 10) ? A1.rgb : A2.rgb; return A6.rgb; }
  float zone = 1.0, zb = 1.0 - (vZW.x + vZW.y + vZW.z + vZW.w);
  if (vZW.x > zb) { zone = 0.0; zb = vZW.x; } if (vZW.y > zb) { zone = 2.0; zb = vZW.y; } if (vZW.z > zb) { zone = 4.0; zb = vZW.z; } if (vZW.w > zb) zone = P.y > 0.45 ? 3.0 : 5.0;
  if (zone < 0.5) return P.y < uLm1.z && topT != 0 ? A1.rgb : A0.rgb;
  if (zone > 4.5) return A4.rgb;
  if (zone > 2.5 && zone < 3.5) return A0.rgb;
  if (zone > 3.5) { float legT = (uLm0.z - P.y) / (uLm0.z - uLm0.x); return (botT != 0 && botT != 4 && legT < A5.w) ? A2.rgb : A0.rgb; }
  if (zone > 1.5) { float armT = (abs(P.x) - uLm2.x) / (uLm2.z - uLm2.x); return (topT != 0 && topT != 3 && topT != 10 && armT < A4.w) ? (topT == 4 ? cpA(3).rgb : A1.rgb) : A0.rgb; }
  float hemY = mix(uLm0.w - 0.01, uLm0.z + 0.14, clamp(1.0 - A6.w, 0.0, 1.0)); if (topT == 0) hemY = 9.0;
  return P.y > hemY ? (topT == 4 || topT == 8 ? cpA(3).rgb : A1.rgb) : (botT == 0 ? A0.rgb : A2.rgb);
}
// the near level's tailored clothes (kind 26): the garment is the geometry; this paints its cloth (pattern, weave, the tie, the belt,
// badges, buttons, lapels), every painted edge anti-aliased by its own screen-space width
float cpAA(float e) { float w = max(fwidth(e), 1e-5); return smoothstep(-w, w, e); }
vec3 cpPaintCloth(out vec3 nmap) {
  vec3 P = vBind; int gid = int(vCl.x + 0.5); float rim = vCl.y;
  vec4 A1 = cpA(1), A2 = cpA(2), A3 = cpA(3), A6 = cpA(6), A10 = cpA(10);
  int topCode = int(A1.w + 0.5), topT = topCode / 64, pat = (topCode / 8) % 8, botT = int(A2.w + 0.5) / 8, cl = int(A3.w + 0.5);
  float waistY = uLm0.w, chestY = uLm1.x, neckY = uLm1.z, ax = abs(P.x);
  vec3 col; cpRough = vec3(0.84, 0.14, 0.12);
  nmap = vec3(0.0, 0.0, 1.0) + vec3(cpN(P.xy * 300.0) - 0.5, cpN(P.zy * 300.0 + 3.0) - 0.5, 0.0) * 0.18;
  if (gid == 1 && vCl.w > 0.5 && P.y < waistY - 0.012) discard;   // a tucked top, inside the trousers
  if (gid == 1 && (topT == 4 || topT == 8)) {                // the shirt under a jacket or vest: not drawn where the jacket surely covers it
    float open = topT == 4 ? chestY - 0.07 : chestY, hw = 0.012 + (topT == 4 ? 0.105 : 0.09) * clamp((P.y - open) / (neckY - open), 0.0, 1.0), armT = (ax - uLm2.x) / (uLm2.z - uLm2.x);
    bool inV = P.z > -0.01 && ((P.y > open - 0.04 && ax < hw + 0.03) || (topT == 4 && ax < (open - P.y) * 0.42 + 0.035));   // (the opening, and a jacket's cutaway below its button)
    if (!inV && P.y < neckY - 0.03 && P.y > waistY + 0.01 && (topT == 4 ? armT < 0.85 : armT < -0.05)) discard;
  }
  if (gid == 1 || gid == 4) {
    col = cpPattern(A1.rgb, pat, P, A10.rgb);
    if (topT == 10) cpRough = vec3(0.34, 0.1, 0.75); else if (topT == 12 || topT == 5) cpRough = vec3(0.7, 0.1, 0.25);
    if (topT == 6 || topT == 11) { col *= 0.92 + 0.1 * cpAA(fract(P.x * 90.0) - 0.5); cpRough.x = 0.95; }
    if (gid == 1) {
      if ((cl & 2) != 0 && P.z > 0.0) {                       // the tie: a knot at the collar, a blade widening down to the waist
        float tw = P.y > neckY - 0.018 ? 0.017 : mix(0.033, 0.019, clamp((P.y - waistY) / (neckY - 0.02 - waistY), 0.0, 1.0));
        float e = min(min(tw - ax, P.y - (waistY + 0.025 + 0.6 * ax)), neckY + 0.012 - P.y);
        vec3 tc = A6.rgb * (0.88 + 0.16 * step(0.5, fract((P.y + P.x) * 55.0))); col = mix(col, tc, cpAA(e)); }
      if ((cl & 4) != 0 && P.z > 0.0) col = mix(col, vec3(0.62, 0.45, 0.12), cpAA(0.018 - length(vec2(P.x - 0.075, P.y - (chestY + 0.035)) * vec2(1.0, 0.8))));
      if ((cl & 16) != 0 && P.z > 0.0) col = mix(col, vec3(0.85, 0.8, 0.6), cpAA(min(0.03 - abs(P.x + 0.08), 0.01 - abs(P.y - (chestY + 0.025)))));
      if (botT == 0 || topT == 5 || topT == 10) {}
    }
  } else if (gid == 2) {
    col = A2.rgb; cpRough = vec3(0.86, 0.12, 0.1);
    if (botT == 2) { col *= 0.86 + 0.2 * cpN(vec2(P.x * 400.0 + P.y * 400.0, P.z * 300.0)); col = mix(col, col * 1.25 + 0.03, 0.35 * cpAA(0.004 - abs(abs(P.x) - 0.12)) * step(P.y, waistY - 0.03)); }
    if (botT == 5) cpRough = vec3(0.45, 0.2, 0.4);
    if ((cl & 8) != 0) col = mix(col, A6.rgb, cpAA(P.z + 0.005) * cpAA(waistY - P.y));                       // the waiter's apron
    if ((cl & 1) != 0) { float b = cpAA(P.y - (waistY - 0.018)); col = mix(col, vec3(0.03, 0.02, 0.015), b); cpRough.x = mix(cpRough.x, 0.35, b);
      float bk = b * cpAA(0.02 - ax) * step(0.0, P.z); col = mix(col, vec3(0.62, 0.48, 0.2), bk); cpRough.x = mix(cpRough.x, 0.25, bk); }
  } else {                                                    // 3 jacket / vest, 5 lapel
    col = A3.rgb * (0.94 + 0.08 * cpN(P.xy * 500.0)); cpRough = vec3(0.72, 0.12, 0.15);
    if (pat == 4 && topT == 4) col = mix(col, col * 1.5 + 0.04, 0.6 * step(0.93, fract(P.x * 70.0)));
    if (gid == 5) { col *= 0.82; cpRough = vec3(0.42, 0.05, 0.4); }
    float open = topT == 4 ? chestY - 0.07 : chestY;          // buttons below the opening
    if (gid == 3 && P.z > 0.0) for (int i = 0; i < 3; i++) { float by = open - 0.012 - float(i) * (topT == 4 ? 0.1 : 0.06); if (topT == 4 && i > 1) break;
      float d = length(vec2(P.x, P.y - by)); col = mix(col, A3.rgb * 0.35 + vec3(0.02), cpAA(0.0075 - d)); }
    if ((cl & 4) != 0 && P.z > 0.0) col = mix(col, vec3(0.62, 0.45, 0.12), cpAA(0.018 - length(vec2(P.x - 0.075, P.y - (chestY + 0.035)) * vec2(1.0, 0.8))));
    if ((cl & 16) != 0 && P.z > 0.0) col = mix(col, vec3(0.85, 0.8, 0.6), cpAA(min(0.03 - abs(P.x + 0.08), 0.01 - abs(P.y - (chestY + 0.025)))));
  }
  if (rim > 0.5) { col *= 0.62; nmap = vec3(0.0, 0.0, 1.0); }
  return col;
}
vec3 cpPaint(vec2 uv, out vec3 nmap) {
  vec3 P = vBind; float kind = floor(vZK.y + 0.5);
  if (kind == 26.0) { cpWhat = 1; return cpPaintCloth(nmap); }
  float zone = 1.0, zb = 1.0 - (vZW.x + vZW.y + vZW.z + vZW.w);
  if (vZW.x > zb) { zone = 0.0; zb = vZW.x; } if (vZW.y > zb) { zone = 2.0; zb = vZW.y; } if (vZW.z > zb) { zone = 4.0; zb = vZW.z; } if (vZW.w > zb) { zone = P.y > 0.45 ? 3.0 : 5.0; }
  if (zone < 0.5 && P.y < uLm1.z - 0.012) zone = 1.0;            // (a stray neck-weighted vertex on the chest is the chest)
  if (zone > 1.5 && zone < 2.5 && abs(P.x) < uLm2.x * 0.7) zone = 1.0;   // (and clavicle-weighted ones at the breastbone)
  vec4 A0 = cpA(0), A1 = cpA(1), A2 = cpA(2), A3 = cpA(3), A4 = cpA(4), A5 = cpA(5), A6 = cpA(6), A9 = cpA(9), A10 = cpA(10), A11 = cpA(11);
  cpRough = vec3(0.85, 0.15, 0.0); nmap = vec3(0.0, 0.0, 1.0);
  // ---- items
  if (kind > 0.5 && kind != 26.0) {
    if (kind < 2.5 || (kind > 3.5 && kind < 8.5)) {             // hair, brows, beard
      bool t2 = kind == 2.0 || kind == 5.0; vec3 tx = t2 ? texture2D(uHair2, uv).rgb : texture2D(uHair1, uv).rgb; vec3 ref = t2 ? uHairRef2 : uHairRef1;
      float l = dot(tx, vec3(0.333)) / dot(ref, vec3(0.333)); vec3 hc = A5.rgb; if (kind > 3.5 && kind < 5.5) hc = mix(hc, vec3(0.05, 0.04, 0.03), A5.r > 0.3 ? 0.5 : 0.0); if (kind > 3.5 && max(hc.r, max(hc.g, hc.b)) - min(hc.r, min(hc.g, hc.b)) > 0.1 && hc.b > hc.r * 0.6) hc = vec3(0.045, 0.03, 0.02);   // (dyed hair: natural brows and beard)
      nmap = (t2 ? texture2D(uHairN2, uv).xyz : texture2D(uHairN1, uv).xyz) * 2.0 - 1.0; cpRough = vec3(0.55, 1.0, 0.35); return hc * clamp(l, 0.35, 1.8);
    }
    if (kind == 3.0) { vec3 e = texture2D(uEye, uv).rgb; float sat = max(e.r, max(e.g, e.b)) - min(e.r, min(e.g, e.b)); int ei = int(A9.z + 0.5);
      vec3 ec = ei == 0 ? vec3(0.09, 0.04, 0.015) : ei == 1 ? vec3(0.04, 0.02, 0.008) : ei == 2 ? vec3(0.13, 0.09, 0.03) : ei == 3 ? vec3(0.05, 0.1, 0.18) : ei == 4 ? vec3(0.07, 0.12, 0.06) : vec3(0.12, 0.14, 0.16);
      cpRough = vec3(0.12, 0.3, 0.0); return mix(e, ec * (dot(e, vec3(0.33)) / 0.12), smoothstep(0.04, 0.12, sat)); }
    if (kind == 9.0) { cpRough = vec3(0.3, 0.0, 0.0); return mix(vec3(0.015, 0.012, 0.01), vec3(0.16, 0.09, 0.04), step(0.6, cpH(A0.xy))); }
    if (kind == 10.0) { int fl = int(A9.x + 0.5); cpRough = vec3(0.05, 0.0, 0.0); return (fl & 16) != 0 ? vec3(0.01, 0.012, 0.015) : vec3(0.35, 0.38, 0.4); }
    if (kind >= 11.0 && kind <= 14.0) { cpRough = vec3(0.8, 0.0, 0.0); float wv = cpN(uv * vec2(160.0, 160.0)); return A6.rgb * (0.9 + 0.15 * wv); }
    if (kind == 15.0) { cpRough = vec3(0.6, 0.0, 0.0); return A6.rgb * 0.35 + vec3(0.01); }
    if (kind == 16.0) { cpRough = vec3(0.8, 0.0, 0.15); int tt = int(A1.w + 0.5) / 64; vec3 c = (tt == 5 || tt == 10) ? A1.rgb : A2.rgb; if (tt == 5 || tt == 10) c = cpPattern(c, (int(A1.w + 0.5) / 8) % 8, P, A10.rgb);
      if (tt == 10) cpRough = vec3(0.32, 0.0, 0.8); return c * (0.92 + 0.1 * cpN(P.xy * 90.0)); }
    if (kind >= 17.0 && kind <= 19.0) { cpRough = vec3(0.55, 0.0, 0.1); return A6.rgb * (0.85 + 0.15 * cpN(uv * 40.0)); }
    if (kind == 20.0) { cpRough = vec3(0.15, 0.0, 0.0); return vec3(0.01); }
    if (kind == 21.0) { cpRough = vec3(0.9, 0.0, 0.0); return vec3(0.42, 0.29, 0.16) * (0.85 + 0.2 * cpN(uv * 30.0)); }
    if (kind == 22.0) { cpRough = vec3(0.4, 0.0, 0.0); return vec3(0.02); }
    if (kind == 25.0) { cpRough = vec3(0.6, 0.0, 0.0); return P.y > uLm2.w * 0.0 + 0.0 && abs(P.z) > 9.0 ? vec3(0.0) : vec3(0.32, 0.05, 0.07) * (0.9 + 0.2 * step(0.5, fract(uv.x * 3.0))); }
    if (kind == 23.0 || kind == 24.0) { int shoeT = int(A2.w + 0.5) % 8; vec3 c = A4.rgb; bool shiny = shoeT == 1 || shoeT == 4 || shoeT == 5; cpRough = vec3(shiny ? 0.25 : 0.7, 0.0, 0.0);
      if (P.y < 0.022) { c = shoeT == 0 ? vec3(0.86) : vec3(0.025, 0.02, 0.018); cpRough.x = 0.6; }             // the sole
      else if (shoeT == 0) { c *= 0.92 + 0.12 * step(0.5, fract(P.z * 40.0)) * step(0.04, P.y) * step(abs(P.x - sign(P.x) * 0.1), 0.02); }   // laces
      return c; }
    return vec3(1.0, 0.0, 1.0);
  }
  // ---- the body
  vec3 tex = texture2D(uSkinTex, uv).rgb; nmap = texture2D(uNormTex, uv).xyz * 2.0 - 1.0;
  { float sat = max(tex.r, max(tex.g, tex.b)) - min(tex.r, min(tex.g, tex.b)); tex = mix(uSkinRef * (0.9 + 0.2 * cpN(uv * 300.0)), tex, smoothstep(0.02, 0.07, sat)); }   // the base's grey underwear: skin
  vec3 rr = tex / uSkinRef; { float sat = max(tex.r, max(tex.g, tex.b)) - min(tex.r, min(tex.g, tex.b)), l = dot(rr, vec3(0.333)); rr = clamp(mix(vec3(min(l, 1.0)), rr, smoothstep(0.03, 0.1, sat)), 0.5, 1.2); }   // (no pale rims where the underwear was)
  vec3 skin = rr * A0.rgb;
  float age = cpA(7).w;
  skin = mix(skin, vec3(dot(skin, vec3(0.3, 0.55, 0.15))), 0.12 * age);
  int topCode = int(A1.w + 0.5), topT = topCode / 64, pat = (topCode / 8) % 8, neck = topCode % 8;
  int botCode = int(A2.w + 0.5), botT = botCode / 8, shoeT = botCode % 8; int cl = int(A3.w + 0.5);
  float sleeve = A4.w, legCut = A5.w, topHem = A6.w;
  float ankY = uLm0.x, kneeY = uLm0.y, crotchY = uLm0.z, waistY = uLm0.w, chestY = uLm1.x, shY = uLm1.y, neckY = uLm1.z, chinY = uLm1.w;
  float ax = abs(P.x), armT = (ax - uLm2.x) / (uLm2.z - uLm2.x), legT = (crotchY - P.y) / (crotchY - ankY);
  vec3 col = skin; int what = 0; // 0 skin, 1 top, 2 bottom, 3 accent (jacket/vest), 4 shoe, 5 sock, 6 tie, 7 belt, 8 metal, 9 apron
  // the top's lower edge: tucked at the waist, untucked over the hips
  float hemY = mix(waistY - 0.01, crotchY + 0.14, clamp(1.0 - topHem, 0.0, 1.0));
  if (topT == 0) hemY = 9.0;
  if (topT == 5 || topT == 10) hemY = waistY - 0.03;            // dresses: the skirt geometry takes over below
  if (zone < 0.5) {                                             // head and neck
    float nl = neckY + (neck == 5 ? 0.06 : 0.0);
    if (topT != 0 && P.y < nl - (P.z > 0.0 ? 0.012 : 0.0) && neck != 4 && topT != 10 && topT != 3) what = 1;
    if (topT == 9 || topT == 2 || topT == 4 || topT == 8 || topT == 7) if (P.y < neckY + 0.02 && ((cl & 512) != 0) && P.z < 0.035) what = 1;
    // stubble
    float stub = A0.w * smoothstep(uLm3.y - 0.005, uLm3.y - 0.02, P.y) * step(-0.01, P.z - uHeadJ.z) * (0.6 + 0.4 * cpN(P.xy * 900.0));
    if (what == 0) { col = mix(col, A5.rgb * 0.6, clamp(stub, 0.0, 0.55)); cpRough = vec3(0.62, 0.9, 0.0); }
  } else if (zone > 2.5 && zone < 3.5) { cpRough = vec3(0.62, 0.8, 0.0); if (topT != 0 && sleeve > 0.9 && armT < sleeve) what = topT == 4 ? 3 : 1; }   // (long sleeves to the wrist, whatever the mesh's zone says)
  else if (zone > 4.5 && kind == 26.0) { if (botT != 0 && botT != 4 && legCut > 0.95) what = 2; }   // (a trouser shell over the instep)
  else if (zone > 4.5) {                                         // feet
    what = 4; if (shoeT == 2) { float strap = step(0.75, fract(P.z * 14.0)) + step(P.y, 0.018); what = strap > 0.5 ? 4 : 0; }
  } else if (zone > 3.5) {                                       // legs
    if (botT != 0 && botT != 4 && legT < legCut) what = 2;
    if ((cl & 256) != 0 && botT == 4) what = 5;
    if (shoeT == 3 && legT > 0.72) what = 4;
    if (what == 0 && legT > 0.93 && (shoeT == 0 || shoeT == 1 || shoeT == 5) && legCut < 0.95) what = 5;
    if ((cl & 8) != 0 && P.z > -0.005 && legT < 0.6) what = 9;
  } else if (zone > 1.5) {                                       // arms
    if (topT != 0 && armT < sleeve) what = (topT == 4) ? 3 : 1;
    if ((topT == 3 || topT == 10 || ((topT == 5 || topT == 12) && sleeve < 0.05)) && armT > -0.25) what = 0;
    if (topT != 0 && topT != 3 && topT != 10 && armT < 0.0 && !((topT == 5 || topT == 12) && sleeve < 0.05)) what = (topT == 4) ? 3 : 1;
  } else {                                                       // the trunk
    what = P.y > hemY ? 1 : (botT == 0 ? 0 : 2);
    if (botT == 4 && P.y < hemY) what = 1;                       // under a skirt: the skirt covers it
    if (topT == 0 && P.y > hemY) what = 0;
    // necklines
    if (what == 1) {
      float front = step(0.0, P.z - 0.0);
      float vDepth = neck == 1 ? 0.07 : neck == 2 ? 0.14 : neck == 3 ? 0.05 : 0.0;
      if (neck == 1 || neck == 2 || neck == 3) { if (front > 0.5 && P.y > neckY - vDepth * (1.0 - ax / 0.075) - 0.005) what = 0; }
      else if (neck == 4) { if (P.y > chestY + 0.07 - 0.05 * front - (front > 0.5 ? 0.04 * (1.0 - ax / 0.12) : 0.0)) what = 0; }
      else if (P.y > neckY - 0.005) what = 0;
      if (topT == 10) { if (P.y > chestY + 0.045 && !(ax > 0.055 && ax < 0.075 && P.y < shY + 0.04)) what = 0; }
      if (topT == 3) { if (P.y > chestY + 0.06 && (ax > 0.075 || P.y > chestY + 0.11)) what = 0; }
    }
    // jacket / vest over the shirt: the front opening in a V
    if ((topT == 4 || topT == 8) && what == 1) {
      float open = topT == 4 ? (chestY - 0.06) : (chestY + 0.02); float hw = 0.012 + 0.11 * clamp((P.y - open) / (neckY - open), 0.0, 1.0);
      bool inV = P.z > 0.0 && P.y > open && ax < hw; if (!inV) what = 3;
      if (topT == 4 && P.y < hemY + 0.0) what = 3;
    }
    if (topT == 4 && P.y <= hemY && P.y > crotchY - 0.01 && (P.z < 0.02 || ax > 0.04)) what = 3;   // the jacket's skirts over the hips
    // tie down the shirt front
    if ((cl & 2) != 0 && (what == 1 || what == 3) && P.z > 0.0 && P.y > waistY + 0.03 && P.y < neckY + 0.005) { float tw = mix(0.028, 0.017, clamp((P.y - waistY) / (neckY - waistY), 0.0, 1.0)); if (ax < tw) what = 6; }
    // belt
    if ((cl & 1) != 0 && what == 2 && abs(P.y - (waistY - 0.012)) < 0.014) what = (ax < 0.022 && P.z > 0.0) ? 8 : 7;
    // apron (waiter): from the waist down at the front
    if ((cl & 8) != 0 && what == 2 && P.z > -0.01) what = 9;
    // badge, name tag
    if ((cl & 4) != 0 && (what == 1 || what == 3) && P.z > 0.0 && abs(P.x - 0.075) < 0.018 && abs(P.y - (chestY + 0.035)) < 0.022) what = 8;
    if ((cl & 16) != 0 && (what == 1 || what == 3) && P.z > 0.0 && abs(P.x + 0.08) < 0.03 && abs(P.y - (chestY + 0.025)) < 0.01) what = 10;
  }
  if (uShell > 0.5 && what != 4 && what != 5) what = 0;        // near, dressed in tailored clothes: the body under them is skin
  if (uShell > 0.5 && kind < 0.5) {                            // ... and where they surely cover it, not drawn at all (a shoulder or a hip that
    bool topCov = topT != 0 && topT != 3 && topT != 10, sleeves = topCov && sleeve > 0.15, botCov = botT == 1 || botT == 2 || botT == 3 || botT == 5;   // bulges in a pose cannot show through)
    bool cov = false;
    if (zone > 0.5 && zone < 1.5) cov = (topCov && P.y > hemY + 0.05 && P.y < chestY - 0.1) || (sleeves && ax > 0.13 && P.y < shY + 0.02 && P.y > hemY + 0.05) || (botCov && P.y < waistY - 0.01 && P.y > crotchY + 0.01 && P.y < hemY + 0.2);
    else if (zone > 1.5 && zone < 2.5) cov = sleeves && armT < sleeve - 0.08 && armT > -0.35;
    else if (zone > 3.5 && zone < 4.5) cov = botCov && legT > 0.05 && legT < legCut - 0.07;
    int flg = int(A9.x + 0.5); float skHemY = mix(waistY + 0.012, ankY + 0.03, clamp(A9.y, 0.32, 0.99));
    if ((flg & 4096) != 0 && (zone > 3.5 && zone < 4.5 || zone > 0.5 && zone < 1.5) && P.y < waistY - 0.02 && P.y > skHemY + 0.1) cov = true;   // under a skirt
    if (cov) discard;
  }
  cpWhat = what;
  // colours and cloth
  vec3 alt = A10.rgb;
  if (what == 0) { cpRough = vec3(zone < 0.5 ? 0.62 : 0.68, zone < 0.5 ? 0.9 : 0.5, 0.0); }
  else if (what == 1) { col = cpPattern(A1.rgb, pat, P, alt); cpRough = vec3(topT == 10 ? 0.3 : 0.82, 0.12, topT == 10 ? 0.8 : 0.15);
    if (topT == 6 || topT == 11) { col *= 0.9 + 0.12 * step(0.5, fract(P.x * 90.0)); } }
  else if (what == 2) { col = A2.rgb; cpRough = vec3(0.85, 0.12, 0.1); if (botT == 2) { col *= 0.86 + 0.22 * cpN(vec2(P.x * 400.0 + P.y * 400.0, P.z * 300.0)); }
    if (botT == 5) cpRough = vec3(0.45, 0.2, 0.4); }
  else if (what == 3) { col = A3.rgb; cpRough = vec3(0.7, 0.1, 0.15); if ((cl & 128) != 0 && P.z > 0.0 && P.y > chestY - 0.07) { float hw = 0.012 + 0.11 * clamp((P.y - (chestY - 0.06)) / (neckY - (chestY - 0.06)), 0.0, 1.0); if (ax < hw + 0.03) { col *= 0.8; cpRough.x = 0.4; } } }
  else if (what == 4) { col = A4.rgb; cpRough = vec3(shoeT == 1 || shoeT == 4 || shoeT == 5 ? 0.28 : 0.7, 0.05, 0.1); if (shoeT == 0 && P.y < 0.025) col = vec3(0.85); }
  else if (what == 5) { col = (cl & 256) != 0 ? A2.rgb * 0.5 + 0.01 : A11.rgb; cpRough = vec3(0.6, 0.1, 0.3); }
  else if (what == 6) { col = A6.rgb; cpRough = vec3(0.4, 0.0, 0.5); }
  else if (what == 7) { col = vec3(0.03, 0.02, 0.015); cpRough = vec3(0.35, 0.0, 0.1); }
  else if (what == 8) { col = vec3(0.62, 0.45, 0.12); cpRough = vec3(0.25, 0.0, 0.0); }
  else if (what == 9) { col = A6.rgb; cpRough = vec3(0.8, 0.0, 0.1); }
  else if (what == 10) { col = vec3(0.85, 0.8, 0.6); cpRough = vec3(0.3, 0.0, 0.0); }
  // hems and folds: a little shade at each cloth edge, soft creases at the elbows and knees
  if (what != 0) {
    if (zone > 1.5 && zone < 2.5) { col *= 1.0 - 0.22 * smoothstep(0.02, 0.0, sleeve - armT) - 0.06 * cpN(vec2(armT * 18.0, P.y * 60.0)) * smoothstep(0.25, 0.0, abs(armT - 0.5)); }
    if (zone > 3.5 && zone < 4.5) { col *= 1.0 - 0.2 * smoothstep(0.02, 0.0, legCut - legT) - 0.07 * cpN(vec2(legT * 20.0, P.x * 80.0)) * smoothstep(0.2, 0.0, abs(legT - 0.5)); }
    if (zone > 0.5 && zone < 1.5) col *= 1.0 - 0.18 * smoothstep(0.012, 0.0, abs(P.y - hemY)) * step(0.5, float(what == 1 || what == 3));
    nmap = vec3(0.0, 0.0, 1.0) + vec3(cpN(P.xy * 260.0) - 0.5, cpN(P.zy * 260.0 + 3.0) - 0.5, 0.0) * 0.25;
  }
  return col;
}
`;
function cpMaterial(L, S, instanced, far) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, side: THREE.FrontSide });
  if (!far) m.normalMap = L.tex.norm[S.sex];                             // (defines the tangent-space path; the shader picks its own maps)
  const lm = S.lm;
  const U = {
    uLm0: { value: new THREE.Vector4(lm.ankle, lm.knee, lm.crotch, lm.waist) }, uLm1: { value: new THREE.Vector4(lm.chest, lm.shoulder, lm.neck, lm.chin) },
    uLm2: { value: new THREE.Vector4(lm.shX, lm.elX, lm.wrX, lm.headJ.y) }, uLm3: { value: new THREE.Vector4(lm.nose.x, lm.nose.y, lm.nose.z, S.idx.Head) },
    uHeadJ: { value: lm.headJ.clone() }, uSkirtHip: { value: S.items[0].skirt.tHip }, uShoes: { value: 1 },
    uShell: { value: 0 }, uLayer: { value: 0 }, uTime: { value: 0 }, uSway: { value: 0.02 }, uLaugh: { value: 0 },
    uEyeC: { value: new THREE.Vector4(...(lm.eyeC || [0.03, 1.66, 0.08, 0.012])) }, uMouth: { value: new THREE.Vector4(...(lm.mouthV || [0.022, 1.6, 0.09, 1.54])) },
    uLegA: { value: S.jpos(S.idx.thigh_l) }, uLegB: { value: S.jpos(S.idx.foot_l) }, uLegR: { value: new THREE.Vector2(lm.thighR, lm.hemR) }, uChest: { value: new THREE.Vector3(lm.chestRx, lm.chestRz, lm.chestCz) },
    uSkinTex: { value: L.tex.skin[S.sex] }, uNormTex: { value: L.tex.norm[S.sex] }, uHair1: { value: L.tex.hair1 }, uHair2: { value: L.tex.hair2 }, uHairN1: { value: L.tex.hairn1 }, uHairN2: { value: L.tex.hairn2 }, uEye: { value: L.tex.eye },
    uSkinRef: { value: new THREE.Vector3(...L.ref[S.sex]) }, uHairRef1: { value: new THREE.Vector3(...L.ref.hair1) }, uHairRef2: { value: new THREE.Vector3(...L.ref.hair2) },
  };
  if (instanced) Object.assign(U, { uApp: { value: null }, uDyn: { value: null }, uBones: { value: L.boneTex }, uLodSide: { value: 0 } });
  else Object.assign(U, { uApp: { value: Array.from({ length: NA }, () => new THREE.Vector4()) }, uFade: { value: 1 } });
  m.userData.cp = U;
  if (instanced) m.defines = far ? { CP_INSTANCED: '', CP_FAR: '' } : { CP_INSTANCED: '' };
  m.customProgramCacheKey = () => 'city-people/' + (instanced ? (far ? 'far' : 'inst') : 'near');
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    let vs = sh.vertexShader, fs = sh.fragmentShader;
    vs = vs.replace('#include <common>', '#include <common>\n' + GLSL_COMMON + GLSL_VERT_PARS);
    vs = vs.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + GLSL_DISPLACE);
    // trousers across the crotch's front: shaded as the cloth that falls across it (a soft forward normal), not as the hollow under it
    vs = vs.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      if (aZK.y > 25.5 && aZK.y < 26.5 && aSkirt.x > 1.5 && aSkirt.x < 2.5 && aSkirt.y < 0.5) { vec3 bp = position; float w = exp(-bp.x * bp.x / (0.09 * 0.09)) * smoothstep(uLm0.z - 0.07, uLm0.z - 0.02, bp.y) * smoothstep(uLm0.w, uLm0.w - 0.06, bp.y) * smoothstep(uChest.z - 0.03, uChest.z + 0.02, bp.z);
        objectNormal = normalize(mix(objectNormal, normalize(vec3(objectNormal.x * 0.5, 0.15, 1.0)), 0.85 * w)); }`);
    if (!instanced) vs = vs.replace('#include <skinning_vertex>', '#include <skinning_vertex>\n if (cpHide) transformed = vec3(0.0, -1000.0, 0.0);');
    if (instanced) {
      vs = vs.replace('#include <skinning_pars_vertex>', '');
      vs = vs.replace('#include <skinbase_vertex>', `vId = aId; cpAnimA = cpD(2); cpAnimB = cpD(3);
        #ifdef CP_FAR
        mat4 boneMatX = cpBone(skinIndex.x), boneMatY = skinWeight.y > 0.15 ? cpBone(skinIndex.y) : boneMatX, boneMatZ = boneMatX, boneMatW = boneMatX;   // (far: two bones)
        #else
        mat4 boneMatX = cpBone(skinIndex.x), boneMatY = cpBone(skinIndex.y), boneMatZ = cpBone(skinIndex.z), boneMatW = cpBone(skinIndex.w);
        #endif
        vec4 cpPos = cpD(0), cpSc = cpD(1); float cy = cos(cpPos.w), sy = sin(cpPos.w); mat3 cpYaw = mat3(cy, 0.0, -sy, 0.0, 1.0, 0.0, sy, 0.0, cy);`);
      vs = vs.replace('#include <skinnormal_vertex>', `mat4 skinMatrix = skinWeight.x * boneMatX + skinWeight.y * boneMatY + skinWeight.z * boneMatZ + skinWeight.w * boneMatW;
        objectNormal = cpYaw * (skinMatrix * vec4(objectNormal, 0.0)).xyz;`);
      vs = vs.replace('#include <skinning_vertex>', `{ vec4 sv = vec4(transformed, 1.0); vec4 sk = boneMatX * sv * skinWeight.x + boneMatY * sv * skinWeight.y + boneMatZ * sv * skinWeight.z + boneMatW * sv * skinWeight.w;
        transformed = cpYaw * (sk.xyz * cpSc.x) + cpPos.xyz; if (cpHide) transformed = vec3(0.0, -1000.0, 0.0); }`);
    }
    fs = fs.replace('#include <common>', '#include <common>\n' + GLSL_COMMON + GLSL_FRAG);
    fs = fs.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      #ifdef CP_INSTANCED
        { float f = texelFetch(uDyn, ivec2((int(vId + 0.5) * ${ND} + 1) % 1024, (int(vId + 0.5) * ${ND} + 1) / 1024), 0).z; float b = cpBayer(gl_FragCoord.xy);
          if (uLodSide < 0.5 ? (b > f) : (b <= f)) discard; }
      #else
        if (uFade < 0.999) { float b = cpBayer(gl_FragCoord.xy); if (uFade >= 0.0 ? (b > uFade) : (b <= -uFade)) discard; }
      #endif`);
    if (far) fs = fs.replace('#include <map_fragment>', `diffuseColor.rgb = cpPaintFar();`);
    fs = fs.replace('#include <map_fragment>', `vec3 cpNm; diffuseColor.rgb = cpPaint(vNormalMapUv, cpNm);
      if (vZK.y > 25.5 && vZK.y < 26.5 && !gl_FrontFacing) diffuseColor.rgb *= 0.62;   // tailored cloth: its inside darker`);
    fs = fs.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n roughnessFactor = cpRough.x;`);
    fs = fs.replace('#include <normal_fragment_maps>', `#ifdef USE_NORMALMAP_TANGENTSPACE\n vec3 mapN = cpNm; mapN.xy *= cpRough.y; normal = normalize(tbn * mapN);\n#endif`);
    sh.vertexShader = vs; sh.fragmentShader = fs;
  };
  L.mats.add(m);
  return m;
}

// ------------------------------------------------------------------------------------------------------------ a person (near)
const LODS = { near: 0, mid: 1, far: 2 };
export const LOD_DIST = { mid: 14, far: 38, band: 3, hyst: 1, fade: 0.35 };   // metres: near below mid, mid to far, far beyond; ±hyst; fade s
export function makePerson(seed, opts = {}) {
  if (!LIB) throw new Error('city people: await loadPeople() first');
  return new Person(LIB, seed, opts);
}
class Person {
  constructor(L, seed, opts) {
    this.L = L; this.seed = seed; this.look = opts.look || makeLook(seed, opts);
    const S = this.S = L.sexes[this.look.body];
    this.group = new THREE.Group(); this.group.name = 'city person ' + seed; this.group.userData.noCollide = true; this.group.userData.body = true; this.group.userData.person = this;
    // the skeleton: a clone of the sex's armature bones
    this.root = cloneBones(S.rootBone); this.group.add(this.root);
    this.bones = S.names.map(n => this.root.name === n ? this.root : this.root.getObjectByName(n));
    this.bones.forEach((b, i) => b.position.fromArray(S.restPos, i * 3));
    this.skeleton = new THREE.Skeleton(this.bones, S.boneInv.map(m => m.clone()));
    this.scale = this.look.height / S.lm.height; this.group.scale.setScalar(this.scale);
    // materials: one per level (one shared program; the rows of its look shared; each level its own fade for the cross-fade)
    this.mats = [0, 1, 2].map(() => cpMaterial(L, S, false));
    this.app = this.mats[0].userData.cp.uApp.value;
    for (const m of this.mats) m.userData.cp.uApp.value = this.app;
    for (let k = 0; k < NA; k++) this.app[k].fromArray(this.look.rows, k * 4);
    this.meshes = [];
    for (const lod of [0, 1, 2]) {
      const body = new THREE.SkinnedMesh(S.body[lod].geo, this.mats[lod]), kit = new THREE.SkinnedMesh(kitGeometry(L, S, this.look, lod, lod === 0 && opts.shells !== false && clothGeometry(L, S, this.look) !== null && (this.look.flags & F.skirt)), this.mats[lod]);
      for (const m of [body, kit]) { m.bind(this.skeleton, new THREE.Matrix4()); m.frustumCulled = true; m.userData.rig = true; m.userData.body = true; m.castShadow = !!opts.castShadow; m.receiveShadow = false; m.name = 'person ' + seed + ' lod' + lod; this.group.add(m); }
      this.meshes.push([body, kit]);
    }
    // near: the clothes as shells (an inner layer for tops and trousers; an outer one for jackets, vests, hoods)
    // (round three: one geometry for every garment the look wears, draped and cut at load, cached by body type and outfit)
    const cg = opts.shells !== false ? clothGeometry(L, S, this.look) : null;
    if (cg) {
      this.mats[0].userData.cp.uShell.value = 1;
      const m = cpMaterial(L, S, false); m.side = THREE.DoubleSide; m.userData.cp.uApp.value = this.app; m.userData.cp.uFade = this.mats[0].userData.cp.uFade;
      this.shellMats = [m];
      const sm = new THREE.SkinnedMesh(cg, m); sm.bind(this.skeleton, new THREE.Matrix4()); sm.userData.rig = true; sm.userData.body = true; sm.castShadow = !!opts.castShadow; sm.name = 'person ' + seed + ' clothes';
      this.group.add(sm); this.meshes[0].push(sm);
    }
    this.lod = -1; this.fade = 1; this.setLod(opts.lod ?? 0);
    // animation state
    const ps = poseSize(S);
    this.pose = new Float32Array(ps); this.tmp = new Float32Array(ps); this.tmp2 = new Float32Array(ps); this.from = new Float32Array(ps); this.over = new Float32Array(ps);
    this.r = rng(hashStr('anim' + seed)); this._gb = {};
    this.time = 0; this.stateT = 0; this.phase = this.r(); this.speed = 0; this.fadeT = 1; this.fadeDur = 0.3;
    this.rate = 0.9 + 0.2 * this.r(); this.offset = this.r() * 10;
    this.yaw = 0; this.targetYaw = null; this.lookYaw = 0;
    this.poseOverride = null; this.poseW = 0;
    this.car = null;
    this.setAnimation(opts.anim || 'idle', { fade: 0 });
    this.update(0);
  }
  setLod(l) {
    this.lod = l;
    this.meshes.forEach((pair, i) => pair.forEach(m => { m.visible = i === l; }));
  }
  // name: a key of ANIMS. opts: { fade (s), speed (m/s, for gaits), loop, t0 }
  setAnimation(name, o = {}) {
    const A = ANIMS[name]; if (!A) throw new Error('city people: no animation ' + name);
    if (this.anim && this.fadeDur >= 0) this.from.set(this.pose);
    this.anim = name; this.A = A; this.stateT = o.t0 || 0; this.fadeT = 0; this.fadeDur = o.fade ?? 0.3;
    if (A.loco) this.speed = o.speed ?? A.speed; else if (o.speed !== undefined) this.speed = o.speed; else this.speed = 0;
    this.queue = A.special === 'queue' ? { next: 1.5 + this.r() * 3, step: 0 } : null;
    this.car = A.special === 'car_in' || A.special === 'car_out' ? { dir: A.special === 'car_in' ? 1 : -1 } : null;
    // props shown by the animation
    const fl = this.look.rows[36] & ~(F.phone | F.box | F.prog);
    this.app[9].x = fl | (A.prop === 'phone' ? F.phone : 0) | (A.prop === 'box' ? F.box : 0) | (A.prop === 'prog' ? F.prog : 0);
    return this;
  }
  setSpeed(v) { this.speed = v; return this; }
  // pose: the game's pose (DV array, clips.json frame, or { dv } / { quats, pelvis }); weight 0..1 (0 clears)
  setPose(pose, weight = 1) { if (!pose || weight <= 0) { this.poseOverride = null; this.poseW = 0; return this; } this.poseOverride = pose; this.poseW = weight; return this; }
  // the root motion this frame (m in the person's facing direction), for a caller that moves the person by its gait
  get stride() { const c = this.A.loco ? this.S.clips[this.A.loco] : null; return c ? c.stride * this.scale : 0; }
  update(dt, camera) {
    const S = this.S, A = this.A, nJ = S.nJ;
    this.time += dt; this.stateT += dt;
    const sway = 0.015 + 0.05 * Math.min(1, this.speed / 1.6);
    for (const m of this.mats) { m.userData.cp.uTime.value = this.time; m.userData.cp.uSway.value = sway; }
    if (this.shellMats) for (const m of this.shellMats) m.userData.cp.uTime.value = this.time;
    // level of detail by distance, cross-faded over LOD_DIST.band (the two levels dither in complementary patterns)
    if (camera) {
      this.group.getWorldPosition(_v); this.dist = _v.distanceTo(camera.position);
      this.setLodByDistance(this.dist, dt);
    }
    // gait / clip
    const out = this.pose;
    if (this.mirror) {                                         // driven from outside (a crowd member promoted to a near person)
      const m = this.mirror, ca = S.clips[m.clip]; sampleClip(S, ca, m.t, out);
      if (m.clipB && m.wB > 0.001) { sampleClip(S, S.clips[m.clipB], m.tB, this.tmp); blendPose(S, out, out, this.tmp, m.wB); }
    } else if (A.loco) {
      const c = S.clips[A.loco];
      if (GAIT.has(A.loco)) {                                    // walk / jog / run: one gait family, blended by speed
        const g = gaitBlend(S, this.speed / this.scale, this._gb);
        this.phase = (this.phase + dt / g.dur) % 1;
        const ca = S.clips[g.a], cb = S.clips[g.b];
        sampleClip(S, ca, ((this.phase + ca.phase0) % 1) * ca.dur, out);
        if (g.w > 0.001) { sampleClip(S, cb, ((this.phase + cb.phase0) % 1) * cb.dur, this.tmp); blendPose(S, out, out, this.tmp, g.w); }
      } else {
        const strideM = c.stride * this.scale;
        this.phase = (this.phase + dt * this.speed / Math.max(strideM, 0.05)) % 1;
        sampleClip(S, c, ((this.phase + c.phase0) % 1) * c.dur, out);
      }
      if (this.speed < 0.3) { sampleClip(S, S.clips.Idle_Loop, this.time * this.rate + this.offset, this.tmp); blendPose(S, out, this.tmp, out, smooth(0.02, 0.3, this.speed)); }
    } else if (A.special === 'queue') this._queue(dt, out);
    else if (this.car) this._car(dt, out);
    else {
      const c = S.clips[A.clip], t = A.once ? this.stateT : this.stateT * this.rate + this.offset;
      sampleClip(S, c, t, out);
      if (A.once && this.stateT >= c.dur && A.next) this.setAnimation(A.next, { fade: 0.25 });
    }
    // cross-fade from the pose before the change
    if (this.fadeT < this.fadeDur) { this.fadeT += dt; blendPose(S, out, this.from, out, smooth(0, 1, this.fadeT / this.fadeDur)); }
    // the game's pose on top
    if (this.poseOverride) { gamePoseToBody(S, this.poseOverride, this.over); blendPose(S, out, out, this.over, this.poseW); }
    // turning leads with the head: the body turns toward targetYaw at a capped rate; the head and chest look there first
    if (this.targetYaw !== null) {
      let dy = this.targetYaw - this.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      const rate = (A.loco ? 2.2 : 1.6) * dt; this.yaw += clamp(dy, -rate, rate);
      this.lookYaw = lerp(this.lookYaw, clamp(dy, -1.1, 1.1), 1 - Math.exp(-dt * 10));
      this.group.rotation.y = this.yaw;
    } else this.lookYaw = lerp(this.lookYaw, 0, 1 - Math.exp(-dt * 6));
    if (Math.abs(this.lookYaw) > 1e-4) addYaw(S, out, [['spine_02', 0.12], ['spine_03', 0.15], ['neck_01', 0.3], ['Head', 0.35]], this.lookYaw);
    // a skirt: standing, the arms a touch out from the sides (a hand rests on the skirt rather than in it)
    // (and wider hips or a heavier build: the arms out by as much, the hands beside the hips rather than in them)
    if (this.armOut === undefined) { const lk = this.look; this.armOut = Math.min(0.2, Math.max((lk.flags & F.skirt) ? 0.19 : 0, (S.kid ? 0.02 : lk.sex === 'f' ? 0.07 : 0.045) + 0.14 * lk.heavy)); this.armOutL = [['upperarm_l', 1], ['upperarm_r', -1]]; }
    if (this.armOut > 0.005 && !/^sit|applaud|drive|car_/.test(this.anim) && !this.poseOverride) addRoll(S, out, this.armOutL, this.armOut);
    // age: a stoop
    const age = this.look.age; if (age > 62) addPitch(S, out, [['spine_02', 0.5], ['spine_03', 0.6], ['neck_01', -0.3]], clamp((age - 62) / 25, 0, 1) * 0.16);
    // feet planted: while a walking foot is on the ground its ball is held where it landed (two-bone leg IK, the foot's own
    // rotation kept); the small error left by the clip is let go over 0.15 s when the foot lifts
    if (A.loco && this.footLock !== false && this.lod === 0) this._footLock(dt, out);
    // write the bones
    const pb = nJ * 4, pel = S.idx.pelvis;
    for (let i = 0; i < nJ; i++) this.bones[i].quaternion.set(out[i * 4], out[i * 4 + 1], out[i * 4 + 2], out[i * 4 + 3]);
    this.bones[pel].position.set(out[pb], out[pb + 1], out[pb + 2]);
    return this;
  }
  // levels by distance with hysteresis (±LOD_DIST.hyst); a change is a timed cross-fade (LOD_DIST.fade s), the two levels dithered
  // in complementary patterns, so nobody pops and nobody stays half-dithered while standing at a threshold
  setLodByDistance(d, dt = 0) {
    const h = LOD_DIST.hyst, e1 = LOD_DIST.mid, e2 = LOD_DIST.far;
    if (this.lodCur === undefined) { this.lodCur = d < e1 ? 0 : d < e2 ? 1 : 2; this.lodNext = this.lodCur; this.lodT = 1; }
    if (this.lodT >= 1) {
      const c = this.lodCur; let want = c;
      if (c === 0 && d > e1 + h) want = 1; else if (c === 1 && d < e1 - h) want = 0; else if (c === 1 && d > e2 + h) want = 2; else if (c === 2 && d < e2 - h) want = 1;
      if (want !== c) { this.lodNext = want; this.lodT = 0; }
    } else { this.lodT = Math.min(1, this.lodT + dt / LOD_DIST.fade); if (this.lodT >= 1) this.lodCur = this.lodNext; }
    for (let l = 0; l < 3; l++) this.mats[l].userData.cp.uFade.value = 1;
    if (this.lodT < 1) {
      const lo = Math.min(this.lodCur, this.lodNext), f = Math.max(1e-4, this.lodNext > this.lodCur ? 1 - this.lodT : this.lodT);   // the nearer level's share
      this.lod = this.lodCur; this.meshes.forEach((pair, i) => pair.forEach(m => { m.visible = i === lo || i === lo + 1; }));
      this.mats[lo].userData.cp.uFade.value = f; this.mats[lo + 1].userData.cp.uFade.value = -f;
    } else this.setLod(this.lodCur);
  }
  _footLock(dt, out) {
    const S = this.S, W = _fkTmp(S, out), g = this.group; g.updateWorldMatrix(true, false);
    const M = g.matrixWorld, inv = _fl.inv.copy(M).invert();
    this._locks = this._locks || { l: { on: false, p: new THREE.Vector3(), e: new THREE.Vector3() }, r: { on: false, p: new THREE.Vector3(), e: new THREE.Vector3() } };
    if (S.contactY === undefined) S.contactY = Math.min(...['Walk_Loop'].map(n => S.clips[n].footY));
    for (const side of ['l', 'r']) {
      const Lk = this._locks[side], ball = jointWorldPos(S, W, 'ball_' + side, _fl.b), wb = _fl.w.copy(ball).applyMatrix4(M);
      const contact = ball.y < S.contactY + 0.012 && this.speed > 0.15;
      if (contact) { if (!Lk.on || Lk.p.distanceTo(wb) > 0.2) { Lk.on = true; Lk.p.copy(wb).sub(Lk.e); } Lk.e.copy(Lk.p).sub(wb); Lk.e.y = 0; }
      else { Lk.on = false; Lk.e.multiplyScalar(Math.max(0, 1 - dt / 0.15)); }
      if (Lk.e.lengthSq() < 1e-8) continue;
      // the error into the skeleton's own frame, applied to the ankle
      const eL = _fl.d.copy(wb).add(Lk.e).applyMatrix4(inv).sub(ball);
      const ank = jointWorldPos(S, W, 'foot_' + side, _fl.a).add(eL);
      legIK(S, out, W, side, ank);
    }
  }
  _queue(dt, out) {
    const q = this.queue, S = this.S;
    sampleClip(S, S.clips.Idle_Loop, this.time * this.rate + this.offset, out);
    q.next -= dt;
    if (q.next <= 0 && q.step <= 0) { q.step = 0.9; q.next = 3 + this.r() * 5; }
    if (q.step > 0) {                                          // a shuffle: two short steps forward
      q.step -= dt; const k = Math.sin(clamp(1 - q.step / 0.9, 0, 1) * Math.PI);
      const c = S.clips.Walk_Loop; this.phase = (this.phase + dt * 0.55 / (c.stride * this.scale)) % 1;
      sampleClip(S, c, ((this.phase + c.phase0) % 1) * c.dur, this.tmp); blendPose(S, out, out, this.tmp, k * 0.85);
      this.queueAdvance = 0.55 * k;                            // m/s the caller may move it forward
    } else this.queueAdvance = 0;
  }
  // getting in to / out of a car seat (driver's side, the person starts standing beside the open door facing forward):
  // turn the back to the seat, sit, swing the legs in; the root moves sideways into the car (rootOffset, metres, person frame)
  _car(dt, out) {
    const S = this.S, c = this.car, T = 2.6, t = this.stateT, u = c.dir > 0 ? clamp(t / T, 0, 1) : clamp(1 - t / T, 0, 1);
    const sit = S.clips.Sitting_Rest_Loop, enter = S.clips.Sitting_Enter, drive = S.clips.Driving_Loop, idle = S.clips.Idle_Loop;
    // phases (u from 0 standing outside to 1 driving): 0–.25 turn; .25–.6 sit down; .6–1 swing in
    const a = smooth(0, 0.25, u), b = smooth(0.25, 0.6, u), d = smooth(0.6, 1, u);
    sampleClip(S, idle, this.time, out);
    if (b > 0) { sampleClip(S, enter, b * enter.dur, this.tmp); blendPose(S, out, out, this.tmp, Math.min(1, b * 3)); }
    if (d > 0) { sampleClip(S, drive, this.time, this.tmp2); blendPose(S, out, out, this.tmp2, d); }
    // the body's turn: −90° (back to the seat) then back to forward as the legs swing in
    this.carYaw = -Math.PI / 2 * a * (1 - d);
    this.carOffset = [0.5 * (1 - b), 0, 0];                     // from beside the door (+x, the person's left) into the seat (the origin)
    this.root.rotation.set(0, 0, 0);
    this.root.quaternion.setFromAxisAngle(_v.set(0, 1, 0), this.carYaw).multiply(_q.fromArray(S.restQuat, 0));
    this.root.position.set(this.carOffset[0], 0, 0);
    if (t >= T && this.A.next) { this.root.position.set(c.dir > 0 ? 0 : 0.5, 0, 0); this.setAnimation(c.dir > 0 ? 'drive' : 'idle', { fade: 0.2 }); }
  }
  dispose() {
    this.group.removeFromParent();
    // (the bodies' and kits' geometry is shared by the library: disposePeople() frees it)
    for (const m of [...this.mats, ...(this.shellMats || [])]) { m.dispose(); this.L.mats.delete(m); } this.skeleton.dispose();
  }
}
function cloneBones(src) { const b = src.clone(true); b.traverse(o => { o.name = stripDup(o.name); }); return b; }
const _ay = new THREE.Quaternion(), _ax = new THREE.Vector3();
function addYaw(S, out, list, ang) {                           // turn about the body's up axis (world Y, the person's own frame)
  const W = _fkTmp(S, out);
  for (const [n, k] of list) { const i = S.idx[n]; worldQ(W, i, _ik.wq); _ay.setFromAxisAngle(_ax.set(0, 1, 0), ang * k); _ik.wq.premultiply(_ay); setWorldQ(S, out, W, i, _ik.wq); fk(S, out, W); }
}
function addRoll(S, out, list, ang) {                         // turn about the body's forward axis (z)
  const W = _fkTmp(S, out);
  for (const [n, k] of list) { const i = S.idx[n]; worldQ(W, i, _ik.wq); _ay.setFromAxisAngle(_ax.set(0, 0, 1), ang * k); _ik.wq.premultiply(_ay); setWorldQ(S, out, W, i, _ik.wq); fk(S, out, W); }
}
function addPitch(S, out, list, ang) {
  const W = _fkTmp(S, out);
  for (const [n, k] of list) { const i = S.idx[n]; worldQ(W, i, _ik.wq); _ay.setFromAxisAngle(_ax.set(1, 0, 0), ang * k); _ik.wq.premultiply(_ay); setWorldQ(S, out, W, i, _ik.wq); fk(S, out, W); }
}
const _fkW = {}; function _fkTmp(S, pose) { const W = _fkW[S.key] || (_fkW[S.key] = new Float32Array(S.nJ * 16)); return fk(S, pose, W); }

// the per-person kit at a level: hair, brows, eyes, facial hair, glasses, hats, headset, skirt, bags, props (hidden by flags)
const KIT_CACHE = new Map();
function kitGeometry(L, S, look, lod, noSkirt) {
  const key = S.key + lod + look.style + ((look.flags & (F.skirt)) && !noSkirt ? 's' : '');
  let g = KIT_CACHE.get(key);
  if (!g) {
    const I = S.items[lod];
    const parts = [S.hair[lod][look.style] || gEmpty(), I.brows, I.eyes, I.frame, I.lens, I.cap, I.sunhat, I.fedora, I.police, I.headset, I.backpack, I.sbag, I.handbag, I.phone, I.box, I.shoe, I.boot, I.prog];
    if (S.sex === 'm' || lod >= 0) parts.push(I.beard, I.moust, I.goatee);
    if ((look.flags & F.skirt) && !noSkirt) parts.push(I.skirt);
    g = gToGeometry(gMerge(parts)); g.userData.shared = true; KIT_CACHE.set(key, g);
  }
  return g;
}

// ------------------------------------------------------------------------------------------------------------ crowds
// crowd(n, opts): opts.mode 'walk' | 'seated' | 'stand' | 'queue'; opts.seed; opts.context; opts.seats [{x,y,z,yaw}] (seated:
// the seat's front edge, its cushion height), opts.paths [[[x,z],…], …] (walk: closed loops), opts.area {x0,z0,x1,z1} (stand).
// crowd.update(dt, camera): the motion and the levels; crowd.applause (0..1), crowd.standing (0..1) for a seated house.
export function crowd(n, opts = {}) { if (!LIB) throw new Error('city people: await loadPeople() first'); return new Crowd(LIB, n, opts); }
class Crowd {
  constructor(L, n, opts) {
    this.L = L; this.n = n; this.opts = opts; this.mode = opts.mode || 'walk';
    this.midDist = opts.midDist ?? (this.mode === 'seated' ? 16 : LOD_DIST.far);   // metres: mid level nearer, far beyond
    this.lightFar = opts.lightFar !== false;                  // the far level's lighter shader (flat colours, no textures)
    // the near pool: the nearest few members drawn as full people (cloth shells, fingers, faces), cross-faded, no pop
    this.poolN = opts.nearPool ?? 0; this.poolDist = opts.poolDist ?? 7; this.pool = new Map();
    this.candI = new Int32Array(Math.max(1, this.poolN)); this.candD = new Float32Array(Math.max(1, this.poolN)); this.candN = 0;
    this.group = new THREE.Group(); this.group.name = 'city crowd (' + this.mode + ', ' + n + ')'; this.group.userData.noCollide = true; this.group.userData.body = true;
    const seed = opts.seed ?? 1, ctx = opts.context || (this.mode === 'seated' ? 'theatre' : 'city');
    this.looks = []; this.applause = 0; this.standing = 0; this.time = 0;
    const r = rng(hashStr('crowd' + seed + this.mode));
    // the data textures
    this.app = new Float32Array(1020 * Math.ceil(n * NA / 1020) * 4); this.dyn = new Float32Array(1024 * Math.ceil(n * ND / 1024) * 4);
    this.appTex = new THREE.DataTexture(this.app, 1020, Math.ceil(n * NA / 1020), THREE.RGBAFormat, THREE.FloatType);
    this.dynTex = new THREE.DataTexture(this.dyn, 1024, Math.ceil(n * ND / 1024), THREE.RGBAFormat, THREE.FloatType);
    for (const t of [this.appTex, this.dynTex]) { t.magFilter = t.minFilter = THREE.NearestFilter; t.needsUpdate = true; }
    // members (structure of arrays)
    const M = this.m = { sex: new Uint8Array(n), style: new Uint8Array(n), x: new Float32Array(n), y: new Float32Array(n), z: new Float32Array(n), yaw: new Float32Array(n), sc: new Float32Array(n),
      clip: new Int16Array(n), t: new Float32Array(n), rate: new Float32Array(n), state: new Uint8Array(n), st: new Float32Array(n), path: new Int16Array(n), s: new Float32Array(n), speed: new Float32Array(n),
      clipB: new Int16Array(n), wB: new Float32Array(n), base: new Int16Array(n), tB: new Float32Array(n), ph: new Float32Array(n), lod: new Uint8Array(n).fill(0), lodT: new Float32Array(n).fill(1), enth: new Float32Array(n), rank: new Float32Array(n), lane: new Float32Array(n) };
    this.clipNames = Object.keys(L.sexes.f.clips); this.ci = Object.fromEntries(this.clipNames.map((c, i) => [c, i]));
    const seats = this.mode === 'seated' ? (opts.seats || defaultSeats(n)) : null;
    this.paths = this.mode === 'walk' ? (opts.paths || defaultPaths()) : null;
    if (this.paths) this.pathLen = this.paths.map(p => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += Math.hypot(b[0] - a[0], b[1] - a[1]); } return s; });
    for (let i = 0; i < n; i++) {
      const lk = makeLook((seed * 100003 + i) >>> 0, { context: ctx, ...(opts.lookOpts || {}) }); this.looks.push(lk);
      this.app.set(lk.rows, i * NA * 4);
      M.sex[i] = TYPES.indexOf(lk.body); M.style[i] = HAIR_STYLES.indexOf(lk.style); M.sc[i] = lk.height / L.sexes[lk.body].lm.height;
      M.rate[i] = 0.85 + 0.3 * r(); M.t[i] = r() * 20; M.enth[i] = 0.5 + 0.5 * r(); M.rank[i] = r();
      if (seats) { const s = seats[i % seats.length]; const S = L.sexes[lk.body], o = seatOffset(S, M.sc[i]); const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw);
        M.x[i] = s.x + sy * o.z + 0; M.z[i] = s.z + cy * o.z; M.y[i] = s.y + o.y; M.yaw[i] = s.yaw; M.base[i] = M.clip[i] = this.ci[wpick(r, [['Sitting_Rest_Loop', 40], ['Sitting_Armrest_Loop', 18], ['Sitting_Lean_Loop', 13], ['Sitting_Programme_Loop', 10], ['Sitting_Crossed_Loop', 11], ['Sitting_Talking_Loop', 8]])];
        if (M.base[i] === this.ci.Sitting_Programme_Loop) this.app[i * NA * 4 + 36] = lk.flags | F.prog; }
      else if (this.paths) {
        M.path[i] = Math.floor(r() * this.paths.length); M.s[i] = r() * this.pathLen[M.path[i]]; M.lane[i] = (r() - 0.5) * 2.2;
        const kind = wpick(r, [['walk', 8], ['stroll', 2], ['jog', 0.5], ['carry', 0.4], ['stand', 1.4]]);
        M.state[i] = kind === 'stand' ? 1 : 0;
        M.clip[i] = this.ci[kind === 'jog' ? 'Jog_Fwd_Loop' : kind === 'carry' ? 'Walk_Carry_Loop' : kind === 'stand' ? pick(r, ['Idle_Loop', 'Idle_Talking_Loop', 'Idle_TalkingPhone_Loop', 'Idle_FoldArms_Loop']) : 'Walk_Loop'];
        const age = lk.age, base = age > 70 ? 0.95 : age < 12 ? 1.15 : 1.3;
        M.speed[i] = kind === 'jog' ? 2.4 + r() * 0.6 : kind === 'stroll' ? 0.8 + r() * 0.2 : kind === 'carry' ? 0.85 : kind === 'stand' ? 0 : base + (r() - 0.5) * 0.3;
        if (kind === 'carry') this.app[i * NA * 4 + 36] = lk.flags | F.box;
      } else if (this.mode === 'queue') { M.x[i] = 0; M.z[i] = -i * 0.75; M.yaw[i] = 0; M.clip[i] = this.ci.Idle_Loop; M.st[i] = r() * 3; }
      else { const a = opts.area || { x0: -10, z0: -10, x1: 10, z1: 10 }; M.x[i] = lerp(a.x0, a.x1, r()); M.z[i] = lerp(a.z0, a.z1, r()); M.yaw[i] = r() * Math.PI * 2; M.clip[i] = this.ci[pick(r, ['Idle_Loop', 'Idle_Talking_Loop', 'Idle_TalkingPhone_Loop', 'Idle_FoldArms_Loop', 'Idle_Loop'])]; }
      M.clipB[i] = -1;
    }
    this.appTex.needsUpdate = true;
    // the buckets: one mesh per sex × hair style × level (mid, far), each with only its members
    this.buckets = [];
    const counts = {}; for (let i = 0; i < n; i++) { const k = M.sex[i] * 32 + M.style[i]; counts[k] = (counts[k] || 0) + 1; }
    this.bucketOf = new Int16Array(n * 2);
    for (const k of Object.keys(counts).map(Number)) {
      const sex = TYPES[k >> 5], style = HAIR_STYLES[k % 32], S = L.sexes[sex];
      for (const lod of [1, 2]) {
        const geo = crowdGeometry(L, S, style, lod), ig = new THREE.InstancedBufferGeometry();
        for (const [nm, at] of Object.entries(geo.attributes)) ig.setAttribute(nm, at); ig.setIndex(geo.index);
        const ids = new Float32Array(counts[k]); const ia = new THREE.InstancedBufferAttribute(ids, 1); ia.setUsage(THREE.DynamicDrawUsage); ig.setAttribute('aId', ia); ig.instanceCount = 0;
        const mat = cpMaterial(L, S, true, lod === 2 && this.lightFar); mat.userData.cp.uApp.value = this.appTex; mat.userData.cp.uDyn.value = this.dynTex; mat.userData.cp.uLodSide.value = lod === 1 ? 0 : 1;
        mat.userData.cp.uShoes.value = lod === 1 ? 2 : 0;          // (mid: boots drawn as shoes; far: shoes painted on the feet)
        const mesh = new THREE.Mesh(ig, mat); mesh.frustumCulled = false; mesh.userData.rig = true; mesh.userData.body = true; mesh.name = 'crowd ' + sex + ' ' + style + ' lod' + lod; mesh.raycast = () => {};
        this.group.add(mesh);
        this.buckets.push({ key: k, lod, mesh, ids, ia, count: 0, tris: geo.index.count / 3 });
      }
    }
    this.bkey = new Map(); this.buckets.forEach((b, i) => this.bkey.set(b.key * 4 + b.lod, b));
    this._g = {}; this.frustum = new THREE.Frustum(); this.pm = new THREE.Matrix4(); this.sphere = new THREE.Sphere(new THREE.Vector3(), 1.2);
    this.stats = { drawn: 0, mid: 0, far: 0, tris: 0, draws: 0 };
  }
  update(dt, camera) {
    const L = this.L, M = this.m, n = this.n, dyn = this.dyn, cam = camera.position;
    this.time += dt;
    for (const b of this.buckets) { const u = b.mesh.material.userData.cp; u.uTime.value = this.time; u.uLaugh.value = this.laugh || 0; }
    if (camera) { this.pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); this.frustum.setFromProjectionMatrix(this.pm); }
    for (const b of this.buckets) b.count = 0;
    let mid = 0, far = 0;
    const mw = this.group.matrixWorld, gx = mw.elements[12], gy = mw.elements[13], gz = mw.elements[14];
    const D1 = this.midDist;
    for (let i = 0; i < n; i++) {
      const sex = M.sex[i], S = L.sexes[TYPES[sex]];
      this._sim(i, dt, S);
      // the clip frames
      const ca = this.clipNames[M.clip[i]], c = S.clips[ca], row0 = S.clipRow[ca];
      const fa = frameOf(c, M.t[i]), f0 = fa[0], f1 = fa[1], fr = fa[2];
      const o = i * ND * 4;
      dyn[o] = M.x[i]; dyn[o + 1] = M.y[i]; dyn[o + 2] = M.z[i]; dyn[o + 3] = M.yaw[i];
      dyn[o + 4] = M.sc[i];
      dyn[o + 8] = row0 + f0; dyn[o + 9] = row0 + f1; dyn[o + 10] = fr; dyn[o + 11] = M.wB[i];
      if (M.clipB[i] >= 0 && M.wB[i] > 0) { const cb = this.clipNames[M.clipB[i]], c2 = S.clips[cb], r2 = S.clipRow[cb]; const fb = frameOf(c2, M.tB[i]); dyn[o + 12] = r2 + fb[0]; dyn[o + 13] = r2 + fb[1]; dyn[o + 14] = fb[2]; }
      // the level and visibility
      const wx = M.x[i] + gx, wy = M.y[i] + gy, wz = M.z[i] + gz;
      this.sphere.center.set(wx, wy + 0.9 * M.sc[i], wz);
      if (!this.frustum.intersectsSphere(this.sphere)) continue;
      const d = Math.hypot(wx - cam.x, wy - cam.y, wz - cam.z);
      // the level: hysteresis round midDist, a change cross-fades over LOD_DIST.fade s (f = the mid level's share)
      if (M.lod[i] === 0) M.lod[i] = d < D1 ? 1 : 2;
      if (M.lodT[i] >= 1) { if (M.lod[i] === 1 && d > D1 + LOD_DIST.hyst) { M.lod[i] = 2; M.lodT[i] = 0; } else if (M.lod[i] === 2 && d < D1 - LOD_DIST.hyst) { M.lod[i] = 1; M.lodT[i] = 0; } }
      else M.lodT[i] = Math.min(1, M.lodT[i] + dt / LOD_DIST.fade);
      let f = M.lodT[i] >= 1 ? (M.lod[i] === 1 ? 1 : 0) : (M.lod[i] === 2 ? 1 - M.lodT[i] : M.lodT[i]);
      const pe = this.pool.get(i), dP = pe && pe.want ? d - 0.8 : d;
      if (this.poolN && M.lod[i] === 1 && dP < this.poolDist) {   // a candidate for the near pool: keep the nearest poolN (insertion); whoever is in it counts as 0.8 m nearer, so two at about the same distance do not keep changing places (and stay half dissolved)
        let k = Math.min(this.candN, this.poolN - 1); if (this.candN < this.poolN || dP < this.candD[k]) { while (k > 0 && this.candD[k - 1] > dP) { this.candD[k] = this.candD[k - 1]; this.candI[k] = this.candI[k - 1]; k--; } this.candD[k] = dP; this.candI[k] = i; if (this.candN < this.poolN) this.candN++; } }
      if (pe) { if (pe.t >= 1) continue; f = 1 - pe.t; }        // promoted: the mid instance dithers out as the near person dithers in (and no far body with them)
      dyn[o + 6] = f;
      const key = sex * 32 + M.style[i];
      if (f > 0) { const b = this.bkey.get(key * 4 + 1); b.ids[b.count++] = i; mid++; }
      if (f < 1 && !pe) { const b = this.bkey.get(key * 4 + 2); b.ids[b.count++] = i; far++; }
    }
    if (this.poolN) this._poolUpdate(dt);
    let tris = 0, draws = 0;
    for (const b of this.buckets) { b.mesh.geometry.instanceCount = b.count; b.mesh.visible = b.count > 0; if (b.count) { b.ia.needsUpdate = true; tris += b.count * b.tris; draws++; } }
    this.dynTex.needsUpdate = true;
    this.stats = { drawn: mid + far, mid, far, tris, draws, near: this.pool.size };
  }
  _sim(i, dt, S) {
    const M = this.m;
    if (this.mode === 'seated') {
      // standing ovation: the members ranked under `standing` stand (Sitting_Exit, then clapping); the rest clap seated
      const wantUp = M.rank[i] < this.standing;
      const ci = this.ci;
      if (M.state[i] === 0 && wantUp) { M.state[i] = 1; M.clip[i] = ci.Sitting_Exit; M.t[i] = 0; M.st[i] = 0; M.wB[i] = 0; }
      else if (M.state[i] === 1) { M.t[i] += dt; if (M.t[i] >= S.clips.Sitting_Exit.dur) { M.state[i] = 2; M.clip[i] = ci.Clap_Loop; M.t[i] = M.rank[i] * 2; } }
      else if (M.state[i] === 2) { M.t[i] += dt * M.rate[i]; if (!wantUp) { M.state[i] = 3; M.clip[i] = ci.Sitting_Enter; M.t[i] = 0; } }
      else if (M.state[i] === 3) { M.t[i] += dt; if (M.t[i] >= S.clips.Sitting_Enter.dur) { M.state[i] = 0; M.clip[i] = M.base[i]; M.t[i] = M.rank[i] * 5; } }
      else { M.t[i] += dt * M.rate[i]; M.tB[i] = M.t[i] + M.rank[i] * 3; const a = clamp(this.applause * (0.6 + 0.6 * M.enth[i]) - (M.enth[i] < 0.55 ? 0.15 : 0), 0, 1); M.clipB[i] = ci.Sitting_Clap_Loop; M.wB[i] = lerp(M.wB[i], a, 1 - Math.exp(-dt * 6)); }
      if (M.state[i] !== 0) M.wB[i] = 0;
      return;
    }
    if (this.paths && M.state[i] === 0) {
      const c = S.clips[this.clipNames[M.clip[i]]], stride = c.stride * M.sc[i];
      M.s[i] += M.speed[i] * dt; const p = this.paths[M.path[i]], len = this.pathLen[M.path[i]]; M.s[i] %= len;
      // position on the loop (with the member's lane offset) and its heading, corners eased
      let s = M.s[i], k = 0, a, b, seg;
      for (;;) { a = p[k]; b = p[(k + 1) % p.length]; seg = Math.hypot(b[0] - a[0], b[1] - a[1]); if (s <= seg) break; s -= seg; k = (k + 1) % p.length; }
      const tx = (b[0] - a[0]) / seg, tz = (b[1] - a[1]) / seg, u = s / seg;
      M.x[i] = a[0] + tx * s - tz * M.lane[i]; M.z[i] = a[1] + tz * s + tx * M.lane[i];
      let yaw = Math.atan2(tx, tz);
      const c2 = p[(k + 2) % p.length], nx = (c2[0] - b[0]), nz = (c2[1] - b[1]); const yawN = Math.atan2(nx, nz);
      const near = seg - s; if (near < 1.2) { let dy = yawN - yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); yaw += dy * (1 - near / 1.2) * 0.5; }
      if (s < 1.2) { const pv = p[(k - 1 + p.length) % p.length]; const yawP = Math.atan2(a[0] - pv[0], a[1] - pv[1]); let dy = yawP - yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); yaw += dy * (1 - s / 1.2) * 0.5; }
      M.yaw[i] = yaw; M.y[i] = 0;
      if (this.clipNames[M.clip[i]] === 'Walk_Carry_Loop') M.t[i] += dt * M.speed[i] / Math.max(stride, 0.05) * c.dur;   // stride matched: the feet stay planted
      else {                                                    // walkers and joggers: the gait family blended by speed
        const g = gaitBlend(S, M.speed[i] / M.sc[i], this._g); M.ph[i] = (M.ph[i] + dt / g.dur) % 1;
        const ca = S.clips[g.a], cb = S.clips[g.b]; M.clip[i] = this.ci[g.a]; M.t[i] = ((M.ph[i] + ca.phase0) % 1) * ca.dur;
        if (g.w > 0.001) { M.clipB[i] = this.ci[g.b]; M.tB[i] = ((M.ph[i] + cb.phase0) % 1) * cb.dur; M.wB[i] = g.w; } else M.wB[i] = 0;
      }
      return;
    }
    if (this.mode === 'queue') {
      M.t[i] += dt * M.rate[i];
      const wave = (this.time * 0.25 - i * 0.08) % 1;           // the line moves up in waves from the front
      if (wave < 0.06 && wave > 0) { M.clip[i] = this.ci.Walk_Loop; M.z[i] += dt * 0.6; const c = S.clips.Walk_Loop; M.t[i] += dt * 0.6 / (c.stride * M.sc[i]) * c.dur; }
      else M.clip[i] = this.ci.Idle_Loop;
      if (M.z[i] > 0) M.z[i] -= this.n * 0.75;
      return;
    }
    M.t[i] += dt * M.rate[i];
  }
  // the near people's shaders made before anybody comes near, and kept: three throws a program away with its last user, so each time somebody came close after
  // nobody had been, the picture stood still for 150 to 400 ms. patch: what the owner does to a near person's materials
  async warmNear(renderer, camera, scene, patch) {
    const kinds = new Map(); for (let i = 0; i < this.n && kinds.size < 4; i++) { const k = this.looks[i].body + (await sliced(clothSteps(this.L, this.L.sexes[this.looks[i].body], this.looks[i])) ? 1 : 0); if (!kinds.has(k)) kinds.set(k, i); }
    const held = Crowd.held ??= new Set(); for (const i of kinds.values()) { const p = new Person(this.L, this.looks[i].seed, { look: this.looks[i], lod: 0 }), M = new Set(); p.group.traverse(o => { if (o.isMesh && o.visible) for (const m of [].concat(o.material)) { if (patch) patch(m); M.add(m); } }); await renderer.compileAsync(p.group, camera, scene); for (const m of M) { const q = renderer.properties.get(m).currentProgram; if (q && !held.has(q)) { held.add(q); q.usedTimes++; } } p.dispose(); }
  }
  _poolUpdate(dt) {
    const M = this.m, made = { n: 0 };
    for (const [i, e] of this.pool) e.want = false;
    for (let k = 0; k < this.candN; k++) { const i = this.candI[k], e = this.pool.get(i); if (e) e.want = true; else if (made.n < 2) {
      if (!clothReady(this.L, this.looks[i])) continue;        // (dressed off the frame first; the mid body stays meanwhile)
      made.n++; const p = new Person(this.L, this.looks[i].seed, { look: this.looks[i], lod: 0 }); p.mirror = { clip: '', t: 0, clipB: null, tB: 0, wB: 0 };
      this.group.add(p.group); this.pool.set(i, { p, t: 0, want: true }); } }
    this.candN = 0;
    for (const [i, e] of this.pool) {
      if (!(e.want && [...e.p.mats, ...(e.p.shellMats || [])].some(m => m.userData.cpWait))) e.t = clamp(e.t + (e.want ? 1 : -1) * dt / LOD_DIST.fade, 0, 1);   // (cpWait: the page is still waiting for its shader, so the mid body stays)
      if (!e.want && e.t <= 0) { e.p.dispose(); this.pool.delete(i); continue; }
      const p = e.p, m = p.mirror; m.clip = this.clipNames[M.clip[i]]; m.t = M.t[i]; m.clipB = M.clipB[i] >= 0 ? this.clipNames[M.clipB[i]] : null; m.tB = M.tB[i]; m.wB = M.wB[i];
      p.group.position.set(M.x[i], M.y[i], M.z[i]); p.group.rotation.set(0, M.yaw[i], 0);
      p.update(dt); p.mats[0].userData.cp.uFade.value = e.t >= 1 ? 1 : -Math.max(1e-4, 1 - e.t);   // draws where the mid instance does not
    }
    this.stats.near = this.pool.size;
  }
  dispose() { for (const e of this.pool.values()) e.p.dispose(); this.pool.clear(); this.group.removeFromParent(); for (const b of this.buckets) { b.mesh.geometry.dispose(); b.mesh.material.dispose(); this.L.mats.delete(b.mesh.material); } this.appTex.dispose(); this.dynTex.dispose(); }
}
const _fr = [0, 0, 0];
function frameOf(c, t) {                                       // → the shared scratch [f0, f1, fraction] (no allocation)
  let f; if (c.loop) { const u = ((t / c.dur) % 1 + 1) % 1; f = u * (c.n - 1); } else f = clamp(t * FPS, 0, c.n - 1);
  const f0 = Math.floor(f); _fr[0] = f0; _fr[1] = Math.min(f0 + 1, c.n - 1); _fr[2] = f - f0; return _fr;
}
const CROWD_GEO = new Map();
function crowdGeometry(L, S, style, lod) {
  const key = S.key + style + lod; let g = CROWD_GEO.get(key); if (g) return g;
  const I = S.items[lod];
  // mid: the body, hair, brows, facial hair, glasses, hats, bags, the carried box, skirts, shoes; far: body, hair, beard, hats, skirt
  const parts = lod === 1 ? [S.body[1].g, S.hair[1][style] || gEmpty(), I.brows, I.beard, I.moust, I.goatee, I.frame, I.lens, I.cap, I.sunhat, I.fedora, I.police, I.backpack, I.sbag, I.box, I.skirt, I.shoe, I.headset, I.prog]
    : [S.body[2].g, S.hair[2][style] || gEmpty(), I.beard, I.skirt];
  g = gToGeometry(gMerge(parts), S); CROWD_GEO.set(key, g); return g;
}
// where a seated person's origin goes for a seat (front edge, cushion height), from the seated clip's pelvis
const _so = {};
export function seatOffset(S, sc) {
  if (!_so[S.key]) { const pose = sampleClip(S, S.clips.Sitting_Rest_Loop, 0, new Float32Array(poseSize(S))), W = fk(S, pose, new Float32Array(S.nJ * 16)); const p = jointWorldPos(S, W, 'pelvis', new THREE.Vector3()); _so[S.key] = p; }
  const p = _so[S.key];
  return { y: -(p.y - 0.10) * sc, z: -(p.z + 0.12) * sc };     // the pelvis ~10 cm above the cushion, ~12 cm behind its front edge
}
function defaultSeats(n) {                                     // a raked house: rows of 50, 0.52 m apart, 0.92 m row pitch, 0.15 m rise
  const out = [], per = 50;
  for (let i = 0; i < n; i++) { const row = Math.floor(i / per), k = i % per; out.push({ x: (k - (per - 1) / 2) * 0.52, y: 0.45 + row * 0.15, z: -row * 0.92, yaw: Math.PI }); }
  return out;
}
function defaultPaths() {                                      // two sidewalks round a 60 × 40 m block (people both ways)
  const a = [[-32, -22], [32, -22], [32, 22], [-32, 22]], b = a.slice().reverse().map(([x, z]) => [x * 1.05, z * 1.07]);
  return [a, b];
}

// ------------------------------------------------------------------------------------------------------------ measures
export function personTris(p, lod = 0) { return p.meshes[lod].reduce((s, m) => s + m.geometry.index.count / 3, 0); }
// the drawn triangles of a person at a level, the shown items only (the kit carries hidden ones as degenerate triangles)
export function shownTris(L, look, lod) {
  const S = L.sexes[look.body], I = S.items[lod];
  let t = S.body[lod].tris + ((S.hair[lod][look.style] || { idx: [] }).idx.length / 3) + I.brows.idx.length / 3 + I.eyes.idx.length / 3;
  const f = look.flags, add = (g) => { t += g.idx.length / 3; };
  if (f & F.beard) add(I.beard); if (f & F.moust) add(I.moust); if (f & F.goatee) add(I.goatee); if (f & (F.glasses | F.sun)) { add(I.frame); add(I.lens); }
  if (f & F.cap) add(I.cap); if (f & F.sunhat) add(I.sunhat); if (f & F.fedora) add(I.fedora); if (f & F.police) add(I.police); if (f & F.backpack) add(I.backpack); if (f & F.sbag) add(I.sbag); if (f & F.handbag) add(I.handbag); if (f & F.skirt) add(I.skirt); if (f & F.headset) add(I.headset);
  return t;
}
export const _internal = { K, F, C, TOP, BOT, SHOE, NECK, PAT, CJ, NA, ND, fk, sampleClip, poseSize, jointWorldPos, gamePoseToBody, frameOf, crowdGeometry, kitGeometry, clothGeometry, clothKey, drapeLayer, seatOffset, RIG_J, RIG_PARENT, CLOTH_CACHE };
export function disposePeople() {
  if (!LIB) return; for (const S of Object.values(LIB.sexes)) for (const b of S.body) b.geo.dispose();
  for (const g of KIT_CACHE.values()) g.dispose(); KIT_CACHE.clear(); for (const g of CLOTH_CACHE.values()) if (g) g.dispose(); CLOTH_CACHE.clear(); for (const g of CROWD_GEO.values()) g.dispose(); CROWD_GEO.clear();
  for (const t of Object.values(LIB.tex)) { if (t.isTexture) t.dispose(); else for (const u of Object.values(t)) u.dispose(); }
  LIB.boneTex.dispose(); for (const m of LIB.mats) m.dispose(); LIB = null;
}
