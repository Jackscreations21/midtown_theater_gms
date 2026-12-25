// DATES, CLOCK TIMES AND SEEDED NUMBERS for the road (tours and filmings). Pure; no Date.now, no Math.random.
const two = n => String(n).padStart(2, '0');
export const dateOf = k => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(k || ''); if (!m) return null; const d = new Date(+m[1], +m[2] - 1, +m[3], 12); return d.getMonth() === +m[2] - 1 ? d : null; };
export const keyOf = d => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
export const plusDays = (k, n) => { const d = dateOf(k); d.setDate(d.getDate() + n); return keyOf(d); };
export const daysFrom = (a, b) => Math.round((dateOf(b) - dateOf(a)) / 864e5);
export const clock12 = s => { const m = Math.floor(s / 60) % 1440, h = Math.floor(m / 60); return `${h % 12 || 12}:${two(m % 60)} ${h < 12 ? 'am' : 'pm'}`; };
export function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; return (h >>> 0) / 4294967296; }
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, k) => a + (b - a) * k, smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
