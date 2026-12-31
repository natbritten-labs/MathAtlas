/**
 * Equal marbles that can be poured into a heap or stacked into the greengrocer's
 * pyramid, and ways of measuring either one. The marble's radius is the unit of
 * length throughout, y points up, and the table is y = 0.
 *
 * The motion is position-based dynamics in small steps, like `PourSimulation`,
 * with friction, a table instead of a box, and a pull that can draw every marble
 * to a place of its own.
 */

/** Layers of the pyramid, whose bottom layer has PYRAMID × PYRAMID marbles */
export const PYRAMID = 12;
/** From one square layer to the next */
const RISE = Math.SQRT2;
/** Marbles closer than this count as touching: two radii and a hair */
const TOUCH = 2.02;

export interface Site {
  x: number;
  y: number;
  z: number;
  layer: number;
  /**
   * Which of four interlocking families the place belongs to. The members of a
   * family never touch one another, and on every sloping face each one of them
   * is ringed by six marbles of the other three.
   */
  family: number;
}

/** Places of the marbles in a square pyramid: n × n, then (n − 1) × (n − 1) in the hollows, up to one */
export function pyramidSites(n: number): Site[] {
  const sites: Site[] = [];
  for (let layer = 0; layer < n; layer++) {
    const across = n - layer;
    for (let i = 0; i < across; i++) for (let j = 0; j < across; j++) {
      // In units of half the cube's edge, turned by 45°, the layers of one family lie two apart
      const [a, b] = [2 * i + layer, 2 * j + layer];
      const family = layer % 2 === 0 ? ((a + b) / 2) % 2 : 2 + ((a + b - 2) / 2) % 2;
      sites.push({ x: 2 * i - across + 1, y: 1 + layer * RISE, z: 2 * j - across + 1, layer, family });
    }
  }
  return sites;
}

/** Points spread evenly through a ball of radius 1, to average something over a marble */
const BALL = Array.from({ length: 240 }, (_, i) => {
  const [up, far, turn] = [1 - (2 * i + 1) / 240, Math.cbrt((i * 0.6180339887 + 0.5) % 1), i * 2.399963];
  const flat = Math.sqrt(1 - up * up);
  return [far * flat * Math.cos(turn), far * up, far * flat * Math.sin(turn)];
});

/**
 * How much of the space around `at` is marble, `wide` to each side and `tall` up
 * and down. The weight falls smoothly to nothing at the edges, because the sharp
 * side of a box would cut through whole layers of an ordered pile at once and
 * make the answer jump about.
 */
export function densityNear(positions: Float32Array, count: number, at: [number, number, number], wide: number, tall: number): number {
  const bell = (v: number, width: number) => (Math.abs(v) < width ? Math.cos((Math.PI * v) / (2 * width)) ** 4 : 0);
  let weight = 0;
  for (let i = 0; i < 3 * count; i += 3) {
    const [x, y, z] = [positions[i] - at[0], positions[i + 1] - at[1], positions[i + 2] - at[2]];
    if (Math.abs(x) > wide + 1 || Math.abs(y) > tall + 1 || Math.abs(z) > wide + 1) continue;
    for (const [a, b, c] of BALL) weight += bell(x + a, wide) * bell(y + b, tall) * bell(z + c, wide);
  }
  // The bell cos⁴ holds three eighths of the box around it, along each of the three directions
  const space = 0.375 ** 3 * (2 * wide) ** 2 * (2 * tall);
  return ((weight / BALL.length) * (4 / 3) * Math.PI) / space;
}

export class Marbles {
  readonly positions: Float32Array;
  readonly previous: Float32Array;
  /** Where each marble is drawn to, and how hard: 0 leaves it to gravity, 1 holds it there */
  readonly pull: { x: Float32Array; strength: Float32Array };
  /** 1 for marbles that are being carried: others make way for them, and nothing moves them */
  readonly carried: Uint8Array;
  /** 1 for marbles in the room, 0 for those still waiting to be poured */
  readonly here: Uint8Array;
  gravity = 70;
  friction = 0.08;
  /** Leans every marble towards the middle as a slightly hollow table would, as a share of gravity */
  hollow = 0.8;
  /** The table is level for marbles from this one on */
  level = Infinity;
  /** How much of the friction a rolling marble feels on the table */
  drag = 1.2;
  /** Radius that marbles keep from one another. A little less than 1 lets them slip past while they sort themselves out. */
  girth = 1;
  private pairs = new Int32Array(1 << 15);
  private pairCount = 0;
  private readonly heads: Int32Array;
  private readonly next: Int32Array;
  private readonly rising: Int32Array;

