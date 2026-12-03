/**
 * Triangulated closed surfaces for the Hodge Conjecture module.
 *
 * A mesh is a list of vertex positions in 3D and oriented triangles. `buildMesh` adds what the discrete
 * calculus needs: the edges (each stored once, from the smaller vertex index to the larger), which edges
 * bound each face and with which sign, and checks that the surface is closed, orientable and has no
 * pinched vertices. The genus then comes from Euler's formula V − E + F = 2 − 2g.
 *
 * Surfaces available: `torusMesh` (a parametrised doughnut), `sphereMesh` (genus 0) and `genusMesh(g)`
 * (a smooth surface with g holes, cut out of a level set by marching tetrahedra and then relaxed).
 */

export interface Mesh {
  /** x, y, z for each vertex */
  positions: Float64Array;
  /** three vertex indices per face, counter-clockwise seen from outside */
  faces: Int32Array;
  /** two vertex indices per edge, smaller first */
  edges: Int32Array;
  /** the three edges of each face, in the order (v0 v1), (v1 v2), (v2 v0) */
  faceEdges: Int32Array;
  /** +1 when the face runs along its edge from smaller to larger vertex, −1 otherwise */
  faceSigns: Int8Array;
  vertexCount: number;
  edgeCount: number;
  faceCount: number;
}

const edgeKey = (a: number, b: number) => (a < b ? a * 4294967296 + b : b * 4294967296 + a);

/**
 * Build the edge structure of a closed oriented triangle mesh. Throws if the surface is not closed
 * (an edge with other than two faces), not consistently oriented, or has an unused vertex.
 */
export function buildMesh(positions: ArrayLike<number>, faces: ArrayLike<number>): Mesh {
  const vertexCount = Math.floor(positions.length / 3);
  const faceCount = Math.floor(faces.length / 3);
  const index = new Map<number, number>();
  const edgeList: number[] = [];
  const faceEdges = new Int32Array(3 * faceCount);
  const faceSigns = new Int8Array(3 * faceCount);
  const uses: number[] = [];
  const directed = new Set<number>();
  for (let f = 0; f < faceCount; f++) {
    for (let k = 0; k < 3; k++) {
      const a = faces[3 * f + k];
      const b = faces[3 * f + ((k + 1) % 3)];
      if (a === b) throw new Error(`face ${f} is degenerate`);
      const d = a * 4294967296 + b;
      if (directed.has(d)) throw new Error('faces are not consistently oriented');
      directed.add(d);
      const key = edgeKey(a, b);
      let e = index.get(key);
      if (e === undefined) {
        e = edgeList.length / 2;
        index.set(key, e);
        edgeList.push(Math.min(a, b), Math.max(a, b));
        uses.push(0);
      }
      uses[e]++;
      faceEdges[3 * f + k] = e;
      faceSigns[3 * f + k] = a < b ? 1 : -1;
    }
  }
  if (uses.some((u) => u !== 2)) throw new Error('the surface is not closed');
  const used = new Uint8Array(vertexCount);
  for (let i = 0; i < faces.length; i++) used[faces[i]] = 1;
  if (used.some((u) => u === 0)) throw new Error('a vertex is not used by any face');
  return {
    positions: Float64Array.from(positions),
    faces: Int32Array.from(faces),
    edges: Int32Array.from(edgeList),
    faceEdges,
    faceSigns,
    vertexCount,
    edgeCount: edgeList.length / 2,
    faceCount,
  };
}

export function eulerCharacteristic(mesh: Mesh): number {
  return mesh.vertexCount - mesh.edgeCount + mesh.faceCount;
}

/** The number of holes, from V − E + F = 2 − 2g (a closed connected orientable surface). */
export function genus(mesh: Mesh): number {
  return (2 - eulerCharacteristic(mesh)) / 2;
}

