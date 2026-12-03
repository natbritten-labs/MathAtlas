import { describe, expect, it } from 'vitest';
import { randomInt, seededRng } from '@/lib/crypto/random';
import { bell } from '@/lib/set-theory/counting';
import { allPartitions, emptyRelation, equivalenceClosure, fromPairs, isEquivalence, relationFromPartition, blocksOf } from '@/lib/set-theory/relations';
import {
  classOf,
  closureStages,
  diagonalPoints,
  formatClass,
  formatRat,
  gcd,
  intAdd,
  intCanonical,
  intEqual,
  intMul,
  intValue,
  inverseMod,
  labelsOfRelation,
  mediant,
  mediantWitness,
  mod,
  moveToBlock,
  normaliseLabels,
  operationTable,
  ratAdd,
  ratCanonical,
  ratEqual,
  ratLinePoints,
  ratMul,
  representativeCheck,
  residueClasses,
  signed,
  zeroDivisorPair,
  type ModOp,
  type Pair,
} from '@/lib/set-theory/quotients';

const rng = seededRng(20261201);
const between = (lo: number, hi: number) => lo + randomInt(rng, hi - lo + 1);

describe('partitions as labels', () => {
  it('normalises labels to the restricted growth string that allPartitions lists', () => {
    expect(normaliseLabels([5, 5, 2, 9, 2])).toEqual([0, 0, 1, 2, 1]);
    expect(normaliseLabels([])).toEqual([]);
    for (const p of allPartitions(6)) expect(normaliseLabels(p)).toEqual(p);
    // Relabelling a partition at random does not change its normal form.
    for (const p of allPartitions(5)) {
      const perm = [7, 3, 11, 0, 4];
      expect(normaliseLabels(p.map((b) => perm[b]))).toEqual(p);
    }
  });

  it('moves an element into another block or a block of its own', () => {
    expect(moveToBlock([0, 0, 1], 0, 1)).toEqual([0, 1, 0]);
    expect(moveToBlock([0, 0, 0], 2, 99)).toEqual([0, 0, 1]);
    expect(moveToBlock([0], 0, 3)).toEqual([0]);
  });

  it('turns an equivalence relation into its labels and back, for every partition of six things', () => {
    const all = allPartitions(6);
    expect(all.length).toBe(Number(bell(6)));
    for (const p of all) {
      const r = relationFromPartition(6, blocksOf(p));
      expect(labelsOfRelation(r)).toEqual(p);
    }
    expect(labelsOfRelation(fromPairs(2, 2, [[0, 1]]))).toBeNull();
  });

  it('builds the equivalence closure in three stages, ending at the closure', () => {
    for (let t = 0; t < 200; t++) {
      const n = between(1, 7);
      const r = emptyRelation(n);
      for (let k = 0; k < between(0, 8); k++) r[randomInt(rng, n)][randomInt(rng, n)] = true;
      const s = closureStages(r);
      expect(s.transitive).toEqual(equivalenceClosure(r));
      expect(isEquivalence(s.transitive)).toBe(true);
      // Each stage only adds pairs.
      for (let a = 0; a < n; a++)
        for (let b = 0; b < n; b++) {
          if (r[a][b]) expect(s.reflexive[a][b]).toBe(true);
          if (s.reflexive[a][b]) expect(s.symmetric[a][b]).toBe(true);
          if (s.symmetric[a][b]) expect(s.transitive[a][b]).toBe(true);
        }
    }
    // The empty relation on the empty set is already an equivalence.
    expect(closureStages([]).transitive).toEqual([]);
  });
});

