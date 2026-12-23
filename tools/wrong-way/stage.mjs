// WRONG WAY: the blocking's little language → the scenes of assets/wrong-way-choreo.json. A scene is written as calls on `b`, timed
// by the spoken index (b.l(7) is line 7's start, b.e(7) its end) or, in Act Two, by the script's seconds; places are marks by name.
import fs from 'fs';
import { BAND_MOVES, place, WHO, compilePath, pathAt } from '../../assets/wrong-way/company.js';
import { MOVES } from './moves.mjs';
const ROOT = new URL('../../', import.meta.url), J = f => JSON.parse(fs.readFileSync(new URL(f, ROOT)));
export const SHOW = J('assets/wrong-way-show.json'), INDEX = J('assets/wrong-way-spoken-index.json').clips;
export const ITEMS = SHOW.acts.flatMap(a => a.items), LEN = Object.fromEntries(ITEMS.map(i => [i.id, i.seconds]));
export const clipOf = id => id.replace('ww-spoken-', '');
export const deg = d => +((d - 180) * Math.PI / 180).toFixed(4);          // a facing said as the house sees it: 0 the house, 90 stage LEFT, −90 stage right, 180 upstage → the marks' ry
const WALK = 1.12, r2 = v => +v.toFixed(2);
// how small they keep it when they speak: 's' the head, 't' a hand as well, '' nothing
const TALK = { young: 's', older: '', cal: 't', ray: 't', walt: 's', kenny: 't', lyle: 's', gil: 's', brett: 't', okafor: 's', judge: 's', lupe: 't', dee: 's' };
export function scene(marks, id, fn, seconds = LEN[id]) {
  const IX = INDEX[clipOf(id)] ? INDEX[clipOf(id)].index : [], A = {}, out = { seconds, cast: {}, lines: [], holds: [], rests: [], notes: [] }, talk = { ...TALK }, addr = {}, quiet = [], dog = { path: [], track: [] }, still = [];
  const dur = i => { const l = IX[i], n = IX[i + 1], own = l.text.replace(/\s+/g, ' ').length / 15 + 0.35; return Math.min(own + (l.text.match(/ {2}/g) || []).length, (n ? n.t : seconds) - l.t - 0.15); };
  const get = w => A[w] || (A[w] = { path: [], pose: [], acts: [], look: [] });
  const last = w => { const p = get(w).path; return p[p.length - 1]; };
  const cp = (w, rows = get(w).path) => { const c = compilePath(marks, id, rows); if (c.miss.length) throw new Error(`${id} ${w}: no mark ${c.miss.join(', ')}`); return c; };
  const b = {
    id, seconds, IX, deg,
    l: (i, d = 0) => IX[i].t + d, e: (i, d = 0) => IX[i].t + dur(i) + d,
    on(w, mark, pose = 'stand', o = {}) { get(w).path.push([null, 0, mark, face(o)]); b.pose(w, 0, pose); return b; },
    off(w, mark) { get(w).path.push([null, 0, mark, { off: 1 }]); b.pose(w, 0, 'stand'); return b; },
    // she leaves at t for a place, and takes up `pose` as she gets there; o: { by (arrive at), v (via), f (facing, degrees), off, speed, walk (what her arms do on the way) }
    go(w, t, mark, pose = 'stand', o = {}) {
      const P = get(w).path, row = [r2(t), 0, mark, { ...face(o), ...(o.v ? { v: o.v } : {}), ...(o.off ? { off: 1 } : {}) }]; P.push(row);
      const c = cp(w), s = c.P[c.P.length - 1], prev = c.P[c.P.length - 2]; if (prev && t < prev.arrive - 1e-6) throw new Error(`${id} ${w}: leaves at ${t} before she arrives (${prev.arrive})`);
      row[1] = r2(o.by ?? t + Math.max(0.6, s.len / (o.speed || WALK) + 0.5));
      const wasSeat = prev && prev.seat !== null; b.pose(w, t - (wasSeat ? 0.6 : 0.25), o.walk || 'stand'); if (!o.off) b.pose(w, row[1] - (s.seat !== null ? 0.35 : 0.1), pose); return b;
    },
    turn(w, t, d, pose) { get(w).path.push([r2(t), r2(t + 0.8), null, { f: typeof d === 'number' ? deg(d) : toward(w, d, t) }]); if (pose) b.pose(w, t, pose); return b; },
    exit(w, t, via, off, o = {}) { if (via) b.go(w, t, via, 'stand', o); const p = last(w); b.go(w, via ? p[1] : t, off, 'stand', { ...o, v: undefined, off: 1 }); return b; },
    enter(w, by, mark, pose, o = {}) { const p = last(w), c = compilePath(marks, id, [p, [0, 0, mark, face(o)].map((x, i) => i === 3 && o.v ? { ...x, v: o.v } : x)]); if (c.miss.length) throw new Error(`${id} ${w}: no mark ${c.miss.join(', ')}`); const len = c.P[1].len; return b.go(w, Math.max(p[1], by - len / (o.speed || WALK) - 0.5), mark, pose, { ...o, by }); },
    pose(w, t, p) { get(w).pose.push([r2(t), p]); return b; },
    do(w, t, m, d) { const mv = MOVES['ww-' + m]; if (!mv) throw new Error('no move ' + m); get(w).acts.push([r2(t), r2(t + (d ?? mv.counts / 2)), m, d && !mv.loop ? +(mv.counts / 2 / d).toFixed(3) : 1]); return b; },
    look(w, t, at) { get(w).look.push([r2(t), at]); return b; },
    to(i, w) { addr[i] = w; return b; }, talk(w, k) { talk[w] = k; return b; }, quiet(...i) { quiet.push(...i); return b; },
    // stillness: nobody's head follows the talk between these times
    still(t0, t1) { still.push([t0, t1]); return b; },
    hold(prop, w, t0, t1 = seconds, hand = 'R') { out.holds.push([prop, w, r2(t0), r2(t1), hand]); return b; }, rest(prop, mark, t0, t1 = seconds) { out.rests.push([prop, mark, r2(t0), r2(t1)]); return b; },
    note(t, s) { out.notes.push([r2(t), s]); return b; },
    dogOn(mark, act) { dog.path.push([null, 0, mark, {}]); dog.track.push([0, act]); return b; }, dog(t, act) { dog.track.push([r2(t), act]); return b; },
    dogGo(t, mark, act, o = {}) { const row = [r2(t), 0, mark, face(o)]; dog.path.push(row); const c = compilePath(marks, id, dog.path); if (c.miss.length) throw new Error(id + ' dog ' + c.miss); row[1] = r2(o.by ?? t + Math.max(0.6, c.P[c.P.length - 1].len / 0.9 + 0.3)); dog.track.push([r2(t), 'walk'], [row[1], act]); return b; },
    at(w, t) { return pathAt(cp(w), t); }, end: w => last(w)[1],
  };
  const face = o => o.f === undefined ? {} : { f: typeof o.f === 'number' ? deg(o.f) : o.f.rad };
  const toward = (w, d, t) => { const me = pathAt(cp(w), t), q = A[d] ? pathAt(cp(d), t) : place(marks, id, d); if (!q) throw new Error(`${id} ${w}: turn to ${d}?`); return +Math.atan2(q.x - me.x, q.z - me.z).toFixed(4); };
  fn(b);
  // the lines: who says what to whom, and that somebody is there to say it
  const spk = IX.map(l => WHO[l.who] || 'tv');
  IX.forEach((l, i) => { let to = addr[i]; if (!to) { for (let k = i - 1; k >= 0 && !to; k--) if (spk[k] !== spk[i] && spk[k] !== 'tv') to = spk[k]; if (!to) to = spk.slice(i + 1).find(s => s !== spk[i] && s !== 'tv') || null; } out.lines.push([r2(l.t), r2(l.t + dur(i)), spk[i], to]); });
  // each body's track: the pose of the moment, the way she speaks in it, a piece of business over it, and where she looks
  for (const [w, a] of Object.entries(A)) {
    a.path.sort((p, q) => (p[0] ?? -1) - (q[0] ?? -1)); a.pose.sort((p, q) => p[0] - q[0]); a.look.sort((p, q) => p[0] - q[0]);
    const cut = new Set([0]), mine = out.lines.map((l, i) => [...l, i]).filter(l => l[2] === w && talk[w] && !quiet.includes(l[4]));
    for (const p of a.pose) cut.add(p[0]); for (const x of a.acts) { cut.add(x[0]); cut.add(x[1]); } for (const l of mine) { cut.add(l[0]); cut.add(l[1]); }
    const auto = t => { let v = null; for (const [t0, x] of a.look) if (t0 <= t) v = x; return v; }, isStill = t => still.some(s => t >= s[0] && t < s[1]);
    for (const l of a.look) cut.add(l[0]); for (const s of still) cut.add(r2(s[0]));
    for (const l of out.lines) if (auto(l[0] + 0.01) === 'auto' && l[2] !== 'tv') cut.add(r2(l[0] + (l[2] === w ? 0 : 0.35)));
    const T = [...cut].filter(t => t >= 0 && t < seconds + 0.01).sort((x, y) => x - y), tr = []; let memo = null;
    for (const t of T) {
      const act = a.acts.filter(x => t >= x[0] && t < x[1]).pop(); let ps = 'stand'; for (const p of a.pose) if (p[0] <= t) ps = p[1];
      const sp = mine.find(l => t >= l[0] && t < l[1]); let m = act ? act[2] : ps, sd = act ? act[3] : 1; if (!act && sp && MOVES[`ww-${ps}~${talk[w]}`]) m = `${ps}~${talk[w]}`;
      let lk = auto(t); if (lk === 'auto') { if (!isStill(t)) { const cur = out.lines.filter(l => l[2] !== 'tv' && t >= l[0] + (l[2] === w ? 0 : 0.34)).pop(); memo = cur ? (cur[2] === w ? cur[3] : cur[2]) : null; } lk = memo; } else memo = lk;
      if (lk === w || lk === 'none') lk = null;
      const band = m.startsWith('band:') ? m.split(':') : null, e = [t, band ? band[1] : 'ww-' + m, lk, band ? +(band[2] || 1) : sd]; const q = tr[tr.length - 1];
      if (q && q[1] === e[1] && q[2] === e[2] && q[3] === e[3] && !(act && act[0] === t)) continue;
      if (q && t - q[0] < 0.12) tr.pop(); tr.push(e);
    }
    for (const e of tr) if (!MOVES[e[1]] && !BAND_MOVES.includes(e[1])) throw new Error(`${id} ${w}: no move ${e[1]}`);
    out.cast[w] = { path: a.path.map(p => p[3] && Object.keys(p[3]).length ? p : p.slice(0, 3)), track: tr.map(e => e[3] !== 1 ? e : e[2] ? e.slice(0, 3) : e.slice(0, 2)) };
  }
  if (dog.path.length) { dog.track.sort((p, q) => p[0] - q[0]); out.dog = dog; }
  if (!out.notes.length) delete out.notes; return out;
}
