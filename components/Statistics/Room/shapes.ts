import * as THREE from 'three';

type Point = [number, number, number];

/** What a vertex belongs to, so that the shader can colour it */
const PART = { body: 0, neck: 1, bill: 2, leg: 3, wing: 4 };

/** Gathers surfaces into one shape. `aKind` is the part, and two numbers that say where on it a point is. */
class Builder {
  private at: number[] = [];
  private kind: number[] = [];
  private faces: number[] = [];

  /** A skin over rings of points. Each ring has the same number of them. */
  skin(rings: Point[][], kinds: [number, number, number][][], closed: boolean) {
    const first = this.at.length / 3;
    const n = rings[0].length;
    rings.forEach((ring, i) => ring.forEach((p, j) => { this.at.push(...p); this.kind.push(...kinds[i][j]); }));
    for (let i = 0; i + 1 < rings.length; i++) {
      for (let j = 0; j < (closed ? n : n - 1); j++) {
        const [a, b] = [first + i * n + j, first + i * n + ((j + 1) % n)];
        this.faces.push(a, b, a + n, b, b + n, a + n);
      }
    }
  }

  /** A round tube along points, each with a half-width across and one up. `cut` keeps only the upper side. */
  tube(line: [number, number, number, number, number][], sides: number, part: (u: number) => number, smooth: number, half = false) {
    const curve = new THREE.CatmullRomCurve3(line.map(([x, y, z]) => new THREE.Vector3(x, y, z)), false, 'centripetal');
    const steps = smooth || line.length - 1;
    const rings: Point[][] = [];
    const kinds: [number, number, number][][] = [];
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const p = smooth ? curve.getPoint(u) : new THREE.Vector3(...line[i].slice(0, 3) as Point);
      const t = curve.getTangent(u);
      const f = u * (line.length - 1);
      const k = Math.min(line.length - 2, Math.floor(f));
      const mix = (c: number) => { const e = f - k; return line[k][c] + (line[k + 1][c] - line[k][c]) * e * e * (3 - 2 * e); };
      const [wide, high] = [mix(3), mix(4)];
      const across = new THREE.Vector3(-t.z, 0, t.x);
      if (across.lengthSq() < 1e-4) across.set(0, 0, 1);
      across.normalize();
      const up = new THREE.Vector3().crossVectors(across, t).normalize();
      const ring: Point[] = [];
      const kind: [number, number, number][] = [];
      const count = half ? sides + 1 : sides;
      for (let j = 0; j < count; j++) {
        const a = half ? (Math.PI * j) / sides : (2 * Math.PI * j) / sides;
        const q = p.clone().addScaledVector(across, Math.cos(a) * wide).addScaledVector(up, Math.sin(a) * high);
        ring.push([q.x, q.y, q.z]);
        kind.push([part(u), u, Math.sin(a)]);
      }
      rings.push(ring);
      kinds.push(kind);
    }
    this.skin(rings, kinds, !half);
  }

  done(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.at, 3));
    g.setAttribute('aKind', new THREE.Float32BufferAttribute(this.kind, 3));
    g.setIndex(this.faces);
    g.computeVertexNormals();
    return g;
  }
}

/** A standing lesser flamingo about 1.2 m tall that looks along +x, with the water at y = 0. Feeding, its bill is in the water. `fine` is for those seen from close by. */
export function wader(feeding: boolean, fine: boolean): THREE.BufferGeometry {
  const b = new Builder();
  b.tube([
    [0.21, 0.665, 0, 0.012, 0.012], [0.165, 0.665, 0, 0.066, 0.078], [0.08, 0.66, 0, 0.102, 0.116], [-0.03, 0.655, 0, 0.112, 0.120],
    [-0.14, 0.645, 0, 0.098, 0.098], [-0.25, 0.625, 0, 0.062, 0.058], [-0.35, 0.60, 0, 0.026, 0.022], [-0.41, 0.585, 0, 0.004, 0.004],
  ], fine ? 14 : 7, () => PART.body, fine ? 20 : 8);
  const neck: [number, number, number, number, number][] = feeding
    ? [[0.12, 0.69, 0, 0.055, 0.06], [0.24, 0.72, 0, 0.036, 0.038], [0.345, 0.62, 0, 0.026, 0.027], [0.375, 0.44, 0, 0.022, 0.022],
      [0.375, 0.26, 0, 0.021, 0.021], [0.365, 0.125, 0, 0.023, 0.025], [0.335, 0.06, 0, 0.032, 0.040], [0.275, 0.028, 0, 0.026, 0.030], [0.215, 0.012, 0, 0.018, 0.018], [0.165, 0.02, 0, 0.004, 0.004]]
    : [[0.12, 0.69, 0, 0.055, 0.06], [0.23, 0.70, 0, 0.037, 0.038], [0.315, 0.78, 0, 0.027, 0.027], [0.27, 0.92, 0, 0.022, 0.022],
      [0.205, 1.04, 0, 0.021, 0.021], [0.225, 1.155, 0, 0.023, 0.024], [0.285, 1.195, 0, 0.032, 0.040], [0.345, 1.16, 0, 0.026, 0.030], [0.385, 1.10, 0, 0.018, 0.019], [0.385, 1.05, 0, 0.004, 0.004]];
  b.tube(neck, fine ? 9 : 4, (u) => (u > 0.74 ? PART.bill : PART.neck), fine ? 34 : 14);
  for (const side of [-1, 1]) {
    b.tube([[-0.01, 0.58, side * 0.035, 0.022, 0.022], [-0.035, 0.45, side * 0.036, 0.011, 0.011], [-0.06, 0.31, side * 0.036, 0.015, 0.015], [-0.04, 0.17, side * 0.037, 0.009, 0.009], [0.005, -0.12, side * 0.04, 0.009, 0.009]], fine ? 5 : 3, () => PART.leg, fine ? 8 : 3);
  }
  return b.done();
}