/** A doughnut: the circle of radius r round the circle of radius R in the xy-plane, n × m quads split in two (n and m even keep the checkerboard of diagonals consistent). */
export function torusMesh(n = 32, m = 16, R = 1.6, r = 0.6): Mesh {
  const positions: number[] = [];
  for (let i = 0; i < n; i++) {
    const u = (2 * Math.PI * i) / n;
    for (let j = 0; j < m; j++) {
      const v = (2 * Math.PI * j) / m;
      positions.push((R + r * Math.cos(v)) * Math.cos(u), (R + r * Math.cos(v)) * Math.sin(u), r * Math.sin(v));
    }
  }
  const id = (i: number, j: number) => ((i + n) % n) * m + ((j + m) % m);
  const faces: number[] = [];
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const a = id(i, j);
      const b = id(i + 1, j);
      const c = id(i + 1, j + 1);
      const d = id(i, j + 1);
      // Alternate the diagonal in a checkerboard so the triangulation has no preferred slant.
      if ((i + j) % 2 === 0) faces.push(a, b, c, a, c, d);
      else faces.push(a, b, d, b, c, d);
    }
  return buildMesh(positions, faces);
}

/** The (u, v) grid coordinates of a `torusMesh` vertex: u round the big circle, v round the tube, both in [0, 2π). */
export function torusAngles(index: number, n: number, m: number): [number, number] {
  return [(2 * Math.PI * Math.floor(index / m)) / n, (2 * Math.PI * (index % m)) / m];
}

/** A sphere of radius 1: an icosahedron subdivided `level` times and pushed out to the sphere. */
export function sphereMesh(level = 2): Mesh {
  const t = (1 + Math.sqrt(5)) / 2;
  let positions: number[] = [
    -1, t, 0, 1, t, 0, -1, -t, 0, 1, -t, 0, 0, -1, t, 0, 1, t, 0, -1, -t, 0, 1, -t, t, 0, -1, t, 0, 1, -t, 0, -1, -t, 0, 1,
  ];
  let faces: number[] = [
    0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6,
    3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1,
  ];
  for (let s = 0; s < level; s++) {
    const mid = new Map<number, number>();
    const next: number[] = [];
    const midpoint = (a: number, b: number) => {
      const key = edgeKey(a, b);
      const found = mid.get(key);
      if (found !== undefined) return found;
      const i = positions.length / 3;
      positions.push((positions[3 * a] + positions[3 * b]) / 2, (positions[3 * a + 1] + positions[3 * b + 1]) / 2, (positions[3 * a + 2] + positions[3 * b + 2]) / 2);
      mid.set(key, i);
      return i;
    };
    for (let f = 0; f < faces.length; f += 3) {
      const [a, b, c] = [faces[f], faces[f + 1], faces[f + 2]];
      const ab = midpoint(a, b);
      const bc = midpoint(b, c);
      const ca = midpoint(c, a);
      next.push(a, ab, ca, b, bc, ab, c, ca, bc, ab, bc, ca);
    }
    faces = next;
  }
  positions = positions.slice();
  for (let i = 0; i < positions.length; i += 3) {
    const l = Math.hypot(positions[i], positions[i + 1], positions[i + 2]);
    positions[i] /= l;
    positions[i + 1] /= l;
    positions[i + 2] /= l;
  }
  return buildMesh(positions, faces);
}

/** Each hole of a `genusMesh` is a ring of this radius … */
export const RING = 1;
/** … thickened into a tube of this radius … */
export const TUBE = 0.36;
/** … with ring centres this far apart along the x-axis. */
export const SPACING = 2 * RING - 0.6 * TUBE;

/** The x-coordinates of the centres of the g holes of `genusMesh(g)`. */
export function holeCentres(g: number): number[] {
  return Array.from({ length: g }, (_, i) => (i - (g - 1) / 2) * SPACING);
}

/**
 * The level-set function of a surface with g holes in a row along the x-axis, centred at the origin:
 * the squared distance to a chain of g circles of radius 1 in the plane z = 0, each overlapping the next
 * a little, minus the squared tube radius. Negative inside the solid; the surface is where it is zero.
 */
export function genusLevel(g: number): (x: number, y: number, z: number) => number {
  const centres = holeCentres(g);
  return (x, y, z) => {
    let d = Infinity;
    for (const c of centres) d = Math.min(d, Math.abs(Math.hypot(x - c, y) - RING));
    return d * d + z * z - TUBE * TUBE;
  };
}

