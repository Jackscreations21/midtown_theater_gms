"""WRONG WAY: the sound effects, made from nothing (numpy, scipy; no recordings, no samples, nothing downloaded).
  python tools/wrong-way-sfx.py [name …]    writes assets/audio/wrong-way/sfx/*.mp3 (mono, 24 kHz) with ffmpeg, and prints each one's level.
A LOOP is periodic: it is written with 0.3 s of itself again at each end, so any stretch of exactly its length out of the middle joins
up with itself whatever the encoder adds (assets/wrong-way/sfx.js loops it that way). Loops are levelled to −20 dB RMS, one-shots to a
peak of −3 dB; how loud each plays is the cue's business. The jukebox tune is made up here: four plain chords, nobody's song."""
import os, subprocess, sys
import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt
SR = 24000; OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'audio', 'wrong-way', 'sfx'); rng = np.random.default_rng(1992)
T = lambda d: np.arange(int(d * SR)) / SR
def flt(x, lo=None, hi=None, n=2, wrap=False):
    k = len(x) if wrap else 0; y = np.concatenate([x, x, x]) if wrap else x
    if lo and hi: s = butter(n, [lo, hi], 'band', fs=SR, output='sos')
    elif lo: s = butter(n, lo, 'high', fs=SR, output='sos')
    else: s = butter(n, hi, 'low', fs=SR, output='sos')
    y = sosfilt(s, y); return y[k:2 * k] if wrap else y
def noise(d, colour=0, wrap=False):
    n = int(d * SR); f = np.fft.rfft(rng.standard_normal(n)); k = np.arange(len(f)); k[0] = 1; f *= k ** (-colour / 2.0); f[0] = 0; x = np.fft.irfft(f, n); return x / np.std(x)   # (from its spectrum: periodic as it is)
def slow(d, rate, lo=0.0, hi=1.0, wrap=True):                         # a slow wander between lo and hi, periodic over d
    n = max(2, int(round(d * rate))); p = rng.random(n); t = np.linspace(0, n, int(d * SR), endpoint=False); i = t.astype(int); f = t - i; f = f * f * (3 - 2 * f); return lo + (hi - lo) * (p[i % n] * (1 - f) + p[(i + 1) % n] * f)
def env(d, a, r, curve=4.0): t = T(d); return np.minimum(1, t / max(a, 1e-4)) * np.exp(-np.maximum(0, t - a) * curve / max(r, 1e-3))
def put(x, y, t, k=1.0, wrap=False):
    i = int(t * SR)
    if wrap: idx = (i + np.arange(len(y))) % len(x); np.add.at(x, idx, y * k)
    else: m = min(len(y), len(x) - i); x[i:i + m] += y[:m] * k if m > 0 else 0
def tone(f, d, h=((1, 1.0),), vib=0): t = T(d); f = np.broadcast_to(f, t.shape); p = 2 * np.pi * np.cumsum(f) / SR; return sum(a * np.sin(n * p + vib * np.sin(2 * np.pi * 5 * t)) for n, a in h)
def ping(modes, d): t = T(d); return sum(a * np.sin(2 * np.pi * f * t + rng.random() * 6) * np.exp(-t / r) for f, a, r in modes)
def thud(f=70, d=0.35, k=1.0): t = T(d); return np.sin(2 * np.pi * (f * t + f * 0.5 * np.exp(-t * 30) / 30)) * np.exp(-t * 14) * k + flt(rng.standard_normal(len(t)), None, 900) * np.exp(-t * 45) * 0.7
def room(x, d=0.5, k=0.25, hi=3500): n = int(d * SR); ir = rng.standard_normal(n) * np.exp(-np.arange(n) / SR * 6.9 / d); ir = flt(ir, 200, hi); ir /= np.sqrt(np.sum(ir ** 2)); y = fftconvolve(np.concatenate([x, np.zeros(n)]), ir)[:len(x) + n]; o = np.concatenate([x, np.zeros(n)]); return o + k * y
def fade(x, a=0.01, b=0.05): n, m = int(a * SR), int(b * SR); x = x.copy(); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m) ** 2; return x
def car(d, near=1.0, wet=1.0):                                         # one car going by: tyres and engine, up and away, its pitch falling as it goes
    t = T(d); u = (t / d - 0.45) * 4.2; e = 1 / (1 + (u * 1.9) ** 2) ** 1.2; hiss = flt(noise(d, 0.6), 250, 1800 * wet) * e; eng = flt(tone(72 - 9 * np.tanh(u * 1.5), d, ((1, 1), (2, 0.7), (3, 0.35), (5, 0.15))), None, 420) * e * 0.55; return fade((hiss + eng) * near, 0.3, 0.6)
