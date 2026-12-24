// THE TOWERS: what they look like. One material for all of them, unlit as THE STREET's are (its sun, sky, night and haze: the same uniform objects when the page hands them over),
// no real light, nothing in the shadow pass. The windows are drawn, not built: each has its depth in the wall, its bars, its blind, a room behind it when it is lit.
import { LOOKS } from './plan.js';
export const ROWS = 64, COLS = 64;      // towers, floors: the tables' size
const rgb = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];
// the five materials' grain, a tile four metres square: R brick, G ashlar, B concrete and plaster, A slow weather
export async function grain(THREE, size, rest = async () => {}) {
  const n = size, D = new Uint8Array(n * n * 4), hash = (x, y, s) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const noise = (x, y, f, s) => { const X = x * f, Y = y * f, i = Math.floor(X), j = Math.floor(Y), a = X - i, b = Y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), g = (p, q) => hash(((p % f) + f) % f, ((q % f) + f) % f, s); return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; };
  const BW = 18, BH = 52, SW = 4, SH = 8;
  for (let j = 0; j < n; j++) { if (j % 32 === 31) await rest(); for (let i = 0; i < n; i++) {
    const x = i / n, y = j / n, k = (j * n + i) * 4, fine = hash(i, j, 5), mid = noise(x, y, 32, 3) * 0.6 + noise(x, y, 64, 4) * 0.4, slow = noise(x, y, 3, 1) * 0.6 + noise(x, y, 8, 2) * 0.4;
    const r = Math.floor(y * BH), bx = x * BW + (r % 2) * 0.5, bi = Math.floor(bx), fx = bx - bi, fy = y * BH - r, mort = Math.min(fx, 1 - fx) * 4 / BW < 0.006 || Math.min(fy, 1 - fy) * 4 / BH < 0.007;
    D[k] = mort ? 150 + 20 * fine : 150 + 78 * hash(((bi % BW) + BW) % BW, r, 7) + 20 * (fine - 0.5) + 14 * (mid - 0.5);
    const q = Math.floor(y * SH), sx = x * SW + (q % 2) * 0.5, si = Math.floor(sx), gx = sx - si, gy = y * SH - q, joint = Math.min(gx, 1 - gx) * 4 / SW < 0.011 || Math.min(gy, 1 - gy) * 4 / SH < 0.011;
    D[k + 1] = joint ? 142 : 190 + 28 * hash(((si % SW) + SW) % SW, q, 9) + 16 * (mid - 0.5) + 10 * (fine - 0.5);
    D[k + 2] = 198 + 30 * (mid - 0.5) + 14 * (fine - 0.5) + 16 * (slow - 0.5); D[k + 3] = 255 * (0.25 + 0.75 * slow);
  } }
  const t = new THREE.DataTexture(D, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; return t;
}
// the towers' own numbers, eight texels a tower
export function table(THREE, towers) {
  const D = new Float32Array(8 * ROWS * 4), set = (r, c, v) => D.set(v, (r * 8 + c) * 4), USE = { office: 0, flats: 1, hotel: 2 };
  for (const t of towers) { const K = LOOKS[t.look], i = t.index, tint = t.tint || {}, v = ((t.seed * 13) % 97) / 97 * 0.1 - 0.05, m = c => c.map(x => Math.min(1, x * (1 + v)));
    set(i, 0, [...m(rgb(tint.wall ?? K.wall)), USE[t.use]]); set(i, 1, [...m(rgb(tint.trim ?? K.trim)), K.tex]); set(i, 2, [...rgb(K.glass), K.refl]); set(i, 3, K.win); set(i, 4, [...K.bars, K.band, (t.seed % 1000) / 7.3]);
    set(i, 5, [t.use === 'office' && t.age > 1950 ? t.tiers[0].f1 : -9, t.tiers[t.tiers.length - 1].y0, t.top, 0]); set(i, 6, [t.age < 1950 ? 1 : 0.55, ['spire', 'deco', 'lantern', 'glass', 'sawn'].includes(t.crown) ? 1 : 0.6, t.buy ? 1 : 0, 0]); }
  const x = new THREE.DataTexture(D, 8, ROWS, THREE.RGBAFormat, THREE.FloatType); x.needsUpdate = true; return x;
}
export function floors(THREE) { const t = new THREE.DataTexture(new Uint8Array(COLS * ROWS), COLS, ROWS, THREE.RedFormat); t.unpackAlignment = 1; t.needsUpdate = true; return t; }
// the names on the buildings he can buy, and their boards by the street door: → { tex, rect: id → { name, board } } (the board's lower half is left blank: the money helper's)
export function signs(THREE, list, h = 72) {
  const W = 1024, c = document.createElement('canvas'), n = Math.max(1, list.length); c.width = W; c.height = Math.max(256, n * h + 256); const g = c.getContext('2d'), H = c.height, R = {}; g.fillStyle = '#1b1a18'; g.fillRect(0, 0, W, H);
  const bw = Math.floor(W / 6), bh = 250; list.forEach((t, i) => { const y = i * h; g.fillStyle = '#20302a'; g.fillRect(0, y, W, h); g.fillStyle = '#ecd9a4'; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = 46; const T = t.name.toUpperCase().split('').join('\u200a'); do g.font = `600 ${s}px Georgia, "Times New Roman", serif`; while (g.measureText(T).width > W - 60 && --s > 20); g.fillText(T, W / 2, y + h / 2 + 2);
    const x = i * bw, Y = n * h + 3; g.fillStyle = '#22302b'; g.fillRect(x, Y, bw - 2, bh); g.strokeStyle = '#c9a861'; g.lineWidth = 3; g.strokeRect(x + 7, Y + 7, bw - 16, bh - 14); g.fillStyle = '#ecd9a4'; const words = t.name.split(' '), L = []; for (const w of words) { if (L.length && (L[L.length - 1] + ' ' + w).length < 13) L[L.length - 1] += ' ' + w; else L.push(w); } g.font = '600 20px Georgia, serif'; L.forEach((l, k) => g.fillText(l, x + bw / 2, Y + 34 + k * 24)); g.font = '15px Georgia, serif'; g.fillText(t.buy.address, x + bw / 2, Y + 44 + L.length * 24);
    R[t.id] = { name: [0, 1 - (y + h) / H, 1, 1 - y / H], board: [x / W, 1 - (Y + bh) / H, (x + bw - 2) / W, 1 - Y / H] }; });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; return { tex: t, rect: R, w: c.width, h: c.height };
}

