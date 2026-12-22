// TAMARIND INTERNATIONAL — sound (WebAudio, synthesised, muted until asked): the nearest three aircraft with engines
// running each drive a voice (a fan whine and a filtered roar), louder with thrust, quieter with distance, pitched by a
// simple Doppler from the rate the distance changes; reverse thrust adds a burst of roar; a pushing tug beeps.
// Nobody has listened to it yet: the levels are a first guess.
const VOICES = 3;
export class AirportSound {
  constructor() { this.muted = true; this.ctx = null; this.cands = []; this.prev = new Map(); this.time = 0; }
  setMuted(m) {
    this.muted = m;
    if (!m && !this.ctx) this.init();
    if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.6, this.ctx.currentTime, 0.2);
  }
  init() {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const ctx = this.ctx = new AC();
    this.master = ctx.createGain(); this.master.gain.value = 0; this.master.connect(ctx.destination);
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    let b = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b = (b + 0.02 * w) / 1.02; d[i] = b * 3.5; }   // brown-ish noise
    this.voices = [];
    for (let i = 0; i < VOICES; i++) {
      const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 600;
      const roar = ctx.createGain(); roar.gain.value = 0;
      src.connect(lp); lp.connect(roar); roar.connect(this.master); src.start();
      const osc = ctx.createOscillator(); osc.type = 'sawtooth'; osc.frequency.value = 900;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 6; bp.frequency.value = 1200;
      const whine = ctx.createGain(); whine.gain.value = 0;
      osc.connect(bp); bp.connect(whine); whine.connect(this.master); osc.start();
      this.voices.push({ lp, roar, osc, bp, whine });
    }
    const bo = ctx.createOscillator(); bo.type = 'square'; bo.frequency.value = 1250; const bg = ctx.createGain(); bg.gain.value = 0; bo.connect(bg); bg.connect(this.master); bo.start();
    this.beep = bg;
  }
  // called for each aircraft near the camera during update
  observe(v, P, d, M, camera) { if (this.muted || !this.ctx) return; this.cands.push([d, v.id, P.eng, P.rev, P.phase, P.tug, P.v, v.type]); }
  update(dt, camera) {
    if (this.muted || !this.ctx) { this.cands.length = 0; return; }
    this.time += dt;
    const c = this.cands.filter(x => x[2] > 0.05).sort((a, b) => a[0] - b[0]).slice(0, VOICES);
    const now = this.ctx.currentTime;
    let tugNear = false;
    for (let i = 0; i < VOICES; i++) {
      const V = this.voices[i], x = c[i];
      if (!x) { V.roar.gain.setTargetAtTime(0, now, 0.3); V.whine.gain.setTargetAtTime(0, now, 0.3); continue; }
      const [d, id, eng, rev, phase, tug, vel, type] = x;
      const pd = this.prev.get(id) ?? d, rate = dt > 0 ? (d - pd) / dt : 0; this.prev.set(id, d);
      const dop = 340 / (340 + Math.max(-150, Math.min(150, rate)));           // closing: higher
      const att = 1 / (1 + (d / 120) ** 2) * (type === 'piston' ? 0.4 : type === 'wide' ? 1.3 : 1);
      const thrust = Math.min(1, eng + rev * 0.6);
      V.roar.gain.setTargetAtTime(att * (0.15 + thrust * 1.1), now, 0.15);
      V.lp.frequency.setTargetAtTime(300 + thrust * 1700 / (1 + d / 900), now, 0.2);
      V.whine.gain.setTargetAtTime(att * (0.05 + eng * 0.12) / (1 + d / 400), now, 0.15);
      V.osc.frequency.setTargetAtTime((type === 'turboprop' || type === 'piston' ? 90 : 700) * (0.6 + eng) * dop, now, 0.1);
      V.bp.frequency.setTargetAtTime((type === 'turboprop' || type === 'piston' ? 180 : 1400) * (0.6 + eng) * dop, now, 0.1);
      if (tug > 0.5 && d < 200 && vel > 0.1) tugNear = true;
    }
    // the tug's reversing beep: on for 0.15 s of every second (timed off the frames, not timers)
    this.beep.gain.setTargetAtTime(tugNear && (this.time % 1) < 0.15 ? 0.05 : 0, now, 0.01);
    this.cands.length = 0;
  }
  dispose() { if (this.ctx) this.ctx.close(); this.ctx = null; }
}
