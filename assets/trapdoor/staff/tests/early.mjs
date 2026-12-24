// One attraction opened before the doors for a company: its team, the duty manager, security and one at the front desk come in 30 minutes before, are paid for it, and nobody else is.
//   node assets/trapdoor/staff/tests/early.mjs
import { S, input } from './load.mjs'; import { maker } from '../inputs.js'; import { checkDay } from '../check.js'; import { ownPosts } from '../posts.js'; import { ownOf } from '../yard.js'; import { clock12 as c } from '../util.js'; import { hoursWorked } from '../quiet.js'; import { Day as Karts } from '../../karts/day.js'; import * as Bw from '../../bowling/sessions.js';
const M = maker(S), H = h => h * 3600, rate = Object.fromEntries(M.roster.J.roles.map(r => [r.id, r.rate])), pay = I => Object.entries(hoursWorked(M.roster, I)).reduce((n, [k, h]) => n + h * rate[k], 0);
const CASES = [
  ['2027-01-06', [{ place: 'bowling', open: H(14) }]],
  ['2027-01-12', [{ place: 'axe', open: H(13) }]],
  ['2027-01-14', [{ place: 'lasertag', open: H(11.5) }]],
  ['2027-01-07', [{ place: 'bowling', open: H(14) }, { place: 'axe', open: H(15) }]],
  ['2027-01-13', [{ place: 'vr', open: H(14.5) }]],
  ['2027-01-12k', [{ place: 'bowling', open: H(13) }]],
  ['2027-01-06f', [{ place: 'bowling', open: H(8.5) }]],
  ['2027-01-06', [{ place: 'bowling', open: H(8) }], 'too early: more than six hours before the doors'],
  ['2027-01-06', [{ place: 'karts', open: H(14) }], 'not for the go-karts'],
  ['2027-01-06', [{ place: 'bowling', open: H(17) }], 'the doors are open by then']];
let bad = 0;
for (const [d, early, none] of CASES) {
  const key = d.replace(/[kf]$/, ''), ext = new Set(d.endsWith('f') ? [key + ' full'] : []), marks = new Set(d.endsWith('k') ? [key] : []), before = pay({ ...input(key, ext, marks), his: [] }), I = input(key, ext, marks, early), D = await M.plan(I), after = pay({ ...I, his: [] }), own = {}, mark = f => (t, o) => { o.own = true; return f(t, o) !== false; };
  for (const [n, f] of Object.entries(await ownPosts(I.open, I.visits))) own[n] = mark(f);
  if (I.karts) for (const [n, f] of Object.entries(ownOf(Karts, I.karts))) own[n] = mark(f);
  const F = I.bowling.map(v => Bw.makeSession(v, S.shots).fault).filter(Boolean); own['bowling|pinsetter-tech'] = mark((t, o) => { Bw.tech(t, F, o); });
  const rows = checkDay(D, M.nav, { own }).rows, E = rows.filter(r => /^the early team/.test(r.name)), T = D.people.filter(p => p.open !== undefined), f = rows.filter(r => !r.pass && !(none && /^the early team/.test(r.name)));
  if (none) { if (T.length || Math.abs(after - before) > 1) f.push({ name: 'nobody should be sent in', detail: `${T.length} are` }); }
  else {
    if (E.length !== early.length) f.push({ name: 'no early team', detail: '' });
    const long = T.filter(p => p.to - p.from > 9.2 * 3600); if (long.length) f.push({ name: 'a shift over nine hours', detail: long.map(p => p.id).join() });
    if (D.people.some(p => p.a < D.open - 45 * 60 && p.open === undefined)) f.push({ name: 'somebody else came in early', detail: '' });
  }
  bad += f.length;
  console.log(`${f.length ? 'FAIL' : 'ok  '} ${d} ${early.map(e => `${e.place} from ${c(e.open)}`).join(', ')}: ${none ? `${none}: nobody sent in` : `${E.map(r => r.detail.replace(/; $/, '')).join(' | ')}; $${Math.round(after - before)} more in wages`}${f.map(r => `\n     ${r.name}: ${r.detail.slice(0, 500)}`).join('')}`);
}
process.exit(bad ? 1 : 0);
