/* THE PEOPLE'S VOICES FOR NOW  (assets/magic-show/speech.js; the owner: "lets do computer speach for now befor we finalize it"): the browser's own speech, no files.
   Everybody has a voice of their own, picked the same way every time from whatever this browser has, and a pitch and a rate, so that even with one voice installed they
   differ. It follows the show's clock: a line starts as the clock crosses it, a pause, a seek or a stop cuts it off, and a line entered in its first half second is still
   spoken. Without speech, or with it off, the captions carry the show. new Speech(lines, volume) · tick(P, playing) · cut() · on */
const PART = { cass: { want: 'm', gb: 1, pitch: 1.0, rate: 1.04, n: 0 }, augustin: { want: 'm', pitch: .72, rate: .92, n: 0 }, ren: { want: 'm', pitch: 1.14, rate: 1.16, n: 1 }, silas: { want: 'f', pitch: .92, rate: .88, n: 0 }, pip: { want: 'f', pitch: 1.5, rate: 1.02, n: 1 } };   // (silas: Sibyl Wray, the one woman of the four)
const WOMAN = /zira|susan|hazel|aria|jenny|michelle|samantha|karen|moira|tessa|victoria|fiona|libby|sonia|female|heera|catherine|linda|natasha/i, MAN = /david|mark|george|guy|daniel|alex|fred|ryan|james|\bmale|ravi|richard|christopher|eric|roger|thomas/i;
const british = L => L.find(v => /^en[-_]GB/i.test(v.lang) && MAN.test(v.name) && !WOMAN.test(v.name)) || null;
export class Speech {
  constructor(lines, volume) { this.S = typeof speechSynthesis === 'undefined' || typeof SpeechSynthesisUtterance === 'undefined' ? null : speechSynthesis; this.lines = lines; this.volume = volume; this.on = true; this.at = null; this.cur = -1; this.said = []; this.cast = null; }
  /* Cass is British: this computer's own British man if there is one, else the browser's (Chrome's "Google UK English Male": the line goes to Google to be spoken, and nothing but the line), else a man of this computer's.
     who gets which: English voices in the order of their names; those that say man or woman first to whoever wants one. Only voices that live in this computer, if it has any English one: the others send the words away to be spoken. */
  voices() {
    if (!this.S) return null; const all = this.S.getVoices(), key = all.map(v => v.name).join(); if (this.cast && this.castOf === key) return this.cast; const say = all.filter(v => /^en/i.test(v.lang)), own = say.filter(v => v.localService), en = (own.length ? own : say).sort((a, b) => (b.localService - a.localService) || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0)), f = en.filter(v => WOMAN.test(v.name)), m = en.filter(v => MAN.test(v.name) && !WOMAN.test(v.name)), out = {};
    for (const [who, p] of Object.entries(PART)) { const L = p.want === 'f' ? (f.length ? f : en) : (m.length ? m : en); out[who] = L.length ? L[p.n % L.length] : null; if (p.gb) out[who] = british(own) || british(say) || out[who]; } const rest = en.length ? en : all.filter(v => v.localService); for (let i = 1; i < 14; i++) out['v' + i] = rest.length ? rest[(i * 5 + 2) % rest.length] : null; this.castOf = key; return this.cast = out;
  }
  part(who) { const n = +(/^v(\d+)$/.exec(who) || [])[1] || 0; return PART[who] || { pitch: .8 + .09 * (n * 3 % 7), rate: .98 + .03 * (n % 4) }; }
  tick(P, playing) {
    if (!this.S) return; const was = this.at; this.at = playing ? P : null; if (!playing || !this.on || this.volume() < .02) { this.cut(); return; }
    const L = this.lines, jump = was === null || P < was - .05 || P > was + 1.2; if (jump) this.cut();
    for (let i = 0; i < L.length; i++) { const l = L[i]; if (l.P > P) break; if (i === this.cur || P > l.P + .5 || (!jump && l.P <= was)) continue; this.say(i); }
  }
  say(i) { const l = this.lines[i], p = this.part(l.who), v = this.voices(), u = new SpeechSynthesisUtterance(l.text), n = l.text.split(/\s+/).length; if (v && v[l.who]) { u.voice = v[l.who]; u.lang = u.voice.lang; } else u.lang = 'en-US'; u.pitch = p.pitch; u.rate = Math.min(1.5, Math.max(p.rate, n / 2.9 / Math.max(1, l.len))); u.volume = Math.min(1, this.volume()); u.onend = u.onerror = () => { if (this.u === u) { this.u = null; } }; this.S.cancel(); this.u = u; this.cur = i; this.said.push(i); this.S.speak(u); }   // (never two at once)
  cut() { this.cur = -1; if (this.u) { this.u = null; this.S.cancel(); } }
  dispose() { this.cut(); this.lines = []; }
}
