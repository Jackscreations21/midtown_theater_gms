/* THREE THINGS OF THE HOUSE'S: a wristwatch, a bunch of keys, a pair of glasses  (assets/magic-show/things.js). For the stage (lives.js) and for the film (film.js). */
export function makeThings(THREE, bench) {
  const PI = Math.PI, watch = bench(b => { b.cyl('#d8b25a', 0.021, 0.021, 0.008, 26, 0, 0.032, 0); b.cyl('#f4efe0', 0.018, 0.018, 0.0086, 26, 0, 0.032, 0); b.add(new THREE.TorusGeometry(0.03, 0.006, 8, 30), '#3a2418', 0, 0.002, 0, 0, PI / 2); }),
      keys = bench(b => { b.add(new THREE.TorusGeometry(0.018, 0.0018, 8, 26), '#c9ccd2', 0, 0.02, 0, 0, 0); for (const [i, k] of [[-1, '#c9a24a'], [0, '#b9bec7'], [1, '#a8743a']]) { b.cyl(k, 0.010, 0.010, 0.0024, 16, i * 0.012, -0.008, i * 0.003, PI / 2); b.box(k, 0.005, 0.034, 0.0022, i * 0.017, -0.033, i * 0.003, 0, 0, i * 0.18); } }),
      specs = bench(b => { for (const s of [-1, 1]) { b.add(new THREE.TorusGeometry(0.023, 0.0022, 8, 28), '#23150d', s * 0.031, 0, 0); b.tube('#23150d', [[s * 0.054, 0.006, 0], [s * 0.066, 0.004, 0.03], [s * 0.067, -0.002, 0.12], [s * 0.066, -0.02, 0.14]], 0.002, 14, 6); } b.tube('#23150d', [[-0.009, 0.004, 0], [0, 0.009, 0], [0.009, 0.004, 0]], 0.0022, 8, 6); });
  return [watch, keys, specs];
}
