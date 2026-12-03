/**
 * Small permutation groups, computed from their generators: elements, a
 * Cayley graph, conjugacy classes, normal subgroups, cosets and quotients.
 *
 * Permutations act on {0, …, k−1} and are stored as arrays p with p[i] the
 * image of i. Products compose left to right: (a·b)[i] = b[a[i]], i.e. apply
 * a first, then b. Cayley graph edges go g → g·s for each generator s.
 */

export type Perm = readonly number[];

function compose(a: Perm, b: Perm): number[] {
  return a.map((x) => b[x]);
}

const keyOf = (p: Perm) => p.join(',');

/** Build a permutation from cycles on `degree` points, e.g. [[0,1,2],[3,4]]. */
export function fromCycles(degree: number, cycles: number[][]): number[] {
  const p = Array.from({ length: degree }, (_, i) => i);
  for (const c of cycles) for (let i = 0; i < c.length; i++) p[c[i]] = c[(i + 1) % c.length];
  return p;
}

/** Cycle notation with points labelled from 1 (or by `labels`), e.g. "(1 2 3)(4 5)". */
export function cycleString(p: Perm, labels?: readonly string[]): string {
  const seen = new Array<boolean>(p.length).fill(false);
  let out = '';
  for (let i = 0; i < p.length; i++) {
    if (seen[i] || p[i] === i) continue;
    const cyc: string[] = [];
    for (let j = i; !seen[j]; j = p[j]) {
      seen[j] = true;
      cyc.push(labels ? labels[j] : String(j + 1));
    }
    out += `(${cyc.join(' ')})`;
  }
  return out || 'e';
}

export interface FiniteGroup {
  elements: number[][];
  /** Index 0 is always the identity. */
  identity: 0;
  /** mul[i][j] = index of elements[i]·elements[j]. */
  mul: Int32Array[];
  inv: Int32Array;
  /** Generator indices into `elements`. */
  generators: number[];
  order: number;
}

/** Breadth-first closure of the generators. */
export function generateGroup(gens: Perm[]): FiniteGroup {
  const degree = gens[0].length;
  const id = Array.from({ length: degree }, (_, i) => i);
  const elements: number[][] = [id];
  const index = new Map<string, number>([[keyOf(id), 0]]);
  for (let head = 0; head < elements.length; head++) {
    for (const s of gens) {
      const h = compose(elements[head], s);
      const k = keyOf(h);
      if (!index.has(k)) {
        index.set(k, elements.length);
        elements.push(h);
      }
    }
  }
  const n = elements.length;
  const mul = elements.map((a) => {
    const row = new Int32Array(n);
    elements.forEach((b, j) => (row[j] = index.get(keyOf(compose(a, b)))!));
    return row;
  });
  const inv = new Int32Array(n);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (mul[i][j] === 0) inv[i] = j;
  return {
    elements,
    identity: 0,
    mul,
    inv,
    generators: gens.map((s) => index.get(keyOf(s))!),
    order: n,
  };
}

export function elementOrder(G: FiniteGroup, g: number): number {
  let k = 1;
  for (let x = g; x !== 0; x = G.mul[x][g]) k++;
  return k;
}

export function isAbelian(G: FiniteGroup): boolean {
  for (let i = 0; i < G.order; i++)
    for (let j = i + 1; j < G.order; j++) if (G.mul[i][j] !== G.mul[j][i]) return false;
  return true;
}

/** Conjugacy classes, identity class first, then by element order and size. */
export function conjugacyClasses(G: FiniteGroup): number[][] {
  const classOf = new Int32Array(G.order).fill(-1);
  const classes: number[][] = [];
  for (let g = 0; g < G.order; g++) {
    if (classOf[g] >= 0) continue;
    const cls = new Set<number>();
    for (let h = 0; h < G.order; h++) cls.add(G.mul[G.mul[G.inv[h]][g]][h]);
    const members = [...cls].sort((a, b) => a - b);
    members.forEach((m) => (classOf[m] = classes.length));
    classes.push(members);
  }
  return classes.sort(
    (a, b) =>
      elementOrder(G, a[0]) - elementOrder(G, b[0]) || a.length - b.length || a[0] - b[0],
  );
}

