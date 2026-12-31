/* DOUBLE, DOUBLE: THE TWO SCREENS  (assets/double-double/screens.js; docs/double-double-production.md, THE SCREEN)
   THE FRONT SCREEN is this show's curtain: full width at the front of the stage (z 0.60), wound on a roller. In before the show, for the login and the title card, for every
   change of set, from the last note of Act One to the end of the Entr'acte, and from the end of the bows. THE SECOND SCREEN hangs behind Robin's desk (line set 10, z 3.22)
   for the opening only: Robin's own computer. Which picture, how far wound up and how far opened as gauze are pure functions of (scene, second); the idle picture before and
   after the show has a clock of its own (update). What is drawn is in screen-opening.js, screen-changes.js and screen-interval.js.

     const s = build({ THREE, D, plan });  group.add(s.group);  s.setScene(id, t, S);  s.update(dt, running);   // S: show.js sceneAt's own answer (pre, closing, after) */
import { W, H, sm, cl } from './screen-kit.js';
import { idle, login, loginLight, title, desk, TITLE, EVENTS as OPENING } from './screen-opening.js';
import { BITS, changeAt, rollOf, checkBits } from './screen-changes.js';
import { drop, interval, entracte, last, EVENTS as INTERVAL, LAST_EVENTS } from './screen-interval.js';
import { gauze } from '../visiting-show/gauze.js';
const FRONT_Z = 0.60, BACK_Z = 3.22, GAIN = 0.86;              // (GAIN: paper on the screen is not flat white)

