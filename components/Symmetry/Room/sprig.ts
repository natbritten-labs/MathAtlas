import * as THREE from 'three';

/**
 * The sprig, and the small flowers that fill the ground between its copies. Everything is a patch of embroidery: a sheet
 * with u running along it and v across it from −1 to 1, raised a little from the cloth.
 */

type P3 = [number, number, number];
type P2 = [number, number];

/** How the shader sews a patch */
const KIND = { cord: 0, leaf: 1, petal: 2, knot: 3, feather: 4 } as const;
/** Three threads each, from dark to light */
const THREAD = { madder: 0, rose: 1, cream: 2, sage: 3, moss: 4, blue: 5, ochre: 6, gold: 7, ink: 8 } as const;

interface Sewing {
  kind: number;
  thread: number;
  /** When it starts to grow. A cord grows along its length, from the first number to the second. */
  birth: number | [number, number];
  /** What it grows out of. A cord grows from its own middle line. */
  pivot?: P3;
  /** How far it folds up when the flower closes, 0 to 1 */
  opens?: number;
  /** Half the width at each place, and the length, to keep every stitch the same size */
  width: (u: number, v: number) => number;
  length: number;
  /** Half the width at the widest place, for a patch with a round tip */
  widest?: number;
}

const ATTRIBUTES = { position: 3, normal: 3, aAlong: 3, aSurf: 4, aLook: 4, aGrow: 4 } as const;
type Name = keyof typeof ATTRIBUTES;

const { sin, cos, PI, abs, max, min, sqrt, exp } = Math;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (x: number) => { const t = min(1, max(0, x)); return t * t * (3 - 2 * t); };

class Needle {
  private data: Record<Name, number[]> = { position: [], normal: [], aAlong: [], aSurf: [], aLook: [], aGrow: [] };
  private index: number[] = [];
  private seed = 0;
  /** `fine` is 1 for a sprig that fills the screen, and less for a wall of them */
  constructor(private fine: number) {}

  /** `teeth` keeps the points of a jagged edge on the grid, and `spread` puts more rows where they are needed */
  patch(nu: number, nv: number, at: (u: number, v: number) => P3, sew: Sewing, teeth = 1, spread = (u: number) => u) {
    const rows = max(teeth * 2, teeth * Math.round((nu * this.fine) / teeth), 2);
    const columns = 2 * max(1, Math.round((nv * this.fine) / 2));
    const first = this.data.position.length / 3;
    const seed = (++this.seed * 0.618034) % 1;
    const E = 1e-3;
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= columns; j++) {
      const [u, v] = [spread(i / rows), (2 * j) / columns - 1];
      const p = at(u, v);
      const [u0, u1, v0, v1] = [max(0.002, u - E), min(0.998, u + E), max(-0.998, v - E), min(0.998, v + E)];
      const [a, b, c, d] = [at(u0, v), at(u1, v), at(min(0.996, max(0.004, u)), v0), at(min(0.996, max(0.004, u)), v1)];
      const along = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      const across = new THREE.Vector3(d[0] - c[0], d[1] - c[1], d[2] - c[2]).normalize();
      const normal = new THREE.Vector3().crossVectors(along, across).normalize();
      if (normal.z < 0) normal.negate();
      this.data.position.push(...p);
      this.data.normal.push(normal.x, normal.y, normal.z);
      this.data.aAlong.push(along.x, along.y, along.z);
      this.data.aSurf.push(u, v, sew.width(u, v), sew.length);
      this.data.aLook.push(sew.kind + 16 * sew.thread, sew.widest ?? 0, seed, sew.opens ?? 0);
      const pivot = sew.pivot ?? at(u, 0);
      this.data.aGrow.push(...pivot, typeof sew.birth === 'number' ? sew.birth : mix(sew.birth[0], sew.birth[1], u));
      if (!i || !j) continue;
      const k = first + i * (columns + 1) + j;
      this.index.push(k - columns - 2, k - columns - 1, k, k - columns - 2, k, k - 1);
    }
  }

  finish(): THREE.InstancedBufferGeometry {
    const geometry = new THREE.InstancedBufferGeometry();
    for (const name of Object.keys(ATTRIBUTES) as Name[]) geometry.setAttribute(name, new THREE.Float32BufferAttribute(this.data[name], ATTRIBUTES[name]));
    geometry.setIndex(this.index);
    return geometry;
  }
}