def siren(d, f0=600, f1=1250, per=4.6): t = T(d); m = 0.5 - 0.5 * np.cos(2 * np.pi * t / per); return tone(f0 + (f1 - f0) * m, d, ((1, 1), (2, 0.35), (3, 0.2)))
def step(k=1.0, hard=1.0): t = T(0.16); return (thud(95, 0.16, 0.6) + flt(rng.standard_normal(len(t)), 700, 3200 * hard) * np.exp(-t * 70) * 0.5) * k
def bark(f=430): d = 0.2; t = T(d); e = np.sin(np.pi * np.minimum(1, t / d)) ** 0.6 * np.exp(-t * 6); return flt(tone(f * (1.25 - 0.9 * t / d * 0.5), d, tuple((n, 1 / n ** 0.7) for n in range(1, 12))) + 0.9 * rng.standard_normal(len(t)), 300, 2600) * e
def glass(n, d, lo=1800, hi=9000, spread=0.5): x = np.zeros(int(d * SR)); [put(x, ping([(rng.uniform(lo, hi), 1, rng.uniform(0.01, 0.09)) for _ in range(3)], 0.4), abs(rng.normal(0, spread)) % (d - 0.4), rng.uniform(0.15, 1)) for _ in range(n)]; return x
def babble(d, voices, wrap=True):                                      # talk without words: noise and buzz through a mouth's bands, in syllables
    x = np.zeros(int(d * SR))
    for _ in range(voices): f0 = rng.uniform(95, 210) * (1 + 0.12 * (slow(d, 1.5) - 0.5)); s = np.clip(slow(d, rng.uniform(3.4, 4.8), -0.35, 1), 0, 1) * np.clip(slow(d, 0.35, -0.3, 1.3), 0, 1); b = tone(f0, d, tuple((n, 1 / n) for n in range(1, 16))) + 0.3 * rng.standard_normal(len(x)); w = slow(d, 3.0); x += s * (flt(b, 350, 850, wrap=True) * w + flt(b, 900, 2300, wrap=True) * (1 - w) * 0.8)
    return x
LOOPS, SHOTS = {}, {}
def loop(f): LOOPS[f.__name__] = f; return f
def shot(f): SHOTS[f.__name__] = f; return f

@loop
def city_night(d=18):
    x = 0.8 * flt(noise(d, 1.4), 40, 420, wrap=True) * slow(d, 0.3, 0.55, 1) + 0.1 * flt(noise(d, 0.3), 1200, 5000, wrap=True) * slow(d, 0.4, 0.5, 1)
    for t, k in ((2.2, 0.7), (8.6, 0.45), (13.1, 0.6)): put(x, car(6, 1, 0.7), t, k, True)
    return x
@loop
def traffic_far(d=14): return flt(noise(d, 1.5), 45, 500, wrap=True) * slow(d, 0.35, 0.5, 1) + 0.05 * flt(noise(d), 1500, 4000, wrap=True)
@loop
def garage_evening(d=12):                                              # a neighbour's sprinkler ticking round and running back, a little air
    x = 0.09 * flt(noise(d, 0.8), 200, 3000, wrap=True); t = 0.0
    while t < 9.4: put(x, flt(rng.standard_normal(int(0.09 * SR)), 1500, 7000) * env(0.09, 0.004, 0.05), t, 0.8, True); t += 0.235
    n = int(2.4 * SR); put(x, flt(rng.standard_normal(n), 1800, 7500) * np.sin(np.pi * np.arange(n) / n) ** 0.5 * (0.7 + 0.3 * np.sign(np.sin(2 * np.pi * 19 * np.arange(n) / SR))), 9.5, 0.4, True); return x
@loop
def ballgame(d=20):                                                    # a ball game on a small radio, no words: a man's murmur over a crowd that swells once
    c = noise(d, 0.7) * (0.35 + 0.65 * np.exp(-((T(d) - 13.5) / 1.6) ** 2)); return flt(0.75 * babble(d, 1) + 0.35 * flt(c, 400, 2600, wrap=True), 420, 2700, 3, wrap=True) + 0.02 * noise(d)
@loop
def tv_laugh(d=16):                                                    # a late show through a small speaker: talk with no words, and a laugh track
    x = 0.8 * babble(d, 2)
    for t0, k in ((4.4, 1), (11.6, 0.8)):
        n = int(2.6 * SR); l = np.zeros(n)
        for _ in range(26): r = rng.uniform(4.2, 6.0); f = rng.uniform(170, 420); tt = np.arange(n) / SR; l += tone(f * (1 + 0.05 * np.sin(tt * r * 6.28)), 2.6, ((1, 1), (2, 0.6), (3, 0.5), (4, 0.3)))[:n] * np.clip(np.sin(2 * np.pi * r * tt + rng.random() * 6), 0, 1) * rng.uniform(0.3, 1)
        put(x, flt(l, 400, 2400) * np.sin(np.pi * np.arange(n) / n) ** 0.7 * 0.12, t0, k, True)
    return flt(x, 450, 2800, 3, wrap=True)
