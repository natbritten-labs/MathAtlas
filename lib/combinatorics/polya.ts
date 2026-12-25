/** Counting up to symmetry: groups given as lists of permutations of the places to be coloured. */
export type Group = readonly (readonly number[])[];

export const rotations = (n: number): number[][] => Array.from({ length: n }, (_, k) => Array.from({ length: n }, (_, i) => (i + k) % n));
/** Turns, and turning over as well. */
export const dihedral = (n: number): number[][] => {
  const all = [...rotations(n), ...rotations(n).map((r) => r.map((_, i) => r[(n - i) % n]))];
  return [...new Map(all.map((p) => [p.join(), p])).values()];
};

/** The 24 turns of a cube as matrices, and what they do to any set of points kept by them. */
export function cubeTurns(): number[][][] {
  const out: number[][][] = [];
  const signs = [-1, 1];
  for (const p of [[0, 1, 2], [1, 2, 0], [2, 0, 1], [0, 2, 1], [2, 1, 0], [1, 0, 2]]) for (const a of signs) for (const b of signs) for (const c of signs) {
    const s = [a, b, c];
    const m = p.map((col, row) => [0, 1, 2].map((k) => (k === col ? s[row] : 0)));
    const det = m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
    if (det === 1) out.push(m);
  }
  return out;
}
const act = (points: readonly (readonly number[])[]): number[][] =>
  cubeTurns().map((m) => points.map((p) => {
    const q = m.map((row) => row.reduce((s, v, k) => s + v * p[k], 0));
    return points.findIndex((r) => r.every((v, k) => v === q[k]));
  }));

/** Centres of the faces of the cube with corners at ±1, in the order +x, −x, +y, −y, +z, −z. */
export const CUBE_FACES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
export const CUBE_CORNERS = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => [x, y, z])));
export const CUBE_EDGES = [-1, 0, 1].flatMap((x) => [-1, 0, 1].flatMap((y) => [-1, 0, 1].map((z) => [x, y, z]))).filter((p) => p.filter((v) => v === 0).length === 1);
export const cubeGroup = (part: 'faces' | 'corners' | 'edges'): number[][] => act({ faces: CUBE_FACES, corners: CUBE_CORNERS, edges: CUBE_EDGES }[part]);

/** Cycle lengths from longest to shortest. */
export function cycleType(p: readonly number[]): number[] {
  const seen = new Set<number>();
  const out: number[] = [];
  p.forEach((_, s) => {
    let len = 0;
    for (let i = s; !seen.has(i); i = p[i]) {
      seen.add(i);
      len++;
    }
    if (len) out.push(len);
  });
  return out.sort((a, b) => b - a);
}

/** Pólya's cycle index, before the division by the size of the group: cycle types and how many symmetries have each. */
export function cycleIndex(g: Group): { type: number[]; count: number }[] {
  const seen = new Map<string, { type: number[]; count: number }>();
  for (const p of g) {
    const type = cycleType(p);
    const known = seen.get(type.join());
    if (known) known.count++;
    else seen.set(type.join(), { type, count: 1 });
  }
  return [...seen.values()].sort((a, b) => b.type.length - a.type.length || a.type[0] - b.type[0]);
}

/** "a_{1}^{2}a_{4}" for the cycle type 4, 1, 1. */
export const typeText = (type: readonly number[]): string =>
  [...new Set(type)].sort((a, b) => a - b).map((l) => {
    const k = type.filter((v) => v === l).length;
    return `a_{${l}}${k > 1 ? `^{${k}}` : ''}`;
  }).join('');

/** The number of colourings with k colours that no symmetry connects. */
export const patternTotal = (g: Group, k: number): bigint => cycleIndex(g).reduce((s, t) => s + BigInt(t.count) * BigInt(k) ** BigInt(t.type.length), BigInt(0)) / BigInt(g.length);