describe('congruence mod n', () => {
  it('reduces negative numbers into 0 … n − 1 and rejects a bad modulus', () => {
    expect(mod(-7, 12)).toBe(5);
    expect(mod(-12, 12)).toBe(0);
    expect(mod(17, 12)).toBe(5);
    expect(mod(5, 1)).toBe(0);
    expect(() => mod(3, 0)).toThrow();
  });

  it('splits a window of integers into n disjoint classes covering it', () => {
    for (let n = 1; n <= 24; n++) {
      const classes = residueClasses(n, -20, 40);
      const all = classes.flat().sort((a, b) => a - b);
      expect(all).toEqual(Array.from({ length: 61 }, (_, i) => i - 20));
      classes.forEach((cls, r) => cls.forEach((x) => expect(mod(x, n)).toBe(r)));
    }
    expect(classOf(5, 12, -20, 40)).toEqual([-19, -7, 5, 17, 29]);
  });

  it('formats a class with real minus signs and dots on both sides', () => {
    expect(formatClass(5, 12, -20, 40)).toBe('{…, −19, −7, 5, 17, 29, …}');
    expect(formatClass(0, 2, -20, 40, 5)).toBe('{…, −4, −2, 0, 2, 4, …}');
    expect(formatClass(40, 2, -20, 40, 3)).toBe('{…, 36, 38, 40, …}');
    expect(signed(-3)).toBe('−3');
  });

  it('gives the same class whatever representatives are used, for + and ×', () => {
    const ops: ModOp[] = ['add', 'mul'];
    for (let t = 0; t < 2000; t++) {
      const n = between(1, 24);
      const op = ops[t % 2];
      const table = operationTable(n, op);
      const a = randomInt(rng, n);
      const b = randomInt(rng, n);
      const x = a + n * between(-50, 50);
      const y = b + n * between(-50, 50);
      const check = representativeCheck(op, x, y, n);
      expect(check.agrees).toBe(true);
      expect(check.cls).toBe(table[a][b]);
    }
    // The example in the demo: 17 and −4 for the classes of 5 and 8 mod 12.
    expect(representativeCheck('add', 17, -4, 12)).toEqual({ raw: 13, cls: 1, tableCls: 1, agrees: true });
    expect(representativeCheck('mul', 17, -4, 12)).toEqual({ raw: -68, cls: 4, tableCls: 4, agrees: true });
  });

  it('finds zero divisors exactly when n is composite, and inverses exactly for classes coprime to n', () => {
    expect(zeroDivisorPair(12)).toEqual([2, 6]);
    expect(operationTable(12, 'mul')[3][4]).toBe(0);
    const prime = (n: number) => n > 1 && Array.from({ length: n - 2 }, (_, i) => i + 2).every((d) => n % d !== 0);
    for (let n = 2; n <= 24; n++) {
      expect(zeroDivisorPair(n) === null).toBe(prime(n));
      for (let a = 1; a < n; a++) {
        const inv = inverseMod(a, n);
        expect(inv !== null).toBe(gcd(a, n) === 1);
        if (inv !== null) expect((a * inv) % n).toBe(1);
      }
    }
    expect(inverseMod(5, 1)).toBeNull();
    expect(inverseMod(0, 7)).toBeNull();
  });
});

describe('the integers as pairs of naturals', () => {
  it('matches ordinary integer arithmetic on random pairs', () => {
    for (let t = 0; t < 2000; t++) {
      const p: Pair = [between(0, 30), between(0, 30)];
      const q: Pair = [between(0, 30), between(0, 30)];
      expect(intValue(intAdd(p, q))).toBe(intValue(p) + intValue(q));
      expect(intValue(intMul(p, q))).toBe(intValue(p) * intValue(q) || 0);
      expect(intEqual(p, q)).toBe(intValue(p) === intValue(q));
      const c = intCanonical(p);
      expect(intEqual(c, p)).toBe(true);
      expect(Math.min(c[0], c[1])).toBe(0);
    }
  });

  it('gives the same answer for any representatives (the operations are well defined)', () => {
    for (let t = 0; t < 1000; t++) {
      const p: Pair = [between(0, 20), between(0, 20)];
      const q: Pair = [between(0, 20), between(0, 20)];
      const k = between(0, 10);
      const j = between(0, 10);
      const p2: Pair = [p[0] + k, p[1] + k];
      const q2: Pair = [q[0] + j, q[1] + j];
      expect(intEqual(intAdd(p, q), intAdd(p2, q2))).toBe(true);
      expect(intEqual(intMul(p, q), intMul(p2, q2))).toBe(true);
    }
  });

  it('lists a diagonal of the lattice', () => {
    expect(diagonalPoints(3, 5)).toEqual([
      [3, 0],
      [4, 1],
      [5, 2],
    ]);
    expect(diagonalPoints(-2, 3)).toEqual([
      [0, 2],
      [1, 3],
    ]);
    expect(diagonalPoints(7, 5)).toEqual([]);
    let count = 0;
    for (let c = -10; c <= 10; c++) count += diagonalPoints(c, 10).length;
    expect(count).toBe(121);
  });
});

