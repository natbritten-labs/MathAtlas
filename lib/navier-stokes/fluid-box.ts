/**
 * A box of water that moves by the Navier–Stokes equations, for a processor and not a graphics card. It takes
 * the same steps as components/NavierStokes/Room/waterShaders.ts, so that the method can be tested: let friction
 * spread the velocity, carry it along with itself (MacCormack, never beyond the values it came from), and take
 * away the part that squeezes the water. Half of the pressure's push is given before the water is carried and
 * half after, without which a whirl would lose its speed. Cells are n/2 × n × n, and the walls let nothing through.
 */
type Vec3 = [number, number, number];

export class FluidBox {
  readonly size: readonly [number, number, number];
  readonly cell: number;
  private flow: Float64Array[];
  /** What the pressure took off last time */
  private pushed: Float64Array[];
  private readonly pressure: Float64Array;
  /** The largest squeezing in the flow that was last handed to `settle`, before it was taken out */
  squeezedBefore = 0;

  constructor(n: number, half: number) {
    this.size = [n / 2, n, n];
    this.cell = (2 * half) / n;
    const count = (n * n * n) / 2;
    this.flow = [0, 1, 2].map(() => new Float64Array(count));
    this.pushed = this.flow.map((u) => u.slice());
    this.pressure = new Float64Array(count);
  }

  private at(x: number, y: number, z: number): number {
    const [a, b, c] = this.size;
    return (Math.min(a - 1, Math.max(0, x)) * b + Math.min(b - 1, Math.max(0, y))) * c + Math.min(c - 1, Math.max(0, z));
  }

  private each(act: (i: number, cell: Vec3) => void): void {
    const [a, b, c] = this.size;
    for (let x = 0, i = 0; x < a; x++) for (let y = 0; y < b; y++) for (let z = 0; z < c; z++, i++) act(i, [x, y, z]);
  }

  private corners(p: Vec3): [number, number][] {
    const q = p.map((v, k) => Math.min(this.size[k] - 1, Math.max(0, v)));
    const o = q.map((v, k) => Math.min(Math.floor(v), this.size[k] - 2));
    return Array.from({ length: 8 }, (_, n) => {
      const s = [n & 1, (n >> 1) & 1, n >> 2];
      const weight = s.reduce((w, on, k) => w * (on ? q[k] - o[k] : 1 - q[k] + o[k]), 1);
      return [this.at(o[0] + s[0], o[1] + s[1], o[2] + s[2]), weight];
    });
  }

  private between(field: Float64Array[], p: Vec3): Vec3 {
    const sum: Vec3 = [0, 0, 0];
    for (const [i, w] of this.corners(p)) for (let k = 0; k < 3; k++) sum[k] += w * field[k][i];
    return sum;
  }

  /** Add a flow, given by its velocity at each place */
  add(velocity: (p: Vec3) => Vec3): void {
    this.each((i, c) => {
      const p = c.map((v, k) => (v + 0.5 - this.size[k] / 2) * this.cell) as Vec3;
      velocity(p).forEach((v, k) => { this.flow[k][i] += v; });
    });
    this.settle(400);
    this.pushed.forEach((u) => u.fill(0));
  }