@loop
def jukebox(d=26.6667):                                                # eight bars at 72: an invented slow ballad: soft electric piano, bass, brushes, one long lead note a bar
    x = np.zeros(int(d * SR)); b = 60 / 72; mid = lambda n: 440 * 2 ** ((n - 69) / 12)
    CH = [(48, (64, 67, 71)), (45, (64, 67, 72)), (53, (65, 69, 72)), (55, (62, 67, 71)), (48, (64, 67, 72)), (52, (64, 67, 71)), (50, (65, 69, 72)), (55, (62, 65, 71))]; LEAD = [76, 72, 77, 74, 79, 76, 74, 71]
    ep = lambda n, d_: tone(mid(n), d_, ((1, 1), (2, 0.25), (3, 0.12), (14, 0.03))) * env(d_, 0.006, d_, 3.2)
    for i, (bs, ch) in enumerate(CH):
        t = i * 4 * b
        for q in (0, 1.5, 2.5): [put(x, ep(n, 2.0), t + q * b, 0.16, True) for n in ch]
        for q, k in ((0, 1), (2, 0.8), (3.5, 0.5)): put(x, tone(mid(bs), 0.9, ((1, 1), (2, 0.3))) * env(0.9, 0.01, 0.8, 3), t + q * b, 0.4 * k, True)
        l = 2.6; put(x, tone(mid(LEAD[i]), l, ((1, 1), (2, 0.4), (3, 0.2)), 0.25) * np.sin(np.pi * T(l) / l) ** 0.5, t + 0.5 * b, 0.12, True)
        for q in range(8): put(x, flt(rng.standard_normal(int(0.07 * SR)), 5000) * env(0.07, 0.002, 0.05), t + q * b / 2, 0.06 if q % 2 else 0.09, True)
        for q in (1, 3): put(x, flt(rng.standard_normal(int(0.22 * SR)), 900, 6000) * env(0.22, 0.003, 0.18), t + q * b, 0.16, True)
        for q in (0, 2): put(x, thud(62, 0.3), t + q * b, 0.35, True)
    return x + 0.3 * flt(x, 300, 2500, wrap=True)
@loop
def bar_room(d=14): return flt(noise(d, 1.2), 60, 300, wrap=True) * 0.6 + 0.5 * tone(120, d, ((1, 1), (2, 0.4))) * 0.15 + 0.05 * flt(noise(d), 800, 3000, wrap=True)
@loop
def big_building(d=12):                                                # its air conditioning, and a wall clock
    x = flt(noise(d, 1.3), 50, 700, wrap=True) * 0.8 + 0.12 * tone(60, d, ((1, 1), (2, 0.6)))
    for i in range(d): put(x, ping([(2300, 1, 0.006), (4100, 0.6, 0.004)], 0.05), i, 0.5 if i % 2 else 0.34, True)
    return x
@loop
def helicopter(d=9): t = T(d); r = np.clip(np.sin(2 * np.pi * 11 * t), 0, 1) ** 3; return flt(noise(d, 1.0), 45, 520, wrap=True) * (0.25 + r) * slow(d, 0.5, 0.7, 1) + 0.12 * tone(95, d, ((1, 1), (2, 0.5))) * (0.5 + 0.5 * r)
@loop
def crowd_far(d=17): return flt(noise(d, 0.9), 250, 1500, wrap=True) * slow(d, 0.6, 0.35, 1) * 0.6 + 0.6 * flt(babble(d, 9), 250, 1700, wrap=True)
@loop
def siren_far(d=23): t = T(d); return flt(siren(d, 560, 1150, d / 5), 400, 1600, wrap=True) * slow(d, 0.25, 0.15, 1) + 0.3 * flt(siren(d, 480, 930, d / 7), 350, 1300, wrap=True) * slow(d, 0.3, 0, 1)
@loop
def crickets(d=8):
    x = 0.015 * noise(d, 1)
    for f, p, ph, k in ((4300, 0.62, 0, 1), (4750, 0.8, 0.31, 0.35)):
        n = int(round(d / p)); [[put(x, np.sin(2 * np.pi * f * T(0.022)) * np.sin(np.pi * T(0.022) / 0.022), ph + i * d / n + j * 0.045, k, True) for j in range(3)] for i in range(n)]
    return x
