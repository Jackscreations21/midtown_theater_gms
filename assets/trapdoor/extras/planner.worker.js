// planner.js off the page's own thread (a day takes a second or three). In: { id, key, was, state }. Out: { id, plan } or { id, error }
import { maker } from './planner-make.js';
let M = null; self.onmessage = async e => { const { id, key, was, state } = e.data; try { const m = await (M ??= maker()); m.set(state); self.postMessage({ id, plan: m.plan(key, was) }); } catch (x) { self.postMessage({ id, error: String(x && x.stack || x) }); } };
