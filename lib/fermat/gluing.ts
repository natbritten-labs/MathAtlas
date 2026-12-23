/**
 * How many weight-2 cusp forms have level N? As many as the surface X₀(N) has holes. Here the surface
 * is built rather than looked up: take one piece for each point of the projective line over ℤ/N, glue
 * them by the two generators of the modular group, and count corners, edges and faces. The result is
 * checked in the tests against the closed genus formula in lib/langlands/modularity.
 */
import { gcdNumber } from '@/lib/abc/bigint';

export interface Gluing {
  N: number;
  /** One piece per point (c : d) of P¹(ℤ/N). */
  pieces: number;
  /** Orbits of S (order 2), of R (order 3) and of T: the last are the cusps, with their widths. */
  edges: number;
  corners: number;
  cusps: number[][];
  euler: number;
  genus: number;
  /** For piece i, the pieces that S and R send it to. */
  s: Int32Array;
  r: Int32Array;
  t: Int32Array;
}

/** Representatives of P¹(ℤ/N): pairs (c, d) with gcd(c, d, N) = 1, up to units of ℤ/N. */
function projectiveLine(N: number): { points: [number, number][]; index: (c: number, d: number) => number } {
  const ids = new Int32Array(N * N).fill(-1);
  const units: number[] = [];
  for (let u = 1; u <= N; u++) if (gcdNumber(u, N) === 1) units.push(u % N);
  const points: [number, number][] = [];
  for (let c = 0; c < N; c++)
    for (let d = 0; d < N; d++) {
      if (ids[c * N + d] >= 0 || gcdNumber(gcdNumber(c, d), N) !== 1) continue;
      for (const u of units) ids[((c * u) % N) * N + ((d * u) % N)] = points.length;
      points.push([c, d]);
    }
  const mod = (x: number) => ((x % N) + N) % N;
  return { points, index: (c, d) => ids[mod(c) * N + mod(d)] };
}

function orbits(next: Int32Array): number[][] {
  const seen = new Uint8Array(next.length);
  const out: number[][] = [];
  for (let i = 0; i < next.length; i++) {
    if (seen[i]) continue;
    const orbit: number[] = [];
    for (let j = i; !seen[j]; j = next[j]) {
      seen[j] = 1;
      orbit.push(j);
    }
    out.push(orbit);
  }
  return out;
}

export function glueSurface(N: number): Gluing {
  const { points, index } = projectiveLine(N);
  const act = (f: (c: number, d: number) => [number, number]) => Int32Array.from(points, ([c, d]) => index(...f(c, d)));
  const s = act((c, d) => [d, -c]);
  const t = act((c, d) => [c, c + d]);
  // R = S followed by T has order 3.
  const r = Int32Array.from(points, (_, i) => t[s[i]]);
  const edges = orbits(s).length;
  const corners = orbits(r).length;
  const cusps = orbits(t);
  const euler = edges + corners - points.length + cusps.length;
  return { N, pieces: points.length, edges, corners, cusps, euler, genus: (2 - euler) / 2, s, r, t };
}
