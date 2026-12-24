// records.js off the page's own thread. In: { id, state, key, at }: work out that date; a newer message stops the older. Out: { id, …what records.js yields } and { id, end: true }
import { maker } from './records.js';
let M = null, cur = 0; const breathe = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
self.onmessage = async e => { const { id, state, key, at } = e.data; cur = id; try { const m = await (M ??= maker()); if (cur !== id) return; m.set(state); for await (const x of m.run(key, at)) { await breathe(); if (cur !== id) return; if (x) self.postMessage({ id, ...x }); } self.postMessage({ id, end: true }); } catch (x) { self.postMessage({ id, error: String(x && x.stack || x) }); } };
