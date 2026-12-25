// THE ONLINE BUSINESSES' BOOKS: what each brings and costs on a day, from the day he bought it, the date and what he chose. Pure: no page, no clock, nothing kept.
// docs/money.md, "An office, and businesses online"; every number: online.json.
//   const N = makeOnline({ J, ctx })
//   ctx: { gate(key, t) → [{ h, C, sold, reach, takes, keep }] the performances played by second t; opens(h); holiday(key); trapdoor(key) → open; onTour(show, key);
//          onFilm(show, key) → 'cinemas' | 'home' | null; shows: [{ id, name, house }] }
//   N.day(id, q, key, t) → { inn, out, extra, stat }      q: { from, choose: [{ at, v }], studio, school(key) }
//   N.lines(id, q, key, t) → [[name, why, parts]]          N.sum(id, q, from, to, t) → { inn, out, net, stat }      N.offices, N.desks: own.js says what he has
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; return (h >>> 0) / 4294967296; };
const dateOf = k => new Date(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8), 12), pad = v => String(v).padStart(2, '0'), plus = (k, n) => { const d = dateOf(k); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const dayNo = k => Math.round(Date.UTC(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8)) / 864e5), dim = k => new Date(+k.slice(0, 4), +k.slice(5, 7), 0, 12).getDate(), R = Math.round, NF = new Intl.NumberFormat('en-US'), N0 = n => NF.format(R(n)), $ = n => `$${N0(n)}`, clamp = x => Math.max(0, Math.min(1, x)), add = (L, f) => L.reduce((n, x) => n + f(x), 0);
export const IDS = ['online-shop', 'ticket-site', 'video-channel', 'fan-club', 'newsletter', 'online-lessons', 'podcast', 'gift-vouchers'];
export function makeOnline({ J, ctx }) {
  const B = J.businesses, pay = 1 + J.payrollPct / 100, HOUSES = ['h1', 't2', 'vw', 'cm'], all = add(HOUSES, h => J.weekly[h]);
  const open = (h, key) => { const o = h && ctx.opens(h); return !!o && o <= key; }, fameOf = (s, key) => open(s.house, key) ? 1 + (ctx.onTour(s.id, key) ? J.fame.tour : 0) + (J.fame[ctx.onFilm(s.id, key)] || 0) : 0;
  // how much of the audience he could have is there: 1 with all four houses open; a little more for tours and films
  const reach = key => add(ctx.shows, s => (J.weekly[s.house] || 0) * fameOf(s, key)) / all;
  // from the day after he buys it: quick at first, then slower, to 1
  const grown = (b, q, key) => { const d = dayNo(key) - dayNo(q.from); return d < 1 ? 0 : b.start + (1 - b.start) * (1 - Math.exp(-d / b.days)); };
  const chosen = (q, key, usual) => { let v = usual; for (const c of q.choose || []) if (c.at <= key) v = c.v; return v; };
  // people shop at all hours, little before six in the morning
  const upTo = t => { const u = t / 86400; return u < 0.25 ? 0.08 * u / 0.25 : Math.min(1, 0.08 + 0.92 * (u - 0.25) / 0.75); }, works = key => { const d = dateOf(key).getDay(); return d > 0 && d < 6; }, atWork = t => clamp((t - 32400) / 30600);
  // the hours a week its people are paid for: part time first, in steps of two
  const hoursOf = (id, q, key) => { const b = B[id]; if (id === 'video-channel') return b.perVideo * chosen(q, key, b.usual); const g = grown(b, q, key); return 2 * R((b.hours[0] + (b.hours[1] - b.hours[0]) * g) / 2); };
  const wages = (id, q, key, t) => { if (!works(key)) return []; const h = hoursOf(id, q, key) / 5; return [[`${+h.toFixed(1)} hours of ${B[id].heads > 1 ? 'your people' : 'somebody'} at $${B[id].wage}, and payroll tax`, -R(h * B[id].wage * pay * atWork(t))]]; }, soft = (id, key, t, say = 'The software and the website') => [say, -R(B[id].software / dim(key) * t / 86400)];
  // a whole number about x: the odd part by the date
  const count = (x, k) => Math.floor(x + hash(k)), wob = (k, a = 0.25) => 1 - a + 2 * a * hash(k);
  const season = key => { const m = +key.slice(5, 7) - 1, d = +key.slice(8), n = J.month; return (d < 15 ? n[m] * (15 + d) + n[(m + 11) % 12] * (15 - d) : n[m] * (45 - d) + n[(m + 1) % 12] * (d - 15)) / 30; };
  // tickets sold because of something he made: never more than the seats still empty. As they are sold, at curtain up; less the show's royalties and fees
  const lifted = (id, key, t, share) => { let n = 0, took = 0; if (share > 0) for (const p of ctx.gate(key, t)) { const m = Math.min(Math.max(0, p.reach - p.sold), count(p.sold * share, `online|${id}|${key}|${p.h}|${p.C}`)); if (m) { n += m; took += R(m * p.takes / p.sold * p.keep); } } return { n, took }; };
  const extra = (id, key, t, share, what) => { const l = lifted(id, key, t, share); return l.n ? { n: l.n, line: [`Extra tickets: ${what}`, `${l.n} more sold today, after the shows' royalties and fees`, [[`${l.n} ticket${l.n > 1 ? 's' : ''}`, l.took]]] } : null; };
  const F = {
    'online-shop'(b, q, key, t, g) {
      const on = chosen(q, key, null), have = ctx.shows.filter(s => s.house && (on ? on.includes(s.id) : open(s.house, key))), inn = [], f = upTo(t); let orders = 0, visits = 0, took = 0, owed = 0;
      for (const s of have) { const k = `online|shop|${key}|${s.id}`, v = J.weekly[s.house] * fameOf(s, key) * b.visits / 7 * g * season(key) * wob(k), n = R(count(v * b.buys, k + 'n') * f), each = R(b.order * wob(k + 'e', 0.12)); visits += R(v * f); orders += n; took += n * each; if (b.licensed.includes(s.id)) owed += n * each; if (n) inn.push([`${n} order${n > 1 ? 's' : ''} for ${s.name} at ${$(each)}`, n * each]); }
      return { inn, out: [[`The goods themselves, ${b.goodsPct}%`, -R(took * b.goodsPct / 100)], ['Boxes and postage, beyond what buyers pay', -R(orders * b.post)], [`The shows' owners, ${b.licencePct}% of theirs`, -R(owed * b.licencePct / 100)], ['Card fees', -R(took * b.cardPct / 100 + orders * b.cardEach)], [`Advertising, ${b.adsPct}%`, -R(took * b.adsPct / 100)], [`${have.length} show${have.length === 1 ? '' : 's'} kept in stock`, -R(b.stock * have.length / dim(key) * t / 86400)], ...wages('online-shop', q, key, t), soft('online-shop', key, t)], stat: { visitors: visits, orders } };
    },
    'ticket-site'(b, q, key, t, g) {
      let n = 0, worth = 0; for (const p of ctx.gate(key, t)) { const m = R(p.sold * b.share * g * wob(`online|site|${key}|${p.h}|${p.C}`, 0.1)); n += m; worth += m * p.takes / p.sold; }
      return { inn: [[`The ticket company's ${b.cutPct}%, not paid on ${$(worth)} of tickets`, R(worth * b.cutPct / 100)]], out: [[`Servers, fraud checks and help, ${N0(n)} tickets`, -R(n * b.each)], ...wages('ticket-site', q, key, t), soft('ticket-site', key, t)], stat: { tickets: n } };
    },
    'video-channel'(b, q, key, t, g) {
      const w = chosen(q, key, b.usual), v = R(b.views[w] / 30.4 * g * Math.min(1.6, 0.15 + 0.85 * reach(key)) * (q.studio && q.studio(key) ? J.office.full.studio : 1) * wob(`online|video|${key}`, 0.35) * upTo(t));
      return { inn: [[`${N0(v)} views, $${b.perThousand.toFixed(2)} a thousand`, R(v * b.perThousand / 1000)]], out: [...wages('video-channel', q, key, t), soft('video-channel', key, t, 'Music, editing software, storage')], extra: extra('video-channel', key, t, b.lift[w] * g, 'people who saw a video'), stat: { views: v } };
    },
    'fan-club'(b, q, key, t) {
      // (who joins and who leaves: every day a thirtieth of a month's; so it settles where the two are the same)
      const n = R(walk(q.from, key, b)), m = t >= 32400 ? count(n / 30.4, `online|club|${key}`) : 0;
      return { inn: [[`${m} member${m === 1 ? '' : 's'} paid today, $${b.price} a month each`, m * b.price]], out: [[`The club's website, ${b.platformPct}%, and card fees`, -R(m * (b.price * (b.platformPct + b.cardPct) / 100 + b.cardEach))], ['Badges, birthday cards, the backstage evenings', -R(m * b.perks)], ...wages('fan-club', q, key, t), soft('fan-club', key, t)], stat: { members: n } };
    },
    newsletter(b, q, key, t, g) {
      const n = R(b.readers * g * Math.min(1.4, 0.1 + 0.9 * reach(key))), sent = dateOf(key).getDay() === 4 && t >= 36000, o = R(n * b.opens * wob(`online|letter|${key}`, 0.08));      // (Thursdays at ten)
      return { inn: sent ? [[`${N0(o)} opened it; ${b.adverts} adverts at $${b.perThousand} a thousand, ${b.soldPct}% of them sold`, R(o / 1000 * b.perThousand * b.adverts * b.soldPct / 100)]] : [], out: [...wages('newsletter', q, key, t), soft('newsletter', key, t, 'Sending it')], extra: extra('newsletter', key, t, b.lift * g, 'people who read the newsletter'), stat: { readers: n } };
    },
    'online-lessons'(b, q, key, t, g) {
      const sch = q.school && q.school(key), n = R(count(b.sales / 30.4 * g * season(key) * (0.3 + 0.7 * Math.min(1.4, reach(key))) * (sch ? b.school : 1) * (q.studio && q.studio(key) ? J.office.full.studio : 1) * wob(`online|less|${key}`, 0.3), `online|lessn|${key}`) * upTo(t)), took = n * b.price;
      return { inn: [[`${n} course${n === 1 ? '' : 's'} of singing and dancing at $${b.price}`, took]], out: [[`The teachers, ${b.teachersPct}%`, -R(took * b.teachersPct / 100)], [`Advertising, ${b.adsPct}%`, -R(took * b.adsPct / 100)], [`Money back, ${b.refundPct}%`, -R(took * b.refundPct / 100)], ['Card fees', -R(took * b.cardPct / 100 + n * b.cardEach)], ...wages('online-lessons', q, key, t), soft('online-lessons', key, t)], stat: { courses: n } };
    },
    podcast(b, q, key, t, g) {
      const day = dateOf(key).getDay() === 2 && t >= 25200, n = R(b.listens * g * Math.min(1.4, 0.2 + 0.8 * reach(key)) * (q.studio && q.studio(key) ? J.office.full.studio : 1) * wob(`online|pod|${key}`, 0.15));      // (Tuesdays at seven in the morning)
      return { inn: day ? [[`${N0(n)} heard the new one; ${b.adverts} adverts at $${b.perThousand} a thousand, ${b.soldPct}% of them sold`, R(n / 1000 * b.perThousand * b.adverts * b.soldPct / 100)]] : [], out: [...wages('podcast', q, key, t), soft('podcast', key, t, 'Keeping it online')], stat: { episodes: day ? 1 : 0, listens: day ? n : 0 } };
    },
    'gift-vouchers'(b, q, key, t, g) {
      const m = b.season[+key.slice(5, 7) - 1], n = R(count(b.sales / 30.4 * m * g * (0.5 * (ctx.trapdoor(key) ? 1 : 0) + 0.5 * Math.min(1.3, reach(key))) * wob(`online|gift|${key}`, 0.3), `online|giftn|${key}`) * upTo(t)), worth = n * b.worth;
      return { inn: n ? [[`Never used, ${b.unusedPct}% of ${$(worth)} sold`, R(worth * b.unusedPct / 100)], [`Visits that would not have happened, after what they cost`, R(worth * b.newPct / 100 * b.keepPct / 100)]] : [], out: [['Card fees', -R(worth * b.cardPct / 100 + n * b.cardEach)], ...wages('gift-vouchers', q, key, t), soft('gift-vouchers', key, t)], stat: { vouchers: n } };
    },
  };
  // the club, day after day from its start, kept as far as it has been walked
  const walks = new Map(); function walk(from, key, b) { let W = walks.get(from); if (!W) walks.set(from, W = { last: from, n: 0, by: new Map([[from, 0]]) }); while (W.last < key) { W.last = plus(W.last, 1); W.n = W.n * (1 - b.leavePct / 3040) + b.joins / 30.4 * Math.min(1.6, reach(W.last)); W.by.set(W.last, W.n); } return W.by.get(key) ?? 0; }
  function day(id, q, key, t = 86400) { if (!B[id] || key <= q.from) return { inn: [], out: [], extra: null, stat: {} }; const d = F[id](B[id], q, key, Math.min(t, 86400), grown(B[id], q, key)); return { extra: null, ...d }; }
  const say = { visitors: 'visitors', orders: 'orders', tickets: 'tickets through your site', views: 'views', members: 'members', readers: 'readers', courses: 'courses sold', episodes: 'episodes', listens: 'listens', vouchers: 'vouchers sold' };
  function lines(id, q, key, t) { const d = day(id, q, key, t), S = Object.entries(d.stat).filter(([k]) => k !== 'episodes'), L = [[B[id].name, S.map(([k, v]) => `${N0(v)} ${say[k]}`).join(', ') || 'Nothing yet', [...d.inn, ...d.out]]]; if (d.extra) L.push(d.extra.line); return L; }
  const net = L => add(L, l => add(l[2], p => p[1]));
  // a stretch of days added up; members and readers are how many there are at its end, the rest are counted
  function sum(id, q, from, to, t = 86400) { const o = { inn: 0, out: 0, net: 0, stat: {} }; if (from <= q.from) from = plus(q.from, 1); for (let k = from; k <= to; k = plus(k, 1)) { const d = day(id, q, k, k === to ? t : 86400); for (const p of [...d.inn, ...(d.extra ? d.extra.line[2] : [])]) o.inn += p[1]; for (const p of d.out) o.out -= p[1]; for (const s in d.stat) o.stat[s] = s === 'members' || s === 'readers' ? d.stat[s] : (o.stat[s] || 0) + d.stat[s]; } o.net = o.inn - o.out; return o; }
  // what one bought today would do: its first year, an ordinary month of its second, the days until it has earned its price back
  function usual(id, key, price, o = {}) { const q = { from: key, choose: [], ...o }; let a = 0, y1 = 0, y2 = 0, back = null, k = key; for (let i = 1; i <= 730; i++) { k = plus(k, 1); const n = net(lines(id, q, k)); a += n; if (back === null && a >= price) back = i; if (i <= 365) y1 += n; else y2 += n; } if (back === null && y2 > 0) back = 730 + Math.ceil((price - a) / (y2 / 365)); return { year: y1, month: y2 / 12, back }; }
  return { J, ids: IDS.filter(i => B[i]), names: Object.fromEntries(IDS.map(i => [i, B[i].name])), heads: id => B[id].heads, day, lines, sum, usual, hours: hoursOf, chosen, grown: (id, q, key) => grown(B[id], q, key), forget: () => walks.clear(), works, say };
}
// the office's own sizes: how many desks, what it costs a month to run, what fitting it out costs
export const officeDesks = (J, size, sqft) => size === 'full' ? Math.max(Math.min(J.office.full.least, Math.floor(sqft / J.office.full.small)), Math.min(J.office.full.most, Math.floor(sqft / J.office.full.sqftDesk))) : J.office[size].desks;
export const officeRun = (J, size, sqft) => size === 'full' ? R(J.office.full.run + sqft * J.office.full.runSqftYear / 12) : J.office[size].run;
