// TEN-PIN SCORING. Pure: no three, no clock. A card is { name, frames: [[pins, …] × 10] }; a match is several cards taking turns.
// Pins are told by the mask of what is still standing (bit i = pin i + 1), so the board can draw the leave and tell a split.
export const FULL = 1023;
export const bits = m => { let n = 0; while (m) { n += m & 1; m >>= 1; } return n; };
export const newCard = name => ({ name, frames: Array.from({ length: 10 }, () => []) });

export function frameDone(f, i) {                     // has frame i (0…9) had all its balls
  if (i < 9) return f[0] === 10 || f.length >= 2;
  if (f.length < 2) return false;
  return f.length >= 3 || f[0] + f[1] < 10;           // the tenth: a strike or a spare earns the third
}
export const current = c => { const i = c.frames.findIndex((f, i) => !frameDone(f, i)); return i < 0 ? 10 : i; };
export const cardDone = c => current(c) === 10;
// what stands before the next ball of frame i, by count: a fresh rack or the rest of this one
export function standing(f, i) {
  if (!f.length) return 10;
  if (i < 9) return 10 - f[0];
  let up = 10; for (const n of f) { up -= n; if (up === 0) up = 10; } return up;
}
export function roll(c, pins) {
  const i = current(c); if (i === 10) throw new Error('the card is full');
  const f = c.frames[i], up = standing(f, i); if (!(pins >= 0 && pins <= up) || pins % 1) throw new Error(`${pins} pins of ${up}`);
  let fresh = f.length === 0; if (i === 9 && f.length) { let u = 10; fresh = false; for (const n of f) { u -= n; fresh = u === 0; if (!u) u = 10; } }
  f.push(pins); return { frame: i, pins, fresh, strike: fresh && pins === 10, spare: !fresh && pins === up, done: frameDone(f, i), card: cardDone(c) };
}
export function totals(c) {                           // running totals a frame, null while a bonus ball is still owed
  const balls = c.frames.flat(), out = []; let at = 0, sum = 0, open = false;
  for (let i = 0; i < 10; i++) {
    const f = c.frames[i]; let v = null;
    if (frameDone(f, i)) { const need = i === 9 ? f.length : f[0] === 10 || f[0] + f[1] === 10 ? 3 : 2, L = balls.slice(at, at + need); if (L.length === need) v = L.reduce((a, b) => a + b, 0); }
    at += f.length; if (v === null) open = true; out.push(open ? null : (sum += v));
  }
  return out;
}
export const total = c => totals(c).reduce((a, v) => v ?? a, 0);
export function best(c) {                             // the most this card can still come to
  const k = { name: '', frames: c.frames.map(f => f.slice()) }; while (!cardDone(k)) { const i = current(k); roll(k, standing(k.frames[i], i)); } return total(k);
}
export function marks(c) {                            // what is written in the little squares: '', '-', '7', '/', 'X'
  return c.frames.map((f, i) => {
    const s = n => n === 0 ? '-' : String(n);
    if (i < 9) return f[0] === 10 ? ['', 'X'] : [f.length ? s(f[0]) : '', f.length > 1 ? (f[0] + f[1] === 10 ? '/' : s(f[1])) : ''];
    const o = []; let up = 10, first = true; for (const n of f) { if (n === up) { o.push(first ? 'X' : '/'); up = 10; first = true; } else { o.push(s(n)); up -= n; first = false; } } while (o.length < 3) o.push(''); return o;
  });
}
// a split: the headpin down, and the pins left in two or more groups with a gap between
const NEXT = [[1, 2], [0, 2, 3, 4], [0, 1, 4, 5], [1, 4, 6, 7], [1, 2, 3, 5, 7, 8], [2, 4, 8, 9], [3, 7], [3, 4, 6, 8], [4, 5, 7, 9], [5, 8]];
export function isSplit(mask) {
  if (mask & 1 || bits(mask) < 2) return false; let seen = 0; const go = i => { if (seen >> i & 1 || !(mask >> i & 1)) return; seen |= 1 << i; NEXT[i].forEach(go); };
  for (let i = 0; i < 10; i++) if (mask >> i & 1) { go(i); break; } return seen !== mask;
}

export function newMatch(names) {
  const M = { cards: names.map(newCard), turn: 0, over: false,
    get card() { return M.cards[M.turn]; }, get frame() { return current(M.card); },
    roll(pins) { const k = M.turn, r = { ...roll(M.card, pins), player: k }; if (r.done) { let n = k; do n = (n + 1) % M.cards.length; while (cardDone(M.cards[n]) && n !== k); M.over = M.cards.every(cardDone); if (!M.over) M.turn = n; } r.next = M.turn; r.over = M.over; return r; },
    winner() { return M.cards.reduce((a, c, i) => total(c) > total(M.cards[a]) ? i : a, 0); } };
  return M;
}
