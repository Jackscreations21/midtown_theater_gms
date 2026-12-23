// THE ESCAPE ROOMS: one room loaded. Fetches the data once, builds the kit, the machine, the module's set and the shell, and hands
// back a room the page can place, play, reset, strike and check. Used by midtown.html (THE ESCAPE ROOMS) and escape-room.html.
import { makeKit, buildShell, rng } from './kit.js';
import { RoomGame, Transport, answerOf } from './engine.js';

const BASE = new URL('./', import.meta.url).href; let DATA = null;
export const loadData = () => DATA ??= Promise.all(['rooms.json', 'complex.json', 'schedule.json'].map(f => fetch(BASE + f).then(r => { if (!r.ok) throw new Error(f + ' ' + r.status); return r.json(); }))).then(([rooms, complex, schedule]) => ({ rooms, complex, schedule }));

// the rolling wagon a piece rides on: a ply deck, a steel edge, four swivel wheels, two hoops to push at
export function makeWagon(kit, p) {
  const g = new kit.THREE.Group(); g.name = 'wagon: ' + p.id; const b = kit.builder(), [L, , W] = p.size, y = p.deck || 0.2; b.box('ply', [L, 0.03, W], [0, y - 0.015, 0], { c: '#a98858', r: 0.008 }); for (const s of [-1, 1]) { b.box('steel', [L, 0.05, 0.03], [0, y - 0.05, s * (W / 2 - 0.02)], { c: '#54585e' }); b.box('steel', [0.03, 0.05, W], [s * (L / 2 - 0.02), y - 0.05, 0], { c: '#54585e' }); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) { const X = x * (L / 2 - 0.16), Z = z * (W / 2 - 0.12), r = Math.min(0.06, y / 2 - 0.015); b.cyl('rubber', [r, r, 0.035], [X, r, Z], { c: '#2a2c30', rot: [Math.PI / 2, 0, 0], seg: 16 }); b.box('steel', [0.05, Math.max(0.02, y - 0.05 - r), 0.06], [X, (r + y - 0.05) / 2, Z], { c: '#8d9298' }); }
  if (p.kind !== 'pallet') for (const s of p.kind === 'wagon' ? [1] : [-1, 1]) b.tube('steel', [[s * (L / 2 - 0.02), y, -W / 2 + 0.06], [s * (L / 2 - 0.02), y + 0.9, -W / 2 + 0.06], [s * (L / 2 - 0.02), y + 0.9, W / 2 - 0.06], [s * (L / 2 - 0.02), y, W / 2 - 0.06]], 0.016, { c: '#d8a020', straight: true });
  b.into(g, 'wagon'); return g;
}

