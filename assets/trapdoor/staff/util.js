// THE STAFF: small helpers. No three.js.
export const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
export const rng = seed => { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export const clock12 = s => { const m = ((Math.floor(s / 60) % 1440) + 1440) % 1440, h = Math.floor(m / 60); return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };
export const LEVELS = ['b1', 'f1', 'f2', 'f3', 'f4', 'f5', 'yard'], LEVEL = { b1: 0, f1: 1, f2: 2, f3: 3, f4: 4, f5: 5, yard: 6 }, YD = LEVEL.yard;      // YD: the courtyard, a grid of its own
export const PLACE = ['underground', '1st floor', '2nd floor', '3rd floor', '4th floor', '5th floor', 'courtyard'];
