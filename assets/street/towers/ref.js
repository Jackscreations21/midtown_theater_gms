// The street as the page measured it (street-ref.json, 2026-12-24), in the shape MIDTOWN.street.built has: for the tests, the data and the preview.
export function refStreet(R) {
  const [ox, oz] = R.frame.O, U = R.frame.U, N = R.frame.N;
  return { F: { U, N, phi: R.frame.phi, P: (u, w) => [ox + u * U[0] + w * N[0], oz + u * U[1] + w * N[1]], uw: (x, z) => [(x - ox) * U[0] + (z - oz) * U[1], (x - ox) * N[0] + (z - oz) * N[1]] }, wN: R.wN, wS: R.wS, wB: R.wB, regions: R.regions };
}
