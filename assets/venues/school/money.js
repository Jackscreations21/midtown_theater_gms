// WHAT A DAY AT THE SCHOOL BRINGS AND COSTS, for the money books. Pure: from the date, his choices and the day he bought it; the same figures every time, from the same classes the rooms show.
//   const B = makeBooks(data);  B.day('2027-01-13', owned, choices) → { open, pupils, income, cost, net, lines }
//   owned: false (nothing earned, nothing paid), true, or the date it was bought. lines: [[name, why, [[what, dollars in, or out below nought], …]], …]
//   A term's fee is counted a class at a time, on the day the class is taught: buying the week before a term is worth no more than buying in the middle of one.
import { isDate, plus, dow } from './when.js'; import { makeSchool } from './timetable.js';
const R = Math.round, H = 3600, his = (d, o) => isDate(d) && (o === true || (isDate(o) && d >= o)), n2 = (n, w, p = 's') => `${n.toLocaleString('en-US')} ${w}${n === 1 ? '' : p}`;
export function makeBooks(data, S = makeSchool(data)) {
  const m = data.money, none = () => ({ open: false, pupils: 0, income: 0, cost: 0, net: 0, lines: [] });
  function done(list) { let i = 0, c = 0; const L = list.map(l => [l[0], l[1], l[2].map(p => [p[0], R(p[1])]).filter(p => p[1])]).filter(l => l[2].length); for (const l of L) for (const p of l[2]) if (p[1] > 0) i += p[1]; else c -= p[1]; return { income: i, cost: c, net: i - c, lines: L }; }
  function day(date, owned, ch = null) {
    if (!his(date, owned)) return none();
    const d = S.day(date, ch), q = d.choice, wd = dow(date), taught = d.sessions.filter(s => !s.priv && s.sub !== 'lunch'), pr = d.sessions.filter(s => s.priv), lines = []; let card = 0;
    if (d.kind === 'term' && taught.length) { const by = {}; let n = 0; for (const s of taught) { const b = by[s.group] ??= [0, 0]; b[0] += s.roll.length; b[1] += s.roll.length * q.hour * s.minutes / 60; n += s.roll.length; } card += Object.values(by).reduce((a, b) => a + b[1], 0); lines.push(['Class fees', `${taught.length} classes, ${n2(n, 'place')} taken, at $${q.hour} an hour`, Object.entries(by).map(([g, b]) => [`${data.groups[g].name}: ${n2(b[0], 'place')}`, b[1]])]); }
    if (pr.length) { card += pr.length * m.private; lines.push(['Private lessons', 'Half an hour each', [[`${n2(pr.length, 'lesson')} at $${m.private}`, pr.length * m.private]]]); }
    if (d.kind === 'term') {
      const P = d.term.pupils.length, w = d.info.week;
      if (wd === 1 && w === 1) { const reg = P * m.registration, uni = P * m.uniformShare * m.uniform * m.uniformProfitPct / 100; card += reg; lines.push(['The start of term', `${n2(P, 'pupil')} on the books`, [['Registration', reg], ['Uniform tops, what is made on them', uni]]]); }
      if (wd === 3 && w === m.examWeek) { const e = R(P * m.examShare); lines.push(['Grade exams', `${n2(e, 'pupil')} at $${m.exam}; the examiners keep most of it`, [['What the school keeps', e * m.exam * m.examKeepPct / 100]]]); }
    }
    if (d.kind === 'workshop') { const fee = d.count * m.workshopWeek / 5; card += fee; lines.push(['Workshop', d.info.name, [[`${n2(d.count, 'pupil')} at $${m.workshopWeek / 5} a day`, fee]]]); }
    if (d.shows.length) { const sold = d.shows.reduce((n, s) => n + s.sold, 0), t = sold * m.ticket, p = R(sold * m.programmeShare) * m.programme; card += t + p; lines.push(['The showcase', `${d.shows[0].title}: ${n2(d.shows.length, 'performance')}, ${sold} of ${d.shows.length * 80} seats`, [[`Tickets at $${m.ticket}`, t], ['Programmes', p]]]); }
    if (d.kind !== 'closed') {
      const prep = m.prepMinutes / 60, hrs = L => L.reduce((n, s) => n + (s.end - s.start) / H + prep, 0), one = x => R(x * 10) / 10;
      const th = hrs(d.sessions.filter(s => !s.priv)) + d.shows.length * 10.5, tu = pr.length / 2, pi = hrs(d.sessions.filter(s => s.piano)) + d.shows.length * 2.5, open = (d.shut - d.open) / H;
      const W = [[`Teachers: ${one(th)} hours at $${m.teacher}`, th * m.teacher], [`Private tutors: ${tu} hours at $${m.tutor}`, tu * m.tutor], [`Accompanists: ${one(pi)} hours at $${m.pianist}`, pi * m.pianist], [`Reception: ${one(open)} hours at $${m.reception}`, open * m.reception], [`Caretaker: ${R(open)} hours at $${m.caretaker}`, R(open) * m.caretaker], ['The director', wd ? m.director : 0], ['The office', wd ? m.office : 0]], pay = W.reduce((n, w) => n + w[1], 0);
      lines.push(['Wages', 'By the hour, with time to get ready', [...W.map(w => [w[0], -w[1]]), [`Payroll tax and insurance (${m.payrollPct}%)`, -pay * m.payrollPct / 100]]]);
    }
    lines.push(['Rent and upkeep', 'Every day, open or shut', Object.entries(m.daily).map(([k, v]) => [k, -v])]); if (card) lines.push(['Card fees', `${m.cardPct}% of what is paid by card`, [['Card fees', -card * m.cardPct / 100]]]);
    const came = new Set(); for (const s of d.sessions) for (const id of s.here) came.add(id);
    return { open: d.kind !== 'closed', kind: d.kind, name: d.info.name, pupils: came.size, ...done(lines) };
  }
  // for the ledger, up to second t: rent goes by the hour; the rest counts once the day's last class is over
  function groups(from, date, t = 86400, ch = null) {
    if (!from || !his(date, from)) return []; const d = day(date, from, ch), at = d.open ? S.day(date, ch).shut - 35 * 60 : 0;
    const L = d.lines.map(l => l[0] === 'Rent and upkeep' ? [l[0], l[1], l[2].map(p => [p[0], R(p[1] * Math.min(1, t / 86400))])] : t >= at ? l : null).filter(l => l && l[2].some(p => p[1]));
    return [{ id: 'theatre-school', name: data.name, note: d.open ? `${d.name}: ${n2(d.pupils, 'pupil')}` : `${d.name}: shut`, lines: L }];
  }
  const span = (a, n, ch = null, o = true) => { let net = 0, income = 0; for (let i = 0; i < n; i++) { const d = day(plus(a, i), o, ch); net += d.net; income += d.income; } return { net, income }; };
  function year(from = '2027-01-01', ch = null) { const K = {}; let net = 0, income = 0; for (let i = 0; i < 364; i++) { const k = plus(from, i), d = day(k, true, ch), kd = S.day(k, ch).kind, b = K[kd] ??= { days: 0, net: 0 }; b.days++; b.net += d.net; net += d.net; income += d.income; } return { net, income, week: R(net / 52), kinds: K }; }
  // what a term with these choices should come to: an ordinary week of it, all of it, the teachers it wants
  function forecast(t, q) { const ch = { [t.id]: q }, T = S.term(t, ch), sum = f => T.classes.reduce((n, c) => n + f(c), 0); return { classes: T.classes.length, places: sum(c => c.roll.length), cap: sum(c => c.cap), pupils: T.pupils.length, teachers: T.teachers, peak: T.peak, dropped: T.dropped, week: span(plus(t.start, 7), 7, ch).net, term: span(t.start, t.weeks * 7, ch).net }; }
  return { data, school: S, day, takings: day, groups, span, year, forecast };
}