export async function loadRoom(o) {   // { THREE, renderer, number, detail, module?, sfx, ui: { say, read, toast }, shell: true, set: true }
  const { rooms, complex } = await loadData(), data = rooms.rooms.find(r => r.number === o.number), cr = complex.rooms.find(r => r.number === (o.bay || o.number)), THREE = o.THREE, detail = o.detail ?? 1, t0 = performance.now();
  const kit = makeKit(THREE, o.renderer, { shell: rooms.shell, data, detail }), root = new THREE.Group(); root.name = `escape room ${data.number}: ${data.title}`; const sfx = o.sfx || Object.assign(() => {}, { loop: () => { const h = { set: () => h, stop: () => h }; return h; }, tone() {} }), ui = o.ui || {};
  const game = new RoomGame(data, { sfx: (n, p) => sfx(n, p), playMinutes: o.playMinutes || rooms.playMinutes, holdMax: o.holdMax }), tone = sfx.tone, R = { number: data.number, data, kit, game, root, detail, bay: o.bay || o.number, sfx, module: null, parts: null, ms: 0 };
  const ctx = R.ctx = { THREE, kit, data, shell: rooms.shell, game, detail, rnd: rng(data.number * 7919 + 13), sfx, tone, say: (s, t) => ui.say && !R.silent && ui.say(s, t, R), read: r => ui.read && !R.silent && ui.read(r, R), toast: s => ui.toast && !R.silent && ui.toast(s, R), framework: r => frameworkChecks(R, r) };
  kit.ambient('#5a6068', '#2a2622', 0.5);
  if (o.shell !== false) { R.parts = buildShell(kit, rooms.shell, {}); root.add(R.parts.group); game.on('hint', (id, i, text) => { R.parts.setHint(text); R.hintT = 45; }); }
  let mod = o.module; if (!mod && o.set !== false) mod = await import(`${BASE}rooms/${data.id}.js${o.bust ? '?v=' + o.bust : ''}`);
  if (mod && o.set !== false) { const r = await mod.build(ctx); R.module = mod; Object.assign(R, { group: r.group || kit.group, pieces: r.pieces || kit.pieces(), items: r.items || kit.items, mechanisms: r.mechanisms || {}, cues: r.cues || {}, inputs: r.inputs || {}, controls: r.controls || [], props: r.props || {}, finale: r.finale, finaleCues: r.finaleCues || [], work: r.work || {}, update: r.update, onDoor: r.onDoor, reset: r.reset, takeOut: r.takeOut, putIn: r.putIn, check: () => { const c = r.check ? r.check() : kit.check(ctx, R); return c; } }); root.add(R.group); game.attach(R); }
  else { game.attach(R); R.controls = []; R.props = {}; R.check = () => ({ pass: true, rows: [{ name: 'the empty shell', pass: true, detail: 'set coming' }] }); await kit.ready(); R.empty = true; }
  if (!kit.warmed) await kit.ready();
  R.solve = (id, q) => game.solve(id, q);
  R.place = m => { root.matrixAutoUpdate = false; root.matrix.copy(m); root.matrixWorldNeedsUpdate = true; R.syncLight(m); }; R.syncLight = m => { kit.setMatrix(m); };
  R.makeTransport = (bayCells) => { if (R.empty) return null; const toRoom = ([x, z]) => cr.rotYDeg ? [cr.origin[0] - x, cr.origin[2] - z] : [x - cr.origin[0], z - cr.origin[2]]; if (R.transport) { if (bayCells && R.bayCells !== bayCells) { R.bayCells = bayCells; R.transport.bay = bayCells.map(toRoom); } return R.transport; } R.bayCells = bayCells; R.transport = new Transport({ THREE, kit, room: R, shell: rooms.shell, crew: rooms.crew, metres: cr.routeMetres, route: cr.setRoute.slice(1).map(toRoom), bay: (bayCells || complex.store.bays[0].cells).map(toRoom), wagon: p => makeWagon(kit, p) }); return R.transport; };
  let T = 0; R.house = 0; R.houseTo = 0;
  R.tick = (dt, q = {}) => { T += dt; let busy = game.tick(dt); if (R.house !== R.houseTo) { const d = R.houseTo - R.house; R.house = Math.abs(d) < 0.01 ? R.houseTo : R.house + Math.sign(d) * Math.min(Math.abs(d), dt * 0.9); kit.house(R.house); busy = true; } if (R.parts) { R.parts.setClock(game.left, 1); if (R.hintT > 0 && (R.hintT -= dt) <= 0) R.parts.setHint(''); } if (R.update) R.update(dt, { time: T, state: game.mode, seen: q.seen !== false }); return busy; };
  R.dispose = () => { root.removeFromParent(); kit.dispose(); R.gone = true; };
  // a control worked as a player would: 'id' | ['id', seconds held] | ['id', { times, wheel, drag: [dx, dy], hold }] | { wait: s }
  R.play = step => { if (step && step.wait) { for (let t = 0; t < step.wait; t += 0.05) game.tick(0.05); return true; } const [id, a] = Array.isArray(step) ? step : [step], c = R.controls.find(x => x.id === id), q = typeof a === 'number' ? { hold: a } : a || {}; if (!c) throw new Error(`no control '${id}'`); if (c.when && !c.when()) throw new Error(`'${id}' can not be touched now`);
    for (let n = 0; n < (q.times || 1); n++) { if (c.prop) { if (!game.take(c.prop)) throw new Error(`'${id}': not there to take (${game.propState(c.prop)})`); } if (c.press) c.press(); if (q.wheel) for (let i = 0; i < Math.abs(q.wheel); i++) c.wheel(Math.sign(q.wheel)); if (q.drag) c.drag(q.drag[0], q.drag[1]); if (q.hold) { for (let t = 0; t < q.hold; t += 0.05) { if (c.hold) c.hold(0.05, t); game.tick(0.05); } } if (c.release) c.release(q.hold || 0); }
    for (let i = 0; i < 2000 && R.data.puzzles.some(p => game.state(p.id) === 'solving'); i++) game.tick(0.05); return true; };
  R.signature = () => { const s = []; const walk = m => { if (m.userData.free) return; if (!m.visible) { s.push(m.name + ':0'); return; } const v = m.visible ? 1 : 0; s.push(m.name + ':' + v + m.position.toArray().concat(m.rotation.toArray().slice(0, 3), m.scale.toArray()).map(x => Math.round(x * 500) / 500).join()); if (m.isMesh && m.material.uniforms) { const u = m.material.uniforms; s[s.length - 1] += '|' + Math.round(u.uGlow.value * 100) + ',' + Math.round(u.uOpacity.value * 100) + u.uColor.value.getHexString(); } if (m.isInstancedMesh && m.instanceColor && m.name !== 'smoke') s[s.length - 1] += '|' + Array.from(m.instanceColor.array).map(x => Math.round(x * 50)).join(''); for (const c of m.children) walk(c); }; walk(R.group); kit.lights.forEach((l, i) => s.push(`lamp ${i}: ${l.k.toFixed(2)}`)); return s; };
  R.ms = performance.now() - t0; return R;
}