/** Smallest subgroup containing `set` (as a sorted list of indices). */
function subgroupGeneratedBy(G: FiniteGroup, set: Iterable<number>): number[] {
  const gens = [...set];
  const inH = new Uint8Array(G.order);
  const H = [0];
  inH[0] = 1;
  for (let head = 0; head < H.length; head++) {
    for (const s of gens) {
      const h = G.mul[H[head]][s];
      if (!inH[h]) {
        inH[h] = 1;
        H.push(h);
      }
    }
  }
  return H.sort((a, b) => a - b);
}

/** Is this set of indices closed under multiplication (so, in a finite group, a subgroup)? */
export function isClosed(G: FiniteGroup, set: readonly number[]): boolean {
  if (!set.includes(0)) return false;
  const inS = new Uint8Array(G.order);
  set.forEach((s) => (inS[s] = 1));
  for (const a of set) for (const b of set) if (!inS[G.mul[a][b]]) return false;
  return true;
}

export interface NormalSubgroup {
  elements: number[];
  /** Indices into the class list: a normal subgroup is a union of classes. */
  classes: number[];
}

/**
 * All normal subgroups. Each is a union of conjugacy classes, and the
 * normal subgroups are exactly the joins of normal closures of single
 * classes, so we close that set under products.
 */
export function normalSubgroups(G: FiniteGroup, classes: number[][]): NormalSubgroup[] {
  const classOf = new Int32Array(G.order);
  classes.forEach((c, i) => c.forEach((g) => (classOf[g] = i)));
  const toKey = (els: number[]) => els.join(',');
  const found = new Map<string, number[]>();
  const add = (els: number[]) => {
    const k = toKey(els);
    if (found.has(k)) return false;
    found.set(k, els);
    return true;
  };
  add([0]);
  for (const c of classes) add(subgroupGeneratedBy(G, c));
  let grew = true;
  while (grew) {
    grew = false;
    const list = [...found.values()];
    for (let i = 0; i < list.length; i++)
      for (let j = i + 1; j < list.length; j++)
        if (add(subgroupGeneratedBy(G, [...list[i], ...list[j]]))) grew = true;
  }
  return [...found.values()]
    .sort((a, b) => a.length - b.length)
    .map((els) => ({
      elements: els,
      classes: [...new Set(els.map((g) => classOf[g]))].sort((a, b) => a - b),
    }));
}

/** coset[g] = index of the coset gN. For normal N, left and right cosets agree. */
export function cosetIndex(G: FiniteGroup, N: readonly number[]): Int32Array {
  const coset = new Int32Array(G.order).fill(-1);
  let k = 0;
  for (let g = 0; g < G.order; g++) {
    if (coset[g] >= 0) continue;
    for (const n of N) coset[G.mul[g][n]] = k;
    k++;
  }
  return coset;
}

export interface Quotient {
  order: number;
  /** For each coset, its multiplication row. */
  mul: number[][];
  /** Image of each generator of G. */
  generators: number[];
}

export function quotientGroup(G: FiniteGroup, N: readonly number[]): Quotient {
  const coset = cosetIndex(G, N);
  const order = G.order / N.length;
  const rep = new Array<number>(order);
  for (let g = G.order - 1; g >= 0; g--) rep[coset[g]] = g;
  const mul = rep.map((a) => rep.map((b) => coset[G.mul[a][b]]));
  return { order, mul, generators: G.generators.map((s) => coset[s]) };
}

/** Name a small group from its order and element orders. Reliable for order ≤ 15. */
export function identifySmallGroup(Q: { order: number; mul: number[][] }): string {
  const n = Q.order;
  if (n === 1) return 'the trivial group';
  const orders = Q.mul.map((_, g) => {
    let k = 1;
    for (let x = g; x !== 0; x = Q.mul[x][g]) k++;
    return k;
  });
  const maxOrd = Math.max(...orders);
  let abelian = true;
  for (let i = 0; i < n && abelian; i++)
    for (let j = 0; j < n; j++) if (Q.mul[i][j] !== Q.mul[j][i]) abelian = false;
  if (maxOrd === n) return `Z${toSub(n)}`;
  if (abelian) {
    if (n === 4) return 'V₄';
    if (n === 8) return maxOrd === 4 ? 'Z₄ × Z₂' : 'Z₂ × Z₂ × Z₂';
    if (n === 9) return 'Z₃ × Z₃';
    if (n === 12) return 'Z₆ × Z₂';
    return `an abelian group of order ${n}`;
  }
  const involutions = orders.filter((o) => o === 2).length;
  if (n === 6) return 'S₃';
  if (n === 8) return involutions === 1 ? 'Q₈' : 'D₄';
  if (n === 10) return 'D₅';
  if (n === 12) {
    if (maxOrd === 3) return 'A₄';
    if (involutions === 7) return 'D₆';
    return 'Z₃ ⋊ Z₄';
  }
  if (n === 24 && maxOrd === 4 && involutions === 9) return 'S₄';
  if (n === 60 && maxOrd === 5) return 'A₅';
  return `a group of order ${n}`;
}

