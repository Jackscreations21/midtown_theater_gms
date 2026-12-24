// THE ESCAPE ROOMS, PLAYED: what the eye is on, E and the mouse on it, the pocket at the foot of the screen, pages to read, the
// clock line. Shared by midtown.html (THE ESCAPE ROOMS) and escape-room.html. It owns its own elements and removes them.
const CSS = `
.esc-ui{position:fixed;inset:0;pointer-events:none;z-index:40;font:15px/1.4 system-ui,sans-serif;color:#f4efe6}
.esc-dot{position:absolute;left:50%;top:50%;width:8px;height:8px;margin:-4px;border-radius:50%;background:rgba(255,255,255,.55);box-shadow:0 0 4px #000}
.esc-dot.on{width:26px;height:26px;margin:-13px;background:none;border:2px solid #ffc861}
.esc-look{position:absolute;left:50%;top:calc(50% + 26px);transform:translateX(-50%);text-align:center;text-shadow:0 1px 4px #000,0 0 2px #000;white-space:nowrap}
.esc-look b{font-weight:600;font-size:17px}.esc-look span{display:block;color:#ffd98d;font-size:13px}
.esc-toast{position:absolute;left:50%;top:calc(50% + 78px);transform:translateX(-50%);color:#ffe3b0;text-shadow:0 1px 4px #000;font-style:italic}
.esc-say{position:absolute;left:50%;bottom:120px;transform:translateX(-50%);max-width:min(760px,86vw);text-align:center;background:rgba(10,8,6,.72);border-radius:8px;padding:8px 16px;font-size:18px}
.esc-clock{position:absolute;left:50%;top:56px;transform:translateX(-50%);font:700 26px "Courier New",monospace;color:#ff6a4a;background:rgba(8,6,6,.6);padding:2px 14px;border-radius:7px}
.esc-bag{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);display:flex;gap:8px}
.esc-bag div{width:76px;height:76px;border-radius:10px;background:rgba(16,13,10,.75);border:1px solid rgba(255,214,140,.4);position:relative;display:flex;align-items:center;justify-content:center;text-align:center;font-size:11px;line-height:1.15;overflow:hidden}
.esc-bag div:last-child{border:2px solid #ffc861;background:rgba(48,38,22,.85)}
.esc-bag i{position:absolute;left:5px;top:2px;font-style:normal;color:#ffc861;font-size:12px}.esc-bag canvas{width:70px;height:70px}
.esc-bar{position:absolute;left:50%;top:calc(50% + 62px);transform:translateX(-50%);width:150px;height:6px;border-radius:4px;background:rgba(0,0,0,.55);overflow:hidden}.esc-bar div{height:100%;background:#ffc861}
.esc-read{position:fixed;inset:0;background:rgba(6,5,4,.74);z-index:60;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:10px;color:#eee;font:14px system-ui}
.esc-read canvas{max-width:92vw;max-height:84vh;border-radius:5px;box-shadow:0 14px 60px #000}`;
const el = (c, p) => { const d = document.createElement('div'); d.className = c; if (p) p.appendChild(d); return d; };