@loop
def ceiling_fan(d=6): t = T(d); return flt(noise(d, 1.2), 90, 700, wrap=True) * (0.45 + 0.55 * np.clip(np.sin(2 * np.pi * 2 * t), 0, 1)) + 0.1 * tone(60, d)
@loop
def box_fan(d=8): t = T(d); return flt(noise(d, 1.0), 80, 1600, wrap=True) * (0.8 + 0.2 * np.sin(2 * np.pi * 14 * t)) + 0.35 * tone(112, d, ((1, 1), (2, 0.5), (3, 0.25))) * (1 + 0.08 * np.sin(2 * np.pi * 0.75 * t))
@loop
def sea(d=21):                                                         # waves on pilings: a swell, a slap, the draw back
    x = 0.3 * flt(noise(d, 1.3), 60, 600, wrap=True)
    for t0, k, l in ((0.5, 1, 5.5), (6.3, 0.7, 4.8), (11.0, 0.95, 5.6), (16.4, 0.6, 4.4)):
        n = int(l * SR); u = np.arange(n) / n; w = flt(noise(l, 0.6), 180, 2600) * (np.minimum(1, u / 0.3) ** 2 * np.exp(-np.maximum(0, u - 0.3) * 4.5)); put(x, fade(w, 0.2, 0.4), t0, 0.9 * k, True); put(x, flt(thud(58, 0.5), None, 300), t0 + 0.28 * l, 1.1 * k, True)
    return x
@loop
def engine_idle(d=6): t = T(d); return flt(tone(27, d, tuple((n, 1 / n ** 0.6) for n in range(1, 14))), 30, 380, wrap=True) * (1 + 0.15 * np.sin(2 * np.pi * 6.5 * t)) + 0.35 * flt(noise(d, 1), 60, 500, wrap=True)
@loop
def ringback(d=6): t = T(d); return flt(np.where(t < 2.0, np.sin(2 * np.pi * 440 * t) + np.sin(2 * np.pi * 480 * t), 0), 380, 2600, wrap=True)
@loop
def castors(d=10):                                                     # a set going over a stage floor: rubber wheels, a plank now and then
    x = flt(noise(d, 1.4), 35, 260, wrap=True) * slow(d, 1.2, 0.5, 1); [put(x, flt(thud(rng.uniform(70, 120), 0.2), None, 700), t, rng.uniform(0.3, 0.8), True) for t in np.arange(0.3, d, 0.83) + rng.uniform(-0.2, 0.2, len(np.arange(0.3, d, 0.83)))]; return x
@loop
def news_hum(d=11): return flt(babble(d, 2), 350, 3000, wrap=True) * 0.7 + 0.25 * flt(noise(d, 0.8), 500, 2500, wrap=True) * slow(d, 0.8, 0.3, 1)

@shot
def screen_door_open(): d = 0.9; t = T(d); f = 520 + 260 * t + 60 * np.sin(2 * np.pi * 7 * t); c = flt(tone(f, d, ((1, 1), (2, 0.5), (3, 0.4))) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 34 * t))), 400, 3500) * np.sin(np.pi * t / d); return room(c * 0.5, 0.25, 0.2)
@shot
def screen_door_bang(): x = np.zeros(int(0.7 * SR)); put(x, thud(120, 0.3), 0); put(x, ping([(410, 0.5, 0.05), (780, 0.4, 0.04), (1900, 0.3, 0.02)], 0.3), 0); put(x, thud(130, 0.2), 0.13, 0.4); put(x, thud(130, 0.2), 0.22, 0.18); return room(x, 0.3, 0.25)
@shot
def dog(): x = np.zeros(int(2.6 * SR)); [put(x, bark(f), t, k) for t, f, k in ((0, 430, 1), (0.34, 440, 0.9), (1.2, 415, 1), (1.52, 420, 0.8), (1.86, 410, 0.7))]; return flt(room(x, 0.7, 0.5, 2000), None, 2600)
@shot
def freight_train():
    d = 13; t = T(d); r = flt(noise(d, 1.5), 35, 260) * np.sin(np.pi * t / d) ** 1.5; h = np.zeros(len(t))
    for t0, l in ((1.4, 1.7), (3.6, 1.6), (5.7, 0.6), (6.7, 2.6)): put(h, sum(tone(f, l, ((1, 1), (2, 0.6), (3, 0.3))) for f in (311, 370, 415, 494)) * np.minimum(1, np.minimum(T(l) / 0.12, (l - T(l)) / 0.35)), t0, 0.16)
    return fade(flt(room(h, 1.6, 0.8, 1500)[:len(t)], None, 1100) + 0.8 * r, 1, 2)
