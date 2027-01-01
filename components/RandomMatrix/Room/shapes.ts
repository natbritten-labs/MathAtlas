import * as THREE from 'three';

/**
 * Barn swallows. They look along +x, with y up, and are about one unit long with their tails. A perched one has
 * its feet at the origin, where the wire runs along z.
 *
 * `aKind` says what a point belongs to, how far along that part it is, and where across it. `aHead` is 1 where
 * the skin turns with the head.
 */
type Point = [number, number, number];
type Corner = { at: Point; kind: Point; head?: number };

/** The same numbers as in the shader */
const PART = { body: 0, bill: 1, wing: 2, tail: 3, leg: 4, eye: 5, open: 6 };

class Skin {
  private at: number[] = [];
  private kind: number[] = [];
  private head: number[] = [];
  private faces: number[] = [];

  sheet(rows: Corner[][], closed = false) {
    const [first, n] = [this.head.length, rows[0].length];
    for (const c of rows.flat()) { this.at.push(...c.at); this.kind.push(...c.kind); this.head.push(c.head ?? 0); }
    for (let i = 0; i + 1 < rows.length; i++) {
      for (let j = 0; j < (closed ? n : n - 1); j++) {
        const [a, b] = [first + i * n + j, first + i * n + ((j + 1) % n)];
        this.faces.push(a, a + n, b, b, a + n, b + n);
      }
    }
  }

  /** A round skin along points in the plane of the bird, each with its half-width across and its half-depth */
  tube(line: [number, number, number, number][], part: number, steps: number, sides: number, head: (u: number) => number = () => 0, side = 0) {
    const way = new THREE.CatmullRomCurve3(line.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal');
    const size = new THREE.CatmullRomCurve3(line.map(([, , w, h], i) => new THREE.Vector3(w, h, i * 0.1)), false, 'centripetal');
    const rows: Corner[][] = [];
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const [p, t, r] = [way.getPoint(u), way.getTangent(u), size.getPoint(u)];
      rows.push(Array.from({ length: sides }, (_, j) => {
        const a = (2 * Math.PI * j) / sides;
        const [out, back] = [Math.cos(a) * Math.max(0.0005, r.x), Math.sin(a) * Math.max(0.0005, r.y)];
        return { at: [p.x - t.y * back, p.y + t.x * back, side + out], kind: [part, u, Math.sin(a)], head: head(u) };
      }));
    }
    this.sheet(rows, true);
  }

  ball(x: number, y: number, z: number, r: number) {
    this.sheet(Array.from({ length: 6 }, (_, i) => Array.from({ length: 8 }, (_, j) => {
      const [a, b] = [(Math.PI * i) / 5, (Math.PI * j) / 4];
      return { at: [x + r * Math.sin(a) * Math.cos(b), y + r * Math.cos(a), z + r * Math.sin(a) * Math.sin(b)] as Point, kind: [PART.eye, 0, 0] as Point, head: 1 };
    })), true);
  }

  done(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.at, 3));
    g.setAttribute('aKind', new THREE.Float32BufferAttribute(this.kind, 3));
    g.setAttribute('aHead', new THREE.Float32BufferAttribute(this.head, 1));
    g.setIndex(this.faces);
    g.computeVertexNormals();
    return g;
  }
}

/** A point on a smooth line through others that are evenly spread along it */
const through = (line: Point[]) => {
  const c = new THREE.CatmullRomCurve3(line.map((p) => new THREE.Vector3(...p)));
  return (u: number) => c.getPoint(u);
};

/** Half a forked tail: `c` runs from the middle to the long outer feather */
function tail(s: Skin, root: Point, down: Point, fine: boolean, side: number, open: number) {
  const [across, along] = fine ? [7, 12] : [3, 3];
  const rows: Corner[][] = [];
  for (let i = 0; i <= along; i++) {
    const v = i / along;
    rows.push(Array.from({ length: across + 1 }, (_, j) => {
      const c = j / across;
      const long = 0.20 + 0.07 * c + 0.30 * c ** 5;
      // The outer feathers narrow to streamers
      const out = 0.008 + (0.030 * (0.35 + 0.65 * v) * c + open * v * long * c);
      const d = v * long;
      return { at: [root[0] + down[0] * d, root[1] + down[1] * d + 0.006 * Math.sin(c * 6), side * out] as Point, kind: [PART.tail, v, c] as Point };
    }));
  }
  s.sheet(rows);
}

/** One half-wing held out flat: a sickle, forward to the wrist, then long and swept back to a point */
function sickle(s: Skin, part: number, along: number, across: number, side: number) {
  const rows: Corner[][] = [];
  for (let i = 0; i <= along; i++) {
    const u = i / along;
    const lead = 0.120 + 0.075 * Math.sin(Math.min(1, u / 0.36) * Math.PI * 0.5) - 0.50 * Math.max(0, u - 0.34) ** 1.55;
    const chord = 0.235 * (1 - u ** 1.7) ** 0.85 * (1 - 0.16 * Math.sin(Math.min(1, u / 0.5) * Math.PI)) + 0.004;
    rows.push(Array.from({ length: across + 1 }, (_, j) => {
      const c = j / across;
      return { at: [lead - chord * c, 0.02 * Math.sin(c * 2.6) * (1 - u) + 0.02, side * (0.045 + 0.82 * u)] as Point, kind: [part, u, c] as Point };
    }));
  }
  s.sheet(side > 0 ? rows : rows.map((r) => [...r].reverse()));
}

