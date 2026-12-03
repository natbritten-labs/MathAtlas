import { describe, expect, it, vi } from 'vitest';
import { genusMesh, sphereMesh, standardLoopPoints, torusLoopPoints, torusMesh, type Mesh } from '@/lib/hodge/mesh';
import { homologyGenerators, loopThroughPoints, type Loop } from '@/lib/hodge/dec';
import {
  blendPaths,
  classFinder,
  classFinderSteps,
  closureDefect,
  figureEightPoints,
  gluingWord,
  intersectionNumber,
  isZeroClass,
  loopClass,
  loopPath,
  loopThroughVertices,
  piecesInSquare,
  primitiveClass,
  sumPaths,
  torusCrossings,
  treeCotree,
  waistPoints,
  type ClassFinder,
  type P2,
} from '@/lib/hodge/loop-classes';
import { gcd } from '@/lib/hodge/lattice';

vi.setConfig({ testTimeout: 30_000 });

const torus = torusMesh(32, 16);
const g2 = genusMesh(2, 14);
const g3 = genusMesh(3, 12);

function setup(mesh: Mesh, points: [number, number, number][][]): { finder: ClassFinder; standard: Loop[] } {
  const standard = points.map((p) => loopThroughPoints(mesh, p));
  const finder = classFinder(mesh, standard);
  if (!finder) throw new Error('no finder');
  return { finder, standard };
}

const cases: [string, Mesh, number, { finder: ClassFinder; standard: Loop[] }][] = [
  ['torus', torus, 1, setup(torus, torusLoopPoints(1.6, 0.6, 64, 1))],
  ['genus 2', g2, 2, setup(g2, standardLoopPoints(2, 64, 1))],
  ['genus 3', g3, 3, setup(g3, standardLoopPoints(3, 64, 1))],
];

/** Two loops as one closed chain: round the first, then round the second. */
function concatenate(a: Loop, b: Loop): Loop {
  return { vertices: [...a.vertices, ...b.vertices], edges: [...a.edges, ...b.edges], signs: [...a.signs, ...b.signs] };
}

/** A loop's direction reversed. */
function reverse(l: Loop): Loop {
  return { vertices: [...l.vertices].reverse(), edges: [...l.edges].reverse(), signs: [...l.signs].reverse().map((s) => -s) };
}

