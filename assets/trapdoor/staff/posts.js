// THE POSTS THAT MOVE BY A FUNCTION OF THE CLOCK, on the floors added since (axes, climbing, virtual reality): where whoever has one is at any second, worked out from the
// same pure files the modules draw them from, so the day can be planned (who takes over from whom, and when they stand still for it) before a module is loaded.
// In the game a loaded module's own post.pose is what is drawn (index.js, learn()); these are for the plan and for the tests. No three.js.
//   await ownPosts(open, { axe: [visits], climb: [visits], vr: [visits] }) → { 'vr|vr-host-1': (t, out) => bool, … }
export async function ownPosts(open, visits) {
  const out = {}, has = a => open.includes(a), V = a => visits && visits[a] || [];
  if (has('axe')) { const [K, S, P] = await Promise.all([import('../axe/crew.js'), import('../axe/sessions.js'), import('../axe/plan.js')]), briefs = V('axe').filter(v => P.isAxe(v.unit)).map(v => [S.briefFrom(v), v.start - 24]).sort((a, b) => a[0] - b[0]); out['axe|axe-safety'] = (t, o) => { K.safetyCoach(t, o, briefs); return true; }; out['axe|axe-boards'] = (t, o) => { K.boardMan(t, o); return true; }; }
  if (has('climb')) { const { Book } = await import('../climb/day.js'), B = new Book(); B.accept(V('climb')); for (const k of [0, 1]) out[`climb|climb-instructor-${k + 1}`] = (t, o) => { o.y = 0; return B.crew(k, t, o); }; }
  if (has('vr')) { const [C, S, P] = await Promise.all([import('../vr/crew.js'), import('../vr/sessions.js'), import('../vr/plan.js')]), kept = new Map(), one = v => { let s = kept.get(v.id); if (!s) kept.set(v.id, s = S.makeSession(v)); return s; }, at = (k, s) => V('vr').filter(v => v.start === s && P.hostOf(v.unit) === k).map(one); for (const k of [0, 1, 2]) out[`vr|vr-host-${k + 1}`] = (t, o) => { o.y = 0; return C.host(k, t, o, at); }; }
  return out;
}
