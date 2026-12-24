/* WRONG WAY, ACT TWO: THE STAGE  (assets/wrong-way/scenery-act2.js)
   Three places at once: Annie's room (the audience's lower left), the memory box (lower right) behind its sliding wall, and the
   band's loft across the top behind its own curtain; and the crew's changeover that builds it in the intermission.
     const act2 = await build({ THREE, renderer?, assetBase: 'assets/', envMap?, show?, quality? }); stage.add(act2.group);
     every frame: act2.setScene(id, t); act2.update(dt);
   THE FRAME: assets/understudy/scenery.js's api-local (origin the middle of the proscenium line on the deck, +x stage right = the
   audience's left, +z upstage, y up, metres); put `group` where the Understudy's api.group goes. Manual: docs/wrong-way-act2-stage.md.
   TIME: no clock and no timers. Every motion is a pure function of one running time T: 0 is the start of Act Two, the items of
   assets/wrong-way-show.json end to end after it, the 900 s of the intermission before it; setScene(id, t) only sets T. */
import { MARKS, PLAN, SCENES } from './marks-act2.js';
import { makeKit } from './act2-kit.js';
import { printAll, drawSun, drawBlock, drawPlaid } from './act2-prints.js';
import * as FR from './act2-frame.js';
import * as RM from './act2-rooms.js';
import * as GEAR from './concert-gear.js';
import { makeConcert } from './concert.js';