@shot
def recliner(): d = 1.1; t = T(d); return room(flt(tone(210 + 90 * np.sin(2.2 * t * 3), d, ((1, 1), (2, 0.8), (3, 0.6), (5, 0.3))) * (0.4 + 0.6 * np.sign(np.sin(2 * np.pi * (22 + 9 * t) * t))), 250, 2200) * np.sin(np.pi * t / d) * 0.6 + np.pad(thud(75, 0.35), (int(0.7 * SR), len(t) - int(0.7 * SR) - int(0.35 * SR)))[:len(t)], 0.3, 0.2)
@shot
def car_by(): return car(7)
@shot
def bus():                                                             # 22 s: it comes, the air brakes, the doors, it waits, the doors, it pulls away
    d = 22; t = T(d); rpm = np.interp(t, [0, 6, 8.5, 12.4, 15, 18, 22], [46, 40, 28, 28, 44, 58, 66]); lv = np.interp(t, [0, 7, 8.5, 12.4, 14, 16, 22], [0, 1, 0.55, 0.55, 1, 0.9, 0]); x = (flt(tone(rpm, d, tuple((n, 1 / n ** 0.55) for n in range(1, 18))), 30, 700) * 0.5 + 0.7 * flt(noise(d, 1.0), 60, 1100)) * lv
    hs = lambda l: flt(rng.standard_normal(int(l * SR)), 1800, 9000) * env(l, 0.02, l, 3.5); put(x, hs(1.0), 7.6, 0.75); put(x, hs(0.5), 9.1, 0.6); put(x, thud(80, 0.3), 9.4, 0.5); put(x, hs(0.5), 11.9, 0.55); put(x, thud(80, 0.3), 12.2, 0.6); put(x, hs(0.35), 12.9, 0.5); return x
@shot
def lighter(): x = np.zeros(int(0.8 * SR)); put(x, ping([(3100, 1, 0.01), (5200, 0.7, 0.006)], 0.05), 0.02); put(x, flt(rng.standard_normal(int(0.1 * SR)), 2500) * env(0.1, 0.002, 0.05), 0.14, 0.8); put(x, flt(rng.standard_normal(int(0.4 * SR)), 300, 2500) * env(0.4, 0.05, 0.3), 0.2, 0.15); return x
@shot
def lawnmower_stops(): d = 14; t = T(d); r = np.interp(t, [0, 11, 12.6, 13.2], [48, 48, 30, 6]); return fade(flt(tone(r, d, tuple((n, 1 / n ** 0.5) for n in range(1, 22))), 40, 1300) * np.interp(t, [0, 1.5, 11.4, 13.0, 13.4], [0, 1, 1, 0.5, 0]) + 0.25 * flt(noise(d), 300, 2500) * np.interp(t, [0, 1.5, 11, 12.4], [0, 1, 1, 0]), 0.5, 0.3)
@shot
def radio_tuning():                                                    # across the dial: hiss, a whistle that swoops, scraps of stations with no words and no tune
    d = 7; t = T(d); w = tone(900 + 700 * np.sin(2 * np.pi * 0.31 * t) + 500 * np.sin(2 * np.pi * 0.83 * t), d) * np.clip(np.sin(2 * np.pi * 0.57 * t), 0, 1) * 0.35; st = babble(d, 2, False) * np.clip(np.sin(2 * np.pi * 0.36 * t + 1), 0, 1); return fade(flt(0.5 * noise(d) * (0.4 + 0.6 * slow(d, 2)) + w + st, 400, 3400), 0.2, 0.5)