describe('classes of loops on a mesh', () => {
  it.each(cases)('the standard loops on the %s are the unit vectors', (_, __, g, { finder, standard }) => {
    expect(finder.genus).toBe(g);
    standard.forEach((loop, j) => {
      const c = loopClass(finder, loop);
      expect(c.coefficients).toEqual(standard.map((___, i) => (i === j ? 1 : 0)));
      expect(c.error).toBeLessThan(1e-6);
    });
  });

  it.each(cases)('the forms are closed to rounding on the %s', (_, mesh, __, { finder }) => {
    expect(closureDefect(mesh, finder)).toBeLessThan(1e-12);
  });

  it.each(cases)('every tree–cotree loop on the %s has an integer class, and together they span', (_, mesh, g, { finder }) => {
    const gens = homologyGenerators(mesh);
    expect(gens).toHaveLength(2 * g);
    const rows = gens.map((l) => {
      const c = loopClass(finder, l);
      expect(c.error).toBeLessThan(1e-6);
      return c.coefficients;
    });
    // The classes of the 2g generators span ℤ^2g: their integer matrix has determinant ±1.
    expect(Math.abs(Math.round(determinant(rows)))).toBe(1);
  });

  it.each(cases)('the class of a concatenated loop on the %s is the sum', (_, mesh, __, { finder }) => {
    const gens = homologyGenerators(mesh);
    for (let i = 0; i + 1 < gens.length; i++) {
      const a = gens[i];
      const b = gens[i + 1];
      const ca = loopClass(finder, a).coefficients;
      const cb = loopClass(finder, b).coefficients;
      const sum = loopClass(finder, concatenate(a, b));
      expect(sum.coefficients).toEqual(ca.map((x, k) => x + cb[k]));
      expect(sum.error).toBeLessThan(1e-6);
      const back = loopClass(finder, concatenate(a, reverse(a)));
      expect(isZeroClass(back)).toBe(true);
    }
  });

  it('a figure-of-eight snapped to the genus 2 surface is one edge loop whose class is −b₁ + b₂', () => {
    const { finder } = cases[1][3];
    const loop = loopThroughPoints(g2, figureEightPoints(2)!);
    const c = loopClass(finder, loop);
    expect(c.coefficients).toEqual([0, -1, 0, 1]);
    expect(c.error).toBeLessThan(1e-6);
    // and as a sum: b₂ followed by the reverse of b₁, glued at shared vertices, has the same class
    const { standard } = cases[1][3];
    const chain = concatenate(standard[3], reverse(standard[1]));
    expect(loopClass(finder, chain).coefficients).toEqual(c.coefficients);
  });

  it.each([
    ['genus 2, between holes 1 and 2', g2, 2, 0],
    ['genus 3, between holes 1 and 2', g3, 3, 0],
    ['genus 3, between holes 2 and 3', g3, 3, 1],
  ] as const)('the waist (%s) has class 0', (_, mesh, g, i) => {
    const finder = g === 2 ? cases[1][3].finder : cases[2][3].finder;
    const points = waistPoints(g, i)!;
    const loop = loopThroughPoints(mesh, points);
    expect(loop.vertices.length).toBeGreaterThan(12);
    const c = loopClass(finder, loop);
    expect(isZeroClass(c)).toBe(true);
    expect(c.error).toBeLessThan(1e-6);
  });

  it.each(cases)('contractible loops on the %s have class 0', (_, mesh, __, { finder }) => {
    // round one triangle
    for (const f of [0, 17, Math.floor(mesh.faceCount / 2)]) {
      const tri = loopThroughVertices(mesh, [mesh.faces[3 * f], mesh.faces[3 * f + 1], mesh.faces[3 * f + 2]]);
      expect(tri).not.toBeNull();
      const c = loopClass(finder, tri!);
      expect(isZeroClass(c)).toBe(true);
      expect(c.error).toBeLessThan(1e-6);
    }
    // round a small disc: the ring of neighbours of a vertex, in order
    const v = mesh.faces[0];
    const ring = vertexRing(mesh, v);
    const disc = loopThroughVertices(mesh, ring);
    expect(disc).not.toBeNull();
    expect(isZeroClass(loopClass(finder, disc!))).toBe(true);
  });

  it('on the sphere every loop has the empty class', () => {
    const s = sphereMesh(2);
    const finder = classFinder(s, [])!;
    expect(finder.genus).toBe(0);
    const loop = loopThroughVertices(s, [0, 5, 9, 33])!;
    expect(loopClass(finder, loop)).toEqual({ coefficients: [], raw: [], error: 0 });
  });

  it('the stepwise finder reports progress up to 1 and gives the same classes', () => {
    const standard = cases[0][3].standard;
    const steps = classFinderSteps(torus, standard);
    const seen: number[] = [];
    let r = steps.next();
    while (!r.done) {
      seen.push(r.value);
      r = steps.next();
    }
    expect(seen.length).toBeGreaterThanOrEqual(4);
    expect(seen[seen.length - 1]).toBeCloseTo(1, 12);
    expect(r.value).not.toBeNull();
    expect(loopClass(r.value!, standard[1]).coefficients).toEqual([0, 1]);
  });

  it('refuses the wrong number of standard loops', () => {
    expect(classFinder(torus, [])).toBeNull();
  });

  it('degenerate click loops are null, not errors', () => {
    expect(loopThroughVertices(torus, [])).toBeNull();
    expect(loopThroughVertices(torus, [3])).toBeNull();
    expect(loopThroughVertices(torus, [3, 40])).toBeNull();
    expect(loopThroughVertices(torus, [3, 40, 3])).toBeNull();
    expect(loopThroughVertices(torus, [3, 3, 40, 40])).toBeNull();
  });

  it('waist and figure-of-eight need two holes', () => {
    expect(waistPoints(1)).toBeNull();
    expect(waistPoints(2, 1)).toBeNull();
    expect(figureEightPoints(1)).toBeNull();
    for (const p of [...waistPoints(3, 1)!, ...figureEightPoints(3, 1)!]) expect(p.every(Number.isFinite)).toBe(true);
  });
});