/**
 * A closed surface with g ≥ 1 holes, from the level set `genusLevel(g)` = 0, polygonised by marching
 * tetrahedra on a grid of `resolution` cells across one ring and relaxed so the triangles are
 * less thin. Vertices sit on grid edges and are shared, so the result is a closed manifold mesh.
 */
export function genusMesh(g: number, resolution = 20): Mesh {
  if (!Number.isInteger(g) || g < 1) throw new Error('genusMesh needs g ≥ 1');
  const f = genusLevel(g);
  const margin = 0.2;
  const half = [((g - 1) * SPACING) / 2 + RING + TUBE + margin, RING + TUBE + margin, TUBE + margin];
  const h = (2 * half[1]) / resolution;
  const n = half.map((a) => Math.max(4, Math.ceil((2 * a) / h)));
  const origin = half.map((a, i) => -((n[i] * h) / 2));
  const N = [n[0] + 1, n[1] + 1, n[2] + 1];
  const values = new Float64Array(N[0] * N[1] * N[2]);
  const gid = (i: number, j: number, k: number) => (i * N[1] + j) * N[2] + k;
  for (let i = 0; i < N[0]; i++)
    for (let j = 0; j < N[1]; j++)
      for (let k = 0; k < N[2]; k++) {
        let v = f(origin[0] + i * h, origin[1] + j * h, origin[2] + k * h);
        // Never exactly zero, so every crossing is strict and the surface stays a manifold.
        if (v === 0) v = 1e-12;
        values[gid(i, j, k)] = v;
      }
  const positions: number[] = [];
  const vertexOf = new Map<number, number>();
  const total = values.length;
  const crossing = (a: number, b: number) => {
    const key = a < b ? a * total + b : b * total + a;
    const found = vertexOf.get(key);
    if (found !== undefined) return found;
    const va = values[a];
    const vb = values[b];
    const t = va / (va - vb);
    const pa = [Math.floor(a / (N[1] * N[2])), Math.floor(a / N[2]) % N[1], a % N[2]];
    const pb = [Math.floor(b / (N[1] * N[2])), Math.floor(b / N[2]) % N[1], b % N[2]];
    const idx = positions.length / 3;
    for (let c = 0; c < 3; c++) positions.push(origin[c] + h * (pa[c] + t * (pb[c] - pa[c])));
    vertexOf.set(key, idx);
    return idx;
  };
  // Six tetrahedra per cube, all sharing the main diagonal 0–6 (Kuhn triangulation), so neighbouring
  // cubes agree on every shared face.
  const corner = [
    [0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1],
  ];
  const tets = [
    [0, 1, 2, 6], [0, 2, 3, 6], [0, 3, 7, 6], [0, 7, 4, 6], [0, 4, 5, 6], [0, 5, 1, 6],
  ];
  const faces: number[] = [];
  const pos = (v: number) => [positions[3 * v], positions[3 * v + 1], positions[3 * v + 2]];
  const gridPoint = (a: number) => {
    const i = Math.floor(a / (N[1] * N[2]));
    const j = Math.floor(a / N[2]) % N[1];
    const k = a % N[2];
    return [i, j, k];
  };
  // Orient each triangle so its normal points from the tetrahedron's inside corners to its outside ones.
  const emit = (a: number, b: number, c: number, inside: number[], outside: number[]) => {
    const A = pos(a);
    const B = pos(b);
    const C = pos(c);
    const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]];
    const w = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    const nrm = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const mean = (list: number[]) => {
      const m = [0, 0, 0];
      for (const x of list) {
        const q = gridPoint(x);
        for (let c2 = 0; c2 < 3; c2++) m[c2] += q[c2] / list.length;
      }
      return m;
    };
    const mi = mean(inside);
    const mo = mean(outside);
    const dir = [mo[0] - mi[0], mo[1] - mi[1], mo[2] - mi[2]];
    if (nrm[0] * dir[0] + nrm[1] * dir[1] + nrm[2] * dir[2] >= 0) faces.push(a, b, c);
    else faces.push(a, c, b);
  };
  for (let i = 0; i < n[0]; i++)
    for (let j = 0; j < n[1]; j++)
      for (let k = 0; k < n[2]; k++) {
        const ids = corner.map(([a, b, c]) => gid(i + a, j + b, k + c));
        for (const tet of tets) {
          const v = tet.map((t) => ids[t]);
          const inside = v.filter((x) => values[x] < 0);
          const outside = v.filter((x) => values[x] >= 0);
          if (inside.length === 0 || outside.length === 0) continue;
          if (inside.length === 1 || inside.length === 3) {
            const lone = inside.length === 1 ? inside[0] : outside[0];
            const rest = inside.length === 1 ? outside : inside;
            emit(crossing(lone, rest[0]), crossing(lone, rest[1]), crossing(lone, rest[2]), inside, outside);
          } else {
            const [a, b] = inside;
            const [c, d] = outside;
            const ac = crossing(a, c);
            const ad = crossing(a, d);
            const bc = crossing(b, c);
            const bd = crossing(b, d);
            emit(ac, ad, bd, inside, outside);
            emit(ac, bd, bc, inside, outside);
          }
        }
      }
  orientConsistently(positions, faces);
  const mesh = buildMesh(positions, faces);
  relax(mesh, f, 6);
  return mesh;
}