@shot
def bar_phone(): x = np.zeros(int(3.2 * SR)); t = T(1.7); r = (np.sign(np.sin(2 * np.pi * 21 * t)) > 0) * 1.0; b = (np.sin(2 * np.pi * 1390 * t) + 0.8 * np.sin(2 * np.pi * 1760 * t) + 0.4 * np.sin(2 * np.pi * 3900 * t)) * (0.55 + 0.45 * r); b *= np.minimum(1, t / 0.02) * np.minimum(1, (1.7 - t) / 0.02 + 0.0); put(x, b, 0.0); put(x, ping([(1390, 1, 0.35), (1760, 0.8, 0.3)], 1.4), 1.68, 0.8); return room(x, 0.4, 0.2)
@shot
def coin(): x = np.zeros(int(1.1 * SR)); [put(x, ping([(f, 1, 0.05), (f * 1.52, 0.7, 0.04), (f * 2.3, 0.4, 0.02)], 0.25), t, k) for t, f, k in ((0, 3400, 1), (0.16, 3000, 0.6), (0.3, 2700, 0.6), (0.55, 1500, 0.7))]; put(x, thud(180, 0.15), 0.56, 0.5); return x
@shot
def handset(): x = np.zeros(int(0.5 * SR)); put(x, thud(210, 0.15), 0.0, 0.8); put(x, ping([(900, 1, 0.02), (1750, 0.6, 0.015)], 0.1), 0.0); put(x, ping([(1500, 0.6, 0.08), (2100, 0.4, 0.06)], 0.35), 0.03, 0.3); return x
@shot
def dial(): x = np.zeros(int(4.6 * SR)); t0 = 0.0; k = [4, 2, 6, 3, 5]; [put(x, ping([(1900, 1, 0.008), (3300, 0.6, 0.005)], 0.05), t0_ + 0.1 * j, 0.8) for t0_, n in zip(np.cumsum([0] + [0.32 + 0.1 * q for q in k])[:5], k) for j in range(n)]; return x
@shot
def door_heavy_open(): x = np.zeros(int(1.3 * SR)); put(x, thud(150, 0.2), 0, 0.9); put(x, ping([(620, 1, 0.03), (1400, 0.5, 0.02)], 0.15), 0.0); d = 0.9; t = T(d); put(x, flt(noise(d, 0.6), 200, 1400) * np.sin(np.pi * t / d), 0.12, 0.25); return x
@shot
def door_heavy_shut(): x = np.zeros(int(1.2 * SR)); put(x, thud(58, 0.6), 0.0, 1.3); put(x, ping([(140, 1, 0.12), (233, 0.6, 0.1), (900, 0.3, 0.02)], 0.6), 0.0); put(x, ping([(1700, 0.8, 0.012)], 0.05), 0.09, 0.8); return room(x, 0.9, 0.5, 1800)
@shot
def glasses(): x = np.zeros(int(1.2 * SR)); [put(x, ping([(f, 1, 0.16), (f * 2.61, 0.5, 0.08), (f * 4.8, 0.2, 0.03)], 0.8), t, k) for t, f, k in ((0, 2050, 1), (0.11, 2380, 0.6), (0.42, 1900, 0.5))]; return x
@shot
def till(): x = np.zeros(int(1.6 * SR)); [put(x, thud(230, 0.12), t, 0.6) for t in (0, 0.13, 0.27)]; put(x, ping([(2640, 1, 0.5), (5300, 0.5, 0.3), (7900, 0.2, 0.12)], 1.1), 0.4, 0.9); put(x, thud(90, 0.3), 0.44, 0.8); put(x, glass(8, 0.6, 2500, 7000, 0.12), 0.5, 0.15); return x
@shot
def gavel(): x = np.zeros(int(1.2 * SR)); [put(x, thud(170, 0.25) + np.pad(ping([(780, 1, 0.03), (1250, 0.5, 0.02)], 0.2), (0, int(0.05 * SR))), t, k) for t, k in ((0, 1), (0.34, 0.9))]; return room(x, 0.9, 0.35)
@shot
def door_far(): x = np.zeros(int(1.2 * SR)); put(x, thud(75, 0.5), 0.2); put(x, ping([(500, 0.5, 0.03)], 0.1), 0.0, 0.7); return flt(room(x, 1.4, 0.9, 1400), None, 1500)
@shot
def footsteps(): x = np.zeros(int(8.2 * SR)); [put(x, step(k), t) for t, k in ((0.62 * i + rng.uniform(-0.02, 0.02) + 0.05, 0.35 + 0.05 * i) for i in range(13))]; return room(x, 1.0, 0.4)
@shot
def paper(): x = np.zeros(int(0.9 * SR)); [put(x, flt(rng.standard_normal(int(0.12 * SR)), 1500, 8000) * env(0.12, 0.01, 0.08), t, k) for t, k in ((0, 0.7), (0.1, 1), (0.23, 0.5), (0.5, 0.8), (0.58, 0.4))]; return x
@shot
def glass_far(): return flt(room(glass(60, 1.6, 1500, 6000, 0.25), 1.6, 0.9, 3000), None, 3400)
@shot
def brick(): x = np.zeros(int(2.6 * SR)); put(x, thud(90, 0.35), 0, 1.4); put(x, flt(rng.standard_normal(int(0.25 * SR)), 1200) * env(0.25, 0.001, 0.12), 0.0, 1.3); put(x, glass(130, 2.2, 1600, 9500, 0.35), 0.0, 0.8); put(x, thud(110, 0.3), 0.55, 0.7); return room(x, 0.6, 0.3)
@shot
def car_alarm(): d = 12; t = T(d); a = np.where((t % 6) < 3, np.sign(np.sin(2 * np.pi * 2.4 * t)) * 350 + 1050, 900 + 700 * ((t * 1.6) % 1)); return fade(flt(room(tone(a, d, ((1, 1), (3, 0.3))), 1.6, 0.9, 2200)[:len(t)], 500, 2300), 0.4, 2.5)
@shot
def running(): x = np.zeros(int(3.4 * SR)); [put(x, step(1, 1.3), 0.285 * i, 0.3 + 0.7 * np.sin(np.pi * (i + 1) / 13)) for i in range(11)]; [put(x, step(1, 1.1), 0.12 + 0.3 * i, 0.2 + 0.5 * np.sin(np.pi * (i + 1) / 12)) for i in range(10)]; return room(x, 0.7, 0.35)
@shot
def cart(): d = 4.2; t = T(d); r = flt(noise(d, 0.4), 500, 5000) * (0.4 + 0.6 * np.abs(np.sin(2 * np.pi * 9.3 * t)) ** 3); return fade((r + glass(70, d, 900, 4200, 2.0) * 0.8) * np.sin(np.pi * t / d), 0.2, 0.4)
@shot
def police(): d = 13; t = T(d); u = (t - 6.2) / 2.6; e = 1 / (1 + u * u) ** 0.9; s = siren(d, 620 * 1.0, 1350, 3.7) * (1 - 0.1 * np.tanh(u)); return fade(flt(room(s, 1.2, 0.5, 2600)[:len(t)], 450, 2800) * e + car(d)[:len(t)] * 0.35, 1.5, 2.5)
@shot
def car_arrives(): d = 5; t = T(d); r = np.interp(t, [0, 3.4, 5], [58, 34, 27]); return fade(flt(tone(r, d, tuple((n, 1 / n ** 0.6) for n in range(1, 14))), 30, 420) * np.interp(t, [0, 3, 5], [0, 1, 0.75]) + 0.8 * flt(noise(d, 0.8), 200, 1600) * np.interp(t, [0, 2.4, 3.8], [0, 0.6, 0]), 0.4, 0.6)
@shot
def car_leaves(): d = 7; t = T(d); r = np.interp(t, [0, 0.8, 3, 7], [27, 44, 66, 78]); return fade(flt(tone(r, d, tuple((n, 1 / n ** 0.6) for n in range(1, 14))), 30, 520) * np.interp(t, [0, 0.8, 2.5, 7], [0.5, 1, 0.8, 0]) + 0.6 * flt(noise(d, 0.8), 200, 1700) * np.interp(t, [0, 1.5, 3, 7], [0, 0.7, 0.6, 0]), 0.1, 1)
@shot
def car_starts(): x = np.zeros(int(3.4 * SR)); t = T(0.9); put(x, flt(tone(95 + 20 * np.sin(2 * np.pi * 7 * t), 0.9, ((1, 1), (2, 0.8), (3, 0.6), (4, 0.5))), 80, 1500) * 0.7, 0.1); d = 2.4; t = T(d); put(x, flt(tone(np.interp(t, [0, 0.3, 2.4], [48, 40, 30]), d, tuple((n, 1 / n ** 0.6) for n in range(1, 12))), 30, 400) * np.interp(t, [0, 0.1, 2.4], [0, 1.4, 0.3]), 1.0); return flt(x, None, 900)
@shot
def horn_twice(): x = np.zeros(int(1.5 * SR)); [put(x, sum(tone(f, l, ((1, 1), (2, 0.7), (3, 0.5), (4, 0.3))) for f in (392, 494)) * np.minimum(1, np.minimum(T(l) / 0.015, (l - T(l)) / 0.04)), t, 0.5) for t, l in ((0, 0.24), (0.42, 0.34))]; return flt(room(x, 0.7, 0.35), None, 2600)
@shot
def horn_once(): l = 0.7; return flt(room(sum(tone(f, l, ((1, 1), (2, 0.7), (3, 0.5), (4, 0.3))) for f in (392, 494)) * np.minimum(1, np.minimum(T(l) / 0.015, (l - T(l)) / 0.05)), 0.7, 0.35), None, 2600)
@shot
def car_door(): x = np.zeros(int(0.8 * SR)); put(x, thud(82, 0.45), 0.02, 1.2); put(x, ping([(330, 1, 0.05), (1100, 0.4, 0.015)], 0.2), 0.02); return room(x, 0.5, 0.35)
@shot
def knock(): x = np.zeros(int(1.0 * SR)); [put(x, thud(185, 0.18) + np.pad(ping([(520, 0.8, 0.02)], 0.1), (0, int(0.08 * SR))), t, k) for t, k in ((0, 0.9), (0.22, 1), (0.44, 0.9))]; return room(x, 0.35, 0.3)
@shot
def deadbolt(): x = np.zeros(int(0.6 * SR)); put(x, ping([(2600, 0.7, 0.006), (4300, 0.5, 0.004)], 0.05), 0.0, 0.6); put(x, ping([(1150, 1, 0.02), (2350, 0.7, 0.012), (420, 0.8, 0.03)], 0.2), 0.16); put(x, thud(260, 0.12), 0.165, 0.7); return room(x, 0.3, 0.3)
@shot
def stairs_down(): x = np.zeros(int(5.0 * SR)); [put(x, step(1, 0.7), 0.36 * i, 0.9 * 0.87 ** i) for i in range(13)]; return flt(room(x, 0.9, 0.6), None, 1700)
@shot
def foghorn(): d = 4.4; t = T(d); return flt(room(tone(104 - 3 * np.clip(t - 3.2, 0, 1), d, ((1, 1), (2, 0.55), (3, 0.3), (4, 0.12))) * np.minimum(1, np.minimum(t / 0.5, (d - t) / 0.9)), 2.6, 0.9, 700), None, 620)
@shot
def gulls():
    x = np.zeros(int(6 * SR))
    for t0, k, n in ((0.2, 1, 4), (2.3, 0.5, 3), (3.7, 0.8, 5)):
        for i in range(n): l = 0.26; t = T(l); put(x, flt(tone(1250 + 900 * np.sin(np.pi * np.minimum(1, t / l * 1.25)) - 120 * i, l, ((1, 1), (2, 0.6), (3, 0.35))), 900, 5200) * np.sin(np.pi * t / l) ** 0.8, t0 + 0.34 * i, k * 0.9 ** i)
    return room(x, 1.2, 0.35)