/** A smooth curve through points, with the direction it runs in */
function curve(points: P2[]) {
  const c = new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal');
  c.arcLengthDivisions = 60;
  const length = c.getLength();
  const at = (u: number): P2 => { const p = c.getPointAt(min(1, max(0, u))); return [p.x, p.y]; };
  const way = (u: number): P2 => { const t = c.getTangentAt(min(1, max(0, u))); return [t.x, t.y]; };
  return { at, way, length };
}
type Curve = ReturnType<typeof curve>;

/** A cord laid on the cloth. Its height may rise and fall, so that it passes over or under another. */
function cord(n: Needle, c: Curve, thick: (u: number) => number, height: (u: number) => number, birth: [number, number], thread: number, wound = false) {
  n.patch(max(10, Math.round(c.length * (wound ? 50 : 34))), 6, (u, v) => {
    const [x, y] = c.at(u);
    const [tx, ty] = c.way(u);
    const w = thick(u);
    const a = v * PI * 0.5;
    return [x - ty * w * sin(a), y + tx * w * sin(a), height(u) + w * cos(a) * 0.9];
  }, { kind: KIND.cord, thread, birth, width: thick, length: c.length }, 1, wound ? (u) => 1 - (1 - u) ** 1.5 : undefined);
}

/** A tendril: a cord that winds up */
function tendril(n: Needle, from: P2, angle: number, length: number, winds: number, birth: number, z = 0.02, thread: number = THREAD.gold) {
  const points: P2[] = [from];
  let [x, y] = from;
  let a = angle;
  for (let i = 0; i < 40; i++) {
    const t = i / 40;
    a += (winds * 2 * PI * (0.12 + 2.64 * t * t)) / 40;
    const step = (length / 40) * (1.55 - 1.32 * t);
    x += cos(a) * step;
    y += sin(a) * step;
    points.push([x, y]);
  }
  const c = curve(points);
  const w = 0.0115;
  cord(n, c, (u) => w * (1 - 0.45 * u) * (1 + 1.1 * exp(-(((u - 0.985) / 0.02) ** 2))), () => z, [birth, birth + 0.22], thread, true);
}

interface Leaf { length: number; width: number; bend: number; teeth: number; thread: number; z: number; birth: number; fold?: number }

/** A long leaf with a jagged edge, a sunken rib, and one side turned a little away */
function leaf(n: Needle, from: P2, angle: number, { length, width, bend, teeth, thread, z, birth, fold = 0.5 }: Leaf) {
  const points: P2[] = [];
  let [x, y] = from;
  for (let i = 0; i <= 14; i++) {
    points.push([x, y]);
    const a = angle + bend * (i / 14) ** 1.4;
    x += (cos(a) * length) / 14;
    y += (sin(a) * length) / 14;
  }
  const c = curve(points);
  const half = (u: number, v: number) => {
    const tooth = (u * teeth) % 1;
    const body = sin(PI * u ** 0.72) ** 0.85 * (1 - 0.35 * u);
    // Each tooth swells and then drops back
    const jag = teeth > 1 ? 0.8 + 0.34 * tooth ** 0.8 * (1 - ease((tooth - 0.86) / 0.14)) : 1;
    return max(1e-4, width * body * mix(1, jag, min(1, 3 * (1 - u))) * (v < 0 ? 0.86 : 1));
  };
  n.patch(teeth > 1 ? teeth * 6 : 20, 8, (u, v) => {
    const [px, py] = c.at(u);
    const [tx, ty] = c.way(u);
    const w = half(u, v);
    const s = abs(v);
    const lean = 0.42 * w * s ** 1.5;
    const swell = (1 - (1 - s) ** 2) * (1 - 0.55 * s ** 3);
    const ripple = 0.1 * s * sin(2 * PI * (u * max(teeth, 5) - s * 0.5));
    const side = v < 0 ? fold : 1;
    return [px - ty * w * v + tx * lean, py + tx * w * v + ty * lean, z + 0.05 * sin(PI * u) + 0.1 * length * u * u + width * side * (0.75 * swell + ripple) * sin(PI * min(1, u * 1.04)) ** 0.5];
  }, { kind: KIND.leaf, thread, birth, pivot: [from[0], from[1], z], width: (u, v) => half(u, v), length }, teeth);
}

