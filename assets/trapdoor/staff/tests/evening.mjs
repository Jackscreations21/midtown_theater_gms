// An ordinary weekday, open 4 to 9 in the evening (the hours as hours.json has them), with every attraction open: one team works it (roster.json, shifts.oneShift), a Friday, open to 11, as well.
// And a day an hour shorter, 5 to 9. A company in before the doors (the crowd's own, `early`) has its own crew, which is counted apart.
//   node assets/trapdoor/staff/tests/evening.mjs
// The scratch copies of venue.json and hours.json are in the system's temporary files (td-staff-evening, td-staff-shorter), written over each time and left there.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { spawnSync } from 'node:child_process';
const ME = fileURLToPath(import.meta.url), TD = path.join(path.dirname(ME), '../..'), read = f => JSON.parse(fs.readFileSync(path.join(TD, f), 'utf8'));
if (!process.argv.includes('--over')) {
  let bad = 0; for (const [name, open] of [['td-staff-evening', null], ['td-staff-shorter', '17:00']]) {
    const tmp = path.join(os.tmpdir(), name), to = path.join(tmp, 'assets/trapdoor'), V = read('venue.json'), H = read('hours.json'); fs.mkdirSync(to, { recursive: true });
    for (const a of ['axe', 'climb', 'vr']) V.attractions[a].ready = true; if (open) H.weekday.open = open; fs.writeFileSync(path.join(to, 'venue.json'), JSON.stringify(V)); fs.writeFileSync(path.join(to, 'hours.json'), JSON.stringify(H));
    const r = spawnSync(process.execPath, [ME, '--over', tmp], { encoding: 'utf8' }); process.stdout.write(r.stdout); if (r.status) { bad++; if (!r.stdout) console.log(r.stderr); } }
  process.exit(bad ? 1 : 0);
}
const { S, input } = await import('./load.mjs'), { maker } = await import('../inputs.js'), { checkDay } = await import('../check.js'), { ownPosts } = await import('../posts.js'), { clock12: c } = await import('../util.js'), { hoursWorked } = await import('../quiet.js'), Bw = await import('../../bowling/sessions.js');
const M = maker(S), rate = Object.fromEntries(M.roster.J.roles.map(r => [r.id, r.rate])); let bad = 0;
for (const key of ['2027-01-04', '2027-01-06', '2027-01-07', '2027-01-08', '2027-01-29', '2027-02-01', '2027-03-23']) {
  const I = input(key), D = await M.plan(I), own = {}, mark = f => (t, o) => { o.own = true; return f(t, o) !== false; }, one = M.roster.one(I.hours); for (const [n, f] of Object.entries(await ownPosts(I.open, I.visits))) own[n] = mark(f);
  const F = I.bowling.map(v => Bw.makeSession(v, S.shots).fault).filter(Boolean); own['bowling|pinsetter-tech'] = mark((t, o) => { Bw.tech(t, F, o); });
  const rows = checkDay(D, M.nav, { own }).rows, mine = [], add = (name, pass, detail = '') => mine.push({ name, pass: !!pass, detail }), P = D.people.filter(p => !p.night), first = P.filter(p => p.shift !== 'late' || one), clockIn = p => { const s = p.S.find(q => q.k === 's' || q.k === 'f'); return s ? s.a : p.a; };
  const crew = P.filter(p => p.open !== undefined), early = P.filter(p => p.open === undefined && p.a < D.open - 45 * 60), late = first.filter(p => p.open === undefined && clockIn(p) > D.open - 15 * 60);
  add('nobody in from the morning, everybody in before the doors', !early.length && !late.length, `${c(D.open)} to ${c(D.close)}: ${P.length} people and ${D.people.length - P.length} for the night, first in ${c(Math.min(...P.map(p => p.a)))}, the last of the first team at work ${c(Math.max(...first.map(clockIn)))}${early.concat(late).slice(0, 4).map(p => ` ${p.id}`).join('')}`);
  const paused = P.filter(p => p.S.some(s => /on a break/.test(s.task || ''))); add(one ? 'one team, each with a break' : 'two teams, no break in a short shift', one ? P.every(p => p.open !== undefined || (p.shift !== 'early' && (p.short || p.home || paused.includes(p) || p.S.some(s => /break/.test(s.task || ''))))) : P.every(p => !p.short || !paused.includes(p)), `${one ? 'one team' : `two teams, ${P.filter(p => p.short).length} of them short shifts`}${crew.length ? `, and ${crew.length} in early for a company` : ''}`);
  const w = hoursWorked(M.roster, { ...I, his: [] }); add('no shift over eight and a quarter hours', P.every(p => p.to - p.from <= 8.25 * 3600), `${Math.round(Object.values(w).reduce((a, b) => a + b, 0))} paid hours, $${Math.round(Object.entries(w).reduce((n, [k, h]) => n + h * rate[k], 0))}`);
  // a group of his before the doors (one attraction opened early for them): the rest of the day still stands. Nobody is sent in early for it (docs/trapdoor/staff.md)
  const G = await M.plan({ ...I, his: [{ id: 'g', place: 'bowling', from: 13 * 3600, to: 15 * 3600, size: 12, known: 0 }] }), g = checkDay(G, M.nav, { own }).rows.filter(r => !r.pass); add('a group in before the doors upsets nothing', !g.length, g.map(r => r.name).join(', '));
  const f = rows.concat(mine).filter(r => !r.pass); bad += f.length; console.log(`${f.length ? 'FAIL' : 'ok  '} ${key} ${mine.map(r => r.detail).filter(Boolean).join('; ')}${f.map(r => `\n     ${r.name}: ${r.detail.slice(0, 400)}`).join('')}`);
}
process.exit(bad ? 1 : 0);