@shot
def lamp_click(): x = np.zeros(int(0.3 * SR)); put(x, ping([(1700, 1, 0.01), (3600, 0.6, 0.006), (520, 0.6, 0.02)], 0.12), 0.01); return room(x, 0.4, 0.3)
@shot
def key_and_door(): x = np.zeros(int(3.6 * SR)); [put(x, ping([(rng.uniform(2800, 5200), 1, 0.02), (rng.uniform(5000, 7500), 0.6, 0.015)], 0.12), t, 0.35) for t in (0, 0.12, 0.2, 0.45)]; put(x, deadbolt.__wrapped__() if hasattr(deadbolt, '__wrapped__') else deadbolt(), 0.7, 0.9); d = 0.8; t = T(d); put(x, flt(tone(300 + 60 * t, d, ((1, 1), (2, 0.6), (3, 0.4))) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 27 * t))), 250, 1800) * np.sin(np.pi * t / d), 1.3, 0.12); put(x, thud(95, 0.35), 2.9, 0.8); return room(x, 0.35, 0.25)
def _reel():
    x = np.zeros(int(2.6 * SR)); t = 0.0
    while t < 2.45: put(x, ping([(2500, 1, 0.005), (4200, 0.5, 0.003)], 0.03), t, 0.4 + 0.6 * np.sin(np.pi * t / 2.6)); t += 0.045 + 0.02 * (1 - np.sin(np.pi * t / 2.6))
    return x