interface Petal { length: number; width: number; thread: number; z: number; rise: number; birth: number; base?: number; cup?: number; notch?: number; frill?: number; opens?: number; kind?: number; bend?: number }

/** A petal that runs out from `from`, broad towards its tip */
function petal(n: Needle, from: P2, angle: number, squash: (p: P2) => P2, o: Petal) {
  const { length, width, z, rise, base = 0.28, cup = 0.5, notch = 0.1, frill = 0.03, bend = 0 } = o;
  const half = (u: number) => {
    const wide = 0.62;
    const round = u < wide ? mix(base, 1, sin((PI / 2) * (u / wide)) ** 1.2) : sqrt(max(0, 1 - ((u - wide) / (1 - wide)) ** 2));
    return max(1e-4, width * round);
  };
  n.patch(18, 10, (u, v) => {
    const w = half(u);
    const y = v * w * (1 + frill * 0.5 * sin(u * 23));
    const off = (v * w) / width; // across the petal, on a scale that closes up at the tip
    const x = length * (u - notch * u ** 5 * exp(-((off / 0.35) ** 2)) + frill * u ** 4 * cos(off * 13));
    const a = angle + bend * u;
    const [dx, dy] = squash([x * cos(a) - y * sin(a), x * sin(a) + y * cos(a)]);
    const lip = u ** 3 * (0.6 + 0.4 * cos(off * 5 + angle * 3));
    return [from[0] + dx, from[1] + dy, z + rise * u + cup * width * (0.55 * off * off * u - 0.12 * exp(-((v / 0.16) ** 2)) * (1 - u)) + 0.09 * length * lip - 0.16 * length * u ** 7];
  }, { kind: o.kind ?? KIND.petal, thread: o.thread, birth: o.birth, pivot: [from[0], from[1], z], opens: o.opens ?? 1, width: half, length, widest: width }, 1, (u) => 1 - (1 - u) ** 1.7);
}

/** A round knot, bead or berry */
function knot(n: Needle, [x, y]: P2, radius: number, z: number, thread: number, birth: number, detail = 6, flat = 0.8) {
  n.patch(detail * 2, detail, (u, v) => {
    const a = (u - 0.5) * PI;
    const across = cos(a) * v;
    const up = sqrt(max(0, 1 - sin(a) ** 2 - across ** 2));
    return [x + radius * across, y + radius * sin(a), z + radius * flat * up];
  }, { kind: KIND.knot, thread, birth, pivot: [x, y, z - radius * 0.4], width: () => radius, length: radius * 2 });
}

