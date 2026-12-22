/* THE FAST-TRAVEL MAP (2026-12-22): a 2D map panel drawn from assets/city/city-map.json (its drawing borrowed from
 * /city-map.html), the places to go, "you are here", click a place to travel there behind a short loading card.
 * Standalone here (used by /city-engine.html); it plugs into midtown.html later (docs/city-engine.md, step 6).
 *
 *   const tm = createTravelMap({ map, index, engine, reveal: 'all' | 'built', onTravel: place => … });
 *   tm.open() / tm.close() / tm.toggle(); each frame tm.update(camera) (draws only while open)
 *   const card = createTravelCard(); card.show(title, line); card.set(fraction, line); card.hide()
 *
 * Reveal: 'built' greys every district whose section is not done (assets/city/sections/index.json status, or a section
 * file the engine has loaded) and hides its places; 'all' shows the whole city (stand-in content). The map is drawn north
 * up (north is -z in the world).
 */
const ZONE = {
  'downtown-tower': '#bfb0a2', 'downtown-midrise': '#d2c1ad', 'theatre-district': '#e8b8a6', 'downtown-shopfront': '#e2cba6',
  'fl-commercial-strip': '#efd59b', 'fl-civic': '#cbc0db', 'fl-waterfront': '#b7ddd2', 'fl-resort': '#f4e0ae',
  'suburb-house': '#ebe2c8', 'suburb-apartment': '#e0cfb6', 'industrial': '#cdc8c1', 'park': '#bcd8a2', 'water': '#a9d3e5',
};
const ROAD = { expressway: ['#f6c46a', '#b9792c', 3.2], arterial: ['#fff4d6', '#b8a77f', 2.2], causeway: ['#fff4d6', '#8f8a80', 2.2], broadway: ['#fff0d0', '#a8442e', 2.6], main: ['#ffffff', '#bdb29b', 1.6], avenue: ['#ffffff', '#c3b69c', 1.2], street: ['#ffffff', '#cdbfa5', 0.7] };
const KIND_ICON = { 'theatre-door': '#d8402a', square: '#d8402a', landmark: '#5a3d2b', park: '#3e7d2e', beach: '#c79a2b', district: '#6b5f4f', station: '#5a3d2b', stop: '#5a3d2b', other: '#5a3d2b' };

const CSS = `
.ctm { position: fixed; inset: 4vh 4vw; z-index: 50; display: none; background: #efeadf; border-radius: 12px; box-shadow: 0 8px 40px rgba(0,0,0,.45); overflow: hidden; font: 13px "Segoe UI", system-ui, sans-serif; color: #2f2a24; }
.ctm.on { display: block; }
.ctm canvas { width: 100%; height: 100%; display: block; cursor: grab; }
.ctm .bar { position: absolute; left: 12px; top: 10px; display: flex; gap: 6px; align-items: center; }
.ctm .bar b { font-size: 16px; background: rgba(250,246,237,.92); padding: 5px 12px; border-radius: 8px; border: 1px solid #cdbfa5; }
.ctm button { font: inherit; border: 1px solid #cdbfa5; background: #fffaf0; color: #2f2a24; border-radius: 7px; padding: 5px 10px; cursor: pointer; }
.ctm button:hover { background: #f3e6cc; }
.ctm .list { position: absolute; right: 10px; top: 10px; bottom: 10px; width: 250px; overflow: auto; background: rgba(250,246,237,.94); border: 1px solid #cdbfa5; border-radius: 10px; padding: 8px; }
.ctm .list h4 { margin: 8px 4px 4px; font-size: 11px; text-transform: uppercase; letter-spacing: .08em; color: #7a6a52; }
.ctm .list div { padding: 4px 6px; border-radius: 6px; cursor: pointer; }
.ctm .list div:hover { background: #f3e6cc; }
.ctm .list div.off { color: #a59a8a; cursor: default; }
.ctm .tip { position: absolute; pointer-events: none; background: rgba(250,246,237,.96); border: 1px solid #cdbfa5; border-radius: 8px; padding: 5px 8px; display: none; max-width: 280px; }
.ctcard { position: fixed; inset: 0; z-index: 60; display: none; align-items: center; justify-content: center; background: radial-gradient(#2a2430, #0d0c0f); color: #f3e6cc; font: 15px "Segoe UI", system-ui, sans-serif; }
.ctcard.on { display: flex; }
.ctcard .box { width: min(460px, 80vw); text-align: center; }
.ctcard h2 { font: 600 24px Georgia, serif; margin: 0 0 8px; }
.ctcard .pg { height: 6px; background: #3b3340; border-radius: 3px; overflow: hidden; margin: 16px 0 8px; }
.ctcard .pg i { display: block; height: 100%; width: 0; background: #e2b14a; }
.ctcard small { color: #b9a98f; }
`;
function style() { if (document.getElementById('ctm-css')) return; const s = document.createElement('style'); s.id = 'ctm-css'; s.textContent = CSS; document.head.appendChild(s); }

