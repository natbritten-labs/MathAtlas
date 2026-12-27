import { describe, expect, it } from 'vitest';
import { bettiModulo, boundarySquaredIsZero, cohomologyFrom, dualComplex, eulerOf, groupName, homology, invariants, lensComplex, loopClasses, product, projectiveComplex, quotient, rankModulo, smith, sphereComplex, standard, suspend, wedge, withCoefficients, wordComplex, type ChainComplex, type Column } from '@/lib/algebraic-topology/algebra';
import { complexOf, gluedSquare, homologyOf, SMALL } from '@/lib/algebraic-topology/simplicial';
import { canon, cellKey, cut, findHoles, put, READY, readyShape, SIZE, type Cell, type RoomKind } from '@/lib/algebraic-topology/rooms';
import { random } from '@/lib/polytopes/vec';

const names = (c: ChainComplex) => homology(c).map(groupName);
const times = (a: number[][], b: number[][]) => a.map((r) => b[0].map((_, j) => r.reduce((s, v, k) => s + v * b[k][j], 0)));
const det = (m: number[][]): number => (m.length === 1 ? m[0][0] : m[0].reduce((s, v, j) => s + (j % 2 ? -v : v) * (v ? det(m.slice(1).map((r) => r.filter((_, k) => k !== j))) : 0), 0));

describe('Smith normal form', () => {
  it('finds the changes of basis, with divisors in order', () => {
    const rnd = random(5);
    for (let t = 0; t < 60; t++) {
      const [r, c] = [1 + Math.floor(rnd() * 5), 1 + Math.floor(rnd() * 5)];
      const m = Array.from({ length: r }, () => Array.from({ length: c }, () => Math.floor(rnd() * 13) - 6));
      const s = smith(m);
      const d = times(times(s.left, m), s.right);
      d.forEach((row, i) => row.forEach((v, j) => expect(v + 0).toBe(i === j ? (s.diagonal[i] ?? 0) : 0)));
      expect(Math.abs(det(s.left))).toBe(1);
      expect(Math.abs(det(s.right))).toBe(1);
      s.diagonal.forEach((v, i) => i && expect(v % s.diagonal[i - 1]).toBe(0));
    }
  });
  it('agrees with the sparse version and with ranks modulo a large prime', () => {
    const rnd = random(9);
    for (let t = 0; t < 40; t++) {
      const m = Array.from({ length: 7 }, () => Array.from({ length: 6 }, () => (rnd() < 0.5 ? 0 : Math.floor(rnd() * 7) - 3)));
      const cols = m[0].map((_, j): Column => new Map(m.map((r, i): [number, number] => [i, r[j]]).filter(([, v]) => v)));
      const a = invariants(cols);
      expect(a.rank).toBe(smith(m).diagonal.length);
      expect(a.torsion).toEqual(smith(m).diagonal.filter((v) => v > 1));
      const big = 10007;
      expect(rankModulo(cols, big)).toBe(a.rank - a.torsion.filter((v) => v % big === 0).length);
    }
  });
});