describe('tree and cotree', () => {
  const meshes: [string, Mesh, number][] = [
    ['sphere', sphereMesh(2), 0],
    ['torus', torus, 1],
    ['genus 2', g2, 2],
    ['genus 4', genusMesh(4, 9), 4],
  ];

  it.each(meshes)('on the %s: V − 1 tree edges, F − 1 cotree edges, 2g left over', (_, mesh, g) => {
    const { tree, cotree, cotreeFaces, leftover } = treeCotree(mesh);
    expect(tree).toHaveLength(mesh.vertexCount - 1);
    expect(cotree).toHaveLength(mesh.faceCount - 1);
    expect(cotreeFaces).toHaveLength(mesh.faceCount - 1);
    expect(leftover).toHaveLength(2 * g);
    expect(mesh.edgeCount - (mesh.vertexCount - 1) - (mesh.faceCount - 1)).toBe(2 * g);
    // the three sets are disjoint and cover every edge
    const all = new Set([...tree, ...cotree, ...leftover]);
    expect(all.size).toBe(mesh.edgeCount);
    // the tree spans the vertices without a cycle, the cotree spans the faces without a cycle
    expect(isSpanningTree(mesh.vertexCount, tree.map((e) => [mesh.edges[2 * e], mesh.edges[2 * e + 1]]))).toBe(true);
    expect(isSpanningTree(mesh.faceCount, cotreeFaces)).toBe(true);
  });

  it.each(meshes)('on the %s leftover edge k closes generator loop k and no other', (_, mesh) => {
    const { leftover } = treeCotree(mesh);
    const gens = homologyGenerators(mesh);
    expect(gens).toHaveLength(leftover.length);
    gens.forEach((loop, k) => {
      const inLoop = leftover.filter((e) => loop.edges.includes(e));
      expect(inLoop).toEqual([leftover[k]]);
    });
  });
});

describe('the 4g-gon', () => {
  it.each([1, 2, 3, 4, 5])('the word for g = %i has 4g letters, each once with its inverse', (g) => {
    const word = gluingWord(g);
    expect(word).toHaveLength(4 * g);
    const key = (l: { name: string; index: number }) => `${l.name}${l.index}`;
    const keys = new Set(word.map(key));
    expect(keys.size).toBe(2 * g);
    for (const k of keys) {
      const uses = word.filter((l) => key(l) === k);
      expect(uses).toHaveLength(2);
      expect(uses.filter((l) => l.inverse)).toHaveLength(1);
    }
    expect(word.slice(0, 4).map((l) => `${l.name}${l.inverse ? '⁻¹' : ''}`).join(' ')).toBe('a b a⁻¹ b⁻¹');
  });

  it('the sphere folds a 2-gon: a a⁻¹', () => {
    expect(gluingWord(0).map((l) => l.inverse)).toEqual([false, true]);
  });
});