  constructor(readonly count: number) {
    this.positions = new Float32Array(3 * count);
    this.previous = new Float32Array(3 * count);
    this.pull = { x: new Float32Array(3 * count), strength: new Float32Array(count) };
    this.here = new Uint8Array(count);
    this.carried = new Uint8Array(count);
    this.heads = new Int32Array(4096);
    this.next = new Int32Array(count);
    this.rising = Int32Array.from({ length: count }, (_, i) => i);
  }

  put(i: number, x: number, y: number, z: number, vx = 0, vy = 0, vz = 0) {
    this.positions.set([x, y, z], 3 * i);
    this.previous.set([x - vx, y - vy, z - vz], 3 * i);
    this.here[i] = 1;
  }

  /** Drop marble i in from above as the nth of the pour, so that neighbours in the stream never overlap */
  pour(i: number, n: number) {
    const [turn, out] = [n * 2.39996, 7.5 * Math.sqrt((n * 0.381966) % 1)];
    this.put(i, out * Math.cos(turn), 26 + 2.2 * (n % 2), out * Math.sin(turn), 0, -0.1, 0);
  }

  /** List every pair of marbles that could meet in the next few steps */
  private findPairs(reach: number) {
    const { positions: p, heads, next, here } = this;
    const size = reach;
    const key = (a: number, b: number, c: number) => ((a * 73856093) ^ (b * 19349663) ^ (c * 83492791)) & 4095;
    heads.fill(-1);
    this.pairCount = 0;
    // From the lowest up, so that the table's support is passed on through the whole heap in one sweep
    this.rising.sort((a, b) => p[3 * a + 1] - p[3 * b + 1]);
    for (const i of this.rising) {
      if (!here[i]) continue;
      const [x, y, z] = [p[3 * i], p[3 * i + 1], p[3 * i + 2]];
      const [a, b, c] = [Math.floor(x / size), Math.floor(y / size), Math.floor(z / size)];
      for (let u = a - 1; u <= a + 1; u++) for (let v = b - 1; v <= b + 1; v++) for (let w = c - 1; w <= c + 1; w++) {
        for (let j = heads[key(u, v, w)]; j >= 0; j = next[j]) {
          const [dx, dy, dz] = [p[3 * j] - x, p[3 * j + 1] - y, p[3 * j + 2] - z];
          // Two cells can share a drawer, so make sure the marble really is in this one
          if (dx * dx + dy * dy + dz * dz > reach * reach || Math.floor(p[3 * j] / size) !== u || Math.floor(p[3 * j + 1] / size) !== v || Math.floor(p[3 * j + 2] / size) !== w) continue;
          if (2 * this.pairCount + 2 > this.pairs.length) {
            const more = new Int32Array(2 * this.pairs.length);
            more.set(this.pairs);
            this.pairs = more;
          }
          this.pairs[2 * this.pairCount] = i;
          this.pairs[2 * this.pairCount++ + 1] = j;
        }
      }
      const k = key(a, b, c);
      next[i] = heads[k];
      heads[k] = i;
    }
  }

