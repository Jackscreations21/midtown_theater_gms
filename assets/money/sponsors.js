// THE SPONSORS: who pays to have their name on what. sponsors.json lists the things and what each company offers; he chooses (the money panel's Sponsors tab), and
// nothing is sponsored until he does. Pure: no page. localStorage midtown.money.sponsors: { deals: [{ thing, offer, from: 'YYYY-MM-DD' }] }, every deal ever made, so that the
// months already paid stay in the books. A deal pays on the day it starts and on that day of each month for its term; then it is over and he chooses again.
import { dateOf, plusDays } from './ledger.js';
export const SPONSOR_KEY = 'midtown.money.sponsors';
const month = (k, n) => { const d = dateOf(k), y = d.getFullYear(), m = d.getMonth() + n, last = new Date(y, m + 1, 0, 12).getDate(), x = new Date(y, m, Math.min(d.getDate(), last), 12); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
export const offerOf = (cat, thing, offer) => { const t = cat.things.find(x => x.id === thing), o = t && t.offers.find(x => x.id === offer); return o ? { ...o, thing: t } : null; };
export const endOf = (cat, d) => month(d.from, offerOf(cat, d.thing, d.offer).months);      // the first day it no longer holds
// what was written, read as somebody else's text: only offers there are, no two at once on one thing
export function parseDeals(text, cat, start) { let j = null; try { j = typeof text === 'string' && text && text.length < 60000 ? JSON.parse(text) : null; } catch (e) { return []; } const out = []; for (const d of (j && Array.isArray(j.deals) ? j.deals : []).slice(0, 400)) { if (!d || typeof d !== 'object' || !dateOf(d.from) || d.from < start || !offerOf(cat, d.thing, d.offer)) continue; const q = { thing: d.thing, offer: d.offer, from: d.from }; if (out.some(x => x.thing === q.thing && x.from < endOf(cat, q) && q.from < endOf(cat, x))) continue; out.push(q); } return out; }
export const active = (cat, deals, thing, key) => { const d = deals.find(x => x.thing === thing && key >= x.from && key < endOf(cat, x)); return d ? { ...d, ...offerOf(cat, d.thing, d.offer), end: endOf(cat, d) } : null; };
// what is agreed but has not begun (a show that has not opened)
export const coming = (cat, deals, thing, key) => { const d = deals.find(x => x.thing === thing && key < x.from); return d ? { ...d, ...offerOf(cat, d.thing, d.offer), end: endOf(cat, d) } : null; };
// the payments on a date: [{ name, company, amount, n, of }]
export function dueOn(cat, deals, key) { const out = []; for (const d of deals) { if (key < d.from) continue; const o = offerOf(cat, d.thing, d.offer); for (let i = 0; i < o.months; i++) if (month(d.from, i) === key) out.push({ thing: d.thing, name: o.thing.name, company: o.company, amount: o.monthly, n: i + 1, of: o.months }); } return out; }
// a new deal: it starts today, or when its thing opens. opens(thing) → 'YYYY-MM-DD', or null when there is no date yet. → { ok, deals } or { ok: false, why }
export function sign(cat, deals, thing, offer, today, opens) {
  const o = offerOf(cat, thing, offer); if (!o) return { ok: false, why: 'There is no such offer' }; const op = opens(thing); if (op === null) return { ok: false, why: `${o.thing.name} has no opening date yet. The offers will keep` }; const now = active(cat, deals, thing, today) || coming(cat, deals, thing, today); if (now) return { ok: false, why: `${now.company} has it until ${plusDays(now.end, -1)}` };
  const d = { thing, offer, from: op > today ? op : today }; return { ok: true, deals: deals.concat([d]), deal: d };
}
export const writeDeals = deals => JSON.stringify({ v: 1, deals: deals.map(d => ({ thing: d.thing, offer: d.offer, from: d.from })) });
