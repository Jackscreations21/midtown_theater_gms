// THE STAFF: the day's plan is made here, off the page's own thread. Messages: { setup } once, then { id, input } → { id, day } or { id, error }.
import { maker } from './inputs.js';
let m = null; self.onmessage = async e => { const d = e.data; try { if (d.setup) { m = maker(d.setup); return; } const day = await m.plan(d.input); day.mask = m.mask(); self.postMessage({ id: d.id, day }); } catch (x) { self.postMessage({ id: d.id, error: String(x && x.stack || x) }); } };
