/**
 * Level surfaces f(x, y, z) = c by marching tetrahedra. The function is
 * sampled once on a grid; each grid cube is cut into six tetrahedra around
 * its main diagonal (the Kuhn triangulation, which matches up across
 * neighbouring cubes, so the surface has no cracks), and in each tetrahedron
 * the level set is approximated by one triangle or a two-triangle quad whose
 * corners are linearly interpolated along the edges where f − c changes sign.
 */

export interface ScalarGrid {
  /** samples per side minus one: the grid has (n + 1)³ points */
  n: number;
  min: [number, number, number];
  max: [number, number, number];
  /** f at grid point (i, j, k), stored at i + (n + 1)(j + (n + 1)k) */
  values: Float32Array;
}

export interface LevelMesh {
  /** xyz per vertex, three vertices per triangle */
  positions: Float32Array;
  /** unit normals along ∇f (pointing towards larger f) */
  normals: Float32Array;
  triangles: number;
}

/** Sample f on an (n + 1)³ grid over the box. */
export function sampleGrid(
  f: (x: number, y: number, z: number) => number,
  min: [number, number, number],
  max: [number, number, number],
  n: number
): ScalarGrid {
  const m = n + 1;
  const values = new Float32Array(m * m * m);
  for (let k = 0; k < m; k++) {
    const z = min[2] + ((max[2] - min[2]) * k) / n;
    for (let j = 0; j < m; j++) {
      const y = min[1] + ((max[1] - min[1]) * j) / n;
      for (let i = 0; i < m; i++) {
        const x = min[0] + ((max[0] - min[0]) * i) / n;
        const v = f(x, y, z);
        values[i + m * (j + m * k)] = Number.isFinite(v) ? v : v > 0 ? 1e6 : v < 0 ? -1e6 : 1e6;
      }
    }
  }
  return { n, min, max, values };
}

// cube corners as (di, dj, dk)
const CORNERS: [number, number, number][] = [
  [0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0],
  [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1],
];
// six tetrahedra sharing the diagonal 0–6
const TETS: [number, number, number, number][] = [
  [0, 6, 1, 2], [0, 6, 2, 3], [0, 6, 3, 7], [0, 6, 7, 4], [0, 6, 4, 5], [0, 6, 5, 1],
];

/** Growable float buffer, to avoid boxing millions of numbers in JS arrays. */
class FloatBuffer {
  data = new Float32Array(1 << 15);
  length = 0;
  push3(a: number, b: number, c: number) {
    if (this.length + 3 > this.data.length) {
      const next = new Float32Array(this.data.length * 2);
      next.set(this.data);
      this.data = next;
    }
    this.data[this.length++] = a;
    this.data[this.length++] = b;
    this.data[this.length++] = c;
  }
  result() {
    return this.data.slice(0, this.length);
  }
}