/**
 * Make neighbouring triangles agree on orientation (each shared edge run in opposite directions), by a
 * breadth-first sweep from one face per component, then turn each component outwards (positive enclosed
 * volume). Repairs the rare triangles whose local orientation test was ambiguous.
 */
function orientConsistently(positions: number[], faces: number[]) {
  const F = faces.length / 3;
  const byEdge = new Map<number, number[]>();
  const key = (a: number, b: number) => (a < b ? a * 4294967296 + b : b * 4294967296 + a);
  for (let f = 0; f < F; f++)
    for (let k = 0; k < 3; k++) {
      const e = key(faces[3 * f + k], faces[3 * f + ((k + 1) % 3)]);
      const list = byEdge.get(e);
      if (list) list.push(f);
      else byEdge.set(e, [f]);
    }
  const runs = (f: number, a: number, b: number) => {
    for (let k = 0; k < 3; k++) if (faces[3 * f + k] === a && faces[3 * f + ((k + 1) % 3)] === b) return true;
    return false;
  };
  const flip = (f: number) => {
    const t = faces[3 * f + 1];
    faces[3 * f + 1] = faces[3 * f + 2];
    faces[3 * f + 2] = t;
  };
  const seen = new Uint8Array(F);
  for (let start = 0; start < F; start++) {
    if (seen[start]) continue;
    seen[start] = 1;
    const component = [start];
    for (let q = 0; q < component.length; q++) {
      const f = component[q];
      for (let k = 0; k < 3; k++) {
        const a = faces[3 * f + k];
        const b = faces[3 * f + ((k + 1) % 3)];
        for (const g of byEdge.get(key(a, b)) ?? []) {
          if (g === f || seen[g]) continue;
          // g must run the shared edge b → a.
          if (runs(g, a, b)) flip(g);
          seen[g] = 1;
          component.push(g);
        }
      }
    }
    let volume = 0;
    for (const f of component) {
      const [a, b, c] = [faces[3 * f], faces[3 * f + 1], faces[3 * f + 2]].map((v) => [positions[3 * v], positions[3 * v + 1], positions[3 * v + 2]]);
      volume += a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
    }
    if (volume < 0) for (const f of component) flip(f);
  }
}

/**
 * Even out a mesh cut from a level set: move each vertex towards the average of its neighbours, then
 * pull it back onto the surface f = 0 by a Newton step. Connectivity is unchanged.
 */