export function material(THREE, U, low) {
  return new THREE.ShaderMaterial({
    name: 'street: towers', uniforms: U, glslVersion: THREE.GLSL3, transparent: true, blending: THREE.NoBlending, depthWrite: true, defines: low ? { LOW: 1 } : {},   // (transparent only so that it is drawn after the street's sky, a dome 165 m round the eye that covers what is past it)
    vertexShader: `
      in vec4 aFac; in vec4 aN; in vec4 aId; uniform sampler2D tTab; uniform float time;
      out vec4 vFac; out vec3 vW; out vec3 vWsh; flat out vec3 vN; flat out ivec2 vId; flat out vec4 A; flat out vec4 B; flat out vec4 C; flat out vec4 D; flat out vec4 E; flat out vec4 M;
      void main() {
        int id = int(aId.x + 0.5); vId = ivec2(id, int(aId.y + 0.5)); A = texelFetch(tTab, ivec2(0, id), 0); B = texelFetch(tTab, ivec2(1, id), 0); C = texelFetch(tTab, ivec2(2, id), 0); D = texelFetch(tTab, ivec2(3, id), 0); E = texelFetch(tTab, ivec2(4, id), 0); M = texelFetch(tTab, ivec2(5, id), 0);
        vFac = aFac; vN = normalize(aN.xyz); vWsh = vec3(aId.w / 255.0, aN.w, aId.z / 255.0); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz;
        vec4 mv = viewMatrix * w; gl_Position = projectionMatrix * mv; float d = -mv.z;
        if (d > 150.0 && projectionMatrix[2][3] < -0.5) { float e = 150.0 + 46.0 * (1.0 - exp(-(d - 150.0) / 110.0)); gl_Position.z = (projectionMatrix[3][2] - projectionMatrix[2][2] * e) / e * gl_Position.w; }   // the page's camera ends at 200 m: what is past 150 is drawn into the last of its depth, still in order
        if (M.w > 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      }`,
    fragmentShader: `
      precision highp float; precision highp int; uniform sampler2D tGrain; uniform sampler2D tFloor; uniform sampler2D tSign; uniform sampler2D tTab;
      uniform float k; uniform vec3 amb; uniform float sun; uniform vec3 sunDir; uniform vec3 fogC; uniform float fogF; uniform vec3 occ; uniform float slow; uniform float blink;
      in vec4 vFac; in vec3 vW; in vec3 vWsh; flat in vec3 vN; flat in ivec2 vId; flat in vec4 A; flat in vec4 B; flat in vec4 C; flat in vec4 D; flat in vec4 E; flat in vec4 M; out vec4 outC;
      float h1(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      vec3 sky(vec3 d) { float t = clamp(d.y, 0.0, 1.0); vec3 z = mix(vec3(0.36, 0.56, 0.84), vec3(0.015, 0.02, 0.06), k); return mix(fogC, z, pow(t, 0.55)); }
      // what a pane mirrors: the sky, and the other side of the street up to a ragged skyline
      vec3 mirror(vec3 r) { float a = atan(r.x, r.z) * 9.0, i = floor(a), hh = 0.10 + 0.42 * h1(vec2(i, 3.0)) * h1(vec2(i, 8.0)) + 0.06; vec3 s = sky(r); float w = fwidth(r.y) + 0.012; float city = 1.0 - smoothstep(hh - w, hh + w, r.y);
        vec3 c = mix(vec3(0.44, 0.42, 0.40), vec3(0.58, 0.50, 0.42), h1(vec2(i, 5.0))) * (amb + sun * 0.4 * h1(vec2(i, 6.0))); c = mix(c, vec3(0.9, 0.7, 0.45), k * 0.12); return mix(s, c, city * 0.85); }
      float box1(float x, float a, float b, float w) { return clamp((x - a) / w + 0.5, 0.0, 1.0) * clamp((b - x) / w + 0.5, 0.0, 1.0); }
      vec3 wallOf(float tex, vec2 m, vec3 base) { vec4 g = texture(tGrain, m / 4.0); vec4 g2 = texture(tGrain, m / 37.0 + 0.31); float v = tex < 0.5 ? g.r : tex < 2.5 ? g.g : g.b; return base * (0.30 + 0.84 * v) * (0.86 + 0.26 * g2.a); }
      vec3 light(vec3 n, float open) { float l = max(dot(n, sunDir), 0.0); vec3 up = mix(vec3(0.86, 0.84, 0.82), vec3(1.06, 1.07, 1.1), n.y * 0.5 + 0.5); return amb * up * mix(0.72, 1.12, open) + sun * l * vec3(1.12, 1.06, 0.94); }
      void main() {
        vec3 V = normalize(vW - cameraPosition), N = vN, T = normalize(vec3(N.z, 0.0, -N.x) + vec3(1e-5, 0.0, 0.0)); float dist = length(vW - cameraPosition); int part = vId.y; float seed = E.w; vec3 col, glow = vec3(0.0); float open = vWsh.y; vec3 Lt = light(N, open);
        vec2 mm = abs(N.y) > 0.6 ? vW.xz : vec2(dot(vW, T), vW.y);
        if (part == 0) {
          vec2 f = vFac.xy, cell = floor(f), p = f - cell, bay = vFac.zw, w = max(fwidth(f), vec2(1e-4)); vec2 wm = w * bay; float far = smoothstep(0.35, 0.9, max(w.x, w.y));
          vec3 wall = wallOf(B.w, vec2(f.x * bay.x, vW.y), A.rgb) * Lt; vec2 lo = vec2(0.5 - D.x * 0.5, D.z), hi = vec2(0.5 + D.x * 0.5, D.z + D.y);
          float has = step(h1(vec2(cell.x + floor(dot(N.xz, vec2(7.0, 13.0))) * 17.0, seed)), vWsh.z);
          float mech = step(abs(cell.y - M.x), 0.5); has *= 1.0 - mech;
          float inX = box1(p.x, lo.x, hi.x, w.x), inY = box1(p.y, lo.y, hi.y, w.y), in1 = inX * inY * has;
          // the wall itself: the dark panel between one window and the next, a sill and a head in the trim
          vec3 panel = mix(A.rgb * 0.30, C.rgb * 0.62, step(3.5, B.w)); wall = mix(wall, panel * Lt * (0.9 + 0.2 * p.y), inX * E.z * has * (1.0 - inY));
          if (B.w < 2.5) { float s = box1(p.x, lo.x - 0.09 / bay.x, hi.x + 0.09 / bay.x, w.x) * has; wall = mix(wall, B.rgb * Lt * 0.96, s * box1(p.y, lo.y - 0.13 / bay.y, lo.y, w.y)); wall = mix(wall, B.rgb * Lt * 0.84, s * box1(p.y, hi.y, hi.y + 0.20 / bay.y, w.y) * (1.0 - E.z)); wall *= 1.0 - 0.28 * s * box1(p.y, lo.y - 0.34 / bay.y, lo.y - 0.13 / bay.y, w.y * 3.0); }
          if (B.w > 3.5) { vec3 sp = C.rgb * (0.55 + 0.16 * h1(cell + seed)) * Lt + mirror(reflect(V, N)) * 0.22; wall = mix(sp, B.rgb * Lt * 0.9, 1.0 - inX); }
          if (mech > 0.5) { float s = smoothstep(0.25, 0.75, abs(fract(vW.y * 3.2) - 0.5) * 2.0); wall = mix(B.rgb * 0.42, B.rgb * 0.16, mix(s, 0.5, clamp(wm.y * 6.0, 0.0, 1.0))) * Lt; }
          if (in1 > 0.002) {
            // the glass stands back in the wall: where this ray meets it, or the side of the opening it meets first
            vec3 vt = vec3(dot(V, T), V.y, max(-dot(V, N), 0.06)); vec2 q = p; vec3 win; float side = 0.0;
            #ifndef LOW
            q = p + vt.xy / vt.z * D.w / bay;
            #endif
            vec2 c = clamp(q, lo, hi); vec2 out2 = abs(q - c) * bay; side = clamp(max(out2.x, out2.y) / max(max(wm.x, wm.y), 0.004), 0.0, 1.0);
            vec2 g = (c - lo) / (hi - lo); vec2 size = (hi - lo) * bay;                        // 0…1 over the pane
            float r0 = h1(cell + seed), r1 = h1(cell.yx * 1.7 + seed * 3.1), r2 = h1(cell * 2.3 + seed + 9.0);
            int fl = int(cell.y); int st = fl >= 0 && fl < 64 ? int(texelFetch(tFloor, ivec2(fl, vId.x), 0).r * 255.0 + 0.5) : 0;
            // lit or not: offices by the half floor, flats and rooms one by one; each window thinks again now and then as the clock goes on
            float e = floor(slow + r1), zone = floor(cell.x / 5.0), hf = h1(vec2(cell.y * 3.0 + zone * 11.0 + floor(slow * 0.5 + h1(vec2(cell.y, zone))) * 5.0, seed)), hw = h1(vec2(cell.x + e * 7.0, cell.y * 1.31 + seed + e));
            float share = A.w < 0.5 ? occ.x : A.w < 1.5 ? occ.y : occ.z, cut = share < 0.5 ? sqrt(0.487 * share) : 1.0 - sqrt(0.487 * (1.0 - share)), on = A.w < 0.5 ? step(mix(hf, hw, 0.42), cut) : step(hw, share);
            vec3 tone = A.w < 0.5 ? mix(vec3(1.0, 0.93, 0.78), vec3(0.90, 0.96, 1.0), step(0.55, hf)) : mix(vec3(1.0, 0.72, 0.42), vec3(1.0, 0.86, 0.64), r2); if (A.w > 0.5 && r0 > 0.93) tone = vec3(0.45, 0.62, 1.0);
            float power = (A.w < 0.5 ? 0.78 : 0.68) * (0.6 + 0.5 * r1); float blind = r2 < 0.45 ? r1 * 0.75 : r2 > 0.9 ? 1.0 : 0.0; float bare = 0.0;
            if (st == 1) { on = step(hw, max(share, 0.55 * k)); }                                              // let: somebody is always about
            else if (st == 2) { on = 0.0; blind = 0.0; bare = 1.0; }                                            // empty: dark, no blinds, the floor bare to its columns
            else if (st == 3) { on = step(hw, max(share, 0.72)); tone = mix(tone, vec3(1.0, 0.80, 0.48), 0.6); } // his, let
            else if (st == 4) { on = 1.0; tone = vec3(1.0, 0.86, 0.60); blind = 0.0; power = 0.95; }             // his, built out
            float lit = on * mix(0.10, 1.0, k); if (st >= 3) lit = max(lit, on * 0.34);
            vec3 room = vec3(0.055, 0.06, 0.07) * (0.6 + amb * 0.9) * (0.7 + 0.8 * r0);
            #ifndef LOW
            if (dist < 130.0) { vec3 ro = vec3(g * size, 0.0), rd = vec3(vt.xy, vt.z), bx = vec3(size.x, size.y + 0.25, 4.6); float side2 = rd.x > 0.0 ? (bx.x * 1.15 - ro.x) / rd.x : (-bx.x * 0.15 - ro.x) / min(rd.x, -1e-4), ud = rd.y > 0.0 ? (bx.y - ro.y) / max(rd.y, 1e-4) : (-0.8 - ro.y) / min(rd.y, -1e-4), bk = bx.z / rd.z;
              float t = min(min(side2, ud), bk); vec3 h = ro + rd * t; float s = t == bk ? 0.62 - 0.22 * step(0.55, h1(vec2(floor(h.x * 1.6), cell.y + r0 * 9.0))) * step(h.y, 1.3) : t == side2 ? 0.50 : rd.y > 0.0 ? 1.25 * (0.72 + 0.5 * step(0.62, fract(h.z * 0.6)) ) : 0.30; s *= 1.0 - 0.05 * h.z; room = room * (0.6 + s) + tone * power * lit * (0.42 + s) * 1.35; }
            else room += tone * power * lit * 1.12;
            #else
            room += tone * power * lit * 1.1;
            #endif
            // the blind, drawn down so far; lit through at night
            float bl = clamp((g.y - (1.0 - blind)) / max(w.y / (hi.y - lo.y), 0.01) + 0.5, 0.0, 1.0) * step(0.01, blind); vec3 blc = mix(vec3(0.80, 0.77, 0.69), vec3(0.66, 0.68, 0.68), r0); room = mix(room, blc * (0.34 * Lt) + tone * power * lit * 0.62, bl * 0.92);
            if (bare > 0.5) { float cw = box1(fract(g.x * 1.0), 0.44, 0.56, w.x / (hi.x - lo.x)); room = mix(vec3(0.045, 0.05, 0.055), vec3(0.17, 0.165, 0.155), 0.35 + 0.4 * cw) * (0.25 + Lt * 0.75); }
            // the glass over it: what it mirrors, a little out of true from pane to pane
            vec3 nn = normalize(N + T * (r0 - 0.5) * 0.035 + vec3(0.0, (r1 - 0.5) * 0.03, 0.0)), R = reflect(V, nn); float fr = mix(C.a * 0.55, 1.0, pow(1.0 - clamp(-dot(V, nn), 0.0, 1.0), 4.0)); if (R.y < 0.0) R.y = -R.y * 0.2; vec3 mir = mirror(R);
            win = mix(room, C.rgb * 0.55 * Lt, B.w > 3.5 ? 0.45 * (1.0 - lit) : 0.12 * (1.0 - lit)) * (1.0 - fr * 0.75) + mir * fr * mix(1.0, 0.62, k); win += vec3(1.0, 0.93, 0.8) * pow(max(dot(R, sunDir), 0.0), 900.0) * 3.0 * (1.0 - k);
            // bars and frame
            vec2 pn = g * E.xy, b2 = min(fract(pn), 1.0 - fract(pn)) * size / E.xy, bw = vec2(B.w > 3.5 ? 0.02 : 0.032); float bar = max(clamp((bw.x - b2.x) / wm.x + 0.5, 0.0, 1.0), clamp((bw.y - b2.y) / wm.y + 0.5, 0.0, 1.0)); vec2 ed = min(g, 1.0 - g) * size; bar = max(bar, clamp((0.055 - min(ed.x, ed.y)) / max(wm.x, wm.y) + 0.5, 0.0, 1.0));
            vec3 frame = (B.w < 0.5 ? mix(vec3(0.78, 0.75, 0.68), vec3(0.16, 0.20, 0.19), step(0.5, fract(seed * 3.7))) : B.w < 2.5 ? vec3(0.17, 0.18, 0.18) : B.rgb * 0.55) * Lt; win = mix(win, frame, bar * (1.0 - far * 0.7));
            // the shade of the head and the jamb on the glass, and the sides of the opening
            #ifndef LOW
            float sz = dot(sunDir, N); if (sz > 0.03) { vec2 so = vec2(dot(sunDir, T), sunDir.y) / sz * D.w / bay; vec2 sp = c + so; float shade = 1.0 - box1(sp.x, lo.x, hi.x, w.x) * box1(sp.y, lo.y, hi.y, w.y); win *= 1.0 - 0.38 * shade * (1.0 - k); }
            vec3 rev = wallOf(B.w, q * bay, A.rgb) * (out2.y > out2.x ? (q.y > hi.y ? amb * 0.5 : amb * 1.05 + sun * max(sunDir.y, 0.0) * 0.8) : amb * 0.68 + sun * 0.6 * max(dot(sunDir, T) * (q.x > hi.x ? -1.0 : 1.0), 0.0)); rev += tone * lit * power * 0.12 * k; win = mix(win, rev, side);
            #endif
           
            col = mix(wall, win, in1);
          } else col = wall;
          // his floors wear a thin line of light along the sill, day and night
          { int fl = int(cell.y); int st = fl >= 0 && fl < 64 ? int(texelFetch(tFloor, ivec2(fl, vId.x), 0).r * 255.0 + 0.5) : 0; if (st >= 3) { float ln = box1(p.y, 0.035, 0.085, w.y); col = mix(col, st == 4 ? vec3(1.0, 0.74, 0.34) : vec3(0.94, 0.86, 0.62), ln * mix(0.75, 1.0, k)); } }
        } else if (part == 1) col = wallOf(B.w, mm, A.rgb) * Lt;
        else if (part == 2) col = wallOf(3.0, mm, B.rgb) * Lt;
        else if (part == 3) col = wallOf(3.0, mm * 0.7, vec3(0.42, 0.41, 0.40)) * Lt;
        else if (part == 4) col = vec3(0.17, 0.18, 0.185) * Lt * 1.1;
        else if (part == 5) { float s = fract(atan(N.x, N.z) * 9.0); col = vec3(0.46, 0.33, 0.23) * (0.8 + 0.25 * step(0.12, s)) * (0.8 + 0.3 * texture(tGrain, mm / 3.0).a) * Lt; }
        else if (part == 6) { vec3 R = reflect(V, N); col = mix(C.rgb * 0.75 * Lt, mirror(vec3(R.x, abs(R.y), R.z)), 0.42); float t = box1(vFac.y, 1.02, 1.2, max(fwidth(vFac.y), 1e-4)); col = mix(col, B.rgb * Lt * 0.8, t); }
        else if (part == 7) { col = mix(vec3(0.45, 0.06, 0.05), vec3(0.2, 0.02, 0.02), k); glow = vec3(1.6, 0.10, 0.06) * blink * mix(0.35, 1.0, k); }
        else if (part == 8) { col = texture(tSign, vFac.xy).rgb * mix(1.0, 0.95, k); }
        else if (part == 9) { col = vec3(0.60, 0.58, 0.50) * Lt; glow = vec3(1.0, 0.80, 0.48) * k * 1.05; }
        else if (part == 10) { float s = smoothstep(0.2, 0.8, abs(fract(vW.y * 2.6) - 0.5) * 2.0); col = mix(vec3(0.46, 0.47, 0.48), vec3(0.24, 0.25, 0.26), mix(s, 0.5, clamp(fwidth(vW.y) * 5.0, 0.0, 1.0))) * Lt; }
        else if (part == 11) { float s = step(0.1, fract((abs(N.x) > abs(N.z) ? vW.z : vW.x) * 1.6)); col = mix(vec3(0.34, 0.52, 0.44), vec3(0.42, 0.60, 0.50), texture(tGrain, mm / 6.0).a) * (0.86 + 0.14 * s) * Lt; }
        else if (part == 12) { vec2 m = vFac.xy / vec2(1.5, 1.45); vec2 w = max(fwidth(m), vec2(1e-4)), p = fract(m); float b = 1.0 - box1(p.x, 0.04, 0.96, w.x) * box1(p.y, 0.05, 0.95, w.y); vec3 R = reflect(V, N); col = mix(C.rgb * 0.8 * Lt, mirror(vec3(R.x, abs(R.y), R.z)), 0.45); col = mix(col, B.rgb * Lt * 0.9, b); glow = mix(vec3(0.62, 0.78, 1.0), vec3(1.0, 0.85, 0.62), step(0.5, fract(seed))) * k * 0.30; }
        else col = vec3(0.66, 0.54, 0.32) * Lt * 1.1;
        // the lamps of the street on its foot, the floodlights on its crown
        if (abs(N.y) < 0.8 && part != 7 && part != 8) { col += col * k * vec3(1.0, 0.72, 0.42) * 3.2 * exp(-max(vW.y - 3.0, 0.0) / 11.0); if (part != 0 || k > 0.0) { float a = vWsh.x; vec3 wc = E.w > 60.0 ? vec3(1.0, 0.80, 0.52) : vec3(1.0, 0.90, 0.72); vec3 base = part == 0 || part == 1 ? A.rgb : part == 2 ? B.rgb : part == 11 ? vec3(0.42, 0.62, 0.52) : vec3(0.0); if (B.w < 3.5) col += base * wc * k * a * a * 0.85; } }
        col += glow;
        // the haze: thin up high, thick along the street as THE STREET's own, and the sky's colour, not a flat grey
        float hz = 1.0 - exp(-pow(dist / 330.0, 1.7)); float lowHaze = smoothstep(70.0, fogF, dist) * clamp(1.0 - max(vW.y - 14.0, 0.0) / 60.0, 0.0, 1.0); lowHaze = lowHaze * lowHaze * (3.0 - 2.0 * lowHaze); lowHaze = max(lowHaze, smoothstep(150.0, 200.0, dist) * clamp(1.3 - vW.y / 120.0, 0.0, 1.0)); float fg = clamp(max(hz, lowHaze), 0.0, 1.0); outC = vec4(mix(col, sky(V), fg), 1.0);
      }`,
  });
}