export function createTravelCard() {
  style();
  const el = document.createElement('div'); el.className = 'ctcard';
  el.innerHTML = '<div class="box"><h2></h2><div class="ln"></div><div class="pg"><i></i></div><small></small></div>';
  document.body.appendChild(el);
  const h = el.querySelector('h2'), ln = el.querySelector('.ln'), bar = el.querySelector('.pg i'), sm = el.querySelector('small');
  return {
    el,
    show(title, line = '') { h.textContent = title; ln.textContent = line; bar.style.width = '0%'; sm.textContent = ''; el.classList.add('on'); },
    set(f, small = '') { bar.style.width = Math.round(Math.min(1, f) * 100) + '%'; sm.textContent = small; },
    hide() { el.classList.remove('on'); },
    get shown() { return el.classList.contains('on'); },
  };
}

export function createTravelMap(o) {
  style();
  const M = o.map, idx = o.index, E = o.engine;
  const el = document.createElement('div'); el.className = 'ctm';
  el.innerHTML = `<canvas></canvas><div class="bar"><b>Fast travel</b><button data-v="city">Whole city</button><button data-v="downtown">Downtown</button><button data-v="theatres">Theatres</button><button data-v="here">Where I am</button><button data-v="close">Close (M)</button></div><div class="list"></div><div class="tip"></div>`;
  (o.parent || document.body).appendChild(el);
  const cv = el.querySelector('canvas'), g = cv.getContext('2d'), list = el.querySelector('.list'), tip = el.querySelector('.tip');
  let W = 0, H = 0, DPR = 1, cam = { x: 0, z: 0, s: 0.05 }, here = null, reveal = o.reveal || 'all', dirty = true, P = null;
  const sx = x => (x - cam.x) * cam.s + W / 2, sz = z => (z - cam.z) * cam.s + H / 2, wx = px => (px - W / 2) / cam.s + cam.x, wz = py => (py - H / 2) / cam.s + cam.z;
  const poly = Q => { const p = new Path2D(); Q.forEach(([x, z], i) => i ? p.lineTo(x, z) : p.moveTo(x, z)); p.closePath(); return p; };
  const line = Q => { const p = new Path2D(); Q.forEach(([x, z], i) => i ? p.lineTo(x, z) : p.moveTo(x, z)); return p; };
  function prepare() {
    P = { water: [], islands: [], districts: [], roads: [], ponds: [], creeks: [], theatres: [] };
    for (const w of M.water) { if (w.kind === 'creek') P.creeks.push({ path: line(w.line), w: w.width }); else (w.kind === 'pond' || w.kind === 'lake' ? P.ponds : P.water).push({ path: poly(w.poly), gulf: w.kind === 'gulf' }); }
    for (const i of M.islands) P.islands.push(poly(i.poly));
    for (const d of M.districts) P.districts.push({ d, path: poly(d.poly) });
    const roads = E && E.R ? E.R.roads : M.roads;
    for (const r of roads) if (ROAD[r.class]) P.roads.push({ r, path: line(r.line) });
    for (const t of M.existing.theatres) P.theatres.push(poly(t.poly));
  }
  function builtDistricts() {   // the districts whose section is done (index status) or loaded (the engine has its file)
    const s = new Set();
    if (idx) for (const sec of idx.sections) if (sec.status === 'done') sec.districts.forEach(d => s.add(d));
    if (E) for (const S of E.sections.values()) if (S.state === 'loaded' && !S.data.sample) (S.districts || []).forEach(d => s.add(d));
    return s;
  }
  function places() {
    const all = E ? E.places : [];
    if (reveal === 'all') return all;
    const b = builtDistricts();
    return all.filter(p => p.page || p.kind === 'theatre-door' || (p.district && b.has(p.district)) || (E && E.R && (() => { const d = E.R.districtAt(p.at[0], p.at[1]); return d && b.has(d.id); })()));
  }
  function resize() { const r = el.getBoundingClientRect(); DPR = devicePixelRatio || 1; W = r.width; H = r.height; cv.width = W * DPR; cv.height = H * DPR; dirty = true; }
  function fit(b) { const sw = (W - 330) / (b[2] - b[0]), sh = (H - 80) / (b[3] - b[1]); cam.s = Math.min(sw, sh); cam.x = (b[0] + b[2]) / 2 + 130 / cam.s; cam.z = (b[1] + b[3]) / 2; dirty = true; }
  const VIEWS = { city: () => [M.bounds.x0, M.bounds.z0, M.bounds.x1, M.bounds.z1], downtown: () => [-1500, -1330, 1720, 960], theatres: () => [-215, -215, 420, 95], here: () => here ? [here.x - 600, here.z - 400, here.x + 600, here.z + 400] : VIEWS.city() };
  function draw() {
    if (!P) prepare();
    const s = cam.s, built = reveal === 'built' ? builtDistricts() : null;
    g.setTransform(DPR, 0, 0, DPR, 0, 0); g.fillStyle = '#efeadf'; g.fillRect(0, 0, W, H);
    g.setTransform(DPR * s, 0, 0, DPR * s, DPR * (W / 2 - cam.x * s), DPR * (H / 2 - cam.z * s)); g.lineJoin = g.lineCap = 'round';
    const stroke = (p, px, c, dash) => { g.lineWidth = px / s; g.strokeStyle = c; g.setLineDash(dash ? dash.map(d => d / s) : []); g.stroke(p); };
    for (const w of P.water) { g.fillStyle = w.gulf ? '#93c4dc' : '#a9d3e5'; g.fill(w.path); }
    for (const i of P.islands) { g.fillStyle = '#efeadf'; g.fill(i); }
    for (const { d, path } of P.districts) { const on = !built || built.has(d.id); g.fillStyle = on ? ZONE[d.zone] : '#d9d4ca'; g.globalAlpha = on ? 0.95 : 0.8; g.fill(path); }
    g.globalAlpha = 1;
    if (built) for (const { d, path } of P.districts) if (!built.has(d.id)) { g.save(); g.clip(path); g.strokeStyle = 'rgba(150,140,125,0.35)'; g.lineWidth = 1 / s; const b = 16 / s; g.beginPath(); for (let x = M.bounds.x0 - 15000; x < M.bounds.x1 + 15000; x += b) { g.moveTo(x, M.bounds.z0); g.lineTo(x + 25000, M.bounds.z1); } g.stroke(); g.restore(); }
    for (const c of P.creeks) stroke(c.path, Math.max(1.2, c.w * s), '#a9d3e5');
    for (const w of P.ponds) { g.fillStyle = '#a9d3e5'; g.fill(w.path); }
    const order = ['street', 'avenue', 'main', 'arterial', 'causeway', 'broadway', 'expressway'];
    for (const pass of [1, 0]) for (const c of order) for (const { r, path } of P.roads) if (r.class === c && (c !== 'street' || s > 0.06)) stroke(path, Math.max(ROAD[c][2], r.width * s) + pass * 1.6, ROAD[c][pass]);
    for (const t of P.theatres) { g.fillStyle = '#f2c14e'; g.fill(t); stroke(t, 1.2, '#8a5200'); }
    g.setTransform(DPR, 0, 0, DPR, 0, 0); g.setLineDash([]);
    // the places: dots, and labels where there is room (theatres first)
    const taken = [], free = (x, y, w, h) => { const r = [x - w / 2 - 3, y - h / 2 - 2, x + w / 2 + 3, y + h / 2 + 2]; if (taken.some(q => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1])) return false; taken.push(r); return true; };
    const PL = places().slice().sort((a, b) => (a.kind === 'theatre-door' ? 0 : a.kind === 'square' ? 1 : a.kind === 'district' ? 3 : 2) - (b.kind === 'theatre-door' ? 0 : b.kind === 'square' ? 1 : b.kind === 'district' ? 3 : 2));
    hit.length = 0;
    for (const p of PL) {
      const x = sx(p.at[0]), y = sz(p.at[1]); if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue;
      if (p.kind === 'district' && s > 0.25) continue;
      g.beginPath(); g.arc(x, y, p.kind === 'district' ? 3 : 4.5, 0, Math.PI * 2); g.fillStyle = KIND_ICON[p.kind] || '#5a3d2b'; g.fill(); g.lineWidth = 1.6; g.strokeStyle = '#fffaf0'; g.stroke();
      hit.push({ p, x, y });
      g.font = p.kind === 'theatre-door' ? '700 12px "Segoe UI", sans-serif' : p.kind === 'district' ? 'italic 600 11px "Segoe UI", sans-serif' : '600 11.5px "Segoe UI", sans-serif';
      const w = g.measureText(p.name).width;
      if (free(x + w / 2 + 8, y, w, 14)) { g.lineWidth = 3.4; g.strokeStyle = 'rgba(250,246,237,0.92)'; g.strokeText(p.name, x + 8, y + 4); g.fillStyle = p.kind === 'theatre-door' ? '#7a3a00' : '#2f2a24'; g.fillText(p.name, x + 8, y + 4); }
    }
    // you are here: an arrow along the camera's heading
    if (here) {
      const x = sx(here.x), y = sz(here.z), a = here.heading;
      g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, -13); g.lineTo(8, 9); g.lineTo(0, 4); g.lineTo(-8, 9); g.closePath();
      g.fillStyle = '#1565c0'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke(); g.restore();
      g.font = '700 12px "Segoe UI", sans-serif'; g.lineWidth = 3.4; g.strokeStyle = '#fff'; g.strokeText('You are here', x + 12, y - 10); g.fillStyle = '#1565c0'; g.fillText('You are here', x + 12, y - 10);
    }
    // the scale
    const m = [50, 100, 250, 500, 1000, 2000, 5000].find(v => v * s > 70) || 5000;
    g.fillStyle = '#2f2a24'; g.fillRect(14, H - 22, m * s, 3); g.font = '12px "Segoe UI", sans-serif'; g.fillText(m >= 1000 ? m / 1000 + ' km' : m + ' m', 14, H - 28);
    dirty = false;
  }
  const hit = [];
  function fillList() {
    const PL = places(), groups = [['Theatres', p => p.kind === 'theatre-door'], ['Squares and landmarks', p => p.kind !== 'theatre-door' && p.kind !== 'district'], ['Districts', p => p.kind === 'district']];
    list.innerHTML = '';
    for (const [title, f] of groups) {
      const h = document.createElement('h4'); h.textContent = title; list.appendChild(h);
      for (const p of PL.filter(f)) { const d = document.createElement('div'); d.textContent = p.name; d.onclick = () => go(p); d.onmouseenter = () => { cam.x = p.at[0] + 130 / cam.s; cam.z = p.at[1]; dirty = true; }; list.appendChild(d); }
    }
    if (reveal === 'built') { const n = document.createElement('div'); n.className = 'off'; n.textContent = 'Grey districts are not built yet.'; list.appendChild(n); }
  }
  function go(p) { api.close(); o.onTravel && o.onTravel(p); }
  // pan, zoom, hover, click
  let drag = null;
  cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, cx: cam.x, cz: cam.z, moved: false }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => {
    const r = cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
    if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true; cam.x = drag.cx - dx / cam.s; cam.z = drag.cz - dy / cam.s; dirty = true; return; }
    const h = hit.find(q => Math.hypot(q.x - px, q.y - py) < 9);
    if (h) { tip.style.display = 'block'; tip.style.left = (px + 14) + 'px'; tip.style.top = (py + 10) + 'px'; tip.innerHTML = '<b>' + h.p.name + '</b><br><small>click to go there</small>'; cv.style.cursor = 'pointer'; }
    else { tip.style.display = 'none'; cv.style.cursor = 'grab'; }
  });
  cv.addEventListener('pointerup', e => {
    const was = drag; drag = null; if (!was || was.moved) return;
    const r = cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top, h = hit.find(q => Math.hypot(q.x - px, q.y - py) < 9);
    if (h) go(h.p);
    else if (o.freeTravel && e.shiftKey) go({ id: 'point', name: 'A point on the map', kind: 'other', at: [wx(px), wz(py)] });
  });
  cv.addEventListener('wheel', e => { e.preventDefault(); const r = cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top, x = wx(px), z = wz(py), k = Math.exp(-e.deltaY * 0.0015); cam.s = Math.max(0.02, Math.min(8, cam.s * k)); cam.x = x - (px - W / 2) / cam.s; cam.z = z - (py - H / 2) / cam.s; dirty = true; }, { passive: false });
  el.querySelectorAll('.bar button').forEach(b => b.onclick = () => { if (b.dataset.v === 'close') return api.close(); fit(VIEWS[b.dataset.v]()); });
  addEventListener('resize', () => { if (api.isOpen) resize(); });
  const api = {
    el, get isOpen() { return el.classList.contains('on'); },
    open(view = 'here') { el.classList.add('on'); resize(); fit(VIEWS[view]()); fillList(); draw(); },
    close() { el.classList.remove('on'); tip.style.display = 'none'; },
    toggle() { this.isOpen ? this.close() : this.open(); },
    setReveal(r) { reveal = r; if (this.isOpen) { fillList(); dirty = true; } },
    update(camera) {   // each frame: where the camera is and which way it looks; redraws only while open
      if (!camera) return;
      const d = { x: 0, z: -1 }; if (camera.getWorldDirection) { const v = camera.getWorldDirection(new camera.position.constructor()); d.x = v.x; d.z = v.z; }
      const nh = { x: camera.position.x, z: camera.position.z, heading: Math.atan2(d.x, -d.z) };
      if (!here || Math.hypot(nh.x - here.x, nh.z - here.z) * cam.s > 1 || Math.abs(nh.heading - here.heading) > 0.05) { here = nh; dirty = true; }
      if (this.isOpen && dirty) draw();
    },
    places, draw: () => draw(), view: v => fit(VIEWS[v]()),
  };
  return api;
}