/** The great flower, seen a little from one side */
function peony(n: Needle, at: P2, size: number, tilt: number, birth: number) {
  const squash = ([x, y]: P2): P2 => {
    const [a, b] = [x * cos(tilt) + y * sin(tilt), (-x * sin(tilt) + y * cos(tilt)) * 0.86];
    return [a * cos(tilt) - b * sin(tilt), a * sin(tilt) + b * cos(tilt)];
  };
  const lean = (k: number): P2 => [at[0] - sin(tilt) * size * k, at[1] + cos(tilt) * size * k];
  const ring = (count: number, turn: number, k: number, o: Omit<Petal, 'birth'>, late: number) => {
    for (let i = 0; i < count; i++) {
      const wobble = sin(i * 2.4 + turn * 7);
      const angle = turn + (2 * PI * i) / count + 0.07 * wobble;
      // Petals on the near side are longer
      const long = 1 + 0.13 * -sin(angle - tilt) + 0.05 * wobble;
      petal(n, lean(k), angle, squash, { ...o, length: o.length * long, z: o.z + 0.018 * (i % 2) + 0.004 * i, birth: birth + late + 0.05 * ((i * 0.38) % 1) });
    }
  };
  const s = size;
  ring(9, 0.2, 0, { length: s, width: s * 0.37, thread: THREAD.madder, z: 0.15, rise: 0.02, notch: 0.13, frill: 0.045 }, 0);
  ring(8, 0.55, 0.05, { length: s * 0.74, width: s * 0.3, thread: THREAD.rose, z: 0.2, rise: 0.05, notch: 0.1, frill: 0.04 }, 0.05);
  ring(7, 0.1, 0.1, { length: s * 0.5, width: s * 0.23, thread: THREAD.cream, z: 0.255, rise: 0.06, notch: 0.06, frill: 0.03, opens: 0.8 }, 0.1);
  ring(6, 0.45, 0.13, { length: s * 0.3, width: s * 0.15, thread: THREAD.ochre, z: 0.31, rise: 0.05, notch: 0, frill: 0, opens: 0.6 }, 0.14);
  const heart = lean(0.15);
  knot(n, heart, s * 0.115, 0.34, THREAD.moss, birth + 0.16, 6, 0.6);
  for (let i = 0; i < 15; i++) {
    const [r, a] = [s * 0.036 * sqrt(i * 1.35), i * 2.39996];
    knot(n, [heart[0] + r * cos(a), heart[1] + r * sin(a) * 0.9], s * 0.026, 0.385 - r * 0.25, THREAD.gold, birth + 0.17 + 0.004 * i, 3);
  }
}

/** A blue flower from the side: a green cup and a fan of jagged petals */
function carnation(n: Needle, at: P2, size: number, up: number, birth: number) {
  const same = (p: P2) => p;
  const fan = (count: number, spread: number, length: number, width: number, thread: number, z: number, late: number, phase = 0) => {
    for (let i = 0; i < count; i++) {
      const t = count > 1 ? (2 * i) / (count - 1) - 1 : 0;
      petal(n, at, up + t * spread + phase, same, {
        length: length * (1 - 0.16 * t * t), width, thread, z: z + 0.016 * (1 - abs(t)) + 0.003 * i, rise: 0.05, birth: birth + late + 0.03 * abs(t), base: 0.2, notch: 0.02, frill: 0.075, opens: 0.55, bend: t * 0.35,
      });
    }
  };
  fan(7, 1.45, size, size * 0.24, THREAD.blue, 0.15, 0);
  fan(6, 1.05, size * 0.76, size * 0.19, THREAD.cream, 0.19, 0.04, 0.05);
  fan(5, 0.75, size * 0.52, size * 0.15, THREAD.blue, 0.23, 0.07);
  // the cup
  for (const [t, thread] of [[-0.5, THREAD.moss], [0.5, THREAD.moss], [0, THREAD.sage]] as const) {
    leaf(n, [at[0] - cos(up) * size * 0.34, at[1] - sin(up) * size * 0.34], up + t * 0.75, { length: size * 0.62, width: size * 0.14, bend: t * 0.9, teeth: 1, thread, z: t ? 0.2 : 0.235, birth: birth - 0.05, fold: 0.9 });
  }
}

function bud(n: Needle, at: P2, size: number, up: number, birth: number) {
  const same = (p: P2) => p;
  for (const [t, thread] of [[-0.32, THREAD.madder], [0.32, THREAD.madder], [0, THREAD.rose]] as const) {
    petal(n, at, up + t, same, { length: size * (t ? 0.94 : 1), width: size * 0.27, thread, z: t ? 0.12 : 0.15, rise: 0.02, birth: birth + 0.03, base: 0.5, notch: 0, frill: 0.01, opens: 0.2, bend: -t * 1.3 });
  }
  for (const t of [-0.6, 0.6, 0]) {
    leaf(n, [at[0] - cos(up) * size * 0.12, at[1] - sin(up) * size * 0.12], up + t, { length: size * (t ? 0.62 : 0.5), width: size * 0.12, bend: -t * 1.1, teeth: 1, thread: THREAD.moss, z: 0.17, birth, fold: 0.9 });
  }
}