  step(dt: number, viscosity: number): void {
    const k = dt / this.cell;
    const old = this.flow;
    const shifted = (c: Vec3, by: Vec3, h: number): Vec3 => [c[0] + h * by[0], c[1] + h * by[1], c[2] + h * by[2]];
    const fresh = () => old.map((f) => new Float64Array(f.length));
    const here = (i: number): Vec3 => [old[0][i], old[1][i], old[2][i]];
    const before = old.map((u, d) => u.map((v, i) => v - this.pushed[d][i]));
    const thing = fresh();
    const friction = (viscosity * dt) / this.cell ** 2;
    this.each((i, [x, y, z]) => {
      const beside = [this.at(x + 1, y, z), this.at(x - 1, y, z), this.at(x, y + 1, z), this.at(x, y - 1, z), this.at(x, y, z + 1), this.at(x, y, z - 1)];
      before.forEach((u, d) => { thing[d][i] = u[i] + friction * (beside.reduce((s, j) => s + u[j], 0) - 6 * u[i]); });
    });
    const carried = fresh();
    this.each((i, c) => {
      const from = shifted(c, this.between(old, shifted(c, here(i), -k / 2)), -k);
      this.between(thing, from).forEach((v, d) => { carried[d][i] = v; });
    });
    const next = fresh();
    this.each((i, c) => {
      const from = shifted(c, this.between(old, shifted(c, here(i), -k / 2)), -k);
      const back = this.between(carried, shifted(c, this.between(old, shifted(c, here(i), k / 2)), k));
      const near = this.corners(from);
      const wall = Math.min(...c.map((v, d) => Math.min(v, this.size[d] - 1 - v)));
      const pad = Math.max(0, 1 - wall / 6);
      for (let d = 0; d < 3; d++) {
        const around = near.map(([j]) => thing[d][j]);
        const mended = Math.min(Math.max(...around), Math.max(Math.min(...around), carried[d][i] + 0.5 * (thing[d][i] - back[d])));
        next[d][i] = mended * (1 - 0.25 * pad * pad * (3 - 2 * pad));
      }
    });
    this.flow = next;
    this.settle(60);
  }

  /** How much more water leaves a cell than comes in, times twice the width of a cell */
  private leaving([x, y, z]: Vec3): number {
    const c = [x, y, z];
    let sum = 0;
    for (let d = 0; d < 3; d++) {
      const s = [0, 0, 0];
      s[d] = 1;
      const u = this.flow[d];
      const own = u[this.at(x, y, z)];
      sum += c[d] === this.size[d] - 1 ? -own : u[this.at(x + s[0], y + s[1], z + s[2])];
      sum -= c[d] === 0 ? -own : u[this.at(x - s[0], y - s[1], z - s[2])];
    }
    return sum;
  }

  private settle(sweeps: number): void {
    this.squeezedBefore = this.squeezing();
    const source = new Float64Array(this.pressure.length);
    this.each((i, c) => { source[i] = 0.5 * this.cell * this.leaving(c); });
    const p = this.pressure;
    // Plain sweeps in place, where the graphics card uses wider and wider cells. Both end at the same pressure.
    for (let n = 0; n < sweeps; n++) this.each((i, [x, y, z]) => {
      const around = p[this.at(x + 1, y, z)] + p[this.at(x - 1, y, z)] + p[this.at(x, y + 1, z)] + p[this.at(x, y - 1, z)] + p[this.at(x, y, z + 1)] + p[this.at(x, y, z - 1)];
      p[i] += 1.7 * ((around - source[i]) / 6 - p[i]);
    });
    this.each((i, [x, y, z]) => {
      const push = [
        p[this.at(x + 1, y, z)] - p[this.at(x - 1, y, z)], p[this.at(x, y + 1, z)] - p[this.at(x, y - 1, z)], p[this.at(x, y, z + 1)] - p[this.at(x, y, z - 1)],
      ];
      push.forEach((v, d) => {
        this.pushed[d][i] = v / (2 * this.cell);
        this.flow[d][i] -= this.pushed[d][i];
      });
    });
  }

  /** The velocity at a place */
  velocity(p: Vec3): Vec3 {
    return this.between(this.flow, p.map((v, k) => v / this.cell + this.size[k] / 2 - 0.5) as Vec3);
  }

  energy(): number {
    return 0.5 * this.cell ** 3 * this.flow.reduce((sum, u) => sum + u.reduce((s, v) => s + v * v, 0), 0);
  }

  /** The largest divergence anywhere */
  squeezing(): number {
    let most = 0;
    this.each((_, c) => { most = Math.max(most, Math.abs(this.leaving(c)) / (2 * this.cell)); });
    return most;
  }
}