export function build({ THREE, D, plan }) {
  const group = new THREE.Group(); group.name = 'double, double: the screens'; group.userData.noCollide = true; const steel = new THREE.MeshStandardMaterial({ color: 0x24262a, roughness: .5, metalness: .7 }), black = new THREE.MeshStandardMaterial({ color: 0x060607, roughness: 1, side: THREE.DoubleSide }), bag = [steel, black];
  /* a cloth x0..x1, y0..y1 at z, with the picture on the part `v` of it; wound up from its foot */
  const cloth = (name, z, [x0, x1, y0, y1], v, open) => {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.MeshBasicMaterial({ map: t, toneMapped: false, side: THREE.DoubleSide }); m.userData.lxSelf = true; m.name = 'double, double: ' + name; m.color.setScalar(GAIN); if (open) gauze(m);
    const U = x => (v[1] - x) / (v[1] - v[0]), V = y => (y - v[2]) / (v[3] - v[2]), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([x1, y0, z, x0, y0, z, x0, y1, z, x1, y1, z], 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1], 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute([U(x1), V(y0), U(x0), V(y0), U(x0), V(y1), U(x1), V(y1)], 2)); geo.setIndex([0, 1, 2, 0, 2, 3]);
    const mesh = new THREE.Mesh(geo, m); mesh.name = name; mesh.renderOrder = open ? 5 : 3; mesh.frustumCulled = false; const holder = new THREE.Group(); holder.name = name; holder.add(mesh); group.add(holder); const tube = (r, y) => { const q = new THREE.Mesh(new THREE.CylinderGeometry(r, r, x1 - x0, 12), steel); q.rotation.z = Math.PI / 2; q.position.set((x0 + x1) / 2, y, z); holder.add(q); bag.push(q.geometry); return q; }, hem = tube(.022, y0), drum = tube(.09, y1 + .1); drum.name = name + ': its roller'; bag.push(geo, m, t);
    const S = { c, g, t, m, mesh, hem, holder, key: '', roll: 0, clear: 0 }; S.setRoll = u => { S.roll = cl(u); const y = y0 + (y1 - y0 - .04) * S.roll, P = geo.attributes.position, T = geo.attributes.uv; P.setY(0, y); P.setY(1, y); T.setY(2, V(y1 - (y - y0))); T.setY(3, V(y1 - (y - y0))); P.needsUpdate = T.needsUpdate = true; hem.position.y = y; mesh.visible = hem.visible = S.roll < .995; if (S.onRoll) S.onRoll(S.roll, y); };
    S.setClear = u => { S.clear = cl(u); if (open) { m.userData.clear.value = S.clear; m.userData.lxSkip = S.clear > .02; } }; S.paint = (key, f) => { if (S.key === key) return; S.key = key; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; f(g); t.needsUpdate = true; api.draws++; }; return S;
  };
  const api = { group, draws: 0, clock: 0, part: null, level: 0, mood: 'off', gain: 1, warnings: [], pieces: {}, flown: [], marks: {}, props: [] };
  const O = (plan.STAGE && plan.STAGE.opening) || { x0: -8.42, x1: 8.42, top: 7.74 }, A = cloth('the front screen', FRONT_Z, [-8.66, 8.66, .03, 8.0], [O.x0 - .04, O.x1 + .04, .04, O.top], true), B = cloth('the second screen: Robin\'s computer', BACK_Z, [-7.0, 7.0, .4, 6.75], [-7.0, 7.0, .4, 6.75], false);
  // the black it is in the middle of, wound up with it
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute([9.0, .02, BACK_Z + .03, -9.0, .02, BACK_Z + .03, -9.0, 8.4, BACK_Z + .03, 9.0, 8.4, BACK_Z + .03], 3)); bg.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1], 3)); bg.setIndex([0, 1, 2, 0, 2, 3]); const bk = new THREE.Mesh(bg, black); bk.name = 'the second screen: its black cloth'; bk.frustumCulled = false; B.holder.add(bk); bag.push(bg);
  B.holder.children.filter(o => /roller/.test(o.name) || o === B.hem).forEach(o => { o.visible = false; }); B.fly = u => { B.up = cl(u); B.holder.position.y = 8.6 * B.up; B.holder.visible = B.up < .995; };   // (it flies, it is not wound)
  const CH = plan.changeLen || plan.changeOf, ent = D.entr, S0 = id => D.scenes.find(s => s.id === id), pro = S0('dd-prologue'), dk = S0('dd-desk'), bows = S0('dd-bows'), I = S0('dd-intermission'), T0 = pro.cues.title;
  const q = (v, n) => Math.round(v * n);
  api.LIFT = { from: 1.0, to: 4.1 };                            // the front screen on Robin at the desk: its threads open first
  api.setScene = (id, t = 0, S = {}) => {
    api.id = id; api.t = t; api.S = S; let roll = 1, clear = 0, part = null, draw = null, level = 0, mood = 'green'; const c = changeAt(D.scenes, CH, id, t);
    if (S.pre !== undefined) { roll = 0; part = 'idle'; level = .6 * (1 - api.off(S.pre)); }
    else if (S.after !== undefined) { roll = 0; part = 'idle'; level = .6 * sm(S.after / 1.5); }
    else if (S.closing !== undefined) { roll = 1 - sm(S.closing / .32); part = 'drop'; level = .7; draw = ['drop' + q(S.closing, 12), g => drop(g, S.closing)]; }   // (like a blade)
    else if (id === 'dd-prologue') { roll = 0; if (t < T0) { const L = loginLight(t); part = 'login'; level = L.level; mood = L.mood; draw = ['login' + q(t, 24), g => login(g, t)]; } else { const u = t - T0; part = 'title'; level = .15 + .55 * sm((u - TITLE.thud + .3) / .4); mood = 'white'; draw = ['title' + q(u, 24), g => title(g, u)]; } }
    else if (id === 'dd-desk') { const u = pro.seconds - T0, L = api.LIFT; roll = sm((t - L.from) / (L.to - L.from)); clear = sm((t - .15) / .9); part = 'title'; mood = 'white'; level = .5 * (1 - roll); draw = ['title' + q(u, 24), g => title(g, u)]; }
    else if (id === 'dd-intermission') { roll = 0; part = 'interval'; level = .65; draw = ['interval' + q(t, 12), g => interval(g, t, I.seconds)]; }
    else if (id === 'dd-a2-entracte') { roll = sm((t - ent.click - .12) / 2.7); clear = sm((t - ent.click + .3) / .7); part = 'entracte'; mood = 'warm'; level = .6 * (1 - roll); draw = ['ent' + q(t, 20), g => entracte(g, t, ent)]; }
    else if (id === 'dd-bows') { const u = t - bows.cues.screen; if (u > 0) { roll = 1 - sm(u / 3.4); part = 'last'; level = .3; draw = ['last0', g => last(g, 0)]; } }
    else if (id === 'dd-last') { roll = 0; part = 'last'; level = .65; draw = ['last' + q(t, 15), g => last(g, t)]; }
    else if (c) { roll = rollOf(c); part = 'change'; mood = 'white'; level = .55 * (1 - roll); const u = Math.min(c.u, c.D); draw = [c.id + q(u, 15), g => BITS[c.id].draw(g, u, c.D)]; }
    api.change = c; api.part = part; api.level = level * api.gain; api.mood = mood; A.setRoll(roll); A.setClear(clear); if (draw && A.mesh.visible) A.paint(draw[0], draw[1]); if (part === 'idle') paintIdle();
    // the second screen: hung ready behind the first one, and up as the band comes in
    const t2 = id === 'dd-desk' ? t : id === 'dd-a1-s1' ? dk.seconds + t : id === 'dd-prologue' ? 0 : -1; B.fly(t2 < 0 ? 1 : id === 'dd-a1-s1' ? sm((t - .45) / 3.05) : 0); api.back = t2 >= 0 && B.holder.visible ? 1 - B.up : 0; if (B.holder.visible) B.paint('desk' + q(t2, 20), g => desk(g, t2)); return true;
  };
  api.off = pre => (pre > -1.6 ? sm((pre + 1.6) / 1.2) : 0);
  const paintIdle = () => { const off = api.S.pre !== undefined ? api.off(api.S.pre) : api.S.after !== undefined ? 1 - sm(api.S.after / 1.5) : 0; A.paint('idle' + q(api.clock, 12) + '|' + q(off, 14), g => idle(g, api.clock, off)); };
  api.update = dt => { api.clock += dt; if (api.part === 'idle' && A.mesh.visible) paintIdle(); };
  /* what the front one throws into the house: { level, color } */
  api.color = () => ({ red: '#ff4a34', green: '#5dff92', white: '#dfe8ff', warm: '#ffd9a0', off: '#5dff92' }[api.mood]);
  /* the computer's noises, as [{ P, what }] on the evening's own seconds */
  api.events = () => { const E = [], P = id => D.byId.get(id).P, put = (P0, L) => { for (const [t, what] of L) if (t >= 0) E.push({ P: P0 + t, what }); }; put(P('dd-prologue'), OPENING.login); put(P('dd-prologue') + T0, OPENING.title); put(P('dd-desk'), OPENING.desk); for (const g of D.segs) if (g.k === 'change' && BITS[g.scene.id]) put(g.t0, BITS[g.scene.id].events); put(D.interval.t0, INTERVAL(I.seconds)); put(P('dd-a2-entracte'), [[ent.click, 'card']]); put(P('dd-last'), LAST_EVENTS); const s1 = S0('dd-a1-s1'); if (s1.cues.stamps) put(P('dd-a1-s1'), [[s1.cues.stamps, 'stamp'], [s1.cues.stamps + .012, 'thud']]); return E.sort((a, b) => a.P - b.P); };
  api.practicals = { 'the screens': { level: 1, setLevel(v) { this.level = v; api.gain = v; A.m.color.setScalar(GAIN * v); B.m.color.setScalar(GAIN * v); } } };
  api.front = A; api.second = B; api.scenes = D.scenes.map(s => s.id); api.sync = () => {}; api.stats = () => ({ tris: 6, draws: (A.mesh.visible ? 2 : 0) + (B.holder.visible ? 2 : 0) });
  api.warm = r => { login(A.g, 34); A.t.needsUpdate = true; desk(B.g, 20); B.t.needsUpdate = true; A.key = B.key = ''; if (r && r.initTexture) { r.initTexture(A.t); r.initTexture(B.t); } };
  /* every picture drawn small, `fps` times a second of its own time: how often the whole of it turns over by a tenth, how bright it is at its worst */
  api.look = (fps = 12) => {
    const s = document.createElement('canvas'); s.width = 48; s.height = 22; const x = s.getContext('2d', { willReadFrequently: true }), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), out = [], L = v => v / 255, run = (name, len, f) => { let lastV = null, ext = null, dir = 0, worst = 0, at = 0, white = 0; const hits = []; for (let t = 0; t < len; t += 1 / fps) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; f(g, t); x.drawImage(c, 0, 0, 48, 22); const d = x.getImageData(0, 0, 48, 22).data; let v = 0, w = 0; for (let i = 0; i < d.length; i += 4) { v += .2126 * L(d[i]) ** 2.2 + .7152 * L(d[i + 1]) ** 2.2 + .0722 * L(d[i + 2]) ** 2.2; if (Math.min(d[i], d[i + 1], d[i + 2]) * GAIN > 244) w++; } v /= d.length / 4; white = Math.max(white, w / (d.length / 4)); if (lastV !== null) { const q = Math.sign(v - lastV); if (q && q !== dir) { if (ext !== null && Math.abs(lastV - ext) > .1) hits.push(t); ext = lastV; dir = q; } } lastV = v; while (hits.length && hits[0] < t - 1) hits.shift(); if (hits.length / 2 > worst) { worst = hits.length / 2; at = t; } } out.push({ name, flashes: worst, at: +at.toFixed(1), white: +white.toFixed(3) }); };
    run('idle', 34, (g, t) => idle(g, t)); run('login', T0, login); run('title', TITLE.len, title); run('desk', dk.seconds + 1, desk); for (const [id, b] of Object.entries(BITS)) run(id, 25, (g, t) => b.draw(g, t, 25)); run('interval', 200, (g, t) => interval(g, t, I.seconds)); run('entracte', ent.click + 3, (g, t) => entracte(g, t, ent)); run('last', 40, last); return out;
  };
  api.check = (o = {}) => { const rows = [], row = (ok, name, note = '') => rows.push({ ok: !!ok, name, note }), b = checkBits(D.scenes, CH); row(!b.length, 'a picture for every change of set, in before anything moves', b.slice(0, 5).join('; ')); const was = [api.id, api.t, api.S], at = (id, t, S) => { api.setScene(id, t, S); return [A.roll, A.clear, B.up]; }; row(at('dd-prologue', 20)[0] === 0 && at('dd-desk', 8)[0] === 1 && B.up === 0 && at('dd-a1-s1', 5)[2] === 1 && A.roll === 1, 'the front screen lifts on the desk, the second on Scene 1'); row(at('dd-a1-s8', S0('dd-a1-s8').seconds, { closing: 1 })[0] === 0 && at('dd-intermission', 400)[0] === 0 && at('dd-a2-s1', 2)[0] === 1, "in from the last note of Act One to the Entr'acte's CLICK"); const e = api.events(), bad = e.filter(x => !(x.P >= 0 && x.P <= D.end)); row(!bad.length, `${e.length} noises, all inside the evening`);
    if (o.full) { const L = api.look(); const f = L.filter(x => x.flashes > 3), w = L.filter(x => x.white > .005); row(!f.length, 'no picture flashes more than three times in a second', f.map(x => `${x.name} ${x.flashes} at ${x.at} s`).join('; ') || `at most ${Math.max(...L.map(x => x.flashes))}`); row(!w.length, 'no picture has any flat white in it', w.map(x => `${x.name} ${(100 * x.white).toFixed(1)} %`).join('; ')); }
    if (was[0]) api.setScene(...was); return { pass: rows.every(r => r.ok), rows, summary: rows.map(r => r.name + (r.note ? ` (${r.note})` : '')).join('; ') }; };
  api.dispose = () => { group.removeFromParent(); bag.forEach(o => o.dispose()); };
  api.setScene(D.scenes[0].id, 0, { pre: -9 }); return api;
}