describe('integer homology of known spaces', () => {
  it('small triangulations', () => {
    expect(names(complexOf(SMALL.sphere))).toEqual(['ℤ', '0', 'ℤ']);
    expect(names(complexOf(SMALL.torus))).toEqual(['ℤ', 'ℤ²', 'ℤ']);
    expect(complexOf(SMALL.torus).sizes).toEqual([7, 21, 14]);
    expect(names(complexOf(SMALL.projective))).toEqual(['ℤ', 'ℤ/2', '0']);
    expect(complexOf(SMALL.projective).sizes).toEqual([6, 15, 10]);
    expect(names(complexOf(SMALL.mobius))).toEqual(['ℤ', 'ℤ', '0']);
  });
  it('glued squares', () => {
    expect(names(complexOf(gluedSquare(4, 'straight', 'straight')))).toEqual(['ℤ', 'ℤ²', 'ℤ']);
    expect(names(complexOf(gluedSquare(4, 'flipped', 'straight')))).toEqual(['ℤ', 'ℤ ⊕ ℤ/2', '0']);
    expect(names(complexOf(gluedSquare(5, 'flipped', 'flipped')))).toEqual(['ℤ', 'ℤ/2', '0']);
    expect(names(complexOf(gluedSquare(4, 'flipped', 'open')))).toEqual(['ℤ', 'ℤ', '0']);
    expect(names(complexOf(gluedSquare(4, 'straight', 'open')))).toEqual(['ℤ', 'ℤ', '0']);
  });
  it('cell complexes, products, joins and suspensions', () => {
    const circle = sphereComplex(1);
    const plane = projectiveComplex(2);
    expect(names(lensComplex(5))).toEqual(['ℤ', 'ℤ/5', '0', 'ℤ']);
    expect(names(projectiveComplex(3))).toEqual(['ℤ', 'ℤ/2', '0', 'ℤ']);
    expect(names(projectiveComplex(4))).toEqual(['ℤ', 'ℤ/2', '0', 'ℤ/2', '0']);
    expect(names(product(circle, circle))).toEqual(['ℤ', 'ℤ²', 'ℤ']);
    expect(names(product(plane, plane))).toEqual(['ℤ', 'ℤ/2 ⊕ ℤ/2', 'ℤ/2', 'ℤ/2', '0']);
    expect(names(wedge(sphereComplex(2), wedge(circle, circle)))).toEqual(['ℤ', 'ℤ²', 'ℤ']);
    expect(names(suspend(plane))).toEqual(['ℤ', '0', 'ℤ/2', '0']);
    expect(names(suspend(circle))).toEqual(['ℤ', '0', 'ℤ']);
    expect(names(wordComplex(2, [[1, 1, 1, 1], [2, 2, 2, 2, 2, 2]]))).toEqual(['ℤ', 'ℤ/2 ⊕ ℤ/12', '0']);
    for (const c of [product(plane, lensComplex(3)), wedge(plane, circle), suspend(suspend(plane)), product(product(circle, plane), circle)]) expect(boundarySquaredIsZero(c)).toBe(true);
  });
  it('gives the same answer by other routes for random complexes', () => {
    const rnd = random(21);
    for (let t = 0; t < 40; t++) {
      const n = 7;
      const facets = Array.from({ length: 8 + Math.floor(rnd() * 14) }, () => {
        const s = new Set<number>();
        const size = 2 + Math.floor(rnd() * 3);
        while (s.size < size) s.add(Math.floor(rnd() * n));
        return [...s];
      });
      const c = complexOf(facets);
      expect(boundarySquaredIsZero(c)).toBe(true);
      const h = homology(c);
      expect(eulerOf(h.map((g) => g.rank))).toBe(eulerOf(c.sizes));
      for (const p of [2, 3, 5]) expect(withCoefficients(h, p).map((g) => g.torsion.length)).toEqual(bettiModulo(c, p));
      // Cohomology from the transposed matrices, against the rule that torsion moves up by one.
      expect(homology(dualComplex(c)).reverse().map(groupName)).toEqual(cohomologyFrom(h).map(groupName));
    }
  });
  it('puts cyclic groups in standard form', () => {
    expect(groupName(standard(1, [4, 6]))).toBe('ℤ ⊕ ℤ/2 ⊕ ℤ/12');
    expect(groupName(standard(0, [2, 3, 5]))).toBe('ℤ/30');
  });
});

describe('places in a quotient', () => {
  it('respects every relation and generates', () => {
    const rnd = random(3);
    for (let t = 0; t < 50; t++) {
      const n = 6;
      const rel = Array.from({ length: 4 }, (): Column => new Map(Array.from({ length: n }, (_, i): [number, number] => [i, Math.floor(rnd() * 5) - 2]).filter(([, v]) => v)));
      const q = quotient(n, rel);
      for (const r of rel) {
        const v = new Array(q.rank + q.torsion.length).fill(0);
        for (const [i, k] of r) q.places[i].forEach((x, j) => (v[j] += k * x));
        v.forEach((x, j) => expect(Math.abs(j < q.rank ? x : x % q.torsion[j - q.rank])).toBe(0));
      }
      const inv = invariants(rel);
      expect(q.rank).toBe(n - inv.rank);
      expect(q.torsion).toEqual(inv.torsion);
      const span = invariants([...q.places.map((p): Column => new Map(p.map((v, i): [number, number] => [i, v]).filter(([, v]) => v))), ...q.torsion.map((o, i): Column => new Map([[q.rank + i, o]]))]);
      expect(span).toEqual({ rank: q.rank + q.torsion.length, torsion: [] });
    }
  });
});

