import * as THREE from 'three';

type Three = [number, number, number];

/** A point of the limb from `a` to `b`, `s` of the way along. The same curve as in the shaders. */
export function limbPoint(s: number, a: Three, b: Three, da: Three, db: Three, seed: number): Three {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * 0.72;
  const [t, c] = [s * s, s * s * s];
  const w = Math.sin(Math.PI * s) ** 2 * Math.sin(seed * 6.28 + 6 * s) * l * 0.16;
  const to = [Math.cos(seed * 40) * 0.9, Math.cos(seed * 91), Math.sin(seed * 57)];
  return [0, 1, 2].map((i) => (2 * c - 3 * t + 1) * a[i] + (c - 2 * t + s) * l * da[i] + (3 * t - 2 * c) * b[i] + (c - t) * l * db[i] + to[i] * w) as Three;
}

/** A tube to be bent by the shader: x is how far along, y the way round, and z closes its end */
export function limbShape(rings: number, sides: number): THREE.InstancedBufferGeometry {
  const at: number[] = [];
  const index: number[] = [];
  const stops = [...Array.from({ length: rings + 1 }, (_, i) => [i / rings, 0]), [1, 0.5], [1, 1]];
  for (const [s, cap] of stops) for (let j = 0; j <= sides; j++) at.push(s, (2 * Math.PI * j) / sides, cap);
  for (let i = 0; i < stops.length - 1; i++) for (let j = 0; j < sides; j++) {
    const a = i * (sides + 1) + j;
    const b = a + sides + 1;
    index.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setIndex(index);
  return g;
}

/** Half the width of a petal, by how far along it */
const WIDTH: [number, number][] = [[0, 0.05], [0.2, 0.2], [0.45, 0.39], [0.7, 0.46], [0.88, 0.37], [1, 0.17]];
const width = (b: number) => {
  const i = Math.max(1, WIDTH.findIndex(([at]) => at >= b));
  const [[x0, y0], [x1, y1]] = [WIDTH[i - 1], WIDTH[i]];
  return y0 + ((b - x0) / (x1 - x0)) * (y1 - y0);
};

/** One notched petal, pointing up from the origin and hollow like a spoon */
function petal(rows: number[], cols: number[]) {
  const point = (a: number, b: number) => {
    const long = 0.07 + 0.93 * b * (1 - 0.14 * (1 - Math.abs(a)) * THREE.MathUtils.smoothstep(b, 0.7, 1));
    return new THREE.Vector3(a * width(b), long, 0.30 * b * b - 0.12 * b + 0.15 * a * a * b * (1.2 - b) - 0.05 * Math.sin(a * 4) * b * b);
  };
  const [at, normal, mark, index]: number[][] = [[], [], [], []];
  for (const b of rows) for (const a of cols) {
    const p = point(a, b);
    const n = point(a + 0.02, b).sub(p).cross(point(a, Math.min(1, b + 0.02)).sub(point(a, Math.min(1, b + 0.02) - 0.02))).normalize();
    at.push(p.x, p.y, p.z);
    normal.push(n.x, n.y, n.z);
    mark.push(a, b, 0);
  }
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < cols.length - 1; j++) {
    const a = i * cols.length + j;
    index.push(a, a + 1, a + cols.length, a + cols.length, a + 1, a + cols.length + 1);
  }
  return { at, normal, mark, index };
}

const FINE = petal([0, 0.12, 0.28, 0.45, 0.6, 0.74, 0.86, 0.95, 1], [-1, -0.6, -0.25, 0, 0.25, 0.6, 1]);
const PLAIN = petal([0, 0.42, 0.8, 1], [-1, 0, 1]);

function shape(at: number[], normal: number[], mark: number[], index: number[]) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  g.setAttribute('aPetal', new THREE.Float32BufferAttribute(mark, 3));
  g.setIndex(index);
  return g;
}