const SUB = '₀₁₂₃₄₅₆₇₈₉';
function toSub(k: number) {
  return String(k)
    .split('')
    .map((c) => SUB[Number(c)])
    .join('');
}

/** Deterministic PRNG for layouts. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * A 3D layout of a graph by stress majorization: place nodes so that
 * Euclidean distances match graph distances, weighting near pairs most.
 * Polyhedral Cayley graphs come out as their polyhedra (A₅ with generators
 * of orders 2 and 5 relaxes into a buckyball). Scaled to the given radius.
 */
export function stressLayout3D(
  nodeCount: number,
  edges: readonly (readonly [number, number])[],
  { iterations = 300, seed = 7, radius = 3 } = {},
): Float32Array {
  const n = nodeCount;
  const pos = new Float32Array(n * 3);
  if (n <= 1) return pos;
  const adj: number[][] = Array.from({ length: n }, () => []);
  for (const [a, b] of edges) {
    if (a === b) continue;
    adj[a].push(b);
    adj[b].push(a);
  }
  // All-pairs graph distances by BFS.
  const dist = new Float32Array(n * n).fill(-1);
  for (let s = 0; s < n; s++) {
    const queue = [s];
    dist[s * n + s] = 0;
    for (let h = 0; h < queue.length; h++) {
      const u = queue[h];
      for (const w of adj[u]) {
        if (dist[s * n + w] < 0) {
          dist[s * n + w] = dist[s * n + u] + 1;
          queue.push(w);
        }
      }
    }
  }
  let maxD = 1;
  for (let i = 0; i < n * n; i++) {
    if (dist[i] < 0) dist[i] = 1; // disconnected (should not happen)
    maxD = Math.max(maxD, dist[i]);
  }
  const rand = mulberry32(seed);
  for (let i = 0; i < n * 3; i++) pos[i] = (rand() - 0.5) * maxD;
  for (let it = 0; it < iterations; it++) {
    for (let i = 0; i < n; i++) {
      let x = 0, y = 0, z = 0, wsum = 0;
      for (let j = 0; j < n; j++) {
        if (i === j) continue;
        const d = dist[i * n + j];
        const w = 1 / (d * d);
        const dx = pos[3 * i] - pos[3 * j];
        const dy = pos[3 * i + 1] - pos[3 * j + 1];
        const dz = pos[3 * i + 2] - pos[3 * j + 2];
        const len = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-9;
        x += w * (pos[3 * j] + (d * dx) / len);
        y += w * (pos[3 * j + 1] + (d * dy) / len);
        z += w * (pos[3 * j + 2] + (d * dz) / len);
        wsum += w;
      }
      pos[3 * i] = x / wsum;
      pos[3 * i + 1] = y / wsum;
      pos[3 * i + 2] = z / wsum;
    }
  }
  // Center and scale.
  const c = [0, 0, 0];
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) c[k] += pos[3 * i + k] / n;
  let r = 0;
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) pos[3 * i + k] -= c[k];
    r = Math.max(r, Math.hypot(pos[3 * i], pos[3 * i + 1], pos[3 * i + 2]));
  }
  const s = r > 0 ? radius / r : 1;
  for (let i = 0; i < pos.length; i++) pos[i] *= s;
  return pos;
}

/** Undirected Cayley graph edges for a group given by a multiplication table. */
export function cayleyEdges(
  mul: ArrayLike<ArrayLike<number>>,
  generators: readonly number[],
): { from: number; to: number; gen: number }[] {
  const seen = new Set<string>();
  const out: { from: number; to: number; gen: number }[] = [];
  const n = mul.length;
  generators.forEach((s, gi) => {
    if (s === 0) return;
    for (let g = 0; g < n; g++) {
      const h = mul[g][s];
      const k = `${gi}:${Math.min(g, h)}-${Math.max(g, h)}`;
      if (seen.has(k)) continue;
      seen.add(k);
      out.push({ from: g, to: h, gen: gi });
    }
  });
  return out;
}

