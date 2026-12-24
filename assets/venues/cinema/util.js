// THE PERSIMMON's small tools: repeatable random numbers and dates. No three.js, no clock.
export const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; return (h ^ h >>> 13) >>> 0; };
export const rng = seed => { let s = (typeof seed === 'string' ? hash(seed) : seed) >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export const clamp = (x, a, b) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const sum = (L, f = x => x) => { let n = 0; for (const x of L) n += f(x); return n; };
const DAY = /^(\d{4})-(\d{2})-(\d{2})$/, pad = v => String(v).padStart(2, '0');
// a date key read with care → a local Date at noon (so no clock change moves the day), or null when there is no such day
export const dateOf = k => { const m = typeof k === 'string' && DAY.exec(k); if (!m) return null; const d = new Date(+m[1], +m[2] - 1, +m[3], 12); return d.getMonth() === +m[2] - 1 && d.getDate() === +m[3] ? d : null; };
export const keyOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const plusDays = (k, n) => { const d = dateOf(k); return keyOf(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12)); };
export const daysBetween = (a, b) => Math.round((dateOf(b) - dateOf(a)) / 864e5);
export const DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MON = 'January February March April May June July August September October November December'.split(' ');
export const longDay = k => { const d = dateOf(k); return `${DOW[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}`; };
// seconds (or minutes, with { min: 1 }) after midnight → '7:05 pm'; past midnight reads on ('12:40 am')
export const clock12 = (s, o = {}) => { let m = Math.floor(o.min ? s : s / 60 + 1e-6); m = ((m % 1440) + 1440) % 1440; const h = Math.floor(m / 60); return `${h % 12 || 12}:${pad(m % 60)}${o.bare ? '' : h < 12 ? ' am' : ' pm'}`; };
export const money = n => (n < 0 ? '-$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-US');
// the first place a sorted list's key passes v
export const upper = (L, v, f) => { let a = 0, b = L.length; while (a < b) { const m = (a + b) >> 1; if (f(L[m]) <= v) a = m + 1; else b = m; } return a; };