describe('loops on the flat torus', () => {
  const P: P2 = [0.1234, 0.3141];
  const Q: P2 = [0.5772, 0.0618];
  const R: P2 = [0.2718, 0.8413];

  it('primitive classes and the intersection number', () => {
    expect(primitiveClass(4, -6)).toEqual({ p: 2, q: -3, k: 2 });
    expect(primitiveClass(0, -3)).toEqual({ p: 0, q: -1, k: 3 });
    expect(primitiveClass(0, 0)).toBeNull();
    expect(intersectionNumber([1, 0], [0, 1])).toBe(1);
    expect(intersectionNumber([0, 1], [1, 0])).toBe(-1);
    expect(intersectionNumber([2, 4], [1, 2])).toBe(0);
  });

  it('a primitive straight loop of class (p, q) leaves |p| + |q| pieces in the square', () => {
    for (let p = -5; p <= 5; p++)
      for (let q = -5; q <= 5; q++) {
        if (gcd(p, q) !== 1) continue;
        const pieces = piecesInSquare(loopPath([p, q], P));
        expect(pieces).toHaveLength(Math.abs(p) + Math.abs(q));
        for (const piece of pieces) for (const [x, y] of piece) expect(x >= -1e-12 && x <= 1 + 1e-12 && y >= -1e-12 && y <= 1 + 1e-12).toBe(true);
      }
  });

  it('crossings counted from the pieces equal |m₁n₂ − m₂n₁| for every pair of primitive classes up to 5, and 0 when parallel', () => {
    const prim: P2[] = [];
    for (let m = -5; m <= 5; m++) for (let n = -5; n <= 5; n++) if (gcd(m, n) === 1) prim.push([m, n]);
    for (const c1 of prim)
      for (const c2 of prim) {
        const x = torusCrossings(loopPath(c1, P), loopPath(c2, Q));
        const det = intersectionNumber(c1, c2);
        expect(x.length).toBe(Math.abs(det));
        expect(x.reduce((s, c) => s + c.sign, 0)).toBe(det);
        if (det === 0) expect(x).toHaveLength(0);
      }
  });

  it('a loop traversed k times crosses with multiplicity: the count is still |m₁n₂ − m₂n₁|', () => {
    for (const [c1, c2] of [
      [[2, 0], [0, 1]],
      [[2, 0], [1, 3]],
      [[4, -2], [3, 3]],
      [[0, 5], [-5, 0]],
    ] as [P2, P2][]) {
      const x = torusCrossings(loopPath(c1, P), loopPath(c2, Q));
      expect(x.length).toBe(Math.abs(intersectionNumber(c1, c2)));
    }
  });

  it('bending a loop adds crossings in pairs of opposite sign: the signed count does not change', () => {
    let extra = 0;
    for (const [c1, c2] of [
      [[1, 0], [0, 1]],
      [[1, 2], [3, -1]],
      [[2, 1], [1, 1]],
      [[1, 0], [1, 0]],
      [[1, 1], [-2, -2]],
    ] as [P2, P2][]) {
      for (const amp of [0.05, 0.15, 0.3]) {
        const x = torusCrossings(loopPath(c1, P), loopPath(c2, Q, amp, 3));
        const det = intersectionNumber(c1, c2);
        expect(x.reduce((s, c) => s + c.sign, 0)).toBe(det);
        expect((x.length - Math.abs(det)) % 2).toBe(0);
        extra += x.length - Math.abs(det);
      }
    }
    expect(extra).toBeGreaterThan(0);
  });

  it('the joined loop slides to the straight loop of the sum, staying closed and crossing a third loop the same signed number of times', () => {
    const pairs: [P2, P2][] = [
      [[1, 0], [0, 1]],
      [[2, 1], [-1, 3]],
      [[1, 2], [2, 4]],
      [[1, 1], [-1, -1]],
      [[3, 0], [0, -2]],
    ];
    const third: P2 = [1, -2];
    for (const [c1, c2] of pairs) {
      const meet = torusCrossings(loopPath(c1, P), loopPath(c2, Q))[0]?.point;
      const { joined, straight } = meet ? sumPaths(c1, c2, meet) : sumPaths(c1, c2, P, Q);
      expect(joined).toHaveLength(straight.length);
      const total = [c1[0] + c2[0], c1[1] + c2[1]];
      for (const lambda of [0, 0.37, 0.81, 1]) {
        const path = blendPaths(joined, straight, lambda);
        const first = path[0];
        const last = path[path.length - 1];
        expect(last[0] - first[0]).toBeCloseTo(total[0], 12);
        expect(last[1] - first[1]).toBeCloseTo(total[1], 12);
        const signed = torusCrossings(path, loopPath(third, R)).reduce((s, c) => s + c.sign, 0);
        expect(signed).toBe(intersectionNumber(total as P2, third));
      }
      expect(blendPaths(joined, straight, 1)).toEqual(straight);
    }
  });

  it('the sum of opposite classes straightens to a point', () => {
    const { straight } = sumPaths([1, 2], [-1, -2], P, Q);
    for (const p of straight) expect(p).toEqual(P);
    expect(loopPath([0, 0], P)).toEqual([P, P]);
    expect(torusCrossings(straight, loopPath([1, 0], R))).toHaveLength(0);
  });
});

function determinant(M: number[][]): number {
  const A = M.map((r) => [...r]);
  const n = A.length;
  let det = 1;
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    if (A[p][c] === 0) return 0;
    if (p !== c) {
      [A[p], A[c]] = [A[c], A[p]];
      det = -det;
    }
    det *= A[c][c];
    for (let r = c + 1; r < n; r++) {
      const f = A[r][c] / A[c][c];
      for (let k = c; k < n; k++) A[r][k] -= f * A[c][k];
    }
  }
  return det;
}

function isSpanningTree(n: number, pairs: [number, number][]): boolean {
  if (pairs.length !== n - 1) return false;
  const parent = Array.from({ length: n }, (_, i) => i);
  const find = (x: number): number => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  for (const [a, b] of pairs) {
    const ra = find(a);
    const rb = find(b);
    if (ra === rb) return false;
    parent[ra] = rb;
  }
  return true;
}

/** The neighbours of a vertex in cyclic order round it. */
function vertexRing(mesh: Mesh, v: number): number[] {
  const next = new Map<number, number>();
  for (let f = 0; f < mesh.faceCount; f++)
    for (let k = 0; k < 3; k++)
      if (mesh.faces[3 * f + k] === v) next.set(mesh.faces[3 * f + ((k + 1) % 3)], mesh.faces[3 * f + ((k + 2) % 3)]);
  const start = next.keys().next().value as number;
  const ring = [start];
  for (let u = next.get(start)!; u !== start; u = next.get(u)!) ring.push(u);
  return ring;
}
