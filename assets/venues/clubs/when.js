// DATES, CLOCKS AND CHANCE for the two clubs. Pure: nothing here reads the time. A night belongs to the date it starts on, so its seconds after midnight may run
// past 86400 (a Friday's late show ends on Saturday morning).
export const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
export const rng = seed => { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export const DAY = 86400, H = 3600, M = 60;
const utc = k => Date.UTC(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10));
export const isDate = k => typeof k === 'string' && /^\d{4}-\d\d-\d\d$/.test(k) && Number.isFinite(utc(k)) && new Date(utc(k)).toISOString().slice(0, 10) === k;
export const plus = (k, n) => new Date(utc(k) + n * DAY * 1000).toISOString().slice(0, 10);
export const dow = k => new Date(utc(k)).getUTCDay();                       // 0 Sunday … 6 Saturday
export const daysBetween = (a, b) => Math.round((utc(b) - utc(a)) / DAY / 1000);
export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const words = k => `${DAYS[dow(k)]} ${+k.slice(8)} ${MONTHS[+k.slice(5, 7) - 1]}`;
export const clock12 = s => { const m = ((Math.floor(s / 60) % 1440) + 1440) % 1440, h = Math.floor(m / 60); return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };
export const clockShort = s => clock12(s).replace(':00', '');
// the small hours belong to the night before: which night is on at second t of a date, and how far into it
export const nightAt = (date, t) => t < 6 * H ? { date: plus(date, -1), t: t + DAY } : { date, t };
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, u) => a + (b - a) * u, smooth = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
export const pickBy = (L, r) => { let t = 0; for (const q of L) t += q[1]; let x = r() * t; for (const q of L) if ((x -= q[1]) <= 0) return q[0]; return L[L.length - 1][0]; };
export const shuffle = (L, r) => { const a = L.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// both clubs shut on these; the year's slow and busy weeks
export const SHUT = new Set(['12-24', '12-25']);
export function season(k) { const md = k.slice(5), m = +md.slice(0, 2); if (md >= '12-26' || md === '01-01') return 1.12; return [0.9, 0.94, 1, 1.02, 1, 0.97, 0.94, 0.92, 0.99, 1.04, 1.03, 1.05][m - 1]; }