export interface GroupPreset {
  id: string;
  name: string;
  /** Plain text name for aria labels and narration. */
  blurb: string;
  generators: Perm[];
  /** Labels for the generators, shown on the edge legend. */
  generatorNames: string[];
  /** Names of the points being permuted, if not 1, 2, 3, … */
  pointLabels?: string[];
}

const PSL27_POINTS = 8; // projective line over F7: 0..6 and ∞ = 7
function psl27(map: (z: number | 'inf') => number | 'inf'): number[] {
  const toIdx = (z: number | 'inf') => (z === 'inf' ? 7 : z);
  return Array.from({ length: PSL27_POINTS }, (_, i) => toIdx(map(i === 7 ? 'inf' : i)));
}
const inv7 = (z: number) => [0, 1, 4, 5, 2, 3, 6][z];

/**
 * Preset groups with generators chosen to give readable Cayley graphs:
 * A₄ with orders (3, 2) gives the truncated tetrahedron, S₄ with (2, 4)
 * the truncated octahedron, and A₅ with (2, 5) the buckyball.
 */
export const GROUP_PRESETS: GroupPreset[] = [
  {
    id: 'Z5',
    name: 'Z₅',
    blurb: 'Cyclic group of prime order 5',
    generators: [fromCycles(5, [[0, 1, 2, 3, 4]])],
    generatorNames: ['rotate by one step'],
  },
  {
    id: 'Z6',
    name: 'Z₆',
    blurb: 'Cyclic group of order 6',
    generators: [fromCycles(6, [[0, 1, 2, 3, 4, 5]])],
    generatorNames: ['rotate by one step'],
  },
  {
    id: 'S3',
    name: 'S₃',
    blurb: 'Symmetric group on 3 points',
    generators: [fromCycles(3, [[0, 1, 2]]), fromCycles(3, [[0, 1]])],
    generatorNames: ['(1 2 3)', '(1 2)'],
  },
  {
    id: 'D4',
    name: 'D₄',
    blurb: 'Symmetries of a square',
    generators: [fromCycles(4, [[0, 1, 2, 3]]), fromCycles(4, [[1, 3]])],
    generatorNames: ['quarter turn', 'reflection'],
  },
  {
    id: 'Q8',
    name: 'Q₈',
    blurb: 'Quaternion group',
    generators: [
      fromCycles(8, [
        [0, 1, 2, 3],
        [4, 5, 6, 7],
      ]),
      fromCycles(8, [
        [0, 4, 2, 6],
        [1, 7, 3, 5],
      ]),
    ],
    generatorNames: ['i', 'j'],
  },
  {
    id: 'A4',
    name: 'A₄',
    blurb: 'Even permutations of 4 points',
    generators: [fromCycles(4, [[0, 1, 2]]), fromCycles(4, [[0, 1], [2, 3]])],
    generatorNames: ['(1 2 3)', '(1 2)(3 4)'],
  },
  {
    id: 'S4',
    name: 'S₄',
    blurb: 'Symmetric group on 4 points',
    generators: [fromCycles(4, [[0, 1]]), fromCycles(4, [[0, 1, 2, 3]])],
    generatorNames: ['(1 2)', '(1 2 3 4)'],
  },
  {
    id: 'A5',
    name: 'A₅',
    blurb: 'Even permutations of 5 points',
    generators: [fromCycles(5, [[0, 1], [2, 3]]), fromCycles(5, [[0, 1, 2, 3, 4]])],
    generatorNames: ['(1 2)(3 4)', '(1 2 3 4 5)'],
  },
  {
    id: 'PSL27',
    name: 'PSL(2,7)',
    blurb: 'Projective special linear group PSL(2, 7) acting on the 8 points of the projective line over F₇',
    generators: [
      // z ↦ −1/z (order 2) and z ↦ −1/(z+1) (order 3)
      psl27((z) => (z === 'inf' ? 0 : z === 0 ? 'inf' : (7 - inv7(z)) % 7)),
      psl27((z) => {
        if (z === 'inf') return 0;
        const w = (z + 1) % 7;
        return w === 0 ? 'inf' : (7 - inv7(w)) % 7;
      }),
    ],
    generatorNames: ['z ↦ −1/z', 'z ↦ −1/(z+1)'],
    pointLabels: ['0', '1', '2', '3', '4', '5', '6', '∞'],
  },
];
