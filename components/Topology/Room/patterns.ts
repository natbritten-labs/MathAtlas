/** Designs in cobalt, drawn stroke by stroke: scrolls of lotus, breaking waves, blossom on cracked ice, and borders */
import { Brush, GROUND, WAX, type Dot, type Swell } from './brush';

const PI = Math.PI;
const TAU = 2 * PI;

/** Where the painter may paint: `wide(y)` is the distance round the body at height y, against that of the sheet */
export interface Wall {
  round: number;
  tall: number;
  wide: (y: number) => number;
}

const line = (n: number, f: (t: number) => Dot): Dot[] => Array.from({ length: n + 1 }, (_, i) => f(i / n));

/** A curve that starts at p in direction a, and turns by `bend` over its length, faster and faster if `curl` is set */
function sweep(p: Dot, a: number, long: number, bend: number, curl = 0, n = 18): Dot[] {
  const out: Dot[] = [p];
  let [x, y] = p;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const angle = a + bend * (t + curl * t * t * t);
    x += (Math.cos(angle) * long) / n;
    y += (Math.sin(angle) * long) / n;
    out.push([x, y]);
  }
  return out;
}

export class Painter {
  constructor(readonly b: Brush, readonly wall: Wall) {}

  /** Drawings are squeezed or spread sideways so that they look right where the body is narrow or wide */
  private fit(cx: number, cy: number, points: Dot[]): Dot[] {
    const k = 1 / Math.max(0.2, this.wall.wide(cy));
    return points.map(([x, y]) => [cx + (x - cx) * k, y]);
  }
  petal(cx: number, cy: number, spine: Dot[], wide: number, ink?: number, veins?: number, swell?: Swell) {
    this.b.petal(this.fit(cx, cy, spine), wide, ink, veins, swell);
  }
  line(cx: number, cy: number, points: Dot[], wide?: number, ink?: number, swell?: Swell) {
    this.b.draw(this.fit(cx, cy, points), wide, ink, swell);
  }
  /** How many of something of about this width go round at height y */
  count(y: number, width: number, even = false) {
    const n = Math.max(3, Math.round((this.wall.round * this.wall.wide(y)) / width));
    return even ? 2 * Math.max(2, Math.round(n / 2)) : n;
  }

  // ---- borders
  ring(y: number, wide = 0.006, ink = 1) {
    const r = this.b.rand() * TAU;
    this.b.draw(line(90, (t) => [t * this.wall.round * 1.0001, y + 0.0012 * Math.sin(TAU * 3 * t + r)]), wide, ink, () => 1);
  }
  rings(y: number) { this.ring(y - 0.008, 0.0065); this.ring(y + 0.009, 0.0028, 0.8); }