/** A berry on a short stalk, with a pale glint sewn on */
function berry(n: Needle, stalk: P2[], radius: number, birth: number, thread: number) {
  const c = curve(stalk);
  cord(n, c, () => 0.013, () => 0.05, [birth, birth + 0.06], THREAD.moss);
  const end = c.at(1);
  knot(n, end, radius, 0.09, thread, birth + 0.05, 8, 0.85);
  const [tx, ty] = c.way(1);
  knot(n, [end[0] + tx * radius * 0.82, end[1] + ty * radius * 0.82], radius * 0.2, 0.1, THREAD.gold, birth + 0.07, 3);
}

/** A small bird that sits on the branch. `at` is its middle, and it looks along `way`. */
function bird(n: Needle, [cx, cy]: P2, s: number, way: number, birth: number) {
  const place = ([x, y]: P2): P2 => [cx + s * (x * cos(way) - y * sin(way)), cy + s * (x * sin(way) + y * cos(way))];
  const pivot: P3 = [...place([0.05, -0.18]), 0.12];
  const sheet = (spine: P2[], half: (u: number) => number, z: number, puff: number, thread: number, kind: number, late: number, nu = 20, nv = 8) => {
    const c = curve(spine.map(place));
    n.patch(nu, nv, (u, v) => {
      const [x, y] = c.at(u);
      const [tx, ty] = c.way(u);
      const w = max(1e-4, half(u) * s);
      return [x - ty * w * v, y + tx * w * v, z + puff * w * sqrt(max(0, 1 - v * v * 0.96))];
    }, { kind, thread, birth: birth + late, pivot, width: (u) => half(u) * s, length: c.length });
  };
  // Tail feathers, one over the next
  [-0.2, 0.16, -0.02].forEach((a, i) => sheet([[-0.3, 0.02], [-0.62, -0.08 + a * 0.5], [-1.02, -0.2 + a]], (u) => 0.02 + 0.075 * sin(PI * min(1, u * 0.86 + 0.08)) , 0.13 + 0.014 * i, 0.3, i === 2 ? THREAD.ochre : THREAD.blue, KIND.feather, 0.03 + 0.01 * i));
  // Body and head in one, from the tail to the brow
  sheet([[-0.46, 0.0], [-0.12, -0.03], [0.22, 0.1], [0.4, 0.3], [0.52, 0.36]], (u) => {
    const body = 0.25 * sin(PI * min(1, (u / 0.72) ** 0.85)) ** 0.75 * (u < 0.72 ? 1 : 0);
    const head = 0.165 * sqrt(max(0, 1 - ((u - 0.82) / 0.18) ** 2));
    return max(body, head, u > 0.4 && u < 0.86 ? 0.15 : 0, 0.004);
  }, 0.16, 0.62, THREAD.blue, KIND.knot, 0, 34, 12);
  // Breast
  sheet([[-0.16, -0.13], [0.1, -0.08], [0.3, 0.08], [0.42, 0.22]], (u) => 0.115 * sin(PI * min(1, 0.06 + u * 0.94)) ** 0.7, 0.225, 0.62, THREAD.ochre, KIND.feather, 0.02, 20, 8);
  // Wing: three rows of feathers, the longest underneath
  for (let row = 0; row < 3; row++) for (let i = 0; i < 5 - row; i++) {
    const t = i / (4 - row);
    const [x, y] = [0.2 - 0.1 * t, 0.12 - 0.13 * t + 0.03 * row];
    const long = [0.66, 0.44, 0.26][row] * (1 - 0.32 * t);
    const a = PI + 0.02 + 0.26 * t + 0.05 * row;
    sheet([[x, y], [x + cos(a) * long * 0.5, y + sin(a) * long * 0.5 + 0.02], [x + cos(a) * long, y + sin(a) * long]],
      (u) => 0.012 + 0.06 * sin(PI * min(1, 0.12 + u * 0.83)) ** 0.7, 0.29 + 0.022 * row + 0.006 * (4 - i), 0.32, [THREAD.blue, THREAD.madder, THREAD.cream][row], KIND.feather, 0.04 + 0.01 * row, 14, 6);
  }
  // The shoulder covers the roots of the wing
  sheet([[0.29, 0.17], [0.16, 0.08], [0.02, 0.03]], (u) => 0.125 * sqrt(max(0, 1 - (2 * u - 1) ** 2)), 0.3, 0.5, THREAD.blue, KIND.knot, 0.07, 14, 8);
  // Beak, eye
  sheet([[0.5, 0.37], [0.62, 0.41], [0.74, 0.41]], (u) => 0.055 * (1 - u) ** 0.8, 0.2, 0.7, THREAD.gold, KIND.knot, 0.03, 8, 4);
  knot(n, place([0.44, 0.38]), 0.05 * s, 0.255, THREAD.cream, birth + 0.05, 5, 0.5);
  knot(n, place([0.447, 0.383]), 0.03 * s, 0.272, THREAD.ink, birth + 0.05, 5, 0.6);
  // Legs
  for (const x of [0.02, 0.14]) cord(n, curve([place([x, -0.16]), place([x + 0.02, -0.3]), place([x + 0.05, -0.36])]), () => 0.011 * s * 1.6, () => 0.13, [birth, birth + 0.03], THREAD.ochre);
}