/** `fine` is for those seen from close by. The others are plumper and have short tails, so that a bird a few pixels high is still a bird. */
export function perched(fine: boolean): THREE.BufferGeometry {
  const s = new Skin();
  const head = (u: number) => THREE.MathUtils.smoothstep(u, 0.60, 0.76);
  s.tube([
    [-0.168, -0.008, 0.010, 0.010], [-0.130, 0.022, 0.042, 0.032], [-0.072, 0.068, 0.078, 0.066], [-0.006, 0.126, 0.098, 0.092], [0.052, 0.200, 0.097, 0.084],
    [0.092, 0.252, 0.084, 0.078], [0.116, 0.298, 0.074, 0.074], [0.132, 0.338, 0.069, 0.071], [0.143, 0.372, 0.053, 0.056], [0.150, 0.396, 0.026, 0.028], [0.152, 0.402, 0.002, 0.002],
  ], PART.body, fine ? 38 : 9, fine ? 24 : 7, head);
  for (const side of [-1, 1]) {
    // The folded wing wraps the flank, and its long feathers cross over the root of the tail
    const low = through([[0.112, 0.232, 0.060], [0.058, 0.128, 0.102], [-0.046, 0.030, 0.086], [-0.166, -0.062, 0.042], [-0.292, -0.162, -0.006]]);
    const high = through([[0.020, 0.302, 0.040], [-0.048, 0.212, 0.040], [-0.122, 0.104, 0.028], [-0.204, -0.002, 0.012], [-0.298, -0.164, -0.012]]);
    const [along, across] = fine ? [24, 9] : [4, 2];
    const rows: Corner[][] = [];
    for (let i = 0; i <= along; i++) {
      const u = i / along;
      const [a, b] = [low(u), high(u)];
      rows.push(Array.from({ length: across + 1 }, (_, j) => {
        const c = j / across;
        const p = a.clone().lerp(b, c);
        const puff = Math.sin(Math.PI * Math.min(1, c * 1.02)) * (0.034 * (1 - u) + 0.008) + 0.006;
        p.x -= puff * 0.62 * (0.35 + c);
        p.y += puff * 0.45 * c;
        p.z += puff * 0.75;
        return { at: [p.x, p.y, side * p.z] as Point, kind: [PART.wing, u, c] as Point };
      }));
    }
    s.sheet(side > 0 ? rows : rows.map((r) => [...r].reverse()));
    tail(s, [-0.148, 0.004, 0], fine ? [-0.60, -0.80, 0] : [-0.44, -0.40, 0], fine, side, 0.055);
    if (fine) {
      s.tube([[0.006, 0.09, 0.022, 0.022], [0.008, 0.038, 0.011, 0.011], [0.002, 0.012, 0.008, 0.008]], PART.leg, 4, 6, () => 0, side * 0.034);
      // Toes round the wire
      s.tube([[-0.016, 0.006, 0.009, 0.005], [0.004, 0.018, 0.011, 0.006], [0.022, 0.006, 0.010, 0.005], [0.020, -0.012, 0.004, 0.003]], PART.leg, 5, 6, () => 0, side * 0.036);
      s.ball(0.172, 0.346, side * 0.050, 0.0128);
      sickle(s, PART.open, 20, 6, side);
    }
  }
  s.tube([[0.176, 0.327, 0.034, 0.017], [0.206, 0.322, 0.023, 0.012], [0.232, 0.315, 0.010, 0.007], [0.244, 0.309, 0.001, 0.001]], PART.bill, fine ? 8 : 2, fine ? 10 : 4, () => 1);
  return s.done();
}

/** In flight, with wings flat out. The shader beats them. */
export function flying(fine: boolean): THREE.BufferGeometry {
  const s = new Skin();
  s.tube([
    [-0.27, 0.006, 0.006, 0.006], [-0.20, 0.004, 0.034, 0.030], [-0.08, -0.004, 0.066, 0.062], [0.05, -0.006, 0.078, 0.076], [0.15, 0, 0.066, 0.064],
    [0.22, 0.006, 0.058, 0.060], [0.28, 0.008, 0.050, 0.052], [0.325, 0.004, 0.024, 0.026], [0.335, 0.003, 0.003, 0.003],
  ], PART.body, fine ? 26 : 7, fine ? 16 : 6);
  s.tube([[0.315, 0.002, 0.026, 0.016], [0.345, -0.002, 0.016, 0.010], [0.375, -0.008, 0.001, 0.001]], PART.bill, 3, 6);
  for (const side of [-1, 1]) {
    sickle(s, PART.wing, fine ? 26 : 7, fine ? 7 : 2, side);
    tail(s, [-0.20, 0.006, 0], [-1, 0.02, 0], fine, side, 0.16);
  }
  return s.done();
}

/** A telegraph pole one unit high with a radius of one at the foot, to be stretched to size */
export function pole(): THREE.BufferGeometry {
  return new THREE.CylinderGeometry(0.72, 1, 1, 18, 24, false).translate(0, 0.5, 0);
}

/** A glass insulator, with its foot at the origin and the groove for the wire one unit up */
export function insulator(): THREE.BufferGeometry {
  const line: [number, number][] = [[0.18, -0.5], [0.18, 0.05], [0.62, 0.05], [0.66, 0.16], [0.46, 0.34], [0.58, 0.46], [0.60, 0.60], [0.36, 0.80], [0.30, 0.92], [0.34, 1.06], [0.40, 1.16], [0.36, 1.34], [0.20, 1.46], [0, 1.48]];
  return new THREE.LatheGeometry(line.map(([r, y]) => new THREE.Vector2(r, y)), 20);
}
