"""Measure where a person can stand on each of Jack's set models (assets/beetlejuice/models/*.glb): a floor map per piece,
written to assets/beetlejuice/floors.json for the blocking (tools/beetlejuice-people.py) and the check.

    python tools/beetlejuice-floors.py

A 0.2 m grid over each piece's footprint in its OWN frame (tools/beetlejuice-optimise.py's anchor: x across, z upstage from its
downstage face, y up from the deck). Every triangle is sampled (more samples for bigger ones) into the cells it covers. A cell
is FREE when it has a surface under 0.9 m (its floor: the highest such) and nothing between 0.15 m and 1.95 m above that floor
(a wall, a sofa's back, a newel post, a hanging lamp over a head). Free cells are then eroded by one cell (a body's radius).
Written as rows of '.' (free) and '#' (not), with each free cell's floor height where it is not the deck.
"""
import json, os, struct
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CELL, HEAD, STEP, MAXFLOOR = 0.2, 1.95, 0.15, 0.9


def load(path):
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); bo = 20 + n + 8
    pr = j['meshes'][0]['primitives'][0]
    def acc(i, nc):
        a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]
        dt = {5126: np.float32, 5125: np.uint32, 5123: np.uint16}[a['componentType']]
        return np.frombuffer(b, dt, a['count'] * nc, bo + bv.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, nc) if nc > 1 else \
               np.frombuffer(b, dt, a['count'], bo + bv.get('byteOffset', 0) + a.get('byteOffset', 0))
    P = acc(pr['attributes']['POSITION'], 3).astype(np.float64)
    I = acc(pr['indices'], 1).astype(np.int64).reshape(-1, 3)
    return P, I, j['scenes'][0].get('extras', {})


def samples(P, I):
    A, B, C = P[I[:, 0]], P[I[:, 1]], P[I[:, 2]]
    area = 0.5 * np.linalg.norm(np.cross(B - A, C - A), axis=1)
    n = np.clip(np.ceil(area / (CELL * CELL * 0.25)), 1, 400).astype(int)
    idx = np.repeat(np.arange(len(I)), n)
    rng = np.random.default_rng(7)
    u, v = rng.random(len(idx)), rng.random(len(idx))
    flip = u + v > 1; u[flip], v[flip] = 1 - u[flip], 1 - v[flip]
    pts = A[idx] + (B[idx] - A[idx]) * u[:, None] + (C[idx] - A[idx]) * v[:, None]
    return np.concatenate([pts, A, B, C])


def main():
    out = {'cell': CELL, 'head': HEAD, 'what': __doc__.strip().split('\n')[0], 'pieces': {}}
    for name in ('house-maitland', 'house-deetz', 'house-beetlejuice', 'attic', 'roof', 'house-exterior'):
        P, I, ex = load(os.path.join(ROOT, 'assets', 'beetlejuice', 'models', name + '.glb'))
        S = samples(P, I)
        x0, z0 = -ex['size'][0] / 2, 0.0
        nx, nz = int(np.ceil(ex['size'][0] / CELL)), int(np.ceil(ex['size'][2] / CELL))
        ci = np.clip(((S[:, 0] - x0) / CELL).astype(int), 0, nx - 1); cj = np.clip(((S[:, 2] - z0) / CELL).astype(int), 0, nz - 1)
        floor = np.full((nz, nx), -1.0)
        low = S[:, 1] < MAXFLOOR
        np.maximum.at(floor, (cj[low], ci[low]), S[low, 1])
        # anything between floor + STEP and floor + HEAD blocks the cell
        f_at = floor[cj, ci]
        blk = (f_at >= 0) & (S[:, 1] > f_at + STEP) & (S[:, 1] < f_at + HEAD)
        blocked = np.zeros((nz, nx), bool); blocked[cj[blk], ci[blk]] = True
        free = (floor >= 0) & ~blocked
        er = free.copy()           # erode one cell: a body is 0.2 m round
        er[1:, :] &= free[:-1, :]; er[:-1, :] &= free[1:, :]; er[:, 1:] &= free[:, :-1]; er[:, :-1] &= free[:, 1:]
        rows = [''.join('.' if er[j, i] else '#' for i in range(nx)) for j in range(nz)]
        fl = {f'{i},{j}': round(float(floor[j, i]), 2) for j in range(nz) for i in range(nx) if er[j, i] and floor[j, i] > 0.06}
        out['pieces'][name] = {'x0': round(x0, 3), 'z0': z0, 'nx': nx, 'nz': nz, 'size': ex['size'], 'rows': rows, 'raised': fl,
                               'free': int(er.sum()), 'freeM2': round(float(er.sum()) * CELL * CELL, 1)}
        print(name, nx, nz, 'free cells', int(er.sum()), 'raised', len(fl))
    json.dump(out, open(os.path.join(ROOT, 'assets', 'beetlejuice', 'floors.json'), 'w'), separators=(',', ':'))


if __name__ == '__main__':
    main()
