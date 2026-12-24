// THE COUNTERS: lanes of people, each served in turn. Pure. A counter is asked in the order people reach it: join(t) finds the shortest lane that is not full,
// and since everybody ahead is already known, that person's whole time there is known at once: when they move up, are served, and are done.
//   const C = new Counter({ lanes: 3, slots: 5, last })      last: nobody is served who would not be done by then
//   C.join(t, dur, lane?) → { lane, slot, at: [[t, slot], …], start, end } or null (the lanes full, or too late: they do not queue)
export const STEP_UP = 1.1;                                   // s to move up one place, and to reach the counter
export class Counter {
  constructor({ lanes, slots, last = Infinity, from = -Infinity }) { this.last = last; this.from = from; this.slots = slots; this.L = Array.from({ length: lanes }, () => ({ v: [] })); this.served = 0; this.turned = 0; this.longest = 0; }
  waiting(k, t) { let n = 0; for (const v of this.L[k].v) if (v.end + 0.3 > t && v.at[0][0] <= t) n++; return n; }
  join(t, dur, only) {
    let k = -1, bn = Infinity, be = Infinity; for (let i = 0; i < this.L.length; i++) { if (only !== undefined && only !== i) continue; const n = this.waiting(i, t), e = this.L[i].v.reduce((m, v) => v.at[0][0] <= t ? Math.max(m, v.end) : m, -Infinity); if (n < bn || (n === bn && e < be)) { bn = n; k = i; be = e; } }
    if (k < 0 || bn >= this.slots) { this.turned++; return null; } const L = this.L[k].v; let q = L.length; while (q > 0 && L[q - 1].at[0][0] > t) q--; const next = L[q], ahead = L.slice(q - bn, q);      // (asked out of turn: somebody known to come later must not find them still there)
    // each time the front one goes, the rest move up one, the nearest first
    const at = [[t, bn]]; ahead.forEach((v, i) => at.push([Math.max(v.end + 0.5 + 0.45 * (bn - 1 - i), at[at.length - 1][0] + STEP_UP), bn - 1 - i]));
    const start = Math.max(this.from, at[at.length - 1][0] + STEP_UP), end = start + dur; if (end > this.last || (next && end + 1.5 > next.at[0][0])) { this.turned++; return null; }
    const v = { lane: k, slot: bn, at, start, end }; L.splice(q, 0, v); this.served++; this.longest = Math.max(this.longest, bn + 1); return v;
  }
  // what the server of lane k is doing at t: → the one being served, or null
  now(k, t) { for (const v of this.L[k].v) { if (v.start > t) return null; if (t < v.end) return v; } return null; }
  get clear() { return Math.max(-Infinity, ...this.L.map(l => l.v.length ? l.v[l.v.length - 1].end : -Infinity)); }
}