describe('the rationals as pairs of integers', () => {
  const randomPair = (): Pair => {
    let q = 0;
    while (q === 0) q = between(-12, 12);
    return [between(-12, 12), q];
  };

  it('puts fractions in lowest terms with a positive denominator, and refuses q = 0', () => {
    expect(ratCanonical([4, -6])).toEqual([-2, 3]);
    expect(ratCanonical([0, -5])).toEqual([0, 1]);
    expect(Object.is(ratCanonical([0, -5])![0], -0)).toBe(false);
    expect(ratCanonical([3, 0])).toBeNull();
    expect(formatRat([4, -6])).toBe('−2/3');
    expect(formatRat([6, 3])).toBe('2');
    expect(formatRat([1, 0])).toBe('—');
    expect(ratEqual([1, 0], [1, 0])).toBe(false);
  });

  it('matches ordinary rational arithmetic on random pairs', () => {
    for (let t = 0; t < 2000; t++) {
      const x = randomPair();
      const y = randomPair();
      const value = (z: Pair) => z[0] / z[1];
      expect(value(ratAdd(x, y))).toBeCloseTo(value(x) + value(y), 12);
      expect(value(ratMul(x, y))).toBeCloseTo(value(x) * value(y), 12);
      expect(ratEqual(x, y)).toBe(ratCanonical(x)!.join() === ratCanonical(y)!.join());
      // Well defined: scaling either input keeps the answer's class.
      const k = between(1, 5) * (t % 2 ? 1 : -1);
      const x2: Pair = [k * x[0], k * x[1]];
      expect(ratEqual(ratAdd(x, y), ratAdd(x2, y))).toBe(true);
      expect(ratEqual(ratMul(x, y), ratMul(x2, y))).toBe(true);
    }
  });

  it('lists the lattice points of a class on its line through the origin', () => {
    expect(ratLinePoints([4, 6], 6)).toEqual([
      [-4, -6],
      [-2, -3],
      [2, 3],
      [4, 6],
    ]);
    expect(ratLinePoints([0, 3], 2)).toEqual([
      [0, -2],
      [0, -1],
      [0, 1],
      [0, 2],
    ]);
    expect(ratLinePoints([1, 0], 6)).toEqual([]);
    for (const pt of ratLinePoints([-3, 5], 12)) expect(ratEqual(pt, [-3, 5])).toBe(true);
  });

  it('shows the mediant is not well defined: 1/2 = 2/4 but the mediants with 1/3 differ', () => {
    expect(mediant([1, 2], [1, 3])).toEqual([2, 5]);
    expect(mediant([2, 4], [1, 3])).toEqual([3, 7]);
    expect(ratEqual([1, 2], [2, 4])).toBe(true);
    expect(ratEqual([2, 5], [3, 7])).toBe(false);
    expect(mediantWitness([1, 2], [1, 3])).toEqual({ scaled: [2, 4], k: 2, first: [2, 5], second: [3, 7] });
  });

  it('finds a mediant witness for every pair of different fractions, and none for equal ones', () => {
    for (let t = 0; t < 1000; t++) {
      const x: Pair = [between(-9, 9), between(1, 9)];
      const y: Pair = [between(-9, 9), between(1, 9)];
      const w = mediantWitness(x, y);
      if (ratEqual(x, y)) {
        expect(w).toBeNull();
        // And the mediant really is the same fraction for every scaling then.
        for (let k = 1; k <= 5; k++) expect(ratEqual(mediant([k * x[0], k * x[1]], y), x)).toBe(true);
      } else {
        expect(w).not.toBeNull();
        expect(w!.k).toBe(2);
        expect(ratEqual(w!.scaled, x)).toBe(true);
        expect(ratEqual(w!.first, w!.second)).toBe(false);
      }
    }
    expect(mediantWitness([1, 0], [1, 2])).toBeNull();
    expect(mediantWitness([1, -2], [1, 2])).toBeNull();
  });
});