/** The whole sprig, about 2.5 from root to tip. It grows as a number goes from 0 to 1. */
export function sprig(fine: number): THREE.InstancedBufferGeometry {
  const n = new Needle(fine);
  const stem = curve([[-0.34, -1.24], [-0.06, -1.06], [0.18, -0.74], [0.17, -0.38], [-0.02, -0.06], [-0.04, 0.24], [0.1, 0.56]]);
  const born = (u: number) => 0.42 * u;
  cord(n, stem, (u) => 0.036 * (1 - 0.4 * u) + 0.012 * exp(-u * 18), (u) => 0.045 + 0.03 * sin(u * 9), [0, 0.42], THREAD.moss);
  const branch = (points: P2[], from: number, to: number, thick = 0.022, z = 0.04) => {
    const c = curve(points);
    cord(n, c, (u) => thick * (1 - 0.3 * u), (u) => z + 0.04 * sin(PI * u), [from, to], THREAD.moss);
    return c;
  };
  // To the blue flower
  branch([stem.at(0.36), [0.4, -0.36], [0.62, -0.24], [0.7, -0.02]], born(0.36), 0.36);
  // To the bird's perch, and on to the bud
  branch([stem.at(0.52), [-0.24, -0.2], [-0.52, -0.22], [-0.8, -0.1], [-0.9, 0.16]], born(0.52), 0.46);
  // To the berries
  const top = branch([stem.at(0.72), [-0.2, 0.3], [-0.4, 0.5], [-0.5, 0.74]], born(0.72), 0.48, 0.018);

  leaf(n, stem.at(0.12), -0.35, { length: 0.62, width: 0.15, bend: 0.95, teeth: 6, thread: THREAD.sage, z: 0.05, birth: 0.08 });
  leaf(n, stem.at(0.2), 2.75, { length: 0.6, width: 0.15, bend: -0.9, teeth: 6, thread: THREAD.moss, z: 0.06, birth: 0.13 });
  leaf(n, stem.at(0.3), 0.15, { length: 0.42, width: 0.095, bend: -0.9, teeth: 5, thread: THREAD.moss, z: 0.045, birth: 0.17 });
  leaf(n, stem.at(0.6), 0.55, { length: 0.62, width: 0.14, bend: -0.75, teeth: 6, thread: THREAD.sage, z: 0.07, birth: 0.27 });
  leaf(n, [0.62, -0.24], -0.9, { length: 0.42, width: 0.1, bend: 0.9, teeth: 5, thread: THREAD.sage, z: 0.07, birth: 0.3 });
  leaf(n, stem.at(0.86), 2.75, { length: 0.42, width: 0.1, bend: -0.9, teeth: 5, thread: THREAD.sage, z: 0.07, birth: 0.38, fold: 0.6 });
  leaf(n, [-0.62, -0.19], -2.0, { length: 0.4, width: 0.1, bend: -0.8, teeth: 5, thread: THREAD.sage, z: 0.05, birth: 0.38 });

  tendril(n, stem.at(0.05), 2.4, 1.15, 1.35, 0.08);
  tendril(n, [0.42, -0.35], -0.4, 0.95, -1.35, 0.28);
  tendril(n, [-0.44, -0.23], -1.7, 0.95, 1.4, 0.4);
  tendril(n, top.at(0.55), 2.0, 0.7, 1.3, 0.44, 0.03);

  bud(n, [-0.9, 0.16], 0.27, 1.75, 0.48);
  const tip = top.at(1);
  berry(n, [tip, [tip[0] - 0.05, tip[1] + 0.08], [tip[0] - 0.13, tip[1] + 0.12]], 0.062, 0.5, THREAD.madder);
  berry(n, [tip, [tip[0] + 0.01, tip[1] + 0.12], [tip[0] - 0.01, tip[1] + 0.21]], 0.07, 0.52, THREAD.ochre);
  berry(n, [top.at(0.85), [tip[0] + 0.07, tip[1] + 0.0], [tip[0] + 0.12, tip[1] + 0.08]], 0.056, 0.54, THREAD.madder);
  carnation(n, [0.72, 0.06], 0.4, 1.35, 0.42);
  peony(n, [0.16, 0.74], 0.47, -0.25, 0.52);
  bird(n, [-0.47, -0.02], 0.46, 0.16, 0.62);
  return n.finish();
}

