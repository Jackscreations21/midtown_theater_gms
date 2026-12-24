// THE STAFF: what the plan needs of an attraction's module (docs/trapdoor/floor-module.md), as plain data. No three.js.
const r2 = v => Math.round(v * 100) / 100;
export function floorOf(R) {
  const post = p => ({ id: String(p.id), role: String(p.role), at: p.at.map(r2), yaw: r2(p.yaw || 0), pose: typeof p.pose === 'string' ? p.pose : 'reach', own: typeof p.pose === 'function', y: p.y || 0, task: String(p.task || ''), when: p.when || 'open', route: p.route && p.route.length > 1 ? p.route.map(q => q.map(r2)) : null, stop: p.stop || 20, bench: p.bench ? { at: p.bench.at.map(r2), yaw: r2(p.bench.yaw || 0), pose: p.bench.pose || 'reach' } : null });
  return { solids: (R.solids || []).filter(b => b[3] > 0.35 && b[2] < 1.7).map(b => b.map(r2)), walk: (R.walk || []).map(w => ({ rect: w.rect.map(r2), y0: r2(w.y ?? w.y0), y1: r2(w.y ?? w.y1), axis: w.axis || 'x' })).filter(w => Math.min(w.y0, w.y1) < 0.6), posts: (R.staffPosts || []).map(post), stations: (R.stations || []).filter(s => s.at).map(s => [String(s.id), String(s.kind || ''), r2(s.at[0]), r2(s.at[1]), r2(s.yaw || 0)]) };
}
// the courtyard's ground for the kart crew's own walks: its walls and barriers, and the twenty karts in their bays
export const yardLevel = (F, bays) => ({ y: -0.66, boxes: F.solids.concat(bays.map(b => [b.x - 0.72, b.x + 0.72, 0, 0.8, b.z - 0.95, b.z + 0.95])), walk: F.walk, shut: [], front: () => 46.72 });
export const sign = F => { let h = 2166136261; const s = JSON.stringify([F.solids, F.posts, F.walk]); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
