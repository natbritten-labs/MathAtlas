/**
 * Where to put the vertices of a diagram in space. A first guess comes from the slowest ways the
 * diagram could vibrate: the eigenvectors of its adjacency matrix with the largest eigenvalues below
 * the top one. For a Cayley diagram these respect the group's own symmetry, so that symmetric
 * pictures come out by themselves. Springs along the arrows and a push between all pairs then even
 * out the spacing.
 */
import { seeded } from './perm';

export type Link = readonly [from: number, to: number, letter?: number];

export function spectral(n: number, links: readonly Link[], seed = 1): Float64Array {
  const pos = new Float64Array(3 * n);
  if (n === 1) return pos;
  const random = seeded(seed);
  const degree = new Float64Array(n);
  for (const [a, b] of links) {
    degree[a]++;
    degree[b]++;
  }
  const shift = Math.max(1, ...degree);
  const K = Math.min(6, n - 1);
  const vs = Array.from({ length: K }, () => Float64Array.from({ length: n }, () => random() - 0.5));
  const clean = (v: Float64Array, before: readonly Float64Array[]) => {
    const m = v.reduce((a, b) => a + b, 0) / n;
    for (let i = 0; i < n; i++) v[i] -= m;
    for (const u of before) {
      let d = 0;
      for (let i = 0; i < n; i++) d += u[i] * v[i];
      for (let i = 0; i < n; i++) v[i] -= d * u[i];
    }
    let s = 0;
    for (let i = 0; i < n; i++) s += v[i] * v[i];
    s = Math.sqrt(s) || 1;
    for (let i = 0; i < n; i++) v[i] /= s;
    return s;
  };
  vs.forEach((v, k) => clean(v, vs.slice(0, k)));
  const rounds = Math.min(400, 40 + Math.ceil(24000 / (n + links.length)));
  let gains: number[] = [];
  for (let r = 0; r < rounds; r++) gains = vs.map((v, k) => {
    const w = new Float64Array(n);
    for (let i = 0; i < n; i++) w[i] = shift * v[i];
    for (const [a, b] of links) {
      w[a] += v[b];
      w[b] += v[a];
    }
    v.set(w);
    return clean(v, vs.slice(0, k));
  });
  // Scale each axis so that the diagram fills space, giving less to the faster vibrations.
  for (let d = 0; d < Math.min(3, K); d++) {
    const size = Math.sqrt(n) * Math.sqrt(Math.max(0.05, gains[d] / (gains[0] || 1)));
    for (let i = 0; i < n; i++) pos[3 * i + d] = vs[d][i] * size;
  }
  for (let i = 0; i < 3 * n; i++) pos[i] += (random() - 0.5) * 0.02;
  return pos;
}

export class Springs {
  readonly pos: Float64Array;
  private readonly vel: Float64Array;
  /** Falls from 1 to 0 as the diagram settles. */
  heat = 1;
  constructor(public n: number, public links: readonly Link[], start: Float64Array, private readonly gap = 1) {
    this.pos = Float64Array.from(start);
    this.vel = new Float64Array(3 * n);
  }
  warm(to = 0.6) {
    this.heat = Math.max(this.heat, to);
  }
  /** One step. `held` keeps a vertex where it has been put. */
  step(held = -1): void {
    const { n, pos, vel, gap } = this;
    if (this.heat < 0.004) return;
    const force = new Float64Array(3 * n);
    const push = 0.55 * gap * gap;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const x = pos[3 * i] - pos[3 * j];
      const y = pos[3 * i + 1] - pos[3 * j + 1];
      const z = pos[3 * i + 2] - pos[3 * j + 2];
      const d2 = x * x + y * y + z * z + 0.02;
      const f = push / (d2 * (1 + 0.02 * d2));
      const d = Math.sqrt(d2);
      const k = f / d;
      force[3 * i] += k * x;
      force[3 * i + 1] += k * y;
      force[3 * i + 2] += k * z;
      force[3 * j] -= k * x;
      force[3 * j + 1] -= k * y;
      force[3 * j + 2] -= k * z;
    }
    for (const [a, b] of this.links) {
      if (a === b) continue;
      const x = pos[3 * b] - pos[3 * a];
      const y = pos[3 * b + 1] - pos[3 * a + 1];
      const z = pos[3 * b + 2] - pos[3 * a + 2];
      const d = Math.sqrt(x * x + y * y + z * z) + 1e-6;
      const k = (1.4 * (d - gap)) / d;
      force[3 * a] += k * x;
      force[3 * a + 1] += k * y;
      force[3 * a + 2] += k * z;
      force[3 * b] -= k * x;
      force[3 * b + 1] -= k * y;
      force[3 * b + 2] -= k * z;
    }
    const most = 0.28 * gap * Math.max(0.1, this.heat);
    for (let i = 0; i < n; i++) {
      if (i === held) continue;
      let [x, y, z] = [0, 1, 2].map((d) => (vel[3 * i + d] = 0.72 * vel[3 * i + d] + 0.09 * force[3 * i + d]));
      const s = Math.hypot(x, y, z);
      if (s > most) [x, y, z] = [x, y, z].map((v) => (v * most) / s);
      pos[3 * i] += x;
      pos[3 * i + 1] += y;
      pos[3 * i + 2] += z;
    }
    this.centre(held);
    this.heat *= 0.988;
  }
  private centre(held: number) {
    if (held >= 0) return;
    for (let d = 0; d < 3; d++) {
      let m = 0;
      for (let i = 0; i < this.n; i++) m += this.pos[3 * i + d];
      m /= this.n;
      for (let i = 0; i < this.n; i++) this.pos[3 * i + d] -= m;
    }
  }
  settle(steps = 150): this {
    for (let k = 0; k < steps; k++) this.step();
    return this;
  }
  /** The distance from the middle to the farthest vertex. */
  get radius(): number {
    let r = 0;
    for (let i = 0; i < this.n; i++) r = Math.max(r, Math.hypot(this.pos[3 * i], this.pos[3 * i + 1], this.pos[3 * i + 2]));
    return Math.max(r, 1e-6);
  }
}