SHOTS['reel'] = _reel

def write(name, x, is_loop):
    x = x - np.mean(x)
    if is_loop: x = x * 0.1 / np.std(x); pk = np.max(np.abs(x)); x = np.tanh(x / 0.7) * 0.7 if pk > 0.7 else x; pad = int(0.3 * SR); y = np.concatenate([x[-pad:], x, x[:pad]])
    else: y = np.concatenate([x * 0.707 / np.max(np.abs(x)), np.zeros(int(0.05 * SR))])
    os.makedirs(OUT, exist_ok=True); f = os.path.join(OUT, name + '.mp3')
    p = subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '40k' if is_loop else '48k', '-map_metadata', '-1', f], input=(np.clip(y, -1, 1) * 32767).astype('<i2').tobytes()); assert p.returncode == 0, name
    print(f'{name:18s} {"loop" if is_loop else "once"} {len(x) / SR:7.3f} s  peak {20 * np.log10(np.max(np.abs(y))):6.1f} dB  rms {20 * np.log10(np.std(y)):6.1f} dB  {os.path.getsize(f) / 1024:5.0f} KB'); return len(x) / SR
if __name__ == '__main__':
    want = sys.argv[1:]; L = {}
    for n, f in LOOPS.items(): L[n] = [round(write(n, f(), True), 4), 1] if not want or n in want else None
    for n, f in SHOTS.items(): L[n] = [round(write(n, f(), False), 4), 0] if not want or n in want else None
    if not want:
        import json; json.dump({'note': 'written by tools/wrong-way-sfx.py: name → [seconds, 1 a loop]', 'sounds': L}, open(os.path.join(OUT, 'index.json'), 'w'), separators=(',', ':')); print(len(L), 'sounds,', sum(os.path.getsize(os.path.join(OUT, n + '.mp3')) for n in L) // 1024, 'KB')
