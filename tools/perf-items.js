// THE EVENING'S SEAMS (2026-12-21, the load pass; the owner: "cut the freeze when a new song starts"). Evaluated in the page by
// tools/perf-walk.py --js tools/perf-items.js --vsync: the show playing from the Van Wezel's stalls; for every item of the evening
// the clock is put 5 s before its start (the end of the one before), and the frames are watched from 1.5 s after the seek (the
// seek's own snap left out) to 6 s after the start. → { rows: [[id, worst ms, frames over 50, over 100, the clock moved s]] }.
(async (opt) => {
  const M = MIDTOWN, S = M.show, wait = ms => new Promise(r => setTimeout(r, ms));
  const frames = async (sec) => { const out = []; let last = performance.now(); const end = last + sec * 1000;
    await new Promise(res => { const f = () => { const now = performance.now(); out.push(now - last); last = now; if (now < end) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); });
    return out; };
  document.getElementById('v-vanwezel').click(); await wait(2500);
  if (!S.state.playing) S.play(); await wait(2000);
  const T = S.tracks, rows = [];
  const only = opt.only ? new Set(opt.only) : null;
  for (let i = 1; i < T.length; i++) {
    if (only && !only.has(T[i].id)) continue;
    const prev = T[i - 1];
    S.seek(prev.id, Math.max(0, prev.len - 5));
    if (!S.state.playing) S.resume();
    await wait(1500);
    const t0 = S.state.T, f = await frames(9.5), t1 = S.state.T;
    rows.push([T[i].id, Math.round(Math.max(...f)), f.filter(d => d > 50).length, f.filter(d => d > 100).length, +((t1 - t0) || 0).toFixed(1)]);
  }
  // the encore: the bows into Wizards in Winter, and its end into the going home
  if (!only && S.closingAt) for (const [k, s, name] of [['wiz', -5, 'encore: Wizards in Winter'], ['sar', -5, 'encore: Christmas Eve / Sarajevo']]) {
    try { if (S.closingAt(k, s) === false) { rows.push([name, null, 0, 0, 0]); continue; } } catch (e) { rows.push([name, 'err ' + e.message]); continue; }
    if (!S.state.playing) S.resume();
    await wait(1500); const f = await frames(9.5);
    rows.push([name, Math.round(Math.max(...f)), f.filter(d => d > 50).length, f.filter(d => d > 100).length, 0]);
  }
  return { rows, perf: M.perf.state.name };
})(window.__itemsOpt || {})
