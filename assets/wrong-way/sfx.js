/* WRONG WAY: THE SOUND EFFECTS (docs/wrong-way-production.md, THE SOUND EFFECTS). The theatre's sound desk: the street, the sea, the bus,
   the riot, the phones and the doors of the script's list, and what covers each change. The sounds are made up by
   tools/wrong-way-sfx.py (assets/audio/wrong-way/sfx/); here is when each is heard and how loud.
     const s = makeSfx({ D, ctx, level, volume });  s.tick(P, playing, dt) each frame;  s.dispose()
   BEDS are loops whose level is a pure function of the show's clock; ONCE cues fire as the clock runs over them (a seek does not set
   them off). Everything goes through the page's own graph for this hall, at the hall's level for where he stands and the show's own
   volume. Under the talk: the recordings speak at about −21 dB; a bed in a scene stays near −43, in a change near −32.
   Files are fetched as the clock comes near them, never before the show is on. */
const S = n => `ww-spoken-act1-scene${n}`, A2 = n => `ww-spoken-act2-${n}`;
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, sm = u => (u = cl(u), u * u * (3 - 2 * u));
/* id: { beds: [[sound, from, to, level, { in, out: the fades, lp: a low-pass in Hz: through a wall }]…], once: [[sound, at, level, { lp }]…] }
   Seconds into the item; a scene's change is 'after:' + its id, seconds into the change (`end`: its last second). */
