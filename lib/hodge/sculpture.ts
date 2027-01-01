/**
 * The body whose skin is brushed in the opening picture of the Hodge Conjecture module: a smooth closed
 * surface with g holes in a row, given by a formula, and a mesh on it good enough for calculating with.
 *
 * The holes stand where those of `genusMesh(g)` stand. Here the rings melt into one another without a
 * crease, are thicker below than above, and the whole is then bent out of its plane, twisted, and made
 * to dwindle along its length. None of that changes the number of holes, which is all the calm flows
 * count; it does change which flows are calm. With g = 0 the body is a ball.
 */
import { RING, buildMesh, genus, genusMesh, holeCentres, sphereMesh, standardLoopPoints, type Mesh } from './mesh';
import { loopThroughPoints, type Loop } from './dec';

type P3 = [number, number, number];

/** How much smaller the body gets per unit of its length, how far it twists, and how deeply it waves */
const shaping = (g: number) => (g === 2 ? { dwindle: 0.15, twist: 0.4, wave: 0.2 } : g === 1 ? { dwindle: 0.1, twist: 0.28, wave: 0 } : { dwindle: 0.0, twist: 0.16, wave: 0.07 });
const BALL = 1.3;

/** From the plain row of rings to the finished body */
export function shaped(g: number, [x, y, z]: P3): P3 {
  if (g === 0) return [x, y, z];
  const { dwindle: k, twist, wave } = shaping(g);
  const size = Math.exp(-k * x), turn = twist * x, out = z + wave * Math.sin(1.5 * x);
  return [k ? (1 - size) / k : x, size * (y * Math.cos(turn) - out * Math.sin(turn)), size * (y * Math.sin(turn) + out * Math.cos(turn))];
}
/** And back */
export function unshaped(g: number, [x, y, z]: P3): P3 {
  if (g === 0) return [x, y, z];
  const { dwindle: k, twist, wave } = shaping(g);
  const size = Math.max(1e-3, 1 - k * x), u = k ? -Math.log(size) / k : x, turn = twist * u;
  return [u, (y * Math.cos(turn) + z * Math.sin(turn)) / size, (z * Math.cos(turn) - y * Math.sin(turn)) / size - wave * Math.sin(1.5 * u)];
}

/** Negative inside the plain body, zero on its skin, and near it about the distance */
function plainLevel(g: number, x: number, y: number, z: number): number {
  if (g === 0) return Math.hypot(x, y, z) - BALL;
  const soft = 0.16;
  let sum = 0;
  for (const c of holeCentres(g)) {
    const from = Math.hypot(x - c, y), low = from > 1e-9 ? -y / from : 0;
    const thick = 0.38 + 0.12 * low;
    sum += Math.exp(-(Math.hypot(from - RING, z) - thick) / soft);
  }
  return sum > 1e-300 ? -soft * Math.log(sum) : 9;
}

/** Roughly the distance from a point to the finished body, negative inside */
export function distanceTo(g: number, p: P3): number {
  const [x, y, z] = unshaped(g, p);
  return plainLevel(g, x, y, z) * (g === 0 ? 1 : Math.exp(-shaping(g).dwindle * x));
}

const slope = (f: (p: P3) => number, p: P3, e = 1e-4): P3 => [0, 1, 2].map((c) => {
  const a: P3 = [...p], b: P3 = [...p];
  a[c] += e;
  b[c] -= e;
  return (f(a) - f(b)) / (2 * e);
}) as P3;

/** The outward direction at a point of the finished skin, from the formula */
export function outward(g: number, p: P3): P3 {
  const n = slope((q) => distanceTo(g, q), p), l = Math.hypot(...n) || 1;
  return [n[0] / l, n[1] / l, n[2] / l];
}

/** Move a point of the plain body on to its skin */
function onSkin(g: number, p: P3): P3 {
  const f = (q: P3) => plainLevel(g, ...q);
  for (let i = 0; i < 6; i++) {
    const v = f(p), n = slope(f, p), l = n[0] ** 2 + n[1] ** 2 + n[2] ** 2;
    if (Math.abs(v) < 1e-9 || !(l > 1e-9)) break;
    const by = Math.max(-0.1, Math.min(0.1, v / l));
    p = [p[0] - by * n[0], p[1] - by * n[1], p[2] - by * n[2]];
  }
  return p;
}

const at = (positions: ArrayLike<number>, v: number): P3 => [positions[3 * v], positions[3 * v + 1], positions[3 * v + 2]];

/**
 * Swap the diagonal of two neighbouring triangles wherever the two angles facing it add up to more than
 * half a turn. Then no cotangent weight is below zero, so the calculation needs no weights made up.
 */