/** The same bird with as few faces as will do when it is a few pixels long. It is plumper, so as not to vanish. */
export function speck(): THREE.BufferGeometry {
  const b = new Builder();
  b.tube([[0.25, 0.62, 0, 0.02, 0.02], [0.08, 0.60, 0, 0.17, 0.15], [-0.16, 0.60, 0, 0.14, 0.12], [-0.42, 0.57, 0, 0.01, 0.01]], 3, () => PART.body, 0, true);
  const flat: Point[][] = [[0.18, 0.66], [0.36, 0.86], [0.44, 0.98]].map(([x, y]) => [[x, y, -0.045], [x, y, 0.045]]);
  b.skin(flat, flat.map((_, i) => [[PART.neck, i / 2, 0.8], [PART.neck, i / 2, 0.8]]), false);
  return b.done();
}

/** A flamingo in flight along +x, neck and legs stretched out, with its wings flat. The shader beats them. */
export function flier(): THREE.BufferGeometry {
  const b = new Builder();
  b.tube([[0.20, 0, 0, 0.02, 0.02], [0.13, 0, 0, 0.055, 0.055], [0.02, 0, 0, 0.082, 0.075], [-0.10, 0, 0, 0.070, 0.06], [-0.20, 0, 0, 0.038, 0.03], [-0.27, 0, 0, 0.016, 0.008]], 10, () => PART.body, 10);
  b.tube([[0.15, 0.005, 0, 0.040, 0.036], [0.26, 0.0, 0, 0.025, 0.024], [0.37, -0.005, 0, 0.020, 0.020], [0.46, 0.0, 0, 0.020, 0.021], [0.52, 0.004, 0, 0.031, 0.033], [0.57, -0.006, 0, 0.021, 0.022], [0.62, -0.026, 0, 0.004, 0.005]], 7, (u) => (u > 0.79 ? PART.bill : PART.neck), 20);
  for (const side of [-1, 1]) {
    b.tube([[-0.16, -0.01, side * 0.018, 0.012, 0.012], [-0.36, -0.012, side * 0.013, 0.008, 0.008], [-0.50, -0.014, side * 0.012, 0.008, 0.007], [-0.58, -0.014, side * 0.014, 0.018, 0.004]], 4, () => PART.leg, 5);
    // The wing: a leading edge that goes forward to the wrist and then back, and feathers behind it that end in a scalloped edge
    const spans = 30;
    const rings: Point[][] = [];
    const kinds: [number, number, number][][] = [];
    for (let i = 0; i <= spans; i++) {
      const s = i / spans;
      const lead = 0.115 + 0.075 * Math.sin(Math.min(1, s / 0.42) * Math.PI * 0.5) - 0.30 * Math.max(0, s - 0.42) ** 1.7;
      const chord = 0.37 - 0.06 * Math.exp(-(((s - 0.42) / 0.18) ** 2)) - 0.28 * Math.max(0, (s - 0.62) / 0.38) ** 2.2;
      const tip = 1 - 0.12 * Math.abs(Math.sin(s * spans * Math.PI * 0.5)) * Math.min(1, s * 4);
      const ring: Point[] = [];
      const kind: [number, number, number][] = [];
      for (let j = 0; j <= 4; j++) {
        const c = j / 4;
        ring.push([lead - chord * tip * c, 0.03 * Math.sin(c * Math.PI * 0.9) * (1 - s), side * (0.05 + 0.64 * s)]);
        kind.push([PART.wing, s, c]);
      }
      rings.push(ring);
      kinds.push(kind);
    }
    b.skin(side > 0 ? rings : rings.map((r) => r), kinds, false);
  }
  return b.done();
}