const PI = Math.PI, INTERVAL = 900;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = u => { u = clamp(u); return u * u * u * (u * (u * 6 - 15) + 10); };                 // rests at both ends (peak 1.875 × the mean speed)
const glide = u => { u = clamp(u); const a = 0.22; return u < a ? u * u / (2 * a * (1 - a)) : u > 1 - a ? 1 - (1 - u) * (1 - u) / (2 * a * (1 - a)) : (u - a / 2) / (1 - a); };   // a motor: ramp, run, ramp (peak 1.28 ×)
const lerp = (a, b, u) => a + (b - a) * u;
/* keys [[T, value]…]: held outside, moved between by `f` */
const keyed = (K, T, f = glide) => { if (T <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (T <= K[i][0]) return K[i][1] === K[i - 1][1] ? K[i][1] : lerp(K[i - 1][1], K[i][1], f((T - K[i - 1][0]) / (K[i][0] - K[i - 1][0]))); return K[K.length - 1][1]; };

const ITEMS = [['ww-spoken-act2-scene1', 59.9], ['ww-01', 153.9], ['ww-spoken-act2-reset1', 33.9], ['ww-02', 171.4], ['ww-spoken-act2-reset2', 22.6], ['ww-03', 180], ['ww-spoken-act2-reset3', 21.6], ['ww-04', 233.7],
  ['ww-spoken-act2-scene2', 55.6], ['ww-05', 183.5], ['ww-spoken-act2-reset4', 25.4], ['ww-06', 251.9], ['ww-spoken-act2-reset5', 23.8], ['ww-07', 185.2], ['ww-08', 85.8], ['ww-spoken-act2-scene3', 22], ['ww-09', 182], ['curtain-call', 90]];

export async function build(ctx) {
  const THREE = ctx.THREE, warnings = [];
  // an environment for the metal and the gloss: the page's, or a small dark room of our own when a renderer is handed in
  let envMap = ctx.envMap || null, ownEnv = null;
  if (!envMap && ctx.renderer) { try { const s = new THREE.Scene(), g = new THREE.BoxGeometry(1, 1, 1), add = (c, k, x, y, z, w, h, d) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: w > 30 ? THREE.BackSide : THREE.FrontSide })); m.position.set(x, y, z); m.scale.set(w, h, d); s.add(m); };
    add(0x15161a, 1, 0, 6, 0, 40, 16, 40); add(0xffe6c4, 5, 6, 13, -10, 6, 0.4, 3); add(0xa8c4ff, 3, -9, 12, 6, 7, 0.4, 3); add(0xffc890, 3, 0, 13, 2, 12, 0.3, 1); add(0x3a322a, 1, 0, -2, 0, 38, 0.2, 38);
    const pm = new THREE.PMREMGenerator(ctx.renderer); ownEnv = pm.fromScene(s, 0.04); envMap = ownEnv.texture; pm.dispose(); s.traverse(o => o.material && o.material.dispose()); g.dispose(); } catch (e) { warnings.push('no environment: ' + e.message); } }
  const base = ctx.assetBase || 'assets/', kit = makeKit(THREE, { base, envMap }); kit.THREE = THREE;
  FR.useKit(kit); RM.useKit(kit); printAll(kit);
  const M = kit.M, D = FR.D, SHADOW = !!(ctx.quality && ctx.quality.shadows);
  { const bl = drawBlock(kit); kit.std('block', { roughness: 0.92, map: bl.map, normalMap: bl.normalMap, normalScale: new THREE.Vector2(0.8, 0.8) }, 1.6); }
  kit.std('plaid', { roughness: 0.97, map: drawPlaid(kit), normalMap: M.fabric.normalMap, side: THREE.DoubleSide }, 0.55);
  kit.std('brick', { roughness: 0.93, map: kit.img('city/landmarks-tex/brick_color.jpg', { srgb: true, grey: 1.3 }), normalMap: kit.img('city/landmarks-tex/brick_normal.jpg') }, 1.4);
  kit.std('mirror', { color: 0x3a3630, roughness: 0.12, metalness: 0.9, envMapIntensity: 1.4 }); kit.std('bottle', { color: 0x4a2a0c, roughness: 0.12, transparent: true, opacity: 0.82, envMapIntensity: 1.3 });
  kit.tv = await kit.gltf('understudy/models/Television_01', 'Television_01', (g, k) => { g.fillStyle = '#c4c4c2'; g.fillRect(381 * k, 709 * k, 92 * k, 22 * k); g.fillStyle = '#262424'; g.fillRect(512 * k, 758 * k, 24 * k, 92 * k); g.fillStyle = '#c8c4b8'; g.fillRect(660 * k, 752 * k, 122 * k, 84 * k); });   // (its texture carries a made-up maker's name: painted out)
  if (kit.tv) { M.tv = kit.tv.material; M.tv.vertexColors = true; } else { kit.tv = { geometry: kit.box(0.6, 0.45, 0.45, 0.03) }; M.tv = M.gloss; }
  M.tv.userData.tile = 1;

  const group = new THREE.Group(); group.name = 'wrong way: act two';
  const halo = (() => { const c = kit.cnv(128, 128), g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,0.8)'); r.addColorStop(0.25, 'rgba(255,255,255,0.3)'); r.addColorStop(0.6, 'rgba(255,255,255,0.07)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return kit.ctex(c); })();

  /* ---- THE PRACTICALS: { name: { meshes, mesh, setLevel(v), level, color, owner } }: the engine owns the levels */
  const practicals = {}; let owner = null;
  function L(name, b, geo, color, x, y, z, o = {}) {
    const parts = (o.many || [[0, 0, 0, null]]).map(p => ({ g: geo, m: b.stack[b.stack.length - 1].clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x + p[0], y + p[1], z + p[2]), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, 0, 'YXZ')), new THREE.Vector3(1, 1, 1))), c: new THREE.Color(p[3] == null ? 0xffffff : p[3]), uvKeep: true }));
    const g = kit.merge(parts, 1), lit = new THREE.Color(color).multiplyScalar(o.gain || 1), off = new THREE.Color(o.base == null ? 0x101010 : o.base);
    if (o.print) { const p = kit.P[o.print], U = g.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, lerp(p.u0, p.u1, U.getX(i)), lerp(p.v0, p.v1, U.getY(i))); }
    const m = kit.keep(new THREE.MeshBasicMaterial({ vertexColors: true, map: o.print ? kit.pageTex : null, transparent: o.print === 'cocktails' })); m.name = 'ww2 lamp: ' + name; m.color.copy(off);
    const me = new THREE.Mesh(g, m); me.name = 'practical: ' + name; me.userData.practical = name; owner.add(me);
    let h = null; if (o.glow) { h = new THREE.Mesh(kit.plane(o.glow, o.glow), kit.keep(new THREE.MeshBasicMaterial({ map: halo, color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false }))); g.boundingBox.getCenter(h.position); h.renderOrder = 4; h.name = 'glow: ' + name; h.userData.glow = true; if (o.glowFace) { h.position.y += 0.05; } h.visible = false; owner.add(h); h.userData.ry = owner; }
    const p = practicals[name] || (practicals[name] = { mesh: me, meshes: [], color, level: 0, owner, setLevel(v) { this.level = v = Math.max(0, v); for (const q of this.meshes) q(v); } });
    p.meshes.push(v => { m.color.copy(off).lerp(lit, Math.min(1, v)); if (v > 1) m.color.multiplyScalar(v); if (h) { h.material.opacity = 0.55 * Math.min(1, v); h.visible = v > 0.003; } });
  }

  /* ---- THE CLOCK OF THE ACT */
  const START = {}; let acc = 0; const secs = {}; if (ctx.show && ctx.show.acts) for (const it of ctx.show.acts[1].items) secs[it.id] = it.seconds;
  const LEN = {}; for (const [id, s] of ITEMS) { START[id] = acc; LEN[id] = secs[id] || s; acc += LEN[id]; }
  START.intermission = -INTERVAL; LEN.intermission = INTERVAL;
  /* THE DOCK (assets/wrong-way-dock.json, tools/wrong-way/dock-plan.mjs): everything of this act that comes over the floor comes in through the
     dock door in the back wall while the crew strike Act One, each piece its own way to where its changeover begins; the changeover
     starts `shift` seconds later for it. */
  const DOCK = ctx.dock || await fetch(new URL('../wrong-way-dock.json', import.meta.url), { cache: 'no-cache' }).then(r => r.ok ? r.json() : {}, () => ({})), WAYIN = DOCK.in || {}, SHIFT = DOCK.shift || 0;
  const wayAt = (W, z) => { let i = 1; while (i < W.length - 1 && W[i][0] < z) i++; const a = W[i - 1], b = W[i], u = clamp((z - a[0]) / Math.max(1e-6, b[0] - a[0])); return [1, 2, 3].map(k => lerp(a[k], b[k], u)); };
  const at = (id, t) => START[id] + t, IV = (m, s = 0) => -INTERVAL + SHIFT + m * 60 + s, w1 = 'ww-01', w3 = 'ww-03', w8 = 'ww-08';

  /* ---- PIECES. Everything solid on this stage is in ONE mesh a material (about 18 draws, wherever it all is): each piece owns a run
     of vertices in each, kept in its own frame, and is moved by writing that run through its matrix, only on the frames it moves
     (a few thousand vertices: under a millisecond). A piece's group carries its pose and its practicals. */
  const pieces = {}, DYN = {}, dynList = [];
  function file(id, g, fn) { const b = new kit.Build(); owner = g; fn(b, L, kit); for (const m in b.parts) (DYN[m] = DYN[m] || []).push([id, b.parts[m]]); dynList.push({ id, g, runs: [], last: null, box: new THREE.Box3() }); }
  function piece(id, fn, pose, o = {}) { const g = new THREE.Group(), [x, y, z, ry] = pose; g.name = 'ww2: ' + id; g.position.set(x, y, z); g.rotation.y = ry || 0; group.add(g); file(id, g, fn); return (pieces[id] = { id, g, pose: { x, y, z, ry: ry || 0 }, uses: [], ...o }); }
  function kid(p, id, fn, pose, ry = 0) { const g = new THREE.Group(); g.name = 'ww2: ' + id; g.position.set(...pose); g.rotation.y = ry; p.g.add(g); file(id, g, fn); return { id, g }; }
  const solids = [];
  function mergeAll() {
    const byId = Object.fromEntries(dynList.map(d => [d.id, d]));
    for (const m in DYN) {
      const parts = []; let n = 0; const run = []; for (const [id, ps] of DYN[m]) { const a = n; for (const q of ps) { parts.push(q); n += q.g.attributes.position.count; } run.push([id, a, n]); }
      const g = kit.merge(parts, M[m].userData.tile), P = g.attributes.position, N = g.attributes.normal, me = new THREE.Mesh(g, M[m]), rec = { P, N, p0: P.array.slice(), n0: N.array.slice(), full: true };
      P.setUsage(THREE.DynamicDrawUsage); N.setUsage(THREE.DynamicDrawUsage); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 6, 6), 40); me.frustumCulled = false; me.name = 'ww2 stage: ' + m; me.castShadow = SHADOW && !/decal|glass/.test(m); me.receiveShadow = true; if (/decal|glass/.test(m)) me.renderOrder = m === 'glass' ? 3 : 2; me.onAfterRender = () => { rec.full = false; }; group.add(me); solids.push(me);
      for (const [id, a, e] of run) { byId[id].runs.push({ rec, a, e }); if (m !== 'decal') for (let i = a; i < e; i++) byId[id].box.expandByPoint(vtx.fromArray(rec.p0, i * 3)); }
    }
  }
  const vtx = new THREE.Vector3(), mx = new THREE.Matrix4();
  function flush() {
    for (const d of dynList) {
      let hid = (!d.g.visible && !d.stay) || !!d.g.userData.away || (d.g.parent !== group && !!d.g.parent.userData.away); d.g.updateMatrix(); mx.copy(d.g.matrix); if (d.g.parent !== group) { d.g.parent.updateMatrix(); mx.premultiply(d.g.parent.matrix); if (!d.g.parent.visible && !d.g.parent.userData.stay) hid = true; } if (hid) mx.makeScale(0, 0, 0);
      const E = mx.elements; if (d.last && d.last.every((v, i) => Math.abs(v - E[i]) < 1e-6)) continue; d.last = E.slice();
      for (const { rec, a, e } of d.runs) {
        const p = rec.P.array, n = rec.N.array, p0 = rec.p0, n0 = rec.n0;
        for (let i = a * 3; i < e * 3; i += 3) { let x = p0[i], y = p0[i + 1], z = p0[i + 2]; p[i] = E[0] * x + E[4] * y + E[8] * z + E[12]; p[i + 1] = E[1] * x + E[5] * y + E[9] * z + E[13]; p[i + 2] = E[2] * x + E[6] * y + E[10] * z + E[14]; if (hid) continue; x = n0[i]; y = n0[i + 1]; z = n0[i + 2]; n[i] = E[0] * x + E[4] * y + E[8] * z; n[i + 1] = E[1] * x + E[5] * y + E[9] * z; n[i + 2] = E[2] * x + E[6] * y + E[10] * z; }
        for (const at of [rec.P, rec.N]) { if (at.updateRanges.length > 60) { rec.full = true; } if (rec.full) at.clearUpdateRanges(); else at.addUpdateRange(a * 3, (e - a) * 3); at.needsUpdate = true; }
      }
    }
  }

  // THE FRAME
  piece('loft', b => { FR.loft(b); FR.backline(b, kit); GEAR.stacks(b, kit); GEAR.rig(b, kit); b.slab('block', 0x14161a, -8.0, 8.0, D.deck, D.wallTop, D.z1 - 0.05, D.z1 - 0.012, 0.004); b.slab('paint', 0x2a2d30, -8.0, 8.0, D.deck, D.deck + 0.14, D.z1 - 0.062, D.z1 - 0.045, 0.004); b.slab('wood', 0x2a2622, -8.05, 8.05, D.wallTop, D.wallTop + 0.05, D.z1 - 0.08, D.z1 + 0.06, 0.006); for (const [x, y] of [[-5.5, 5.9], [5.2, 5.9], [-1.2, 5.95]]) b.decal('drips', 4.6, 1.9, x, y, D.z1 - 0.0535, PI);
      for (const x of [-7, -5.6, -4.2, -2.8, -1.4]) { b.cyl('steel', 0x202225, 0.085, 0.085, 0.13, x, D.under - 0.1, 3.0, 14); b.cyl('steel', 0x202225, 0.085, 0.085, 0.13, x, D.under - 0.1, 4.3, 14); } }, [0, 0, 0, 0], { fixed: 1, fly: 1 });
  let sunMat = null; { owner = pieces.loft.g; const b = new kit.Build(); const pts = []; for (const x of [-7, -5.6, -4.2, -2.8, -1.4]) for (const z of [3.0, 4.3]) pts.push([x, D.under - 0.168, z]);
    L('box-overhead', b, new THREE.CylinderGeometry(0.07, 0.07, 0.008, 16), 0xfff2dc, 0, 0, 0, { many: pts.filter((p, i) => i % 2 === 0), gain: 1.6, base: 0x15161a }); L('box-warm', b, new THREE.CylinderGeometry(0.07, 0.07, 0.008, 16), 0xffa850, 0, 0, 0, { many: pts.filter((p, i) => i % 2), gain: 1.6, base: 0x18130d });
    const lamp = (n, x, y, z, c) => L(n, b, kit.ball(0.013, 8, 6), c, x, y, z, { gain: 2.2, base: 0x2a1010, glow: 0.22 }); lamp('amp-light-guitar', ...GEAR.LAMPS.guitar, 0xff3a20); lamp('amp-light-bass', ...GEAR.LAMPS.bass, 0x50c8ff); lamp('amp-light-spare', ...GEAR.LAMPS.spare, 0xffa030);
    // the sun
    const c = kit.cnv(1024, 1024); drawSun(c, kit.rnd); const S = PLAN.sun, sm = kit.keep(new THREE.MeshStandardMaterial({ map: kit.ctex(c), transparent: true, roughness: 0.85, normalMap: M.block.normalMap, normalScale: new THREE.Vector2(0.25, 0.25), depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); sm.name = 'ww2: the sun'; sm.emissiveMap = sm.map; sunMat = sm;
    // (and the same sun small on the kick drum's skin, in the same draw)
    const wide = S.r * 2 / 0.86 * 1.02, big = kit.plane(wide, wide).clone(), KP = [-S.x, D.deck + 0.3 + 0.29 - (S.y - 0.06), D.z1 - 0.055 - 3.797], kick = new THREE.PlaneGeometry(0.5, 0.5), join = (a, c) => { const g = kit.keep(new THREE.BufferGeometry()); for (const k of ['position', 'normal', 'uv']) { const p = a.attributes[k], q = c.attributes[k], o = new Float32Array(p.array.length + q.array.length); o.set(p.array); o.set(q.array, p.array.length); g.setAttribute(k, new THREE.BufferAttribute(o, p.itemSize)); } g.setIndex([...a.index.array, ...Array.from(c.index.array, i => i + a.attributes.position.count)]); return g; }; kick.translate(...KP);
    const sun = new THREE.Mesh(join(big, kick), sm); sun.position.set(S.x, S.y - 0.06, D.z1 - 0.055); sun.rotation.y = PI; sun.name = 'the painted sun'; sun.receiveShadow = true; sun.renderOrder = 2; pieces.loft.g.add(sun); }
  const concert = makeConcert({ THREE, kit, parent: pieces.loft.g, sun: sunMat, blockMap: M.block.map, D, PLAN });
  piece('loft-lines', b => { /* (the downstage pair hang between lines 6 and 7, not through line 6; the upstage pair hang at 4.23, not under line 18: the house's shell ceiling, flown out on line 19, takes the depth from 4.29) */ for (const x of [-7.6, 7.6]) for (const z of [2.415, 4.23]) { b.bar('steel', 0x8a8f94, [x, D.deck, z], [x, D.deck + 21, z], 0.005, 4); b.cyl('steel', 0xb08a3c, 0.02, 0.02, 0.16, x, D.deck + 0.1, z, 8); b.box('steel', 0x5a5f66, 0.09, 0.05, 0.09, x, D.deck + 0.025, z); } }, [0, 0, 0, 0]);
  piece('stair-left', b => FR.stair(b, 1), [0, 0, 0, 0], { fixed: 1 }); piece('stair-right', b => FR.stair(b, -1), [0, 0, 0, 0], { fixed: 1 });
  piece('tormentor-left', b => FR.tormentor(b, 1), [0, 0, 0, 0], { fixed: 1 }); piece('tormentor-right', b => FR.tormentor(b, -1), [0, 0, 0, 0], { fixed: 1 });
  piece('dividing-wall', b => FR.dividing(b), [0, 0, 0, 0], { fixed: 1 }); const secret = kid(pieces['dividing-wall'], 'secret-door', b => FR.secretDoor(b), [0, 0, FR.DOOR.z1 - 0.004]);
  // THE BOX'S BLACKS: floor, two legs, the far side, the backings upstage of its gaps, the track of its back tabs
  piece('box-floor', b => { for (let i = 0; i < 4; i++) b.slab('wood', 0x131314, -7.95 + i * 1.965, -7.95 + (i + 1) * 1.965 - 0.003, 0, 0.02, 2.4, 5.35, 0.002); b.slab('paint', 0x3a4a5c, -7.4, -7.3, 0.02, 0.0208, 2.62, 2.64, 0.0004); }, [0, 0, 0, 0], { fixed: 1 });
  piece('box-blacks', b => { const V = 0x0b0b0d, flat = (x0, x1, z, h = 2.44) => { b.slab('velour', V, x0, x1, 0.02, h, z, z + 0.02, 0.003); for (const x of [x0 + 0.04, x1 - 0.04]) b.slab('wood', 0x7a6040, x - 0.03, x + 0.03, 0.02, h, z + 0.021, z + 0.045, 0.002); };
    flat(-1.08, -0.1, 4.2); flat(-7.92, -6.92, 4.2); flat(-1.75, 0.05, 6.55, 3.0); flat(-8.1, -6.3, 6.55, 3.0); b.slab('velour', V, -7.96, -7.93, 0.02, 2.44, 2.42, 4.2, 0.003); b.slab('steel', 0x2a2c30, -7.2, -0.8, 2.44, 2.47, 5.08, 5.12, 0.003); }, [0, 0, 0, 0], { fixed: 1 });
  const tabG = FR.drape(THREE, kit, 3.06, 2.41, { col: 0x0c0c0e, pitch: 0.24, depth: 0.035, ny: 3, seg: 6 }); tabG.translate(1.53, 0, 0);
  const tabs = [-1, 1].map(s => { const m = new THREE.Mesh(tabG, M.velour); m.name = 'ww2: box tabs'; m.position.set(s < 0 ? -7.03 : -0.97, 0.025, 5.1); m.rotation.y = s < 0 ? 0 : PI; m.receiveShadow = true; pieces['box-blacks'].g.add(m); return m; });   // (hung on the blacks' own frame: they come with it)
  // THE SLIDER
  const leafA = piece('slider-near', b => FR.sliderLeaf(b, D.sliderW, false), [-4.05, 0, D.slider[0], 0]), leafB = piece('slider-far', b => FR.sliderLeaf(b, D.sliderW, true), [-7.93, 0, D.slider[1], 0]);
  leafA.pose.x = -0.092 - D.sliderW; leafB.pose.x = -7.93;
  // (in a leaf's own frame x 0 is its far end from the wall: the near leaf's leading edge is its x = w, against the dividing wall)
  // THE LOFT CURTAIN: black velour on a line of its own
  const CUR = D.curtain, curU = { uB: { value: 0 }, uP: { value: 0 } }, curMat = kit.keep(M.velour.clone()); curMat.name = 'ww2: loft curtain';
  curMat.onBeforeCompile = sh => { Object.assign(sh.uniforms, curU); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uB, uP;').replace('#include <begin_vertex>', `#include <begin_vertex>\n{ float s = clamp((${CUR.h.toFixed(2)} - position.y) / ${CUR.h.toFixed(2)}, 0.0, 1.0); transformed.z += s * s * uB * (0.05 * sin(position.x * 0.9 + uP) + 0.03 * sin(position.x * 2.3 - uP * 1.6)); }`); };
  curMat.customProgramCacheKey = () => 'ww2-curtain';
  const curtain = new THREE.Group(); curtain.name = 'ww2: loft curtain'; group.add(curtain);
  { const m = new THREE.Mesh(FR.drape(THREE, kit, CUR.w, CUR.h, { col: 0x121215, pitch: 0.3, depth: 0.045, ny: 10 }), curMat); m.receiveShadow = true; curtain.add(m); const b = new kit.Build(); b.bar('steel', 0x2a2c30, [-CUR.w / 2 - 0.2, CUR.h + 0.04, 0], [CUR.w / 2 + 0.2, CUR.h + 0.04, 0], 0.024, 10); b.bar('steel', 0x1c1d20, [-CUR.w / 2, 0.02, 0], [CUR.w / 2, 0.02, 0], 0.016, 8); b.slab('fabric', 0x1a1a1c, -CUR.w / 2, CUR.w / 2, CUR.h - 0.05, CUR.h + 0.03, -0.012, 0.012, 0.002); for (const x of [-7.5, -5, -2.5, 2.5, 5, 7.5]) b.bar('steel', 0x7a7f84, [x, CUR.h + 0.05, 0], [x, CUR.h + 16, 0], 0.004, 4);   /* (between the lamps of the electric behind it) */ for (const q in b.parts) (DYN[q] = DYN[q] || []).push(['curtain-rig', b.parts[q]]); dynList.push({ id: 'curtain-rig', g: curtain, runs: [], last: null, box: new THREE.Box3() }); }

  // ANNIE'S ROOM
  const R = RM.room, RP = { floor: [0, 0, 0, 0], rug: [3.9, 0, 3.15, 0.06], couch: [3.4, 0, 3.98, PLAN.couch.ry - PI], sideTable: [1.95, 0, 4.05, 0], lamp: [4.75, 0, 4.5, 0], tvStand: [5.95, 0, 2.75, PLAN.tv.ry], dresser: [0.95, 0, 4.8, 0], basket: [6.35, 0, 4.72, 0.2], heater: [5.75, 0, 4.98, 0], back: [0, 0, 0, 0], outer: [0, 0, 0, 0] };
  for (const k in RP) piece('room-' + k, R[k], RP[k], { fixed: 1 });
  const dA = 1.389, frontDoor = kid(pieces['room-outer'], 'room-door', R.door, [7.4 + Math.cos(dA) * 1.205, 0, 5.1 - Math.sin(dA) * 1.205], dA);
  const nets = [-1, 1].map(s => { const g = kit.keep(new THREE.PlaneGeometry(0.66, 1.16, 24, 1)), P = g.attributes.position, U = g.attributes.uv, p = kit.P.net; for (let i = 0; i < P.count; i++) { P.setZ(i, 0.018 * Math.sin(P.getX(i) * 55)); U.setXY(i, lerp(p.u0, p.u1, U.getX(i)), lerp(p.v0, p.v1, U.getY(i))); } g.translate(-s * 0.33, 0, 0); g.computeVertexNormals(); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(P.count * 3).fill(1), 3));
    const m = new THREE.Mesh(g, M.card); m.name = 'ww2: net curtain'; m.position.set(5.75 + s * 0.6, 1.52, 5.025); pieces['room-back'].g.add(m); return m; });

  // THE MEMORY BOX'S PIECES: [build, home x, z, ry], and when each scene has them
  const B = RM.box, BP = {
    porch: [B.porch, -4.0, 4.3, 0], 'bus-stop': [B.busStop, -4.12, 3.65, 0],
    'garage-wall': [B.garageWall, -4.0, 4.66, 0], 'garage-couch': [B.plaidCouch, -3.9, 3.92, 0], 'garage-amp': [B.ampBottle, -2.2, 4.03, -0.1], 'garage-crate': [B.crate, -5.62, 3.95, 0], 'garage-shelf': [B.garageShelf, -5.95, 4.34, 0],
    bar: [B.bar, -3.9, 3.6, 0.13], 'bar-stools': [B.stools, -4.0, 3.25, 0], 'bar-payphone': [B.payphone, -1.6, 4.08, 0.25], 'bar-door': [B.barDoorFrame, -6.5, 3.3, -0.72],
    witness: [B.witness, -5.65, 3.88, -0.4], gallery: [B.gallery, -1.85, 3.27, 0.741], defence: [B.defence, -3.45, 4.02, 0], 'court-seal': [B.seal, -4.05, 4.99, 0],
    shop: [B.shop, -3.9, 4.0, 0], street: [B.street, -6.35, 3.5, 0], plywood: [B.plywood, -1.2, 3.82, 0.25],
    bed: [B.bed, -5.65, 3.72, 0], 'apt-table': [B.aptTable, -2.7, 3.75, 0], fan: [B.fanChair, -4.65, 2.8, -1.0], 'phone-stand': [B.phoneStand, -6.85, 3.45, 0.35], 'apt-door': [B.aptDoorFrame, -1.18, 3.5, 0.8],
    rail: [B.rail, -4.0, 4.3, 0.08], 'pier-bench': [B.pierBench, -2.85, 3.42, 0], 'pier-lamp': [B.pierLamp, -5.45, 4.0, 0], guitar: [B.guitar, -4.0, 3.45, 0],
  };
  /* the store: upstage in the dark. The long flat things stand like books behind the room; the furniture behind the box's aisle; the small things down the far side */
  const RACK = ['garage-wall', 'court-seal', 'rail', 'pier-bench', 'bus-stop', 'shop', 'porch', 'bar'], RW = [0.35, 0.5, 0.65, 1.2, 1.15, 1.3, 1.55, 1.95], BACK = [['bar-stools', -1.9, 10.6], ['witness', -5.9, 12.4], ['gallery', -4.0, 11.3], ['defence', -3.7, 12.6], ['garage-couch', -6.0, 10.9], ['bed', -0.5, 11.9], ['apt-table', -1.9, 12.6]];
  const SIDE = ['garage-amp', 'garage-crate', 'garage-shelf', 'bar-payphone', 'plywood', 'bar-door', 'street', 'fan', 'phone-stand', 'pier-lamp', 'apt-door', 'guitar'], store = {};
  { let x = 0.45; RACK.forEach((k, i) => { store[k] = [x + RW[i] / 2, 9.6, PI / 2]; x += RW[i] + 0.06; }); for (const [k, X, Z] of BACK) store[k] = [X, Z, 0]; SIDE.forEach((k, i) => { store[k] = [-8.0 - (i % 2) * 1.25, 7.5 + Math.floor(i / 2) * 1.12, 0]; }); }
  for (const k in BP) { const [fn, x, z, ry] = BP[k]; piece('box:' + k, fn, [x, 0, z, ry], { box: k, store: store[k] }); }
  const pb = k => pieces['box:' + k]; for (const k in BP) { pb(k).g.userData.stay = true; dynList.find(d => d.id === 'box:' + k).stay = true; }
  const screen = kid(pb('porch'), 'screen-door', B.screenDoor, [1.185, 0.34, -0.05], PI), barDoor = kid(pb('bar-door'), 'bar-door-leaf', B.barDoor, [-0.475, 0, 0], 0), aptDoor = kid(pb('apt-door'), 'apt-door-leaf', B.aptDoor, [-0.42, 0, 0.03], 0), blades = kid(pb('fan'), 'fan-blades', B.fanBlades, [0, 0.715, 0], 0);
  const bulb = piece('box-bulb', B.bulb, [-4.4, D.under - 0.045, 3.45, 0]), blindRail = piece('box-blind', B.blind, [-4.1, 2.38, 4.9, 0]);
  const slatN = 26, slats = new THREE.InstancedMesh(kit.box(1.64, 0.004, 0.052, 0.0015), kit.keep(new THREE.MeshStandardMaterial({ color: 0xd8ceb4, roughness: 0.6 })), slatN); slats.name = 'ww2: blind slats'; slats.frustumCulled = false; blindRail.g.add(slats);

  /* ---- WHEN: the box's resets. A piece waits in its store; is wheeled to the lane upstage of the box while the last scene plays;
     goes in through the parted tabs; comes out the same way and is put away while the next scene plays. */
  const use = (list, home, out, first = {}) => list.forEach((k, i) => pb(k).uses.push({ in: home - i * 0.3, out: out == null ? Infinity : out + i * 0.25, go: first.go || 6, stage: first.stage || 24 }));
  const s = at;
  use(['porch'], IV(8, 30), s(w1, 70.6)); use(['bus-stop'], s(w1, 87.5), s('ww-spoken-act2-reset1', 1.2));
  use(['garage-wall', 'garage-amp', 'garage-couch', 'garage-crate'], s('ww-02', -1.2), s('ww-spoken-act2-reset2', 1.0));
  use(['bar', 'bar-payphone', 'bar-door', 'bar-stools'], s('ww-spoken-act2-reset2', 21.6), s(w3, 97)); use(['court-seal', 'witness', 'defence', 'gallery'], s(w3, 108.6), s('ww-spoken-act2-reset3', 4.6));
  use(['shop', 'street', 'plywood'], s('ww-04', -1.0), s('ww-spoken-act2-scene2', 0.8)); use(['garage-wall', 'garage-shelf', 'garage-amp', 'garage-couch', 'garage-crate'], s('ww-05', 0), s('ww-spoken-act2-reset4', 0.8));
  use(['bed', 'apt-door', 'phone-stand', 'apt-table', 'fan'], s('ww-06', 1.0), s('ww-spoken-act2-reset5', 0.8)); use(['rail', 'pier-lamp', 'pier-bench'], s('ww-07', 1.0), s(w8, 8)); use(['guitar'], s(w8, 82), null, { go: 7 });
  const K = {
    // the slider: 0 shut, 1 open
    slider: [[IV(8, 35), 0], [IV(8, 43), 1], [IV(8, 50), 1], [IV(8, 58), 0], [s(w1, 40), 0], [s(w1, 48), 1], [s(w1, 145.9), 1], [s(w1, 153.9), 0], [s('ww-02', 6), 0], [s('ww-02', 13), 1], [s('ww-02', 164.4), 1], [s('ww-02', 171.4), 0], [s(w3, 2), 0], [s(w3, 9), 1], [s(w3, 92), 1], [s(w3, 96), 0], [s(w3, 109.5), 0], [s(w3, 115), 1], [s(w3, 177), 1], [s(w3, 184), 0],
      [s('ww-04', 1), 0], [s('ww-04', 8), 1], [s('ww-04', 226.7), 1], [s('ww-04', 233.7), 0], [s('ww-05', 2), 0], [s('ww-05', 9), 1], [s('ww-05', 176.5), 1], [s('ww-05', 183.5), 0], [s('ww-06', 3), 0], [s('ww-06', 11), 1], [s('ww-06', 244.9), 1], [s('ww-06', 251.9), 0], [s('ww-07', 3), 0], [s('ww-07', 11), 1]],
    // the box's back tabs: 0 drawn across, 1 parted
    tabs: [[IV(7, 40), 1], [IV(8, 32), 1], [IV(8, 36), 0], [s(w1, 68.4), 0], [s(w1, 70.6), 1], [s(w1, 87.4), 1], [s(w1, 90), 0]],
    curtain: [[IV(5, 40), 1], [IV(6, 5), 0], [s(w1, 26), 0], [s(w1, 30), 1]],
    secret: [[s('ww-09', 78), 0], [s('ww-09', 81.5), 1]],
    frontDoor: [[s('ww-spoken-act2-scene1', 2.6), 0], [s('ww-spoken-act2-scene1', 3.8), 1], [s('ww-spoken-act2-scene1', 5.4), 1], [s('ww-spoken-act2-scene1', 6.8), 0]],
    net: [[s('ww-spoken-act2-reset2', 4.5), 0], [s('ww-spoken-act2-reset2', 6), 0.45], [s('ww-spoken-act2-reset2', 13), 0.45], [s('ww-spoken-act2-reset2', 14.5), 0], [s('ww-spoken-act2-reset3', 3.5), 0], [s('ww-spoken-act2-reset3', 6), 1], [s('ww-spoken-act2-reset4', 12), 1], [s('ww-spoken-act2-reset4', 14), 0.8]],
    screen: [[s(w1, 38), 0], [s(w1, 39.5), 1], [s(w1, 66), 1], [s(w1, 69), 0]],
    barDoor: [[s(w3, 44), 0], [s(w3, 45.2), 1], [s(w3, 46.6), 1], [s(w3, 48), 0], [s(w3, 86.5), 0], [s(w3, 88), 1], [s(w3, 91), 1], [s(w3, 92), 0]],
    aptDoor: [[s('ww-06', 44), 0], [s('ww-06', 45.5), 0.7], [s('ww-06', 84), 0.7], [s('ww-06', 86), 0], [s('ww-06', 131), 0], [s('ww-06', 132.4), 1], [s('ww-06', 134), 1], [s('ww-06', 135.4), 0]],
    bulb: [[s('ww-spoken-act2-scene2', 30), 1], [s('ww-spoken-act2-scene2', 34), 0], [s('ww-spoken-act2-reset4', 1), 0], [s('ww-spoken-act2-reset4', 5), 1]],
    blind: [[s('ww-spoken-act2-reset4', 8), 0], [s('ww-spoken-act2-reset4', 16), 1], [s('ww-spoken-act2-reset5', 1), 1], [s('ww-spoken-act2-reset5', 6), 0]],
  };
  for (const [a, b] of [[s('ww-spoken-act2-reset1', 0.4), s('ww-02', -1)], [s('ww-spoken-act2-reset2', 0.2), s(w3, 0.2)], [s(w3, 96.1), s(w3, 108.8)], [s('ww-spoken-act2-reset3', 4.1), s('ww-04', -0.8)], [s('ww-spoken-act2-scene2', 0.2), s('ww-05', 0.2)], [s('ww-spoken-act2-reset4', 0.2), s('ww-06', 1.2)], [s('ww-spoken-act2-reset5', 0.2), s('ww-07', 1.2)], [s(w8, 6), s(w8, 21)], [s(w8, 74), s(w8, 82)]]) K.tabs.push([a, 0], [a + 1.6, a > s(w8, 60) ? 0.45 : 1], [b, a > s(w8, 60) ? 0.45 : 1], [b + 1.7, 0]);

  /* ---- THE CHANGEOVER: where each fixed piece waits, and its way in: [[T, x, y, z, ry]…], in the script's order */
  const C0 = -INTERVAL + SHIFT, WAY = {};
  const come = (id, a, b, pts) => { const p = pieces[id].pose; WAY[id] = { t0: C0 + a, t1: C0 + b, pts: [...pts.map(q => ({ x: p.x + q[0], y: p.y + q[1], z: p.z + q[2], ry: p.ry + (q[3] || 0) })), p] }; };
  come('dividing-wall', 150, 182, [[0, 0, 6.4]]); come('loft', 188, 330, [[0, 12.4, 0]]);
  come('tormentor-left', 332, 346, [[5.5, 0, 0]]); come('tormentor-right', 334, 348, [[-5.5, 0, 0]]);
  for (const [id, a, b] of [['room-floor', 332, 346], ['box-floor', 334, 348], ['room-rug', 347, 353]]) WAY[id] = { t0: C0 + a, t1: C0 + b, unroll: 1, pts: [pieces[id].pose] };
  // the furniture waits in the wing on the audience's left and comes on through where the outer wall will stand; then that wall, then the stair behind it
  const wing = (id, a, b, x, z, ry) => { const p = pieces[id].pose; come(id, a, b, [[x - p.x, 0, z - p.z, ry], [12.75 - p.x, 0, 5.6 - p.z, ry * 0.5], [11.9 - p.x, 0, 3.75 - p.z, 0]]); };
  wing('room-dresser', 336, 360, 10.7, 9.7, 0); wing('room-heater', 346, 368, 10.4, 8.2, 0); wing('room-couch', 354, 380, 11.3, 11.7, 0.4); wing('room-lamp', 364, 385, 11.6, 8.2, 0); wing('room-sideTable', 370, 394, 12.7, 8.4, 0); wing('room-basket', 384, 402, 12.8, 7.3, 0); wing('room-tvStand', 386, 410, 12.5, 10.0, 0.5);
  come('room-outer', 412, 432, [[1.95, 0, 8.4], [1.95, 0, 0.1]]); come('room-back', 426, 436, [[0, 0, 1.35]]); come('stair-left', 434, 444, [[0, 0, 1.75]]); come('stair-right', 352, 362, [[0, 0, 1.75]]); come('box-blacks', 420, 430, [[0, 0, 1.15]]);
  const SL = { t0: C0 + 440, t1: C0 + 462 };                                                                             // the leaves run on along their track from the far end

  mergeAll();

  /* ---- DEFAULT LEVELS for the practicals, from the script's beats: used until the engine takes them (api.autoPracticals = false) */
  const flick = T => 0.8 + 0.13 * Math.sin(T * 7.3) * Math.sin(T * 2.1) + 0.07 * Math.sin(T * 19.7);
  function levels(id, t, T) {
    const v = {}, sw = (a, b) => clamp((T - a) / Math.max(0.05, b - a)), S1 = START['ww-spoken-act2-scene1'], open = keyed(K.slider, T), on = q => (id === q ? 1 : 0);
    const inAct = T >= 0; v['room-lamp'] = inAct ? sw(S1 + 8, S1 + 8.25) : 0; const tvOff = s(w8, 58); v['tv-glow'] = inAct ? sw(S1 + 15.5, S1 + 15.9) * (1 - sw(tvOff, tvOff + 0.25)) * flick(T) * (0.75 + 0.25 * Math.sin(Math.floor(T / 3.1) * 2.4)) : 0;
    v['tv-volume'] = T > s(w3, 91) && T < s(w3, 96) ? 1 - sw(s(w3, 91.6), s(w3, 93.4)) : T > s(w1, 27) && T < s(w1, 34) ? 0.8 : 0; const msg = s('ww-spoken-act2-scene2', 50); v['answering-light'] = T > msg ? (Math.sin(T * 5) > 0 ? 1 : 0.05) : inAct ? 0.12 : 0;
    v['room-window'] = inAct ? 0.22 + 0.6 * keyed(K.net, T) : 0; const amps = T > IV(10) ? 1 : 0; v['amp-light-guitar'] = v['amp-light-bass'] = v['amp-light-spare'] = amps;
    v['box-overhead'] = open * (/ww-0[1-7]/.test(id) ? 0.7 : 0); v['box-warm'] = 0;
    v['box-porch-light'] = v['box-door-glow'] = on(w1) * open * (1 - sw(s(w1, 70), s(w1, 76))); v['box-house-tv'] = v['box-door-glow'] * flick(T + 9); v['box-christmas-lights'] = id === 'ww-02' ? 1 - sw(s('ww-02', 168.5), s('ww-02', 170.5)) : 0; v['box-candle'] = v['box-christmas-lights'] * (0.85 + 0.15 * Math.sin(T * 11)); v['box-bulb'] = on('ww-05');
    v['box-bar-sign'] = v['box-backbar'] = v['box-bar-window'] = id === w3 && t < 92 ? 1 : 0; v['box-bar-sign'] *= Math.sin(T * 23) > 0.93 ? 0.55 : 1; for (let i = 1; i <= 4; i++) v['box-tv-' + i] = id === 'ww-04' && t < 226 && !(i === 1 && t > 132) ? flick(T + i * 7) : 0; v['box-lamppost'] = on('ww-04'); v['box-sky'] = id === 'ww-04' ? 0.45 + 0.55 * clamp(t / 60) : 0; v['box-pier-lamp'] = id === 'ww-07' ? 1 : id === w8 ? 1 - sw(s(w8, 1), s(w8, 6)) : 0;
    if (id === w8 || id === 'ww-spoken-act2-scene3') { v['box-overhead'] = sw(s(w8, 27), s(w8, 33)) * (1 - 0.8 * sw(s('ww-spoken-act2-scene3', 2), s('ww-spoken-act2-scene3', 12))); v['box-warm'] = sw(s('ww-spoken-act2-scene3', 1), s('ww-spoken-act2-scene3', 12)); }
    if (id === 'ww-09') { v['box-warm'] = 1 - sw(s('ww-09', 170), s('ww-09', 181)); v['room-lamp'] = 1; } if (id === 'curtain-call') v['box-warm'] = v['room-lamp'] = 1; return v;
  }

  /* ---- THE POSE OF EVERYTHING AT T */
  let T = NaN, cur = { id: null, t: 0 }; const pt = { x: 0, y: 0, z: 0, ry: 0 };
  function along(pts, u) { let n = 0; const d = []; for (let i = 1; i < pts.length; i++) n += (d[i] = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y, pts[i].z - pts[i - 1].z) || 1e-6); let q = u * n; for (let i = 1; i < pts.length; i++) { if (q <= d[i] || i === pts.length - 1) { const k = clamp(q / d[i]), a = pts[i - 1], b = pts[i]; pt.x = lerp(a.x, b.x, k); pt.y = lerp(a.y, b.y, k); pt.z = lerp(a.z, b.z, k); pt.ry = lerp(a.ry, b.ry, k); return pt; } q -= d[i]; } return pt; }
  const LANE = 6.15, WAIT = 8.9;
  // the loft's two back posts stand either side of the way in (x -6.78, -1.22): a piece set wider than that comes through on a line between them, then slides across to its place
  for (const k in store) { const p = pb(k), d = dynList.find(q => q.id === 'box:' + k), c = Math.cos(p.pose.ry), n = Math.sin(p.pose.ry), w = [d.box.min.x, d.box.max.x].flatMap(x => [d.box.min.z, d.box.max.z].map(z => p.pose.x + x * c + z * n)), a = Math.min(...w), b = Math.max(...w); p.fits = b - a < 5.3; p.sh = b > -1.34 ? -1.34 - b : a < -6.66 ? -6.66 - a : 0; }
  function boxPose(p) {                                                                                                      // → null in the store, or its place
    const h = p.pose, q = p.store, S = { x: q[0], y: 0, z: q[1], ry: q[2] };
    for (const u of p.uses) {
      const t1 = u.in - u.go, t0 = t1 - u.stage, o1 = u.out + 5.2, o2 = o1 + 20; if (T < t0 || T > o2) continue;
      const wait = { x: h.x + p.sh, y: 0, z: WAIT, ry: h.ry }, lane = { x: h.x + p.sh, y: 0, z: LANE + 0.6, ry: h.ry }, mid = { x: h.x + p.sh, y: 0, z: h.z, ry: h.ry };
      if (T < t1) return along([S, wait], ease((T - t0) / u.stage)); if (T < u.in) return along(p.sh ? [wait, mid, h] : [wait, h], glide((T - t1) / u.go)); if (T <= u.out) return h;
      if (T < o1) return along(p.sh ? [h, mid, lane] : [h, lane], glide((T - u.out) / 5.2)); return along([lane, S], ease((T - o1) / 20));
    } return null;
  }
  function apply() {
    const shown = T >= -INTERVAL, isFixed = T >= C0 + 476; group.visible = shown; if (!shown) return;
    for (const k in pieces) { const p = pieces[k]; if (!p.fixed) continue; const w = WAY[k]; const q = w && !w.unroll && T < w.t1 ? along(w.pts, k === 'loft' ? glide((T - w.t0) / (w.t1 - w.t0)) : ease((T - w.t0) / (w.t1 - w.t0))) : p.pose; p.g.position.set(q.x, q.y, q.z); p.g.rotation.y = q.ry; if (w && w.unroll) p.g.scale.x = Math.max(0.02, ease((T - w.t0) / (w.t1 - w.t0))); }
    const rig = api.rigged !== false || T > C0 + 187; pieces.loft.g.visible = curtain.visible = rig;
    const loftUp = pieces.loft.g.position.y, un = ease((T - (C0 + 345)) / 34), LN = pieces['loft-lines'].g; LN.position.y = loftUp + un * 21.2; LN.visible = rig && T < C0 + 380;   // (gone once their ends are up through the grid)
    // the slider: the near leaf runs the whole way, the far leaf half of it, and they park together past the end of the frame
    const run = 1 - ease((T - SL.t0) / (SL.t1 - SL.t0)), so = Math.max(run, keyed(K.slider, T)); leafA.g.position.x = leafA.pose.x - so * 8.12; leafB.g.position.x = leafB.pose.x - so * 4.24; leafA.g.position.y = leafB.g.position.y = 0;
    for (const k in WAYIN) { const p = pieces[k], W = WAYIN[k], z = T + INTERVAL; if (!p || p.box) continue; p.g.visible = z >= W[0][0]; if (k.startsWith('slider')) { p.g.position.z = p.pose.z; p.g.rotation.y = p.pose.ry; } if (z >= W[0][0] && z < W[W.length - 1][0]) { const q = wayAt(W, z); p.g.position.set(q[0], 0, q[1]); p.g.rotation.y = q[2]; } }
    const tb = T < C0 + 440 ? 1 : keyed(K.tabs, T, ease); for (const m of tabs) m.scale.x = lerp(1, 0.13, tb);
    const cu = keyed(K.curtain, T), cv = keyed(K.curtain, T + 0.05) - keyed(K.curtain, T - 0.05); curtain.position.set(0, lerp(CUR.in, CUR.out, cu), CUR.z); curU.uB.value = 0.25 + Math.min(1.6, Math.abs(cv) * 45) + 0.9 * Math.exp(-Math.max(0, T - s(w1, 30)) / 2) * (T > s(w1, 30) ? 1 : 0); curU.uP.value = T * 1.3;
    secret.g.rotation.y = 2.72 * keyed(K.secret, T, ease); frontDoor.g.rotation.y = dA + 1.35 * keyed(K.frontDoor, T, ease) * -1;
    const nt = keyed(K.net, T, ease); for (const m of nets) m.scale.x = lerp(1, 0.22, m.position.x > 5.75 ? nt : nt * nt);
    for (const k in store) { const p = pb(k), q = boxPose(p), S = p.store; p.g.visible = !!q; p.g.position.set(q ? q.x : S[0], 0, q ? q.z : S[1]); p.g.rotation.y = q ? q.ry : S[2]; const W = WAYIN['box:' + k], z = T + INTERVAL; p.g.userData.away = !!W && z < W[0][0]; if (W && z >= W[0][0] && z < W[W.length - 1][0]) { const w = wayAt(W, z); p.g.position.set(w[0], 0, w[1]); p.g.rotation.y = w[2]; } }      // (in the store its lamps are off and hidden, the thing itself is there)
    screen.g.rotation.y = PI - 1.5 * keyed(K.screen, T, ease); barDoor.g.rotation.y = -1.35 * keyed(K.barDoor, T, ease); aptDoor.g.rotation.y = 1.35 * keyed(K.aptDoor, T, ease); blades.g.rotation.z = -(T % 1000) * 14;
    bulb.g.position.y = bulb.pose.y + 0.44 * keyed(K.bulb, T, ease); bulb.g.visible = keyed(K.bulb, T) < 0.999;
    const bd = keyed(K.blind, T, ease), m4 = apply.m || (apply.m = new THREE.Matrix4()), q4 = apply.q || (apply.q = new THREE.Quaternion()), e4 = apply.e || (apply.e = new THREE.Euler()), v3 = apply.v || (apply.v = new THREE.Vector3()), o3 = apply.o || (apply.o = new THREE.Vector3(1, 1, 1));
    if (bd !== apply.bd) { apply.bd = bd; for (let i = 0; i < slatN; i++) { const y = -0.04 - lerp(i * 0.006, i * 0.05, bd); q4.setFromEuler(e4.set(0.7 * bd, 0, 0.004 * Math.sin(i * 3))); slats.setMatrixAt(i, m4.compose(v3.set(0, y, 0), q4, o3)); } slats.instanceMatrix.needsUpdate = true; } blindRail.g.visible = isFixed && bd > 0; pieces['box-blind'].g.position.y = 2.38 + (isFixed ? 0 : 20);
    flush();
  }

  /* ---- THE API */
  const marks = MARKS, all = new Set(SCENES);
  const api = {
    group, concert, scenes: SCENES.slice(), marks, plan: PLAN, practicals, pieces, warnings, autoPracticals: true, START, LEN, INTERVAL, shift: SHIFT, rigged: true,
    /* where things stand t seconds into item id. 'act1' (or null): none of it is there yet */
    setScene(id, t = 0) {
      if (id == null || !all.has(id)) { T = -Infinity; cur = { id: null, t: 0 }; group.visible = false; return api; }
      const nT = START[id] + clamp(t, 0, LEN[id]); cur = { id, t }; if (nT !== T) { T = nT; apply(); } concert.set(id, t, { T, hem: curtain.position.y }); if (api.autoPracticals) { const v = levels(id, t, T); for (const k in practicals) practicals[k].setLevel(v[k] || 0); } return api;
    },
    update() { return api; },                                                                                               // nothing runs on its own: all of it is setScene's
    levels: (id, t) => levels(id, t, START[id] + t),
    /* the numbers another part may want */
    state: () => ({ id: cur.id, t: cur.t, T, slider: keyed(K.slider, T), tabs: keyed(K.tabs, T, ease), curtain: keyed(K.curtain, T), secret: keyed(K.secret, T, ease) }),
    timeline: K, changeover: [
      { at: 0, to: SHIFT + 150, who: ['fly crew', 'deck crew'], what: "Act One's out: what hangs in the loft's way flown in and let go, the wagons in Act Two's way out through the dock door, the ground cloth rolled; Act Two's in by the same door (assets/wrong-way-dock.json)", pieces: Object.keys(WAYIN) },
      { at: SHIFT + 150, to: SHIFT + 188, who: ['deck crew ×6'], what: 'the dividing wall down centre on its spike, braced', pieces: ['dividing-wall'], marks: ['crew-wall-upstage', 'crew-wall-downstage', 'crew-wall-brace-left', 'crew-wall-brace-right'] },
      { at: SHIFT + 188, to: SHIFT + 332, who: ['fly crew'], what: 'the loft in on its four lines, its legs onto their plates', pieces: ['loft', 'loft-lines'], marks: ['crew-fly-rail'] },
      { at: SHIFT + 332, to: SHIFT + 376, who: ['deck crew ×6'], what: 'legs pinned, the lines let go and out; the tormentors in, the floors rolled out, the stage-left stair in', pieces: ['tormentor-left', 'tormentor-right', 'room-floor', 'box-floor', 'stair-right'], marks: ['crew-leg-pin-left', 'crew-leg-pin-right', 'crew-leg-pin-centre'] },
      { at: SHIFT + 340, to: SHIFT + 365, who: ['fly crew'], what: 'the loft curtain in to its trim', pieces: ['loft-curtain'], marks: ['crew-fly-rail'] },
      { at: SHIFT + 336, to: SHIFT + 444, who: ['deck crew ×4'], what: "Annie's room: the dresser, the couch, the lamp, the table, the TV; then its two walls; then the stair behind them", pieces: [...Object.keys(RP).map(k => 'room-' + k), 'stair-left'], marks: ['crew-room-couch-left', 'crew-room-couch-right', 'crew-room-tv', 'crew-room-window'] },
      { at: SHIFT + 420, to: SHIFT + 540, who: ['deck crew ×2'], what: 'the memory box: its blacks, the slider onto its track, the porch preset, the slider run open and shut once', pieces: ['box-blacks', 'slider-near', 'slider-far', 'box:porch'], marks: ['crew-slider', 'crew-box-back'] },
      { at: SHIFT + 540, to: SHIFT + 660, who: ['band', 'lighting'], what: 'the band up the stairs behind the curtain; the practicals checked', pieces: [], marks: ['loft-stair-foot', 'loft-stair-foot-right', 'loft-stair-top', 'loft-stair-top-right'] }],
    /* the flown things, for the fly panel: y is the load's bottom over the deck; set(y) puts it there by hand until the next setScene */
    flown: [
      { id: 'loft-curtain', label: 'LOFT CURTAIN (black velour)', set: 3, line: 4, z: CUR.z, h: CUR.h, x: [-CUR.w / 2, CUR.w / 2], zs: [CUR.z - 0.06, CUR.z + 0.06], trims: { in: CUR.in, out: CUR.out }, group: curtain, get: () => curtain.position.y, put: y => { curtain.position.y = y; flush(); } },
      { id: 'loft', label: 'BAND LOFT (four lines, then landed and pinned)', set: 5, line: 6, sets: [5, 7, 16, 17], lines: [6, 8, 17, 18], z: 2.3, h: D.wallTop, x: [-D.x, D.x], zs: [D.z0, D.z1], trims: { in: 0, out: 12.4 }, group: pieces.loft.g, get: () => pieces.loft.g.position.y, put: y => { pieces.loft.g.position.y = y; flush(); } }],
    heights: { deck: 0, loftDeck: D.deck, loftUnderside: D.under, roomCeiling: D.under - 0.045, loftRail: D.deck + 1.1, loftWallTop: D.wallTop, dividingWall: 2.5, door: FR.DOOR.h, slider: 2.38, curtainIn: [CUR.in, CUR.in + CUR.h], curtainOut: [CUR.out, CUR.out + CUR.h], prosceniumTop: 7.74, border: 9.69 },
    async warm(renderer, camera) {                                                                                          // every program and texture, once, with everything shown
      const was = []; group.traverse(o => { was.push([o, o.visible]); if (!o.userData.glow) o.visible = true; }); let root = group; while (root.parent) root = root.parent;
      if (root.isScene) { if (renderer.compileAsync) await renderer.compileAsync(root, camera); else renderer.compile(root, camera); } const seen = new Set(); group.traverse(o => { for (const m of [].concat(o.material || [])) for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap']) if (m[k] && !seen.has(m[k])) { seen.add(m[k]); renderer.initTexture(m[k]); } }); for (const [o, v] of was) o.visible = v; return api;
    },
    stats() { let tris = 0, draws = 0; const see = (o, vis) => { vis = vis && o.visible; if (vis && o.isMesh && o.geometry) { const n = (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : o.geometry.isInstancedBufferGeometry ? o.geometry.instanceCount : 1); tris += n; draws++; } for (const c of o.children) see(c, vis); }; see(group, true); return { triangles: Math.round(tris), draws, pieces: dynList.length }; },
    check, dispose() { group.removeFromParent(); concert.dispose(); kit.dispose(); slats.dispose(); if (ownEnv) ownEnv.dispose(); },
  };

  /* ---- THE CHECK */
  function check() {
    const rows = [], row = (name, pass, detail) => rows.push({ name, pass: !!pass, detail: String(detail) }), keep0 = { ...cur }, box3 = new THREE.Box3(), auto = api.autoPracticals;
    row('files', !kit.warnings.length && !warnings.length, [...kit.warnings, ...warnings].join('; ') || 'every texture and model landed');
    const ids = ctx.show ? ctx.show.acts[1].items.map(i => i.id).filter(i => !all.has(i)) : []; row('scenes', !ids.length, ids.length ? 'not handled: ' + ids : SCENES.length + ' items');
    let bad = []; for (const id of SCENES) for (const [n, m] of Object.entries(MARKS[id])) if (![m.x, m.y, m.z, m.ry].every(Number.isFinite) || !/^(stand|sit|lean|lie|enter|exit|prop)$/.test(m.kind) || Math.abs(m.x) > 16.7 || m.z < 0.5 || m.z > 14) bad.push(id + '/' + n); row('marks', !bad.length, bad.length ? bad.join() : SCENES.reduce((a, id) => a + Object.keys(MARKS[id]).length, 0) + ' marks inside the stage');
    // budgets, in the middle of every item and at each reset
    let worst = { triangles: 0, draws: 0 }, wt = '', wd = ''; for (const id of SCENES) for (const f of [0.03, 0.3, 0.5, 0.62, 0.97]) { if (id === 'intermission' && f < 0.6) continue; api.setScene(id, f * LEN[id]); const q = api.stats(); if (q.triangles > worst.triangles) { worst.triangles = q.triangles; wt = `${id} ${Math.round(f * 100)}%`; } if (q.draws > worst.draws) { worst.draws = q.draws; wd = `${id} ${Math.round(f * 100)}%`; } }
    row('triangles', worst.triangles < 200000, `${worst.triangles} at most (${wt}); under 200,000`); row('draw calls', worst.draws <= 70, `${worst.draws} at most (${wd}); 70 or fewer`); { const c = concert.check(LEN); row('the concert', c.pass, c.detail); }
    // motion: nothing jumps, nothing goes too fast, nothing shows where it should not
    const track = {}, dt = 0.1; let jumps = [], fast = {}, wrong = []; const T1 = START['curtain-call'] + 5;
    for (let q = C0 + 100; q <= T1; q += dt) { T = q; apply(); const so = keyed(K.slider, T), tb = keyed(K.tabs, T, ease);
      const see = (k, g, lim) => { const p = g.position, l = track[k]; if (l && l.v && g.visible) { const v = Math.hypot(p.x - l.x, p.y - l.y, p.z - l.z) / dt; if (v > (fast[k] || 0)) fast[k] = v; if (v > lim) jumps.push(`${k} ${v.toFixed(2)} m/s at ${q.toFixed(1)}`); } track[k] = { x: p.x, y: p.y, z: p.z, v: g.visible }; };
      for (const k in pieces) see(k, pieces[k].g, k.startsWith('slider') ? 2.75 : 1.75); see('loft-curtain', curtain, 2.4);
      if (q > 0) for (const k in store) { const p = pb(k), o = boxPose(p); if (!o) continue; const home = o === p.pose; if (!home && so > 0.02 && o.z < 5.3 && !(q > s(w1, 69) && q < s(w1, 91)) && !(q > s(w8, 0))) wrong.push(`${k} moving in sight at ${q.toFixed(1)}`); if (!home && o.z > p.pose.z + 0.35 && o.z < 6.3 && tb < 0.4) wrong.push(`${k} through the tabs at ${q.toFixed(1)}`); } }
    row('no jumps', !jumps.length, jumps.length ? jumps.slice(0, 6).join('; ') : `slowest limit kept: pieces up to ${Math.max(...Object.entries(fast).filter(([k]) => !/slider|curtain/.test(k)).map(e => e[1])).toFixed(2)} m/s, the slider ${Math.max(fast['slider-near'] || 0).toFixed(2)}, the loft curtain ${(fast['loft-curtain'] || 0).toFixed(2)}`);
    row('resets hidden', !wrong.length, wrong.length ? wrong.slice(0, 6).join('; ') : 'pieces move only behind the shut slider, but for the two the script plays in sight (Wrong Way 70-90 s, Pool Shark)');
    // the slider's beats
    const beat = (id, t, k, v) => { T = START[id] + t; const g = keyed(K[k], T); return Math.abs(g - v) < 0.02 ? null : `${id} ${t}s ${k} ${g.toFixed(2)} not ${v}`; }; const B0 = [beat(w1, 39, 'slider', 0), beat(w1, 48.1, 'slider', 1), beat(w1, 25.9, 'curtain', 0), beat(w1, 30.1, 'curtain', 1), beat(w3, 91.9, 'slider', 1), beat(w3, 96.1, 'slider', 0), beat(w3, 115.1, 'slider', 1), beat(w8, 85, 'slider', 1), beat('ww-09', 170, 'slider', 1), beat('ww-09', 170, 'curtain', 1), beat('ww-09', 90, 'secret', 1), beat('ww-02', 0, 'slider', 0), beat('ww-07', 100, 'slider', 1)].filter(Boolean); row('beats', !B0.length, B0.join('; ') || 'the slider, the loft curtain and the door in the wall on the script\'s times');
    // heights and clearances: the loft in the opening, under the borders; box pieces inside the box, under the loft
    bad = []; const DEC = (solids.find(q => q.material === M.decal) || { geometry: { attributes: {} } }).geometry.attributes.position; if (D.wallTop > 7.6) bad.push('loft wall over the opening'); if (CUR.out < 7.9) bad.push('loft curtain in sight when out');
    for (const k in store) { const p = pb(k), d = dynList.find(q => q.id === 'box:' + k); p.g.position.set(p.pose.x, 0, p.pose.z); p.g.rotation.y = p.pose.ry; p.g.updateMatrix(); box3.makeEmpty(); for (const { rec, a, e } of d.runs) if (rec.P !== DEC) for (let i = a; i < e; i++) box3.expandByPoint(vtx.fromArray(rec.p0, i * 3).applyMatrix4(p.g.matrix)); if (box3.max.y > 2.5) bad.push(`${k} ${box3.max.y.toFixed(2)} high`); if (box3.min.z < 2.33) bad.push(`${k} into the slider (z ${box3.min.z.toFixed(2)})`); if (box3.max.z > 5.2) bad.push(`${k} past the back (z ${box3.max.z.toFixed(2)})`); if (box3.min.x < -7.95 || box3.max.x > -0.05) bad.push(`${k} out of the box (x ${box3.min.x.toFixed(2)}…${box3.max.x.toFixed(2)})`); }
    { const no = Object.keys(store).filter(k => !pb(k).fits), sh = Object.keys(store).filter(k => pb(k).sh); row('the way in', !no.length, no.length ? 'too wide to pass between the posts: ' + no : `every box piece passes between the loft's posts (${sh.length} come through on a shifted line: ${sh.join(', ')})`); }
    row('heights', !bad.length, bad.join('; ') || 'loft wall 6.95 under the 7.74 opening; every box piece under the loft and clear of the slider');
    row('flown', api.flown.every(f => f.trims.out > f.trims.in), api.flown.map(f => `${f.label}: line ${f.lines || f.line}, ${f.trims.in}…${f.trims.out} m`).join('; '));
    // the same moment, reached two ways, is the same
    const snap = () => { const a = []; group.traverse(o => a.push(o.visible ? 1 : 0, +o.position.x.toFixed(4), +o.position.y.toFixed(4), +o.position.z.toFixed(4), +o.rotation.y.toFixed(4), +o.scale.x.toFixed(4))); return a.join(); }; T = NaN; api.setScene(w3, 101); const a = snap(); api.setScene('ww-09', 60); api.setScene(w1, 5); api.setScene(w3, 101); row('a seek lands the same', a === snap(), 'Date Rape 101 s, played and sought');
    { const rec = dynList[0].runs[0].rec; rec.full = true; } api.autoPracticals = auto; T = NaN; api.setScene(keep0.id || SCENES[1], keep0.t || 0); return { pass: rows.every(r => r.pass), rows };
  }
  await Promise.all(kit.pending); warnings.push(...kit.warnings.splice(0)); api.setScene('act1'); return api;
}
export { MARKS, SCENES, PLAN };