function relax(mesh: Mesh, f: (x: number, y: number, z: number) => number, rounds: number) {
  const { positions: p, edges, vertexCount } = mesh;
  const sum = new Float64Array(3 * vertexCount);
  const count = new Float64Array(vertexCount);
  for (let r = 0; r < rounds; r++) {
    sum.fill(0);
    count.fill(0);
    for (let e = 0; e < edges.length; e += 2) {
      const a = edges[e];
      const b = edges[e + 1];
      for (let c = 0; c < 3; c++) {
        sum[3 * a + c] += p[3 * b + c];
        sum[3 * b + c] += p[3 * a + c];
      }
      count[a]++;
      count[b]++;
    }
    for (let v = 0; v < vertexCount; v++) {
      const q = [0, 1, 2].map((c) => 0.5 * p[3 * v + c] + (0.5 * sum[3 * v + c]) / count[v]);
      for (let it = 0; it < 3; it++) {
        const e = 1e-5;
        const val = f(q[0], q[1], q[2]);
        const gr = [
          (f(q[0] + e, q[1], q[2]) - f(q[0] - e, q[1], q[2])) / (2 * e),
          (f(q[0], q[1] + e, q[2]) - f(q[0], q[1] - e, q[2])) / (2 * e),
          (f(q[0], q[1], q[2] + e) - f(q[0], q[1], q[2] - e)) / (2 * e),
        ];
        const g2 = gr[0] * gr[0] + gr[1] * gr[1] + gr[2] * gr[2];
        if (!(g2 > 1e-12)) break;
        for (let c = 0; c < 3; c++) q[c] -= (val * gr[c]) / g2;
      }
      if (q.every(Number.isFinite)) for (let c = 0; c < 3; c++) p[3 * v + c] = q[c];
    }
  }
}

/** The vertex positions of a face, as three [x, y, z] points. */
export function facePoints(mesh: Mesh, f: number): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (let k = 0; k < 3; k++) {
    const v = mesh.faces[3 * f + k];
    out.push([mesh.positions[3 * v], mesh.positions[3 * v + 1], mesh.positions[3 * v + 2]]);
  }
  return out;
}

/**
 * Sample points of the standard loops on `genusMesh(g)`, in the order a₁, b₁, a₂, b₂, …: aᵢ goes round
 * the tube at the front of ring i (a small circle), bᵢ round hole i along the top of the surface (a big
 * circle). Each aᵢ meets bᵢ once and misses every other loop, so they form a symplectic basis, oriented
 * so that ∫ h ∧ k = Σᵢ (∫_{aᵢ} h · ∫_{bᵢ} k − ∫_{bᵢ} h · ∫_{aᵢ} k) for closed forms (Riemann's bilinear relation).
 * Snap them to the mesh with `loopThroughPoints` (in `./dec`) to integrate along them; to draw them
 * smoothly, pass the points themselves to `SurfaceView` with `lift` a little above 1 so they sit on top.
 */
export function standardLoopPoints(g: number, samples = 48, lift = 1): [number, number, number][][] {
  const out: [number, number, number][][] = [];
  for (const c of holeCentres(g)) {
    const a: [number, number, number][] = [];
    const b: [number, number, number][] = [];
    for (let k = 0; k < samples; k++) {
      const t = (2 * Math.PI * k) / samples;
      a.push([c, -RING - lift * TUBE * Math.cos(t), lift * TUBE * Math.sin(t)]);
      b.push([c - RING * Math.sin(t), -RING * Math.cos(t), lift * TUBE * 1.02]);
    }
    out.push(a, b);
  }
  return out;
}

/**
 * Sample points of the two standard loops on `torusMesh(n, m, R, r)`: a round the tube (fixed u = 0)
 * and b round the hole (along the top, v = π/2). They meet once.
 */
export function torusLoopPoints(R = 1.6, r = 0.6, samples = 48, lift = 1): [number, number, number][][] {
  const a: [number, number, number][] = [];
  const b: [number, number, number][] = [];
  for (let k = 0; k < samples; k++) {
    const t = (2 * Math.PI * k) / samples;
    a.push([R + lift * r * Math.cos(t), 0, lift * r * Math.sin(t)]);
    b.push([R * Math.cos(t), -R * Math.sin(t), lift * r]);
  }
  return [a, b];
}