const differ = (a, b) => a.map((x, i) => x === b[i] ? null : x.slice(0, 90) + ' ≠ ' + String(b[i]).slice(0, 90)).filter(Boolean);
function frameworkChecks(R, r) {   // the parts of the contract only the framework can try: win it by its controls, reset, win again
  const rows = [], add = (n, p, d = '') => rows.push({ name: n, pass: !!p, detail: String(d) }), G = R.game, was = R.silent; if (!R.module || G.mode === 'in play' || (R.transport && R.transport.k.state !== 'in')) { add('played through', true, 'left out: the room is in use'); return rows; } R.silent = true; const sf = G.o.sfx; G.o.sfx = null;
  try { G.blank(true); const s0 = R.signature(), W = R.module.walkthrough; let err = '';
    if (!W) err = 'no walkthrough exported'; else for (const s of W) { try { R.play(s); } catch (e) { err = `${JSON.stringify(s)}: ${e.message}`; break; } } const left = R.data.puzzles.filter(p => G.state(p.id) !== 'done').map(p => p.id); add('won by its controls', !err && !left.length, err || (left.length ? 'left: ' + left.join(', ') : `${W.length} steps`));
    for (let i = 0; i < 2000 && G.fin >= 0 && G.fin < R.data.finale.seconds; i++) G.tick(0.05); for (const p of R.data.puzzles) if (G.state(p.id) !== 'done') G.solve(p.id, { instant: true }); G.setFinale(R.data.finale.seconds); const s1 = R.signature();
    G.resetBegin(); for (let t = 0; t < R.data.reset.seconds; t += 5) G.resetPose(t); G.resetPose(R.data.reset.seconds); const d0 = differ(s0, R.signature()); add('the reset puts everything back', !d0.length, `${d0.length} differ: ` + d0.slice(0, 3).join(' · '));
    const o = R.data.puzzles.slice().sort((a, b) => a.order - b.order); for (const p of o) G.solve(p.id, { instant: true }); G.setFinale(R.data.finale.seconds); const d1 = differ(s1, R.signature()); add('solved by the desk the same as by hand', !d1.length, `${d1.length} differ: ` + d1.slice(0, 3).join(' · ')); G.blank(true); const d2 = differ(s0, R.signature()); add('and back again at once', !d2.length, d2.slice(0, 3).join(' · '));
    const X = R.makeTransport(); if (X) { X.pose('out', X.seconds('out') * 0.5); X.pose('out', X.seconds('out')); X.pose('in', X.seconds('in')); X.home(); 
      let off = 0; for (const k in X.pieces) for (const c of X.pieces[k].list) if (c.id !== 'crates' && (c.node.position.distanceTo(c.home.p) > 1e-4 || Math.abs(c.node.quaternion.dot(c.home.q)) < 0.99999)) off++; add('taken out and put in again: every part home', !off, `${off} not; out ${Math.round(X.seconds('out') / 60)} min, in ${Math.round(X.seconds('in') / 60)} min`); }
  } catch (e) { add('played through', false, e.stack.split('\n').slice(0, 2).join(' ')); } finally { R.silent = was; G.o.sfx = sf; G.blank(true); } return rows;
}
export { answerOf };