/** Triangulate the level set {f = level} of a sampled grid. */
export function marchingTetrahedra(grid: ScalarGrid, level: number): LevelMesh {
  const { n, min, max, values } = grid;
  const m = n + 1;
  const hx = (max[0] - min[0]) / n;
  const hy = (max[1] - min[1]) / n;
  const hz = (max[2] - min[2]) / n;
  const idx = (i: number, j: number, k: number) => i + m * (j + m * k);

  // the gradient at every grid point by central (one-sided at the faces) differences
  const grad = new Float32Array(3 * m * m * m);
  for (let k = 0; k < m; k++)
    for (let j = 0; j < m; j++)
      for (let i = 0; i < m; i++) {
        const p = idx(i, j, k);
        const i0 = Math.max(0, i - 1), i1 = Math.min(n, i + 1);
        const j0 = Math.max(0, j - 1), j1 = Math.min(n, j + 1);
        const k0 = Math.max(0, k - 1), k1 = Math.min(n, k + 1);
        grad[3 * p] = (values[idx(i1, j, k)] - values[idx(i0, j, k)]) / ((i1 - i0) * hx);
        grad[3 * p + 1] = (values[idx(i, j1, k)] - values[idx(i, j0, k)]) / ((j1 - j0) * hy);
        grad[3 * p + 2] = (values[idx(i, j, k1)] - values[idx(i, j, k0)]) / ((k1 - k0) * hz);
      }

  const pos = new FloatBuffer();
  const nor = new FloatBuffer();
  const cv = new Float64Array(8); // f − level at the cube corners
  const cp = new Float64Array(24); // corner positions
  const ci = new Int32Array(8); // corner grid indices
  const ex = new Float64Array(12); // up to four edge points (xyz)
  const en = new Float64Array(12); // and their gradients

  // linear interpolation along edge a–b of the cube, written into slot s
  const edge = (a: number, b: number, s: number) => {
    const t = cv[a] / (cv[a] - cv[b]);
    for (let q = 0; q < 3; q++) {
      ex[3 * s + q] = cp[3 * a + q] + t * (cp[3 * b + q] - cp[3 * a + q]);
      en[3 * s + q] = grad[3 * ci[a] + q] + t * (grad[3 * ci[b] + q] - grad[3 * ci[a] + q]);
    }
  };
  // emit triangle (s0, s1, s2), wound so its face normal agrees with ∇f
  const emit = (s0: number, s1: number, s2: number) => {
    const ux = ex[3 * s1] - ex[3 * s0], uy = ex[3 * s1 + 1] - ex[3 * s0 + 1], uz = ex[3 * s1 + 2] - ex[3 * s0 + 2];
    const vx = ex[3 * s2] - ex[3 * s0], vy = ex[3 * s2 + 1] - ex[3 * s0 + 1], vz = ex[3 * s2 + 2] - ex[3 * s0 + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const gx = en[3 * s0] + en[3 * s1] + en[3 * s2];
    const gy = en[3 * s0 + 1] + en[3 * s1 + 1] + en[3 * s2 + 1];
    const gz = en[3 * s0 + 2] + en[3 * s1 + 2] + en[3 * s2 + 2];
    const order = nx * gx + ny * gy + nz * gz >= 0 ? [s0, s1, s2] : [s0, s2, s1];
    for (const s of order) {
      pos.push3(ex[3 * s], ex[3 * s + 1], ex[3 * s + 2]);
      const l = Math.hypot(en[3 * s], en[3 * s + 1], en[3 * s + 2]) || 1;
      nor.push3(en[3 * s] / l, en[3 * s + 1] / l, en[3 * s + 2] / l);
    }
  };

  const inside: number[] = [];
  const outside: number[] = [];
  for (let k = 0; k < n; k++)
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        // quick reject: all corners on one side
        let below = 0;
        for (let c = 0; c < 8; c++) {
          const [di, dj, dk] = CORNERS[c];
          const g = idx(i + di, j + dj, k + dk);
          ci[c] = g;
          cv[c] = values[g] - level;
          if (cv[c] < 0) below++;
        }
        if (below === 0 || below === 8) continue;
        for (let c = 0; c < 8; c++) {
          const [di, dj, dk] = CORNERS[c];
          cp[3 * c] = min[0] + (i + di) * hx;
          cp[3 * c + 1] = min[1] + (j + dj) * hy;
          cp[3 * c + 2] = min[2] + (k + dk) * hz;
        }
        for (const tet of TETS) {
          inside.length = 0;
          outside.length = 0;
          for (const c of tet) (cv[c] < 0 ? inside : outside).push(c);
          if (inside.length === 0 || inside.length === 4) continue;
          if (inside.length === 1 || inside.length === 3) {
            const lone = inside.length === 1 ? inside[0] : outside[0];
            const rest = inside.length === 1 ? outside : inside;
            edge(lone, rest[0], 0);
            edge(lone, rest[1], 1);
            edge(lone, rest[2], 2);
            emit(0, 1, 2);
          } else {
            const [a, b] = inside;
            const [c, d] = outside;
            // the quad a–c, a–d, b–d, b–c, split along one diagonal
            edge(a, c, 0);
            edge(a, d, 1);
            edge(b, d, 2);
            edge(b, c, 3);
            emit(0, 1, 2);
            emit(0, 2, 3);
          }
        }
      }
  const positions = pos.result();
  return { positions, normals: nor.result(), triangles: positions.length / 9 };
}

/** Total area of a triangle mesh. */
export function meshArea(mesh: LevelMesh): number {
  const p = mesh.positions;
  let area = 0;
  for (let t = 0; t < p.length; t += 9) {
    const ux = p[t + 3] - p[t], uy = p[t + 4] - p[t + 1], uz = p[t + 5] - p[t + 2];
    const vx = p[t + 6] - p[t], vy = p[t + 7] - p[t + 1], vz = p[t + 8] - p[t + 2];
    area += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2;
  }
  return area;
}

/**
 * The volume enclosed by a closed mesh oriented outwards, by the divergence
 * theorem: V = ∑ (p₀ · (p₁ × p₂)) / 6 over the triangles.
 */
export function meshVolume(mesh: LevelMesh): number {
  const p = mesh.positions;
  let vol = 0;
  for (let t = 0; t < p.length; t += 9) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = [p[t], p[t + 1], p[t + 2], p[t + 3], p[t + 4], p[t + 5], p[t + 6], p[t + 7], p[t + 8]];
    vol += (ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx)) / 6;
  }
  return vol;
}