/** Five petals and a few stamens */
export function flowerShape(fine: boolean): THREE.InstancedBufferGeometry {
  const leaf = fine ? FINE : PLAIN;
  const [at, normal, mark, index]: number[][] = [[], [], [], []];
  const axis = new THREE.Vector3(0, 0, 1);
  const v = new THREE.Vector3();
  for (let i = 0; i < 5; i++) {
    const first = at.length / 3;
    for (let j = 0; j < leaf.at.length; j += 3) {
      v.fromArray(leaf.at, j).applyAxisAngle(axis, (2 * Math.PI * i) / 5);
      // Each petal lies over the next at one edge
      at.push(v.x, v.y, v.z + leaf.mark[j] * 0.03);
      v.fromArray(leaf.normal, j).applyAxisAngle(axis, (2 * Math.PI * i) / 5);
      normal.push(v.x, v.y, v.z);
      mark.push(leaf.mark[j], leaf.mark[j + 1], 0);
    }
    index.push(...leaf.index.map((k) => k + first));
  }
  const stamens = fine ? 19 : 5;
  for (let i = 0; i < stamens; i++) {
    const a = (2 * Math.PI * (i + 0.5 * (i % 2))) / stamens;
    const long = fine ? 0.24 + 0.14 * ((i * 7) % 5) / 5 : 0.3;
    const wide = fine ? 0.012 : 0.05;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const first = at.length / 3;
    const put = (r: number, w: number, z: number, along: number) => {
      at.push(c * r - s * w, s * r + c * w, z);
      normal.push(c * 0.4, s * 0.4, 0.9);
      mark.push(0, along, 2);
    };
    put(0.03, -wide, 0.02, 0); put(0.03, wide, 0.02, 0); put(long, -wide * 0.8, 0.3, 0.6); put(long, wide * 0.8, 0.3, 0.6);
    index.push(first, first + 1, first + 2, first + 2, first + 1, first + 3);
    if (!fine) continue;
    // and the grain of pollen at its end
    put(long - 0.02, -0.035, 0.31, 1); put(long - 0.02, 0.035, 0.31, 1); put(long + 0.05, -0.035, 0.34, 1); put(long + 0.05, 0.035, 0.34, 1);
    index.push(first + 4, first + 5, first + 6, first + 6, first + 5, first + 7);
  }
  if (!fine) {
    // Seen from afar, every flower brings a few loose petals and closed buds, so that a cloud is soft between its flowers
    for (const [x, y, z, size, turn] of [[1.5, 0.5, -0.5, 0.75, 1], [-0.7, -1.4, 0.4, 0.65, 4], [-1.3, 1.0, -0.2, 0.7, 2.6]]) {
      const first = at.length / 3;
      const tip = new THREE.Euler(turn * 1.7, turn, turn * 2.3);
      for (let j = 0; j < leaf.at.length; j += 3) {
        v.fromArray(leaf.at, j).multiplyScalar(size).applyEuler(tip);
        at.push(v.x + x, v.y + y, v.z + z);
        v.fromArray(leaf.normal, j).applyEuler(tip);
        normal.push(v.x, v.y, v.z);
        mark.push(leaf.mark[j], leaf.mark[j + 1], 3);
      }
      index.push(...leaf.index.map((k) => k + first));
    }
    for (const [x, y, z] of [[0.6, -1.7, 0.7], [1.2, 1.5, 0.3]]) {
      const first = at.length / 3;
      for (const [a, b, d, along] of [[0, -0.42, 0, 0], [0.2, 0, 0, 0.5], [0, 0, 0.2, 0.5], [-0.2, 0, 0, 0.5], [0, 0, -0.2, 0.5], [0, 0.36, 0, 1]]) {
        at.push(x + a, y + b, z + d);
        v.set(a, b * 0.4, d).normalize();
        normal.push(v.x, v.y, v.z);
        mark.push(0, along, 4);
      }
      for (let j = 0; j < 4; j++) index.push(first, first + 1 + j, first + 1 + ((j + 1) % 4), first + 5, first + 1 + ((j + 1) % 4), first + 1 + j);
    }
  }
  return shape(at, normal, mark, index);
}

export const petalShape = () => shape(PLAIN.at, PLAIN.normal, PLAIN.mark, PLAIN.index);