  /** Move on by `dt` seconds in `steps` small steps. Returns the fastest speed of any marble. */
  step(dt: number, steps: number): number {
    const { positions: p, previous: q, here, carried, pull } = this;
    const h = dt / steps;
    this.findPairs(2.35);
    let fastest = 0;
    for (let s = 0; s < steps; s++) {
      const calm = Math.exp(-0.5 * h);
      const roll = Math.exp(-this.drag * h);
      for (let i = 0; i < this.count; i++) {
        if (!here[i]) continue;
        if (carried[i]) { for (let a = 3 * i; a < 3 * i + 3; a++) q[a] = p[a]; continue; }
        const k = pull.strength[i];
        const slow = calm * (p[3 * i + 1] < 1.02 ? roll : 1) * Math.exp(-13 * k * h);
        for (let a = 3 * i; a < 3 * i + 3; a++) {
          let v = (p[a] - q[a]) * slow;
          // A spring that would settle without swinging
          if (k > 0) v += (pull.x[a] - p[a]) * 70 * k * h * h;
          // No marble may leap over another in one step
          v = Math.max(-0.45, Math.min(0.45, v));
          q[a] = p[a];
          p[a] += v;
        }
        const weight = this.gravity * (1 - Math.min(1, k)) * h * h;
        p[3 * i + 1] -= weight;
        if (i >= this.level) continue;
        const out = Math.max(4, Math.hypot(p[3 * i], p[3 * i + 2]));
        p[3 * i] -= (weight * this.hollow * p[3 * i]) / out;
        p[3 * i + 2] -= (weight * this.hollow * p[3 * i + 2]) / out;
      }
      for (let sweep = 0; sweep < 2; sweep++) {
        const reach = 2 * this.girth;
        for (let n = 0; n < this.pairCount; n++) {
          const [i, j] = [3 * this.pairs[2 * n], 3 * this.pairs[2 * n + 1]];
          let [x, y, z] = [p[j] - p[i], p[j + 1] - p[i + 1], p[j + 2] - p[i + 2]];
          const d2 = x * x + y * y + z * z;
          if (d2 >= reach * reach || d2 < 1e-8) continue;
          const d = Math.sqrt(d2);
          const [ci, cj] = [carried[i / 3], carried[j / 3]];
          if (ci && cj) continue;
          // Shares of the correction: a half each, or all of it for the one that is free
          const [mi, mj] = ci ? [0, 1] : cj ? [1, 0] : [0.5, 0.5];
          const push = reach - d;
          x /= d; y /= d; z /= d;
          p[i] -= x * push * mi; p[i + 1] -= y * push * mi; p[i + 2] -= z * push * mi;
          p[j] += x * push * mj; p[j + 1] += y * push * mj; p[j + 2] += z * push * mj;
          // Glass on glass in a crowd hardly bounces: what is left of the way apart is mostly forgotten
          let [sx, sy, sz] = [p[j] - q[j] - p[i] + q[i], p[j + 1] - q[j + 1] - p[i + 1] + q[i + 1], p[j + 2] - q[j + 2] - p[i + 2] + q[i + 2]];
          const along = sx * x + sy * y + sz * z;
          const apart = 0.9 * Math.max(0, along);
          q[i] -= x * apart * mi; q[i + 1] -= y * apart * mi; q[i + 2] -= z * apart * mi;
          q[j] += x * apart * mj; q[j + 1] += y * apart * mj; q[j + 2] += z * apart * mj;
          // Friction takes back some of the sliding, but never more than the push allows
          sx -= along * x; sy -= along * y; sz -= along * z;
          const slide = Math.hypot(sx, sy, sz);
          if (slide < 1e-9) continue;
          const hold = Math.min(1, (this.friction * push) / slide);
          p[i] += sx * hold * mi; p[i + 1] += sy * hold * mi; p[i + 2] += sz * hold * mi;
          p[j] -= sx * hold * mj; p[j + 1] -= sy * hold * mj; p[j + 2] -= sz * hold * mj;
        }
        for (let i = 0; i < 3 * this.count; i += 3) {
          if (p[i + 1] >= 1 || !here[i / 3]) continue;
          const push = 1 - p[i + 1];
          p[i + 1] = 1;
          q[i + 1] = Math.max(q[i + 1], 1 - 0.3 * Math.max(0, q[i + 1] - 1));
          const [sx, sz] = [p[i] - q[i], p[i + 2] - q[i + 2]];
          const hold = Math.min(1, (this.friction * push) / Math.max(1e-9, Math.hypot(sx, sz)));
          p[i] -= sx * hold;
          p[i + 2] -= sz * hold;
        }
      }
    }
    for (let a = 0; a < 3 * this.count; a++) if (here[(a / 3) | 0]) fastest = Math.max(fastest, Math.abs(p[a] - q[a]) / h);
    return fastest;
  }

  /** The marbles that touch marble i */
  touching(i: number): number[] {
    const { positions: p, here } = this;
    const found: number[] = [];
    for (let j = 0; j < this.count; j++) {
      if (j !== i && here[j] && Math.hypot(p[3 * j] - p[3 * i], p[3 * j + 1] - p[3 * i + 1], p[3 * j + 2] - p[3 * i + 2]) < TOUCH) found.push(j);
    }
    return found;
  }
}
