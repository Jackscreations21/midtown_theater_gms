// THE TWO THROWS a body makes, as figures: where the hands are at each moment. assets/city/people.js can make the clips 'TD_AxeThrow' and 'TD_DartThrow' out of these very
// tables (wanted.md has the lines); until it does, the bodies stand in the nearest pose there is and the axe follows that. Body frame: +z ahead, +x to its LEFT, y up,
// for a body whose neck is 1.5 m up. [seconds, knees' drop, lean, left foot ahead, right foot back, right hand x y z, left hand x y z]
export const AXE_DUR = 1.9, AXE_AWAY = 0.95, DART_DUR = 1.0, DART_AWAY = 0.5;
export const AXE_KEYS = [
  [0, 0.02, 0.03, 0, 0, -0.16, 1.08, 0.40, 0.10, 1.05, 0.40], [0.32, 0.05, -0.05, 0.10, -0.08, -0.18, 1.52, 0.28, 0.10, 1.34, 0.36], [0.62, 0.08, -0.14, 0.16, -0.16, -0.24, 1.70, -0.10, 0.18, 1.30, 0.42],
  [0.82, 0.10, 0.10, 0.24, -0.20, -0.21, 1.80, 0.18, 0.26, 1.14, 0.24], [0.95, 0.12, 0.24, 0.26, -0.22, -0.17, 1.68, 0.52, 0.28, 1.04, 0.10], [1.20, 0.12, 0.34, 0.26, -0.22, -0.06, 1.12, 0.50, 0.28, 0.98, 0.02], [1.90, 0.02, 0.04, 0, 0, -0.23, 0.86, 0.06, 0.23, 0.86, 0.06]];
export const DART_KEYS = [
  [0, 0.01, 0.06, 0, -0.10, -0.15, 1.44, 0.34, 0.22, 0.90, 0.08], [0.30, 0.01, 0.06, 0, -0.10, -0.14, 1.47, 0.20, 0.22, 0.90, 0.08], [0.50, 0.01, 0.10, 0, -0.10, -0.12, 1.50, 0.47, 0.22, 0.90, 0.06], [0.68, 0.01, 0.12, 0, -0.10, -0.10, 1.38, 0.55, 0.22, 0.90, 0.06], [1.0, 0.01, 0.06, 0, -0.10, -0.15, 1.44, 0.34, 0.22, 0.90, 0.08]];
export const at = (K, t) => { let i = 0; while (i < K.length - 2 && K[i + 1][0] < t) i++; const a = K[i], b = K[i + 1], q = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))), u = q * q * (3 - 2 * q); return a.slice(1).map((v, j) => v + (b[j + 1] - v) * u); };
// how far the axe is laid back in the hand, second by second (0 upright, + the head toward the target)
export const axeTilt = t => { const K = [[0, -0.1], [0.32, 0.1], [0.62, -1.15], [0.82, -0.75], [0.95, -0.2], [2, -0.2]]; return at(K, t)[0]; };
// the right hand in a pose → [right, up, ahead] in metres for a body `k` times 1.79 m
export function hand(pose, since, k = 1) {
  if (pose === 'axe-throw') { const q = at(AXE_KEYS, since); return [-q[4] * k, q[5] * k, q[6] * k]; } if (pose === 'dart-throw') { const q = at(DART_KEYS, since % DART_DUR); return [-q[4] * k, q[5] * k, q[6] * k]; }
  if (pose === 'aim') return [0.05 * k, 1.38 * k, 0.40 * k]; if (pose === 'reach') return [0.14 * k, 1.2 * k, 0.42 * k]; if (pose === 'carry') return [0.12 * k, 1.0 * k, 0.34 * k]; return [0.25 * k, 0.86 * k, 0.1 * k];
}
