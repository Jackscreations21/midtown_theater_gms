"""Measure the Beetlejuice recording (local only, never committed) and write what may be committed: its lengths, a coarse
loudness envelope, and per-second features the timeline and the blocking are built from.

    python tools/beetlejuice-audio.py [features.json]

Reads assets/audio/local/bj-act1.m4a, bj-act2.m4a, bj-preshow.mp3 (Jack's copies; .gitignore ignores the folder). Needs
ffmpeg / ffprobe (found on PATH or in WinGet's package folder, as tools/video.js does in the Palace).

Writes
  assets/beetlejuice-env.u8   the WHOLE recording's loudness (act one then act two, the recording's own clock, 0 ... 8626.8 s):
                              one byte per 20 ms bin, 255 * (log10(rms) + 4) / 4 — the recipe of the archived
                              hamilton-soundtrack-env.u8 (docs/guide/VISION.md).
  features.json (optional)    per second of the recording: loudness dB, the low-energy ratio (share of 20 ms frames under
                              half the second's mean energy: high for speech with its pauses, low for sustained music),
                              the bass share (40-250 Hz), spectral flux (onsets). Analysis only; not committed.
"""
import json, os, shutil, subprocess, sys, glob
import numpy as np

SR = 16000
HOP = SR // 50          # 20 ms


def tool(name):
    p = shutil.which(name)
    if p: return p
    hits = glob.glob(os.path.expandvars(r'%LOCALAPPDATA%\Microsoft\WinGet\Packages\*FFmpeg*\*\bin\%s.exe' % name))
    if not hits: sys.exit(f'{name} not found')
    return hits[0]


def duration(path):
    out = subprocess.run([tool('ffprobe'), '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path],
                         capture_output=True, text=True, check=True).stdout
    return float(out.strip())


def frames(path):
    """yield mono float32 blocks of 1 s"""
    p = subprocess.Popen([tool('ffmpeg'), '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'],
                         stdout=subprocess.PIPE)
    while True:
        b = p.stdout.read(SR * 2)
        if not b: break
        yield np.frombuffer(b, np.int16).astype(np.float32) / 32768.0
    p.wait()


def analyse(path):
    env, feats = [], []
    win = np.hanning(1024).astype(np.float32)
    prev = None
    freqs = np.fft.rfftfreq(1024, 1 / SR)
    bass = (freqs >= 40) & (freqs <= 250)
    for x in frames(path):
        n = len(x) // HOP
        if n == 0: continue
        fr = x[:n * HOP].reshape(n, HOP)
        rms = np.sqrt((fr ** 2).mean(1)) + 1e-9
        env.extend(np.clip(np.round(255 * (np.log10(rms) + 4) / 4), 0, 255).astype(np.uint8).tolist())
        e = rms ** 2
        ler = float((e < 0.5 * e.mean()).mean())
        # four 1024-sample spectra across the second
        sp = []
        for k in range(4):
            seg = x[k * 4000:k * 4000 + 1024]
            if len(seg) < 1024: break
            sp.append(np.abs(np.fft.rfft(seg * win)))
        S = np.array(sp) if sp else np.zeros((1, 513))
        tot = S.sum() + 1e-9
        flux = 0.0
        for s in S:
            if prev is not None: flux += float(np.maximum(s - prev, 0).sum())
            prev = s
        feats.append({'db': round(float(20 * np.log10(np.sqrt(e.mean()) + 1e-9)), 1), 'ler': round(ler, 3),
                      'bass': round(float(S[:, bass].sum() / tot), 3), 'flux': round(flux / (len(S) or 1), 2)})
    return np.array(env, np.uint8), feats


def main():
    root = os.path.join('assets', 'audio', 'local')
    a1, a2, pre = (os.path.join(root, f) for f in ('bj-act1.m4a', 'bj-act2.m4a', 'bj-preshow.mp3'))
    lens = {k: round(duration(p), 3) for k, p in (('act1', a1), ('act2', a2), ('preshow', pre))}
    print(json.dumps(lens))
    e1, f1 = analyse(a1)
    e2, f2 = analyse(a2)
    # act two begins at 4292.000 of the whole (the Palace's split, docs/AUDIO.md there): act one's last 23 ms overlap it
    cut = int(round(4292.0 * 50))
    env = np.concatenate([e1[:cut], e2])
    env.tofile(os.path.join('assets', 'beetlejuice-env.u8'))
    print('envelope', len(env), 'bins =', len(env) / 50, 's')
    if len(sys.argv) > 1:
        json.dump({'lengths': lens, 'act1': f1, 'act2': f2, 'act2Offset': 4292.0}, open(sys.argv[1], 'w'))


if __name__ == '__main__':
    main()