/** Three small plants for the ground, each about 0.5 across */
export function grounds(fine: number): THREE.InstancedBufferGeometry[] {
  const same = (p: P2) => p;
  const flower = (n: Needle, at: P2, size: number, count: number, thread: number, birth: number) => {
    for (let i = 0; i < count; i++) petal(n, at, 0.3 + (2 * PI * i) / count, same, { length: size, width: (size * 2.2) / count, thread, z: 0.06 + 0.008 * (i % 2), rise: 0.02, birth: birth + 0.02 * i, notch: 0.12, opens: 0.8 });
    knot(n, at, size * 0.27, 0.075, THREAD.ochre, birth + 0.15, 4);
  };
  const daisy = new Needle(fine);
  cord(daisy, curve([[-0.02, -0.02], [0.03, -0.14], [-0.05, -0.27]]), () => 0.012, () => 0.02, [0.1, 0.4], THREAD.moss);
  leaf(daisy, [0.02, -0.14], -0.1, { length: 0.24, width: 0.062, bend: 0.7, teeth: 1, thread: THREAD.sage, z: 0.02, birth: 0.3 });
  leaf(daisy, [0.0, -0.2], 3.3, { length: 0.24, width: 0.062, bend: -0.7, teeth: 1, thread: THREAD.moss, z: 0.02, birth: 0.35 });
  flower(daisy, [-0.02, 0.05], 0.155, 6, THREAD.cream, 0.5);
  const star = new Needle(fine);
  flower(star, [0, 0], 0.13, 5, THREAD.blue, 0.4);
  for (const a of [0.9, 3.0, 5.1]) leaf(star, [cos(a) * 0.08, sin(a) * 0.08], a, { length: 0.17, width: 0.045, bend: 0.5, teeth: 1, thread: THREAD.moss, z: 0.015, birth: 0.2 });
  const spray = new Needle(fine);
  const twig = curve([[-0.02, -0.25], [0.04, -0.08], [0, 0.08], [-0.05, 0.2]]);
  cord(spray, twig, () => 0.011, () => 0.02, [0, 0.5], THREAD.moss);
  [[0.2, -0.3, 1], [0.32, 3.4, -1], [0.55, 0.2, 1], [0.66, 2.9, -1]].forEach(([u, a, way], i) =>
    leaf(spray, twig.at(u), a, { length: 0.17, width: 0.045, bend: way * 0.8, teeth: 1, thread: i % 2 ? THREAD.moss : THREAD.sage, z: 0.02, birth: 0.2 + 0.1 * i }));
  berry(spray, [twig.at(1), [-0.08, 0.24]], 0.04, 0.7, THREAD.madder);
  berry(spray, [twig.at(0.9), [0.03, 0.22]], 0.036, 0.75, THREAD.ochre);
  return [daisy.finish(), star.finish(), spray.finish()];
}