export const CUES = {
  [S(1)]: { beds: [['tv_laugh', 0, 344, 0.05, { lp: 1900 }], ['traffic_far', 0, 400, 0.05]], once: [['dog', 9.2, 0.1], ['screen_door_open', 117.9, 0.13], ['screen_door_bang', 120.1, 0.3], ['dog', 233, 0.07], ['screen_door_open', 265.8, 0.08], ['freight_train', 254, 0.1], ['recliner', 270.4, 0.12], ['screen_door_open', 337.9, 0.09]] },
  ['after:' + S(1)]: { beds: [['city_night', 0, 60, 0.3, { in: 4 }], ['castors', 6, 45, 0.15]], once: [['screen_door_bang', 0.6, 0.12]] },
  [S(2)]: { beds: [['city_night', 0, 292, 0.075]], once: [['car_by', 2.0, 0.14], ['car_by', 10.0, 0.12], ['car_by', 59.5, 0.09], ['car_by', 97.8, 0.08], ['car_by', 138.5, 0.08], ['bus', 262, 0.34], ['lighter', 283.6, 0.12]] },
  ['after:' + S(2)]: { beds: [['traffic_far', 0, 70, 0.26, { in: 3 }], ['castors', 6, 65, 0.15], ['ballgame', 40, 80, 0.1, { in: 8 }]], once: [['radio_tuning', 14, 0.13], ['dog', 26, 0.1], ['radio_tuning', 33, 0.09], ['dog', 52, 0.07]] },
  [S(3)]: { beds: [['garage_evening', 0, 300, 0.055, { out: 60 }], ['ballgame', 0, 386, 0.035, { lp: 1500 }], ['traffic_far', 0, 390, 0.035]], once: [['lawnmower_stops', 12.5, 0.045, { lp: 1200 }]] },
  ['after:' + S(3)]: { beds: [['jukebox', 3, 70, 0.27, { in: 6, lp: 520 }], ['traffic_far', 0, 40, 0.15], ['castors', 6, 50, 0.14]], once: [['door_heavy_open', 5, 0.14], ['door_heavy_shut', 7, 0.16], ['glasses', 40, 0.06]] },
  [S(4)]: { beds: [['jukebox', 0, 322.8, 0.07, { lp: 2600, out: 0.5 }], ['bar_room', 0, 326, 0.05], ['city_night', 209.7, 213.4, 0.16, { in: 0.5, out: 0.8 }], ['city_night', 317.3, 322.4, 0.2, { in: 0.5, out: 0.7 }], ['ringback', 225.6, 232.6, 0.09, { in: 0.1, out: 0.1 }]], once: [['glasses', 4.5, 0.09], ['till', 57.5, 0.1], ['bar_phone', 179.6, 0.15], ['handset', 183.6, 0.13], ['handset', 194.9, 0.12], ['door_heavy_open', 209.5, 0.16], ['door_heavy_shut', 213.4, 0.17], ['coin', 222.6, 0.13], ['handset', 232.7, 0.13], ['till', 257.2, 0.08], ['door_heavy_open', 317.1, 0.16], ['door_heavy_shut', 322.6, 0.24]] },
  ['after:' + S(4)]: { beds: [['big_building', 16, 80, 0.26, { in: 8 }], ['castors', 9, 68, 0.11]], once: [['door_far', 24, 0.22], ['door_far', 47, 0.14]] },
  [S(5)]: { beds: [['big_building', 0, 377, 0.065]], once: [['paper', 6.4, 0.06], ['paper', 118, 0.05], ['door_far', 295.6, 0.26], ['footsteps', 296.8, 0.2], ['paper', 308.6, 0.09], ['gavel', 330.6, 0.24], ['door_far', 340.6, 0.1]] },
  ['after:' + S(5)]: { beds: [['helicopter', 2, 70, 0.3, { in: 34 }], ['city_night', 10, 70, 0.2, { in: 10 }], ['castors', 6, 55, 0.13], ['siren_far', 40, 70, 0.06, { in: 10 }]], once: [] },
  [S(6)]: { beds: [['news_hum', 0, 304, 0.03, { lp: 2400 }], ['helicopter', 0, 305, 0.06], ['siren_far', 20, 304, 0.055, { in: 40 }], ['crowd_far', 55, 304, 0.08, { in: 100 }]], once: [['glass_far', 39.4, 0.1], ['glass_far', 97, 0.12], ['running', 107.4, 0.16], ['cart', 108.2, 0.13], ['car_alarm', 128, 0.05], ['glass_far', 231.6, 0.16], ['brick', 243.6, 0.42], ['police', 290, 0.17]] },
  ['after:' + S(6)]: { beds: [['helicopter', 0, 9, 0.12, { out: 8 }], ['ballgame', 14, 60, 0.16, { in: 8, lp: 1800 }], ['castors', 6, 45, 0.14], ['crickets', 26, 60, 0.12, { in: 8 }]], once: [['dog', 6, 0.13], ['dog', 11, 0.1]] },
  [S(7)]: { beds: [['crickets', 0, 316, 0.055], ['ceiling_fan', 0, 316, 0.04, { lp: 500 }], ['engine_idle', 227.6, 300.2, 0.085, { in: 1.5, out: 0.4 }]], once: [['car_arrives', 223.6, 0.2], ['horn_twice', 232.9, 0.14], ['horn_once', 254.6, 0.14], ['car_door', 299.0, 0.2], ['car_leaves', 300.2, 0.22]] },
  ['after:' + S(7)]: { beds: [['box_fan', 10, 70, 0.24, { in: 10 }], ['ballgame', 8, 70, 0.14, { in: 8, lp: 1100 }], ['castors', 6, 55, 0.13], ['traffic_far', 0, 70, 0.14]], once: [] },
  [S(8)]: { beds: [['box_fan', 0, 339, 0.075], ['ballgame', 0, 339, 0.03, { lp: 900 }], ['traffic_far', 0, 339, 0.05]], once: [['knock', 159.4 + 1.9, 0.3], ['deadbolt', 167.3, 0.2], ['deadbolt', 203.4, 0.2], ['deadbolt', 244.7, 0.2], ['deadbolt', 249.0, 0.2], ['stairs_down', 249.8, 0.17], ['car_starts', 255.6, 0.12], ['dial', 297.6, 0.13], ['handset', 306.6, 0.13], ['dial', 312.0, 0.13], ['handset', 330.6, 0.12]] },
  ['after:' + S(8)]: { beds: [['sea', 5, 70, 0.32, { in: 8 }], ['castors', 6, 55, 0.12]], once: [['foghorn', 22, 0.24], ['gulls', 34, 0.09], ['foghorn', 52, 0.2]] },
  [S(9)]: { beds: [['sea', 0, 400, 0.095]], once: [['foghorn', 6.5, 0.17], ['foghorn', 198.6, 0.15], ['reel', 184.9, 0.08], ['foghorn', 287, 0.12], ['reel', 310.6, 0.08], ['gulls', 346, 0.07], ['gulls', 366, 0.08], ['lamp_click', 379.0, 0.16]] },
  'act1-end': { beds: [['sea', 0, 7, 0.1, { out: 5 }]], once: [] },
  // the intermission: the house hears a quiet room; whoever stands on the stage hears the crew work
  interval: { beds: [['castors', 42, 58, 0.12], ['castors', 78, 112, 0.12], ['castors', 150, 184, 0.13], ['castors', 336, 446, 0.13]], once: [['car_door', 331, 0.12], ['car_door', 183, 0.1]] },
  [A2('scene1')]: { beds: [], once: [['key_and_door', 1.6, 0.24], ['lamp_click', 8.0, 0.16]] },
  [A2('reset3')]: { beds: [['helicopter', 2, 21.6, 0.06, { in: 5, out: 4, lp: 420 }], ['siren_far', 6, 21.6, 0.05, { in: 5, out: 4, lp: 900 }]], once: [] },
  'ww-06': { beds: [], once: [['deadbolt', 135.2, 0.22]] },
};
export const keyOf = seg => seg.k === 'item' ? seg.item.id : seg.k === 'change' ? 'after:' + seg.from.id : seg.k === 'close' ? 'act1-end' : seg.k === 'interval' ? 'interval' : null;
// how loud a bed is, t seconds into its segment (pure)
export const bedAt = ([, a, z, g, o = {}], t) => t < a || t > z ? 0 : g * sm((t - a) / (o.in ?? 1.5)) * sm((z - t) / (o.out ?? 1.5));
// every bed wanted at P: { sound|lp: level }. Where one segment hands a sound on to the next, neither end of it fades: it is carried over
export function bedsAt(D, P, at) {
  const o = {}; if (P < 0) return o; const { seg, t } = at(D, P), C = CUES[keyOf(seg)]; if (!C) return o; const has = (s, n, w) => { const c = s && CUES[keyOf(s)]; return c && c.beds.find(b => b[0] === n && (w === 'first' ? b[1] <= 4 : b[2] >= s.dur - 2)); };
  for (const b of C.beds) { const [n, a, z, g, q = {}] = b, before = a <= 0.01 && has(D.segs[seg.i - 1], n, 'last'), after = z >= seg.dur - 2 && has(D.segs[seg.i + 1], n, 'first'); let v = bedAt([n, before ? -99 : a, after ? 1e9 : z, g, q], t), lp = q.lp || 12000; if (before) { const u = sm(t / 4); v += (before[3] - g) * (1 - u); lp = lp * u + (before[4] && before[4].lp || 12000) * (1 - u); } if (v > 5e-4) { const k = o[n]; if (!k || k.v < v) o[n] = { v, lp }; } }
  return o;
}
export function makeSfx(host) {
  const { D } = host, base = new URL('../audio/wrong-way/sfx/', import.meta.url).href, api = { live: new Map(), shots: [], fired: [], index: null, requests: [], heard: 0, get out() { return G && G.out; } }; let last = null, G = null, dead = false; const files = new Map();
  const at = (_, P) => { let lo = 0, hi = D.segs.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (D.segs[m].t0 <= P + 1e-9) lo = m; else hi = m - 1; } const seg = D.segs[lo]; return { seg, t: Math.min(P - seg.t0, seg.dur) }; };
  const need = n => { let f = files.get(n); if (f) return f; f = { b: null }; files.set(n, f); const u = base + n + '.mp3'; api.requests.push(u); fetch(u).then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error('HTTP ' + r.status))).then(a => G.ctx.decodeAudioData(a)).then(b => { f.b = b; }, e => { f.bad = true; console.warn('wrong way: a sound —', n, e && e.message || e); }); return f; };
  const quiet = now => { for (const [n, l] of api.live) { l.g.gain.setTargetAtTime(0, now, 0.12); try { l.s.stop(now + 0.8); } catch (e) { /* stopped */ } api.live.delete(n); } for (const s of api.shots) { s.g.gain.setTargetAtTime(0, now, 0.08); try { s.s.stop(now + 0.5); } catch (e) { /* stopped */ } } api.shots.length = 0; };
  api.tick = (P, playing) => {
    if (dead) return; const lv = playing ? host.level(G ? G.routed : false) * host.volume() : 0;
    if (!playing || lv < 5e-4) { if (G && (api.live.size || api.shots.length)) quiet(G.ctx.currentTime); last = null; return; }
    if (!G || G.ctx.state === 'closed') { const c = host.ctx(); if (!c) return; G = { ...c, out: c.ctx.createGain() }; G.out.gain.value = 0; G.out.connect(c.input); fetch(base + 'index.json').then(r => r.json()).then(j => { api.index = j.sounds; }, () => { api.index = {}; }); }
    if (!api.index) return; const now = G.ctx.currentTime, { seg, t } = at(D, P); if (Math.abs(G.out.gain.value - lv) > 0.002) G.out.gain.setTargetAtTime(lv, now, 0.05);
    const nx = D.segs[seg.i + 1]; for (const [s, t1] of [[seg, t], [nx, nx ? P - nx.t0 : 0]]) { const C = s && CUES[keyOf(s)]; if (!C) continue; for (const b of C.beds) if (t1 > b[1] - 12 && t1 < b[2]) need(b[0]); for (const q of C.once) if (t1 > q[1] - 12 && t1 < q[1] + 1) need(q[0]); }
    const want = bedsAt(D, P, at);
    for (const n in want) { const f = files.get(n), d = api.index[n]; if (!f || !f.b || !d) continue; let l = api.live.get(n); if (!l) { const s = G.ctx.createBufferSource(), q = G.ctx.createBiquadFilter(), g = G.ctx.createGain(); s.buffer = f.b; s.loop = true; s.loopStart = 0.15; s.loopEnd = 0.15 + d[0]; q.type = 'lowpass'; q.frequency.value = want[n].lp; q.Q.value = 0.3; g.gain.value = 0; s.connect(q); q.connect(g); g.connect(G.out); s.start(now, 0.15 + (P * 7.3) % (d[0] * 0.98)); l = { s, q, g }; api.live.set(n, l); } if (Math.abs(l.g.gain.value - want[n].v) > 4e-4) l.g.gain.setTargetAtTime(want[n].v, now, 0.1); if (Math.abs(l.q.frequency.value - want[n].lp) > 20) l.q.frequency.setTargetAtTime(want[n].lp, now, 0.2); }
    for (const [n, l] of api.live) if (!want[n]) { l.g.gain.setTargetAtTime(0, now, 0.15); l.s.stop(now + 1); api.live.delete(n); }
    if (last !== null && P > last && P - last < 1) for (const s of D.segs) { if (s.t0 > P) break; if (s.t0 + s.dur < last) continue; const C = CUES[keyOf(s)]; if (C) for (const [n, q, g, o = {}] of C.once) { const p = s.t0 + q; if (p > last && p <= P) { const f = files.get(n); api.fired.push([n, +p.toFixed(1), !!(f && f.b)]); if (api.fired.length > 60) api.fired.shift(); if (!f || !f.b) continue; const b = G.ctx.createBufferSource(), k = G.ctx.createGain(), lp = G.ctx.createBiquadFilter(); b.buffer = f.b; k.gain.value = g; lp.type = 'lowpass'; lp.frequency.value = o.lp || 14000; b.connect(lp); lp.connect(k); k.connect(G.out); b.start(); const e = { s: b, g: k }; api.shots.push(e); api.heard++; b.onended = () => { const i = api.shots.indexOf(e); if (i >= 0) api.shots.splice(i, 1); k.disconnect(); }; } } }
    last = P;
  };
  /* THE CHECK: every cue names a sound there is and lies inside its item, no bed is loud enough to fight the talk, every change is covered */
  api.check = async () => {
    const bad = [], J = api.index || (await (await fetch(base + 'index.json')).json()).sounds; let n = 0, loud = 0; const segs = new Map(D.segs.map(s => [keyOf(s), s]));
    for (const [k, C] of Object.entries(CUES)) { const s = segs.get(k); if (!s) { bad.push('no such item: ' + k); continue; } const talk = s.k === 'item'; for (const b of C.beds) { n++; if (!J[b[0]] || !J[b[0]][1]) bad.push(`${k}: no loop ${b[0]}`); if (b[1] > s.dur) bad.push(`${k}: ${b[0]} from ${b[1]} s is past its end`); if (talk && b[3] > 0.1 && b[2] - b[1] > 8) bad.push(`${k}: ${b[0]} at ${b[3]} under the talk`); if (talk) loud = Math.max(loud, b[2] - b[1] > 8 ? b[3] : 0); } for (const q of C.once) { n++; if (!J[q[0]] || J[q[0]][1]) bad.push(`${k}: no sound ${q[0]}`); if (q[1] > s.dur || q[1] < 0) bad.push(`${k}: ${q[0]} at ${q[1]} s is outside it`); } }
    for (const s of D.segs) if (s.k === 'change') { let least = 1; for (let t = s.dur * 0.35; t < s.dur * 0.9; t += 1) { const w = bedsAt(D, s.t0 + t, at); least = Math.min(least, Math.max(0, ...Object.values(w).map(q => q.v))); } if (least < 0.08) bad.push(`the change after ${s.from.id} falls silent`); }
    return { pass: !bad.length, fails: bad, cues: n, sounds: Object.keys(J).length, loudest: loud };
  };
  api.dispose = () => { dead = true; if (G) { quiet(G.ctx.currentTime); const o = G.out; o.gain.setTargetAtTime(0, G.ctx.currentTime, 0.05); letGo(o); } files.clear(); };
  const letGo = o => { const s = G.ctx.createConstantSource ? G.ctx.createConstantSource() : null; if (!s) return o.disconnect(); s.onended = () => o.disconnect(); s.start(); s.stop(G.ctx.currentTime + 1); };   // (the graph let go once it is silent, on the sound's own clock)
  return api;
}