function swapDiagonals(positions: Float64Array, faces: Int32Array, sweeps: number): number {
  const angle = (o: number, a: number, b: number) => {
    const [p, q, r] = [at(positions, o), at(positions, a), at(positions, b)];
    const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], w = [r[0] - p[0], r[1] - p[1], r[2] - p[2]];
    return Math.acos(Math.max(-1, Math.min(1, (u[0] * w[0] + u[1] * w[1] + u[2] * w[2]) / (Math.hypot(...u) * Math.hypot(...w)))));
  };
  const V = positions.length / 3;
  let swaps = 0;
  for (let s = 0; s < sweeps; s++) {
    const side = new Map<number, number>();
    for (let f = 0; f < faces.length; f += 3) for (let k = 0; k < 3; k++) side.set(faces[f + k] * V + faces[f + ((k + 1) % 3)], f + k);
    const touched = new Uint8Array(faces.length / 3);
    swaps = 0;
    for (let i = 0; i < faces.length; i++) {
      const f = i - (i % 3), a = faces[i], b = faces[f + ((i + 1) % 3)];
      if (a > b) continue;
      const j = side.get(b * V + a);
      if (j === undefined) continue;
      const h = j - (j % 3);
      if (touched[f / 3] || touched[h / 3]) continue;
      const c = faces[f + ((i + 2) % 3)], d = faces[h + ((j + 2) % 3)];
      if (angle(c, a, b) + angle(d, a, b) <= Math.PI + 1e-6 || side.has(c * V + d) || side.has(d * V + c)) continue;
      faces.set([c, a, d], f);
      faces.set([c, d, b], h);
      touched[f / 3] = touched[h / 3] = 1;
      side.set(c * V + d, -1);
      swaps++;
    }
    if (!swaps) break;
  }
  return swaps;
}

export interface Body {
  /** The finished body. Flows are calculated on this. */
  mesh: Mesh;
  /** The same points on the plain row of rings */
  plain: Float64Array;
  /** Twice as many loops as holes: through hole 1, round hole 1, through hole 2, … */
  loops: Loop[];
}

/** The body with g holes. A higher resolution means more and smaller triangles. */
export function bodyMesh(g: number, resolution: number): Body {
  if (g === 0) {
    const ball = sphereMesh(resolution);
    const positions = ball.positions.map((x) => x * BALL);
    return { mesh: buildMesh(positions, ball.faces), plain: positions, loops: [] };
  }
  const from = genusMesh(g, resolution);
  const plain = from.positions.slice(), faces = from.faces.slice();
  const V = from.vertexCount;
  const finished = new Float64Array(plain.length);
  const finish = () => { for (let v = 0; v < V; v++) finished.set(shaped(g, at(plain, v)), 3 * v); };
  for (let v = 0; v < V; v++) plain.set(onSkin(g, at(plain, v)), 3 * v);
  finish();
  const sum = new Float64Array(3 * V), count = new Float64Array(V);
  for (let round = 0; round < 14; round++) {
    swapDiagonals(finished, faces, 2);
    sum.fill(0);
    count.fill(0);
    for (let i = 0; i < faces.length; i++) {
      const a = faces[i], b = faces[i - (i % 3) + ((i + 1) % 3)];
      for (let c = 0; c < 3; c++) sum[3 * a + c] += plain[3 * b + c];
      count[a]++;
    }
    for (let v = 0; v < V; v++) {
      const p = at(plain, v);
      plain.set(onSkin(g, [0, 1, 2].map((c) => 0.35 * p[c] + (0.65 * sum[3 * v + c]) / count[v]) as P3), 3 * v);
    }
    finish();
  }
  swapDiagonals(finished, faces, 40);
  const mesh = buildMesh(finished, faces);
  if (genus(mesh) !== g) throw new Error('the body lost a hole');
  const loops = standardLoopPoints(g, 64).map((points) => loopThroughPoints({ ...mesh, positions: plain }, points));
  return { mesh, plain, loops };
}

/** The same skin with four triangles for each one, for drawing: places, outward directions, and places on the plain body */
export function fineSkin(g: number, { mesh, plain }: Body): { places: Float32Array; outwards: Float32Array; plain: Float32Array; faces: Uint32Array } {
  const V = mesh.vertexCount, all = V + mesh.edgeCount;
  const places = new Float32Array(3 * all), outwards = new Float32Array(3 * all), flat = new Float32Array(3 * all);
  const put = (v: number, q: P3) => {
    const p = shaped(g, q);
    places.set(p, 3 * v);
    flat.set(q, 3 * v);
    outwards.set(outward(g, p), 3 * v);
  };
  for (let v = 0; v < V; v++) put(v, at(plain, v));
  for (let e = 0; e < mesh.edgeCount; e++) {
    const [a, b] = [at(plain, mesh.edges[2 * e]), at(plain, mesh.edges[2 * e + 1])];
    put(V + e, onSkin(g, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]));
  }
  const faces = new Uint32Array(12 * mesh.faceCount);
  for (let f = 0; f < mesh.faceCount; f++) {
    const [a, b, c] = [mesh.faces[3 * f], mesh.faces[3 * f + 1], mesh.faces[3 * f + 2]];
    const [ab, bc, ca] = [V + mesh.faceEdges[3 * f], V + mesh.faceEdges[3 * f + 1], V + mesh.faceEdges[3 * f + 2]];
    faces.set([a, ab, ca, b, bc, ab, c, ca, bc, ab, bc, ca], 12 * f);
  }
  return { places, outwards, plain: flat, faces };
}