describe('rooms', () => {
  const of = (id: string) => {
    const { room, shape } = readyShape(id);
    return findHoles(room, shape);
  };
  it('knows the ready-made shapes', () => {
    const g = (id: string) => of(id).groups.map(groupName);
    expect(g('doughnut')).toEqual(['ℤ', 'ℤ', '0', '0']);
    expect(g('shell')).toEqual(['ℤ', '0', 'ℤ', '0']);
    expect(g('torus')).toEqual(['ℤ', 'ℤ²', 'ℤ', '0']);
    expect(g('klein')).toEqual(['ℤ', 'ℤ ⊕ ℤ/2', '0', '0']);
    expect(g('projective')).toEqual(['ℤ', 'ℤ/2', '0', '0']);
    expect(g('whole')).toEqual(['ℤ', 'ℤ² ⊕ ℤ/2', 'ℤ ⊕ ℤ/2', '0']);
    const [a, b, c, d] = g('house');
    expect([a, c, d]).toEqual(['ℤ', 'ℤ', '0']);
    // The door reaches the open ground, so with the two windows there are three ways in: two loops.
    expect(b).toBe('ℤ²');
  });
  it('whole rooms are the closed spaces they should be', () => {
    const all: Cell[] = [];
    for (let x = 1; x < 6; x += 2) for (let y = 1; y < 6; y += 2) for (let z = 1; z < 6; z += 2) all.push([x, y, z]);
    const g = (kind: RoomKind) => findHoles({ n: 3, kind }, put({ n: 3, kind }, new Set(), all)).groups.map(groupName);
    expect(g('plain')).toEqual(['ℤ', '0', '0', '0']);
    expect(g('doughnut')).toEqual(['ℤ', 'ℤ³', 'ℤ³', 'ℤ']);
    expect(g('antipodal')).toEqual(['ℤ', 'ℤ/2', '0', 'ℤ']);
  });
  it('loops close, are independent, and torsion loops bound when run twice', () => {
    for (const { id } of READY) {
      const f = of(id);
      for (const l of f.loops) {
        const sum: Column = new Map();
        for (const [e, s] of l.edges) for (const [v, x] of f.complex.d[1][e]) sum.set(v, (sum.get(v) ?? 0) + s * x);
        expect([...sum.values()].every((v) => v === 0)).toBe(true);
      }
      expect(f.loops.length).toBe(f.groups[1].rank + f.groups[1].torsion.length);
      expect(f.hollows.length).toBe(f.groups[2].rank);
    }
    expect(of('projective').loops[0].order).toBe(2);
    expect(of('klein').loops.map((l) => l.order).sort()).toEqual([0, 2]);
  });
  it('draws what it counts in random shapes: loops for the free part, torsion loops for the rest, closed walls', () => {
    const rnd = random(5);
    let twisted = 0;
    for (const kind of ['plain', 'doughnut', 'mirror', 'antipodal'] as RoomKind[]) for (let t = 0; t < 60; t++) {
      const n = 3 + (t % 2);
      const room = { n, kind };
      const m = 2 * n + 1;
      // Tiles, blocks and sticks thrown in, so that pieces touch along edges and corners or not at all.
      const cells = Array.from({ length: 4 + Math.floor(rnd() * 14 * n) }, (): Cell => [Math.floor(rnd() * m), Math.floor(rnd() * m), Math.floor(rnd() * m)]);
      // Half the time they are thrown on a floor, some of which is then cut away.
      const floor = Array.from({ length: t % 4 < 2 ? n * n : 0 }, (_, i): Cell => [2 * (i % n) + 1, 2 * Math.floor(i / n) + 1, 2 * Math.floor(n / 2)]);
      const laid = put(room, new Set(), [...floor, ...(floor.length ? cells.slice(0, t % 9) : cells)]);
      const f = findHoles(room, cut(room, laid, floor.length ? cells.slice(20, 20 + (t % 3)) : []));
      const { rank, torsion } = f.groups[1];
      if (kind === 'plain') expect(torsion).toEqual([]);
      twisted += torsion.length ? 1 : 0;
      for (const l of f.loops) {
        const sum: Column = new Map();
        for (const [e, s] of l.edges) for (const [v, x] of f.complex.d[1][e]) sum.set(v, (sum.get(v) ?? 0) + s * x);
        expect([...sum.values()].every((v) => v === 0)).toBe(true);
      }
      const free = f.loops.filter((l) => !l.order);
      expect(free.length, `${kind} ${t}`).toBe(rank);
      expect(f.loops.length - free.length, `${kind} ${t}`).toBe(torsion.length);
      // Filling every loop with a disc has to kill the whole group.
      const filled = quotient(rank + torsion.length, [...torsion.map((o, i): Column => new Map([[rank + i, o]])), ...f.loops.map((l): Column => new Map(l.place.map((v, i): [number, number] => [i, v]).filter(([, v]) => v)))]);
      expect(filled.rank + filled.torsion.length, `${kind} ${t}`).toBe(0);
      expect(f.hollows.length, `${kind} ${t} ${f.groups.map(groupName)}`).toBe(f.groups[2].rank);
      for (const p of [2, 3, 5]) expect(withCoefficients(f.groups, p).map((g) => g.torsion.length)).toEqual(bettiModulo(f.complex, p));
    }
    expect(twisted).toBeGreaterThan(10);
  });
  it('finds a loop of order three in the doughnut room, outside a tunnel that goes round three times', () => {
    const room = { n: 6, kind: 'doughnut' as RoomKind };
    const block = ([x, y, z]: readonly number[]): Cell => [2 * x + 1, 2 * y + 1, 2 * z + 1];
    const all = Array.from({ length: 216 }, (_, i) => block([Math.floor(i / 36), Math.floor(i / 6) % 6, i % 6]));
    const tunnel = [[0, 0, 0], [1, 0, 0], [2, 0, 0], [3, 0, 0], [3, 1, 0], [3, 2, 0], [4, 2, 0], [5, 2, 0], [0, 2, 0], [1, 2, 0], [1, 2, 1], [1, 2, 2], [2, 2, 2], [3, 2, 2], [4, 2, 2], [5, 2, 2], [5, 2, 3], [5, 2, 4], [0, 2, 4], [1, 2, 4], [2, 2, 4], [3, 2, 4], [3, 1, 4], [3, 0, 4], [4, 0, 4], [5, 0, 4], [5, 0, 3], [5, 0, 2], [5, 0, 1], [5, 0, 0]];
    const f = findHoles(room, cut(room, put(room, new Set(), all), tunnel.map(block)));
    expect(groupName(f.groups[1])).toBe('ℤ³ ⊕ ℤ/3');
    expect(f.loops.map((l) => l.order).sort()).toEqual([0, 0, 0, 3]);
    expect(f.hollows.length).toBe(f.groups[2].rank);
  });
  it('cutting and gluing at random keeps a true complex', () => {
    const rnd = random(77);
    for (const kind of ['plain', 'doughnut', 'mirror', 'antipodal'] as RoomKind[]) {
      const room = { n: 4, kind };
      let shape = put(room, new Set(), []);
      for (let t = 0; t < 60; t++) {
        const c: Cell = [Math.floor(rnd() * 9), Math.floor(rnd() * 9), Math.floor(rnd() * 9)];
        shape = rnd() < 0.65 ? put(room, shape, [c]) : cut(room, shape, [c]);
      }
      const f = findHoles(room, shape);
      expect(boundarySquaredIsZero(f.complex)).toBe(true);
      expect(eulerOf(f.groups.map((g) => g.rank))).toBe(eulerOf(f.complex.sizes));
      for (const k of shape) expect(cellKey(4, canon(room, [Math.floor(k / 81), Math.floor(k / 9) % 9, k % 9]).cell)).toBe(k);
    }
  });
  it('is quick enough to follow the hand', () => {
    const { room, shape } = readyShape('whole');
    const t = performance.now();
    findHoles(room, shape);
    expect(performance.now() - t).toBeLessThan(4000);
    expect(SIZE).toBe(6);
  });
  it('loop classes agree with the homology group', () => {
    const c = complexOf(gluedSquare(4, 'flipped', 'straight'));
    const q = loopClasses(c);
    expect(groupName(q)).toBe('ℤ ⊕ ℤ/2');
    expect(homologyOf([])).toEqual([]);
  });
});