/** Pólya's inventory: for each way to share the places among the colours, how many patterns there are. Keys are the shares joined by commas. */
export function inventory(g: Group, k: number): Map<string, bigint> {
  const total = new Map<string, bigint>();
  for (const { type, count } of cycleIndex(g)) {
    let terms = new Map<string, bigint>([[new Array<number>(k).fill(0).join(), BigInt(1)]]);
    for (const len of type) {
      const next = new Map<string, bigint>();
      for (const [key, v] of terms) {
        const e = key.split(',').map(Number);
        for (let c = 0; c < k; c++) {
          e[c] += len;
          next.set(e.join(), (next.get(e.join()) ?? BigInt(0)) + v);
          e[c] -= len;
        }
      }
      terms = next;
    }
    for (const [key, v] of terms) total.set(key, (total.get(key) ?? BigInt(0)) + v * BigInt(count));
  }
  return new Map([...total].map(([key, v]) => [key, v / BigInt(g.length)]));
}

export const apply = (p: readonly number[], colouring: readonly number[]): number[] => {
  const out = new Array<number>(colouring.length);
  colouring.forEach((c, i) => (out[p[i]] = c));
  return out;
};

/** All colourings that the symmetries make from one. */
export function orbit(g: Group, colouring: readonly number[]): number[][] {
  const seen = new Map<string, number[]>();
  for (const p of g) {
    const c = apply(p, colouring);
    if (!seen.has(c.join())) seen.set(c.join(), c);
  }
  return [...seen.values()];
}

/** One colouring from every pattern with the given shares, up to `most` of them. */
export function patternsWith(g: Group, shares: readonly number[], most = 60): number[][] {
  const n = shares.reduce((a, b) => a + b, 0);
  const seen = new Set<string>();
  const out: number[][] = [];
  const left = [...shares];
  const grow = (c: number[]): boolean => {
    if (c.length === n) {
      if (seen.has(c.join())) return out.length < most;
      for (const o of orbit(g, c)) seen.add(o.join());
      out.push([...c]);
      return out.length < most;
    }
    for (let v = 0; v < left.length; v++) {
      if (!left[v]) continue;
      left[v]--;
      c.push(v);
      const go = grow(c);
      c.pop();
      left[v]++;
      if (!go) return false;
    }
    return true;
  };
  grow([]);
  return out;
}

/* Carbon skeletons. */

type Series = bigint[];
const mul = (a: Series, b: Series, n: number): Series => {
  const out = new Array<bigint>(n + 1).fill(BigInt(0));
  for (let i = 0; i <= n; i++) if (a[i]) for (let j = 0; i + j <= n; j++) out[i + j] += a[i] * b[j];
  return out;
};
const stretch = (a: Series, k: number, n: number): Series => Array.from({ length: n + 1 }, (_, i) => (i % k ? BigInt(0) : (a[i / k] ?? BigInt(0))));

/**
 * Alkyl groups by size: a carbon with three places for smaller groups, counted up to any
 * rearrangement of the three. R = 1 + z (R(z)³ + 3 R(z) R(z²) + 2 R(z³)) / 6.
 */
export function alkylCounts(n: number): bigint[] {
  const R: Series = new Array<bigint>(n + 1).fill(BigInt(0));
  R[0] = BigInt(1);
  for (let m = 1; m <= n; m++) {
    const k = m - 1;
    const cube = mul(mul(R, R, k), R, k)[k];
    const pair = mul(R, stretch(R, 2, k), k)[k];
    R[m] = (cube + BigInt(3) * pair + BigInt(2) * stretch(R, 3, k)[k]) / BigInt(6);
  }
  return R;
}

/**
 * Alkanes CₙH₂ₙ₊₂ by structure (Pólya, 1937): molecules rooted at a carbon, less those rooted at a
 * bond between unlike halves, which leaves each molecule once.
 */
export function alkaneCounts(n: number): bigint[] {
  const R = alkylCounts(n);
  const zR = (k: number) => stretch(R, k, n);
  // Four places round a carbon, up to any rearrangement: cycle index of S₄.
  const [r1, r2, r3, r4] = [zR(1), zR(2), zR(3), zR(4)];
  const r11 = mul(r1, r1, n);
  const atom = r11.map((_, i) => (mul(r11, r11, n)[i] + BigInt(6) * mul(r11, r2, n)[i] + BigInt(3) * mul(r2, r2, n)[i] + BigInt(8) * mul(r1, r3, n)[i] + BigInt(6) * r4[i]) / BigInt(24));
  const A: Series = R.map((v, i) => (i ? v : BigInt(0)));
  const AA = mul(A, A, n);
  const A2 = stretch(A, 2, n);
  // Trees = rooted at an atom − rooted at a bond with unlike ends.
  return R.map((_, i) => (i === 0 ? BigInt(0) : atom[i - 1] - (AA[i] - A2[i]) / BigInt(2)));
}

