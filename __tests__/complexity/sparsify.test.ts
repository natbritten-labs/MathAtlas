import { describe, expect, it } from 'vitest';
import { countSolutions, isSatisfied, assignmentFromIndex, mulberry32, plantedKCnf, randomKCnf, type Formula } from '@/lib/complexity/cnf';
import {
  type Thresholds,
  branchOn,
  findSunflower,
  leafClauseBound,
  normalizeClause,
  popcount,
  reduceClauses,
  solutionMask,
  sparsify,
  thresholdFor,
} from '@/lib/complexity/sparsify';

const TH: Thresholds[] = [
  { petal1: 1, petal2: 2 },
  { petal1: 2, petal2: 4 },
  { petal1: 3, petal2: 7 },
];

function hasBit(mask: Uint32Array, i: number): boolean {
  return ((mask[i >>> 5] >>> (i & 31)) & 1) === 1;
}

describe('clause simplification', () => {
  it('normalises, drops tautologies, removes subsumed clauses', () => {
    expect(normalizeClause([3, -1, 3])).toEqual([-1, 3]);
    expect(normalizeClause([2, -2, 4])).toBeNull();
    expect(reduceClauses([[1, 2, 3], [2, 1], [-4, 5, 6], [5, -4, 6], [1, 2, 3, 7]])).toEqual([
      [1, 2],
      [-4, 5, 6],
    ]);
  });
});

describe('solutionMask', () => {
  it('agrees with brute-force model counting and with isSatisfied', () => {
    const rng = mulberry32(5);
    for (let t = 0; t < 40; t++) {
      const n = 3 + (t % 8);
      const f = randomKCnf(n, 2 + Math.floor(rng() * 4 * n), Math.min(3, n), rng);
      const mask = solutionMask(f);
      expect(popcount(mask)).toBe(countSolutions(f));
      for (let i = 0; i < 2 ** n; i++) expect(hasBit(mask, i)).toBe(isSatisfied(f, assignmentFromIndex(n, i)));
    }
  });
});

describe('sparsification', () => {
  it('solutions of the original formula are exactly the union of the leaves’ solutions', () => {
    const rng = mulberry32(2026);
    let checked = 0;
    let withSolutions = 0;
    for (let t = 0; t < 180; t++) {
      const n = 6 + (t % 7); // 6..12
      const density = 3 + rng() * 7; // 3n..10n clauses
      const m = Math.round(density * n);
      const f: Formula = t % 2 === 0 ? plantedKCnf(n, m, 3, rng).formula : randomKCnf(n, m, 3, rng);
      const th = TH[t % TH.length];
      const r = sparsify(f, th);
      expect(r.truncated).toBe(false);
      const original = solutionMask(f);
      const union = new Uint32Array(original.length);
      let extra = 0;
      for (const id of r.leaves) {
        const leaf = solutionMask({ n, clauses: r.nodes[id].clauses });
        for (let w = 0; w < leaf.length; w++) {
          // every leaf strengthens the formula: its solutions are solutions of the original
          extra |= leaf[w] & ~original[w];
          union[w] |= leaf[w];
        }
        if (r.nodes[id].conflict) expect(popcount(leaf)).toBe(0);
      }
      expect(extra).toBe(0);
      expect([...union]).toEqual([...original]);
      checked++;
      if (popcount(original) > 0) withSolutions++;
    }
    expect(checked).toBe(180);
    expect(withSolutions).toBeGreaterThanOrEqual(90);
  });

  it('each node’s solutions are the union of its two children’s', () => {
    const f = plantedKCnf(11, 88, 3, mulberry32(9)).formula;
    const r = sparsify(f, { petal1: 2, petal2: 4 });
    expect(r.nodes.length).toBeGreaterThan(10);
    for (const node of r.nodes) {
      if (!node.children.length) continue;
      const [a, b] = node.children.map((c) => solutionMask({ n: 11, clauses: r.nodes[c].clauses }));
      const self = solutionMask({ n: 11, clauses: node.clauses });
      for (let w = 0; w < self.length; w++) expect((a[w] | b[w]) >>> 0).toBe(self[w]);
    }
  });

  it('leaves have no sunflower above threshold, and few clauses', () => {
    const rng = mulberry32(77);
    for (let t = 0; t < 30; t++) {
      const n = 10 + (t % 5);
      const f = randomKCnf(n, 10 * n, 3, rng);
      const th = TH[t % TH.length];
      const r = sparsify(f, th);
      for (const id of r.leaves) {
        const { clauses, conflict } = r.nodes[id];
        if (conflict) continue;
        expect(findSunflower(clauses, th)).toBeNull();
        // direct check: no heart lies in more than its threshold of clauses of one size
        const counts = new Map<string, number>();
        for (const c of clauses) {
          for (let mask = 1; mask < (1 << c.length) - 1; mask++) {
            const heart = c.filter((_, i) => mask & (1 << i));
            const k = `${c.length}|${heart.join(',')}`;
            counts.set(k, (counts.get(k) ?? 0) + 1);
          }
        }
        for (const [k, cnt] of counts) {
          const [size, heart] = k.split('|');
          expect(cnt).toBeLessThanOrEqual(thresholdFor(Number(size) - heart.split(',').length, th));
        }
        expect(clauses.length).toBeLessThanOrEqual(leafClauseBound(n, th));
      }
    }
  });

  it('internal nodes branch on a genuine sunflower above threshold', () => {
    const f = randomKCnf(12, 120, 3, mulberry32(3));
    const th = { petal1: 2, petal2: 4 };
    const r = sparsify(f, th);
    for (const node of r.nodes) {
      const sf = node.sunflower;
      if (!sf) continue;
      expect(sf.clauseIndices.length).toBeGreaterThan(thresholdFor(sf.clauseSize - sf.heart.length, th));
      for (const i of sf.clauseIndices) {
        const c = node.clauses[i];
        expect(c.length).toBe(sf.clauseSize);
        for (const l of sf.heart) expect(c).toContain(l);
      }
      const [heartChild, petalChild] = branchOn(node.clauses, sf);
      expect(r.nodes[node.children[0]].clauses).toEqual(heartChild);
      expect(r.nodes[node.children[1]].clauses).toEqual(petalChild);
      // the heart branch contains the heart; the petals branch contains every petal (or something stronger)
      expect(heartChild).toContainEqual(sf.heart);
      expect(petalChild.length).toBeGreaterThan(0);
    }
  });

  it('smaller thresholds give more leaves', () => {
    const f = randomKCnf(12, 100, 3, mulberry32(11));
    const loose = sparsify(f, { petal1: 4, petal2: 10 }).leaves.length;
    const tight = sparsify(f, { petal1: 1, petal2: 2 }).leaves.length;
    expect(tight).toBeGreaterThan(loose);
  });

  it('respects the node budget', () => {
    const f = randomKCnf(14, 140, 3, mulberry32(1));
    const r = sparsify(f, { petal1: 1, petal2: 2 }, { maxNodes: 50 });
    expect(r.truncated).toBe(true);
    expect(r.nodes.length).toBeLessThanOrEqual(50);
  });
});