  /** Square spirals, one after another */
  fret(y: number, h: number) {
    const n = this.count(y, h * 1.25);
    const w = this.wall.round / n;
    const path: Dot[] = [[0, 0], [0, 1], [0.8, 1], [0.8, 0.22], [0.28, 0.22], [0.28, 0.68], [0.54, 0.68]];
    for (let i = 0; i < n; i++) {
      const at = ([u, v]: Dot): Dot => [(i + u) * w, y + v * h];
      for (let k = 1; k < path.length; k++) this.b.draw(line(5, (t) => at([path[k - 1][0] + (path[k][0] - path[k - 1][0]) * t, path[k - 1][1] + (path[k][1] - path[k - 1][1]) * t])), h * 0.052, 0.95, () => 1);
      this.b.draw([at([0.8, 0]), at([1, 0])], h * 0.052, 0.95, () => 1);
      this.b.draw([at([0, 0]), at([0.02, 0])], h * 0.052, 0.95, () => 1);
    }
  }
  /** Upright petal panels, each with a drop inside */
  panels(y: number, h: number, width: number) {
    const n = this.count(y + h / 2, width);
    const w = this.wall.round / n;
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * w;
      const arch = (s: number, top: number) => line(26, (t): Dot => {
        const a = t * 2 - 1;
        const v = 1 - Math.abs(a) ** 3.2;
        return [x + 0.5 * w * s * Math.sign(a) * Math.abs(a) ** 0.62, y + top * h * (0.86 * v ** 0.8 + 0.14 * Math.max(0, 1 - Math.abs(a) * 5))];
      });
      this.b.draw(arch(0.94, 1), 0.0055, 1);
      this.b.draw(arch(0.74, 0.84), 0.0026, 0.85);
      this.b.fill(line(14, (t) => [x, y + h * (0.08 + 0.58 * t)]), w * 0.17, 0.85, (t) => Math.sin(PI * Math.min(1, t + 0.12)) ** 0.7 * (1 - 0.35 * t));
      this.b.draw(sweep([x, y + h * 0.68], PI / 2, h * 0.08, 0), 0.003, 0.9);
    }
  }
  /** Cloud collars hanging from a line */
  collar(y: number, h: number, width: number) {
    const n = this.count(y - h / 2, width);
    const w = this.wall.round / n;
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * w;
      const lobe = (s: number, down: number) => line(44, (t): Dot => {
        const a = (t * 2 - 1) * PI;
        const r = 0.5 * (1 + 0.16 * Math.cos(3 * a) + 0.2 * Math.max(0, Math.cos(a)) ** 6);
        return [x + w * s * r * Math.sin(a) * 0.98, y - h * down * (0.42 + 0.62 * r * Math.cos(a) * 1.35)];
      });
      this.b.draw(lobe(0.92, 1), 0.005, 1, () => 1);
      this.b.stroke(line(10, (t) => [x, y - h * (0.16 + 0.62 * t)]), w * 0.26, 0.75, 1, (t) => Math.sin(PI * (0.12 + 0.8 * t)) ** 0.6);
      for (const s of [-1, 1]) this.b.draw(sweep([x, y - h * 0.3], -PI / 2 + s * 0.5, h * 0.5, s * 3.6, 0.7), 0.0028, 0.85);
    }
  }
  /** Overlapping wave scales, each a stack of arcs that the row in front cuts off */
  scales(y: number, rows: number, r: number) {
    const n = this.count(y, 2 * r);
    const w = this.wall.round / n;
    const step = r * 0.52;
    for (let row = 0; row < rows; row++) for (let i = 0; i < n; i++) {
      const [cx, cy] = [(i + (row % 2 ? 0.5 : 0)) * w, y + row * step];
      const hidden = ([x, z]: Dot) => row > 0 && [-0.5, 0.5].some((s) => Math.hypot(((x - cx - s * w) / w) * 2 * r, z - cy + step) < r * 1.0);
      [1, 0.74, 0.48, 0.22].forEach((s, k) => {
        let run: Dot[] = [];
        for (let q = 0; q <= 26; q++) {
          const a = PI * (q / 26);
          const p: Dot = [cx + (w / 2) * s * Math.cos(a), cy + r * s * Math.sin(a)];
          if (p[1] < y - 1e-9 || hidden(p)) { if (run.length > 1) this.b.draw(run, k ? 0.0032 : 0.0052, k ? 0.8 : 1, () => 1); run = []; } else run.push(p);
        }
        if (run.length > 1) this.b.draw(run, k ? 0.0032 : 0.0052, k ? 0.8 : 1, () => 1);
      });
    }
  }
  /** A net of diamonds with a dot in each */
  net(y: number, h: number) {
    const n = this.count(y, h * 0.85);
    const w = this.wall.round / n;
    for (let i = 0; i < n; i++) {
      for (const s of [0, 1]) this.b.draw([[(i + s) * w, y], [(i + 0.5) * w, y + h / 2], [(i + 1 - s) * w, y + h]], 0.003, 0.9, () => 1);
      this.b.fill(line(5, (t) => [i * w - 0.13 * w + 0.26 * w * t, y + h / 2]), h * 0.13, 0.95);
      this.b.fill(line(5, (t) => [(i + 0.5) * w, y + h * (0.02 + 0.13 * t)]), h * 0.09, 0.9);
      this.b.fill(line(5, (t) => [(i + 0.5) * w, y + h * (0.98 - 0.13 * t)]), h * 0.09, 0.9);
    }
  }

  // ---- flowers and leaves
  /** A leaf that curls: thick at its root, with a rib */
  leaf(p: Dot, a: number, long: number, bend: number, wide = 0.2, ink = 0.75) {
    this.petal(p[0], p[1], sweep(p, a, long, bend, 0.4), long * wide, ink, 1, (t) => Math.sin(PI * (0.02 + 0.98 * t) ** 0.62) ** 0.8);
  }
  tendril(p: Dot, a: number, long: number, bend: number) { this.line(p[0], p[1], sweep(p, a, long, bend, 0.9, 26), 0.0034, 0.95); }

  /** A lotus seen from the side, r tall, turned by `tilt` */
  lotus(cx: number, cy: number, r: number, tilt = 0) {
    const root: Dot = [cx, cy - 0.42 * r];
    const fan = (n: number, spread: number, long: number, wide: number, ink: number, lift: number) => {
      const order = Array.from({ length: n }, (_, i) => (i / (n - 1)) * 2 - 1).sort((a, b) => Math.abs(b) - Math.abs(a));
      for (const u of order) {
        const a = PI / 2 + tilt - u * spread;
        const from: Dot = [root[0] + 0.1 * r * Math.sin(u * spread), root[1] + lift * r];
        this.petal(cx, cy, sweep(from, a - 0.3 * u, long * r * (1 - 0.12 * Math.abs(u)), 0.62 * u, 0.3), wide * r, ink, 3);
      }
    };
    fan(7, 1.35, 1.06, 0.16, 0.3, 0.05);
    fan(6, 1.0, 0.8, 0.15, 0.5, 0.02);
    fan(5, 1.8, 0.54, 0.12, 0.8, -0.02);
    // The seed head
    this.b.fill(this.fit(cx, cy, sweep([root[0], root[1] + 0.02 * r], PI / 2 + tilt, 0.36 * r, 0)), 0.13 * r, 1);
  }
  /** A flower seen from the front: rings of petals round a dotted eye */
  rosette(cx: number, cy: number, r: number, petals: number, rings = 3, ink = 0.6) {
    for (let k = 0; k < rings; k++) {
      const [r0, r1] = [r * (0.16 + 0.2 * (rings - 1 - k)), r * (1 - (0.74 * k) / rings)];
      const n = petals - 2 * k;
      for (let i = 0; i < n; i++) {
        const a = (TAU * (i + 0.5 * (k % 2))) / n + 0.2;
        const c: Dot = [cx + r0 * Math.cos(a), cy + r0 * Math.sin(a)];
        this.petal(cx, cy, sweep(c, a - 0.12, r1 - r0, 0.24), Math.min(0.42 * (r1 - r0), (PI * r1 * 0.72) / n), ink + 0.14 * k, 2, (t) => Math.sin(PI * Math.min(1, 0.14 + 0.74 * t)) ** 0.6);
      }
    }
    for (let i = 0; i < 7; i++) {
      const [a, q] = [(TAU * i) / 6, i < 6 ? 0.075 * r : 0];
      this.b.fill(this.fit(cx, cy, line(4, (t) => [cx + q * Math.cos(a) + r * (t - 0.5) * 0.05, cy + q * Math.sin(a)])), 0.032 * r, 1);
    }
  }
  /** A vine that winds round the body between two heights, with a flower in each bend */
  scroll(y0: number, y1: number, width: number, kind: 'lotus' | 'rosette') {
    const mid = (y0 + y1) / 2;
    const h = y1 - y0;
    const n = this.count(mid, width, true);
    const w = this.wall.round / n;
    const k = this.wall.wide(mid);
    const deep = 0.42 * h;
    const wave = (x: number) => mid - deep * Math.cos((PI * x) / w);
    const slope = (x: number) => Math.atan2(deep * (PI / w / k) * Math.sin((PI * x) / w), 1);
    this.b.draw(line(40 * n, (t) => [t * this.wall.round * 1.0001, wave(t * this.wall.round)]), 0.0056, 0.95, () => 1);
    const r = Math.min(0.62 * h, 0.5 * w * k);
    for (let i = 0; i < n; i++) {
      const up = i % 2 === 0;
      const s = up ? 1 : -1;
      const x = i * w;
      if (kind === 'lotus') this.lotus(x, mid + (up ? 0.1 : -0.14) * h, 0.86 * r, 0);
      else this.rosette(x, mid + s * 0.08 * h, r * 0.72, 12);
      // Leaves spring from the vine by turns to its two sides, and curl back over it
      for (const side of [-1, 1]) {
        const on = (part: number): Dot => [x + side * part * w, wave(x + side * part * w)];
        const ahead = (part: number, turn: number) => (side > 0 ? 0 : PI) + slope(x + side * part * w) + side * s * turn;
        const leaves: [number, number, number, number][] = [[0.2, -0.95, 0.27, 1.5], [0.34, 0.8, 0.3, -1.7], [0.46, -0.85, 0.33, 1.9]];
        for (const [part, turn, long, bend] of leaves) this.leaf(on(part), ahead(part, turn), long * h * (0.9 + 0.2 * this.b.rand()), side * s * bend, 0.15, 0.55);
        this.tendril(on(0.42), ahead(0.42, 0.9), 0.24 * h, -side * s * 6);
        this.tendril(on(0.28), ahead(0.28, -0.7), 0.2 * h, side * s * 6);
      }
    }
  }

  /** Blue ground broken like ice, with white blossom drifting over it */
  ice(y0: number, y1: number, blossom: number) {
    const { round } = this.wall;
    const rand = this.b.rand;
    const rows = 5;
    const h = (y1 - y0) / rows;
    for (let i = 0; i < rows; i++) this.b.stroke(line(60, (t) => [t * round * 1.0001, y0 + (i + 0.5) * h]), h * 0.56, 0.86, GROUND, () => 1);
    // Cracks: lines that wander until they meet the edge of the ground
    for (let i = 0; i < this.count((y0 + y1) / 2, 0.085); i++) {
      let p: Dot = [rand() * round, y0 + rand() * (y1 - y0)];
      let a = rand() * TAU;
      for (let k = 0; k < 4; k++) {
        const long = 0.05 + 0.08 * rand();
        const q: Dot = [p[0] + long * Math.cos(a), Math.min(y1, Math.max(y0, p[1] + long * Math.sin(a)))];
        this.b.stroke([p, q], 0.0022, 1, WAX, () => 1);
        const c = a + (rand() < 0.5 ? 1 : -1) * (0.9 + 0.5 * rand());
        this.b.stroke([q, [q[0] + long * 0.8 * Math.cos(c), Math.min(y1, Math.max(y0, q[1] + long * 0.8 * Math.sin(c)))]], 0.0016, 1, WAX, () => 1);
        p = q;
        a += (rand() - 0.5) * 2.2;
      }
    }
    // Blossom, spaced so that no two touch
    const placed: [number, number, number][] = [];
    for (let tries = 0; tries < 900; tries++) {
      const r = blossom * (0.62 + 0.55 * rand());
      const [x, y] = [rand() * round, y0 + r + rand() * (y1 - y0 - 2 * r)];
      const k = this.wall.wide(y);
      if (placed.some(([u, v, s]) => Math.hypot(Math.min(Math.abs(u - x), round - Math.abs(u - x)) * k, v - y) < (s + r) * 1.02)) continue;
      placed.push([x, y, r]);
      this.blossom(x, y, r, rand() * TAU, rand() < 0.22);
    }
  }
  /** Five round petals in white, with thin blue outlines and stamens */
  blossom(cx: number, cy: number, r: number, turn: number, bud = false) {
    const n = bud ? 3 : 5;
    for (let i = 0; i < n; i++) {
      const a = turn + (bud ? (i - 1) * 0.75 : (TAU * i) / 5);
      const round: Swell = (t) => Math.sin(PI * Math.min(1, 0.05 + 0.9 * t)) ** 0.55;
      const spine = this.fit(cx, cy, sweep([cx + 0.1 * r * Math.cos(a), cy + 0.1 * r * Math.sin(a)], a, 0.88 * r, 0, 0, 14));
      this.b.stroke(spine, 0.4 * r, 1, WAX, round);
      const n2 = spine.length;
      for (const s of [-1, 1]) this.b.draw(spine.map((p, k): Dot => {
        const [u, v] = [spine[Math.max(0, k - 1)], spine[Math.min(n2 - 1, k + 1)]];
        const l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1;
        const w = s * 0.36 * r * round(k / (n2 - 1));
        return [p[0] - ((v[1] - u[1]) / l) * w, p[1] + ((v[0] - u[0]) / l) * w];
      }), 0.0024, 0.8, () => 1);
      this.b.fill(spine.slice(0, 6), 0.1 * r, 0.32);
      if (!bud) for (const q of [-0.22, 0.22]) {
        this.line(cx, cy, sweep([cx, cy], a + q, 0.46 * r, 0), 0.0016, 0.9);
        const e: Dot = [cx + 0.48 * r * Math.cos(a + q), cy + 0.48 * r * Math.sin(a + q)];
        this.b.fill(this.fit(cx, cy, line(3, (t) => [e[0] + 0.05 * r * (t - 0.5), e[1]])), 0.045 * r, 1);
      }
    }
  }

  /** A strip of painting for the handles, `long` by `tall`, starting at height y. Its middle is the outside of the handle. */
  strip(y: number, tall: number, long: number) {
    const n = Math.max(4, Math.round(long / (tall * 0.36)));
    const w = long / n;
    // A spray of laurel along each face. The leaves lie along the handle, so that they still look like leaves on a fat ring.
    for (const face of [0.25, 0.75]) {
      const mid = y + face * tall;
      this.b.draw([[0, mid], [long * 1.0001, mid]], tall * 0.008, 0.95, () => 1);
      // One more at each end, for the leaves that cross the join
      for (let i = -1; i < n; i++) for (const s of [-1, 1]) {
        const x = (i + (s > 0 ? 0.1 : 0.6)) * w;
        this.b.petal(sweep([x, mid], s * 0.5, tall * 0.34, -s * 0.55), tall * 0.036, 0.75, 1);
        this.b.draw(sweep([x + 0.3 * w, mid], s * 0.7, tall * 0.1, -s * 0.4), tall * 0.004, 0.9);
        this.b.fill(line(4, (t) => [x + 0.3 * w + tall * (0.075 + 0.035 * t), mid + s * tall * 0.055]), tall * 0.013, 1);
      }
    }
    // Between them a line with dots on both sides, on the outside and on the inside
    for (const u of [0.004, 0.5, 0.996]) this.b.draw([[0, y + tall * u], [long * 1.0001, y + tall * u]], tall * 0.007, 0.9, () => 1);
    for (const u of [0.035, 0.465, 0.535, 0.965]) for (let i = 0; i < 3 * n; i++) {
      this.b.fill(line(4, (t) => [((i + 0.5) * w) / 3 + tall * 0.03 * (t - 0.5), y + tall * u]), tall * 0.01, 0.95);
    }
  }
  /** A flower with its middle at height y1, where the sheet closes up to a point: rings on the sheet are circles on the floor */
  eye(y0: number, y1: number, petals: number) {
    const h = y1 - y0;
    const w = this.wall.round / petals;
    this.ring(y0 + 0.02 * h, 0.03 * h);
    this.ring(y0 + 0.09 * h, 0.012 * h, 0.8);
    for (const [from, to, shift, ink] of [[0.72, 0.13, 0, 0.45], [0.76, 0.36, 0.5, 0.7]]) for (let i = 0; i < petals; i++) {
      const x = (i + shift) * w;
      this.b.petal(line(16, (t) => [x, y0 + h * (from + (to - from) * t)]), 0.4 * w, ink, 3, (t) => Math.sin(PI * (0.12 + 0.86 * t)) ** 0.7 * (0.75 + 0.5 * t));
    }
    this.ring(y0 + 0.78 * h, 0.03 * h);
    this.ring(y0 + 0.95 * h, 0.06 * h);
  }
}