export type Skeleton = [number, number][];

/** A name shared by exactly the drawings of the same tree. */
export function treeName(size: number, bonds: Skeleton): string {
  const next = Array.from({ length: size }, () => [] as number[]);
  for (const [a, b] of bonds) {
    next[a].push(b);
    next[b].push(a);
  }
  const name = (v: number, from: number): string => `(${next[v].filter((u) => u !== from).map((u) => name(u, v)).sort().join('')})`;
  // Peel leaves until the one or two centres are left.
  let degree = next.map((l) => l.length);
  let left = size;
  let leaves = degree.flatMap((d, i) => (d <= 1 ? [i] : []));
  while (left > 2) {
    left -= leaves.length;
    const fresh: number[] = [];
    degree = [...degree];
    for (const v of leaves) for (const u of next[v]) if (--degree[u] === 1) fresh.push(u);
    leaves = fresh;
  }
  return leaves.map((v) => name(v, -1)).sort()[0];
}

/** Every carbon skeleton with n atoms, each once, by growing smaller ones by one atom. */
export function allSkeletons(n: number): Skeleton[] {
  let now: Skeleton[] = [[]];
  for (let size = 1; size < n; size++) {
    const seen = new Map<string, Skeleton>();
    for (const t of now) {
      const degree = new Array<number>(size).fill(0);
      t.forEach(([a, b]) => (degree[a]++, degree[b]++));
      for (let v = 0; v < size; v++) {
        if (degree[v] >= 4) continue;
        const bigger: Skeleton = [...t, [v, size]];
        const name = treeName(size + 1, bigger);
        if (!seen.has(name)) seen.set(name, bigger);
      }
    }
    now = [...seen.values()];
  }
  return now;
}

/** Places for the atoms of a tree, bonds about 1 long, by pulling every pair towards its distance along the tree. */
export function drawSkeleton(size: number, bonds: Skeleton): [number, number][] {
  const next = Array.from({ length: size }, () => [] as number[]);
  for (const [a, b] of bonds) {
    next[a].push(b);
    next[b].push(a);
  }
  const far = next.map((_, s) => {
    const d = new Array<number>(size).fill(-1);
    d[s] = 0;
    const queue = [s];
    for (const v of queue) for (const u of next[v]) if (d[u] < 0) {
      d[u] = d[v] + 1;
      queue.push(u);
    }
    return d;
  });
  // Start from a fan: each branch gets a share of the angle in proportion to its leaves.
  const middle = far.map((d) => Math.max(...d)).reduce((best, v, i, all) => (v < all[best] ? i : best), 0);
  const at: [number, number][] = Array.from({ length: size }, () => [0, 0]);
  const weight = (v: number, from: number): number => Math.max(1, next[v].filter((u) => u !== from).reduce((s, u) => s + weight(u, v), 0));
  const fan = (v: number, from: number, a0: number, a1: number, depth: number) => {
    const kids = next[v].filter((u) => u !== from);
    const total = kids.reduce((s, u) => s + weight(u, v), 0);
    let a = a0;
    for (const u of kids) {
      const b = a + ((a1 - a0) * weight(u, v)) / total;
      at[u] = [depth * Math.cos((a + b) / 2), depth * Math.sin((a + b) / 2)];
      fan(u, v, a, b, depth + 1);
      a = b;
    }
  };
  fan(middle, -1, 0.3, 0.3 + 2 * Math.PI, 1);
  // Distances a little shorter than along the tree let chains bend as molecules do.
  for (let round = 0; round < 120; round++) for (let v = 0; v < size; v++) {
    let [x, y, w] = [0, 0, 0];
    for (let u = 0; u < size; u++) if (u !== v) {
      const want = far[v][u] === 1 ? 1 : far[v][u] ** 0.9 * 0.93;
      const k = 1 / want ** 2;
      const d = Math.hypot(at[v][0] - at[u][0], at[v][1] - at[u][1]) || 1e-6;
      x += k * (at[u][0] + (want * (at[v][0] - at[u][0])) / d);
      y += k * (at[u][1] + (want * (at[v][1] - at[u][1])) / d);
      w += k;
    }
    if (w) at[v] = [x / w, y / w];
  }
  return at;
}