export class Player {
  // o: { THREE, camera, dom, pointer() → {x, y} in −1…1 or null (centre), sfx, onRead(open), blocked() → bool }
  constructor(o) {
    Object.assign(this, o); if (!document.getElementById('esc-css')) { const s = document.createElement('style'); s.id = 'esc-css'; s.textContent = CSS; document.head.appendChild(s); }
    this.ui = el('esc-ui', document.body); this.dot = el('esc-dot', this.ui); this.look = el('esc-look', this.ui); this.toastEl = el('esc-toast', this.ui); this.sayEl = el('esc-say', this.ui); this.clockEl = el('esc-clock', this.ui); this.bagEl = el('esc-bag', this.ui); this.bar = el('esc-bar', this.ui); this.barK = el('', this.bar);
    this.toastEl.style.display = this.sayEl.style.display = this.clockEl.style.display = this.bar.style.display = 'none'; this.ray = new this.THREE.Raycaster(); this.v = new this.THREE.Vector2(); this.room = null; this.extra = []; this.at = null; this.held = null; this.tToast = this.tSay = 0; this.show(false);
    this._kd = e => this.key(e, true); this._ku = e => this.key(e, false); addEventListener('keydown', this._kd, true); addEventListener('keyup', this._ku, true); this._w = e => { const c = this.at; if (this.on && c && c.wheel) { c.wheel(Math.sign(e.deltaY)); e.preventDefault(); e.stopPropagation(); } }; this.dom.addEventListener('wheel', this._w, { passive: false, capture: true });
  }
  dispose() { removeEventListener('keydown', this._kd, true); removeEventListener('keyup', this._ku, true); this.dom.removeEventListener('wheel', this._w, { capture: true }); this.closeRead(); this.ui.remove(); }
  show(v) { this.on = v; this.ui.style.display = v ? '' : 'none'; if (!v) { this.release(); this.at = null; } }
  setRoom(room) {
    if (this.room === room) return; this.release(); this.room = room; this.at = null; this.bagKey = null; if (room && !room._pl) { room._pl = true; const g = room.game; g.on('refused', (id, st) => { if (this.room === room && !room.silent) this.toast(st === 'done' || st === 'solving' ? 'That is done.' : 'It does nothing yet. Something is missing.'); }); g.on('holding', (id, k, others, how) => { if (this.room === room && !room.silent) { this.barT = 0.2; this.barV = Math.min(1, k); if (others.length && how === 'wedge' && !g._wedge) { g._wedge = true; this.toast('A sprung wedge holds the other one for you.'); } } }); }
  }
  /* ---- the controls in reach: the room's, and the framework's own (exit button, call button, doors) */
  list() { const r = this.room; return r ? this.extra.concat(r.controls) : this.extra; }
  sees(o) { for (; o; o = o.parent) if (!o.visible) return false; return true; }
  find() {
    const p = this.pointer && this.pointer(); this.v.set(p ? p.x : 0, p ? p.y : 0); this.ray.setFromCamera(this.v, this.camera); this.ray.far = 3.2; const L = this.list(), objs = [], who = new Map();
    for (const c of L) { if (c.when && !c.when()) continue; if (c.prop && this.room && this.room.game.propState(c.prop) !== 'home') continue; if (!c.object || !this.sees(c.object)) continue; objs.push(c.object); c.object.traverse(m => who.set(m, c)); }
    let best = null, bd = 1e9; for (const h of this.ray.intersectObjects(objs, true)) { const c = who.get(h.object); if (h.distance <= (c.reach || 1.8) + 0.25 && h.distance < bd) { bd = h.distance; best = c; } }
    if (best && this.block && this.block(this.ray.ray, bd)) return null; return best;
  }
  text(c) { const L = typeof c.label === 'function' ? c.label() : c.label; if (L) return L; if (c.prop && this.room) { const [a, b] = c.prop.split('.'), q = this.room.props[a]; return (b ? q.parts[b].label : q.label) || c.prop; } return c.id; }
  verb(c) { return c.hint || (c.prop ? 'take it' : c.read ? 'read it' : c.hold ? 'hold' : c.drag ? 'hold and move the mouse' : 'use it'); }
  press(c) {
    if (!c) return; const g = this.room && this.room.game; if (this.onPress) this.onPress(c); if (c.prop && g) { if (g.take(c.prop)) this.sfx && this.sfx('paper', { gain: 0.6 }); const [a, b] = c.prop.split('.'), q = this.room.props[a], d = b ? q.parts[b] : q; if (d.read && !c.press) this.read(d.read); if (c.press) c.press(); return; }
    if (c.press) c.press(); if (c.read) this.read(c.read); if (c.hold || c.drag) this.held = { c, t: 0 };
  }
  release() { const h = this.held; this.held = null; if (h && h.c.release) h.c.release(h.t); }
  drag(dx, dy) { if (this.held && this.held.c.drag) { this.held.c.drag(dx, dy); return true; } return false; }
  down() { if (this.reading) { this.closeRead(); return true; } if (!this.on) return false; const c = this.at; if (!c) return false; this.press(c); return true; }     // the mouse button on what is looked at
  up() { this.release(); }
  key(e, dn) {
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; if (this.reading) { if (dn && ['KeyE', 'Escape', 'Enter', 'Space'].includes(e.code)) { this.closeRead(); e.stopImmediatePropagation(); e.preventDefault(); } return; } if (!this.on) return;
    if (e.code === 'KeyE') { if (dn && !e.repeat && this.at) { this.press(this.at); e.stopImmediatePropagation(); e.preventDefault(); } else if (dn && e.repeat && this.held) e.stopImmediatePropagation(); else if (!dn) this.release(); }
    else if (dn && /^Digit[1-9]$/.test(e.code) && this.room) { const id = this.room.game.bag[+e.code[5] - 1]; if (id) { const [a, b] = id.split('.'), q = this.room.props[a], d = b ? q.parts[b] : q; this.room.game.pick(id); if (d.read) this.read(d.read); else this.toast(`In hand: ${d.label || id}`); e.stopImmediatePropagation(); } }
  }
  read(r) { r = typeof r === 'function' ? r() : r; if (!r) return; this.closeRead(); this.reading = el('esc-read', document.body); const c = document.createElement('canvas'), dpr = Math.min(2, devicePixelRatio || 1); c.width = r.w * dpr; c.height = r.h * dpr; c.style.width = r.w + 'px'; const g = c.getContext('2d'); g.scale(dpr, dpr); r.draw(g, r.w, r.h); this.reading.appendChild(c); const t = el('', this.reading); t.textContent = (r.title ? r.title + ' — ' : '') + 'E or a click to put it down'; this.reading.onpointerdown = e => { e.stopPropagation(); this.closeRead(); }; this.sfx && this.sfx('paper'); this.onRead && this.onRead(true); }
  closeRead() { if (this.reading) { this.reading.remove(); this.reading = null; this.onRead && this.onRead(false); } }
  toast(s) { this.toastEl.textContent = s; this.toastEl.style.display = ''; this.tToast = 2.6; }
  say(s, sec) { this.sayEl.textContent = s; this.sayEl.style.display = s ? '' : 'none'; this.tSay = sec || Math.max(2.5, 0.06 * s.length + 1.5); }
  clock(s) { const v = s === null || s === undefined ? '' : `${Math.floor(Math.ceil(s) / 60)}:${String(Math.ceil(s) % 60).padStart(2, '0')}`; if (v === this._cl) return; this._cl = v; this.clockEl.textContent = v; this.clockEl.style.display = v ? '' : 'none'; }
  bag() { const g = this.room && this.room.game, k = g ? this.room.data?.id + g.bag.join() : ''; if (k === this.bagKey) return; this.bagKey = k; this.bagEl.textContent = ''; if (g) g.bag.forEach((id, i) => { const [a, b] = id.split('.'), q = this.room.props[a], d = b ? q.parts[b] : q, x = el('', this.bagEl); if (d.icon) { const c = document.createElement('canvas'); c.width = c.height = 96; d.icon(c.getContext('2d'), 96, 96); x.appendChild(c); } else x.append(d.label || id); const n = document.createElement('i'); n.textContent = i + 1; x.appendChild(n); x.title = d.label || id; }); }
  tick(dt) {
    if (this.tToast > 0 && (this.tToast -= dt) <= 0) this.toastEl.style.display = 'none'; if (this.tSay > 0 && (this.tSay -= dt) <= 0) this.sayEl.style.display = 'none'; if (this.barT > 0) { this.barT -= dt; this.bar.style.display = ''; this.barK.style.width = 100 * this.barV + '%'; } else this.bar.style.display = 'none';
    if (!this.on) return; if (this.held) { this.held.t += dt; if (this.held.c.hold) this.held.c.hold(dt, this.held.t); const gone = !this.held.c.drag && this.find() !== this.held.c; if (gone) this.release(); } else { const c = this.reading || (this.blocked && this.blocked()) ? null : this.find(); if (c !== this.at || c || this._lk) { this.at = c; const t = c ? `<b></b><span></span>` : ''; if (this._lk !== c) { this._lk = c; this.look.innerHTML = t; this.dot.className = c ? 'esc-dot on' : 'esc-dot'; } if (c) { const a = this.text(c), b = 'E: ' + this.verb(c), B = this.look.firstChild; if (B.textContent !== a) B.textContent = a; if (B.nextSibling.textContent !== b) B.nextSibling.textContent = b; } } } this.bag();
  }
}
