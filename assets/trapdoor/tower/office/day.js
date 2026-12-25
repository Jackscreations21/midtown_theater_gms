// THE OFFICE'S DAY: who comes in, at which desk, what they get up to do and when they go; and the courier. Pure: the date and what he has bought decide it all, and the
// hours are the ones the books pay for (assets/money/online/books.js), so who is at a desk is who is on the wages. docs/trapdoor/office.md.
//   const Y = makeOfficeDay(P)        P: plan.js's layout
//   Y.day(key, biz) → { staff: [{ who, biz, n, desk, a, z, todo: [{ a, b, to, pose }] }], courier: { a, z } | null, parcels(t) → boxes waiting }
//   Y.at(p, t, out) → where one of them is between coming in and going (the lift is life.js's), or null       biz: [{ id, heads, hours (a week), from }]
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; return (h >>> 0) / 4294967296; }, H = 3600, V = 1.15;
const len = L => { let n = 0; for (let i = 1; i < L.length; i++) n += Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); return n; };
export const along = (L, d, o) => { let i = 1, l = 0; for (; i < L.length; i++) { l = Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); if (d <= l || i === L.length - 1) break; d -= l; } const a = L[i - 1], b = L[i], k = l ? Math.min(1, d / l) : 1; o.x = a[0] + (b[0] - a[0]) * k; o.z = a[1] + (b[1] - a[1]) * k; if (l > 1e-6) o.yaw = Math.atan2(b[0] - a[0], b[1] - a[1]); return o; };
export function makeOfficeDay(P) {
  const memo = new Map();
  function day(key, biz) {
    const on = biz.filter(b => b.from < key), k = key + '|' + on.map(b => b.id + b.hours).join(); if (memo.has(k)) return memo.get(k); if (memo.size > 6) memo.clear();
    const wd = new Date(key + 'T12:00').getDay(), staff = [], M = P.rooms.meet[0]; let courier = null;
    if (wd > 0 && wd < 6) { let n = 0; for (const b of on) for (let i = 0; i < b.heads; i++) { const who = `of-${b.id}-${i}`, h = x => hash(`${who}|${key}|${x}`), each = Math.max(1.5, b.hours / 5 / b.heads), a = b.id === 'video-channel' ? (8.7 + 0.2 * h('a')) * H : (8.55 + 0.9 * h('a')) * H, z = Math.min(18.2 * H, a + Math.min(8.5, each + (each > 5 ? 0.6 : 0)) * H), m = P.desks.length, todo = []; if (n > m || n === m && !P.part) break; let D = n === m ? P.front0 : P.desks[(n * 5 + 2) % m]; while (staff.some(s => s.desk === D)) D = P.desks[(D.i + 1) % m]; n++;      // (more people than desks: they are at his other office)
     
      const add = (t, min, to, pose) => { const s = { a: t, b: t + min * 60, to, pose }, w = len(P.way(D, to)) / V + 25; if (s.a - w < a + 60 || s.b + w > z || todo.some(q => s.a - w * 2 < q.b && q.a < s.b + w * 2)) return; todo.push(s); };
      // the studio has its own hours, so nobody meets there: videos first thing and, when there are many, at a quarter past two; lessons at ten, or at one when somebody is there all day
      if (M && wd === 1 && each > 3.5 && n <= M.seats.length) add(10 * H, 20, M.seats[n - 1]); if (b.id === 'video-channel' && (b.hours >= 30 || wd === 2 || (wd === 4 && b.hours >= 15))) for (const [t, m] of [[9.4 * H, 32], [14.25 * H, 35]]) add(t, m, i ? P.spots.camera : P.spots.present); if (b.id === 'online-lessons' && wd !== 1) add((each < 6 ? 10.15 : 13) * H, 40, P.spots.dance);
      if (b.id === 'online-shop') { if (each > 3.5) add((wd === 1 ? 10.6 : 9.9) * H + i * 300, 45, P.spots.pack[i]); else add(a + 0.3 * H, 40, P.spots.pack[i]); if (each > 4) add(14.2 * H + i * 400, 60, P.spots.pack[i]); } add((9.6 + h('k')) * H, 3 + 2 * h('k2'), P.spots.kitchen[n % 2]); if (each > 5) add((15.2 + 0.7 * h('k3')) * H, 4, P.spots.kitchen[(n + 1) % 2]); todo.sort((p, q) => p.a - q.a); staff.push({ who, biz: b.id, n, desk: D, a, z, talks: h('talk') < 0.25, todo }); }
      if (on.some(b => b.id === 'online-shop')) courier = { a: 15.6 * H + hash(key + 'courier') * 0.5 * H }; }
    // two people never want one cup or one spot: whoever is second stays at the desk
    for (const p of staff) p.todo = p.todo.filter(q => !staff.some(s => s.n < p.n && s.todo.some(u => u.to === q.to && u.a < q.b + 20 && q.a < u.b + 20))); if (courier) courier.z = courier.a + 420;
    const packs = staff.flatMap(s => s.todo.filter(q => P.spots.pack.includes(q.to))), all = packs.reduce((x, q) => x + q.b - q.a, 0), most = P.part ? 6 : 12, D = { key, staff, courier, parcels: t => { if (!all || (courier && t > courier.a + 330)) return 0; const w = packs.reduce((x, q) => x + Math.max(0, Math.min(t, q.b) - q.a), 0); return Math.floor(most * w / all); } }; memo.set(k, D); return D;
  }
  // at the desk, or on the way to something, at it, on the way back
  function at(p, t, o) {
    o.d = o.since = 0; for (const q of p.todo) { const L = p._w?.get(q) || (() => { const w = P.way(p.desk, q.to); (p._w ??= new Map()).set(q, w); w.len = len(w); return w; })(), w = L.len / V; if (t < q.a - w || t > q.b + w) continue; if (t < q.a || t > q.b) { const back = t > q.b, d = back ? L.len - (t - q.b) * V : (t - q.a + w) * V; along(L, d, o); if (back) o.yaw += Math.PI; o.pose = 'walk'; o.d = back ? L.len - d : d; o.y = 0; return o; } o.x = q.to.at[0]; o.z = q.to.at[1]; o.yaw = q.to.yaw; o.y = q.to.sit ? 0.47 : 0; o.pose = q.pose || q.to.pose; o.since = t - q.a; return o; }
    o.x = p.desk.seat[0]; o.z = p.desk.seat[1]; o.yaw = p.desk.yaw; o.y = p.desk.stand ? 0 : 0.47; if (p.desk.stand) { o.pose = Math.floor(t / 41) % 3 ? 'stand' : 'work'; return o; } const m = Math.floor(t / 97 + p.n * 3) % 9; o.pose = m === 0 && p.talks ? 'sit-talk' : m === 4 ? 'sit' : 'drive'; return o;
  }
  return { day, at };
}
