import { describe, expect, it } from 'vitest';
import { seededRng, shuffled } from '@/lib/algorithms/core/random';
import { aliceFrequencies, aliceWords, autocomplete, createTrie, lcpArray, radixNodeCount, suffixArray, suffixSearch, trieHas, trieInsert, trieWords, wordsOf } from '@/lib/data-structures/trie';
import { allShapes, averageDepthExact, catalan, catalanBig, catalanByRecurrence, dyckPath, heightDistribution, internalPathLength, ordersForShape, shapeHeight, shapeKey, shapeOfOrder, uniformHeightDistribution } from '@/lib/data-structures/catalan';
import { UnionFind, ackermann, chainOps, inverseAckermann, kruskalMaze, randomOps, runOps, tournamentOps } from '@/lib/data-structures/union-find';
import { BloomFilter, CountMinSketch, HyperLogLog, bloomFalsePositiveRate, bloomOptimalK, countMinBound, hllStandardError, measureBloom, measureHll } from '@/lib/data-structures/sketches';
import { adjacencyLists, bfsCost, breakEvenEdges, csr, hasEdgeCost, memoryBytes, randomGraph, wordGraph } from '@/lib/data-structures/graphs';
import { ADT_IMPLS, COMBINES, IMPLS, buildSegmentTree, findCounterexample, foldRange, makeWorkload, runAdt, referenceAnswers, runWorkload, segmentQuery, segmentUpdate, type CombineName } from '@/lib/data-structures/workload';

describe('tries', () => {
  it('stores the words of Alice and finds them by prefix', () => {
    const t = createTrie();
    for (const w of aliceWords()) trieInsert(t, w);
    const freq = aliceFrequencies();
    expect(t.words).toBe(freq.length);
    expect(trieWords(t).map((w) => w.word)).toEqual(freq.map((f) => f.word).sort());
    expect(trieHas(t, 'rabbit')).toBe(true);
    expect(trieHas(t, 'rabbi')).toBe(false);
    // The most frequent completions come out in order of frequency.
    const r = autocomplete(t, 'th', 5);
    const want = freq.filter((f) => f.word.startsWith('th')).slice(0, 5);
    expect(r.words.map((w) => w.count)).toEqual(want.map((w) => w.count));
    expect(r.words[0].word).toBe('the');
    expect(autocomplete(t, 'zzz', 3).words).toEqual([]);
    expect(radixNodeCount(t)).toBeLessThan(t.nodes);
    expect(t.nodes).toBeLessThan(freq.reduce((s, f) => s + f.word.length, 0));
  });

  it('reads Alice: the first words and the commonest', () => {
    expect(aliceWords().slice(0, 4)).toEqual(['alice', 'was', 'beginning', 'to']);
    expect(aliceFrequencies()[0].word).toBe('the');
    expect(wordsOf('Don’t stop—it’s fine')).toEqual(['don’t', 'stop', 'it’s', 'fine']);
  });

  it('builds suffix arrays that match sorting the suffixes, with correct LCPs', () => {
    const rng = seededRng(3);
    for (let t = 0; t < 40; t++) {
      const s = Array.from({ length: Math.floor(rng() * 40) }, () => 'ab$c'[Math.floor(rng() * (t % 2 ? 2 : 4))]).join('');
      const want = Array.from({ length: s.length }, (_, i) => i).sort((a, b) => (s.slice(a) < s.slice(b) ? -1 : 1));
      const sa = suffixArray(s);
      expect(sa).toEqual(want);
      const lcp = lcpArray(s, sa);
      for (let i = 1; i < sa.length; i++) {
        let h = 0;
        while (s[sa[i] + h] !== undefined && s[sa[i] + h] === s[sa[i - 1] + h]) h++;
        expect(lcp[i]).toBe(h);
      }
    }
    expect(suffixArray('banana')).toEqual([5, 3, 1, 0, 4, 2]);
  });

  it('finds every occurrence of a pattern by binary search', () => {
    const text = aliceWords().slice(0, 400).join(' ');
    const sa = suffixArray(text);
    for (const p of ['the', 'alice', 'rabbit', 'xyz', 'a', ' o']) {
      const want: number[] = [];
      for (let i = text.indexOf(p); i >= 0; i = text.indexOf(p, i + 1)) want.push(i);
      const r = suffixSearch(text, sa, p);
      expect(r.positions).toEqual(want);
      expect(r.probes).toBeLessThanOrEqual(2 * (Math.ceil(Math.log2(text.length)) + 1));
    }
  });
});

describe('Catalan numbers and random BSTs', () => {
  it('counts shapes three ways', () => {
    const rec = catalanByRecurrence(30);
    expect(rec.slice(0, 8).map(Number)).toEqual([1, 1, 2, 5, 14, 42, 132, 429]);
    for (let n = 0; n <= 30; n++) expect(catalanBig(n)).toBe(rec[n]);
    expect(catalan(30)).toBe(3814986502092304);
    for (let n = 1; n <= 8; n++) {
      const shapes = allShapes(n);
      expect(shapes.length).toBe(catalan(n));
      expect(new Set(shapes.map(shapeKey)).size).toBe(shapes.length);
    }
    expect(() => allShapes(10)).toThrow();
  });

  it('maps shapes to valid Dyck paths', () => {
    for (const s of allShapes(6)) {
      const path = dyckPath(s);
      let h = 0;
      for (const step of path) {
        h += step;
        expect(h).toBeGreaterThanOrEqual(0);
      }
      expect(h).toBe(0);
    }
  });

  it('counts the insertion orders of each shape, summing to n!', () => {
    for (let n = 1; n <= 7; n++) {
      const total = allShapes(n).reduce((s, sh) => s + ordersForShape(sh), BigInt(0));
      let f = BigInt(1);
      for (let k = 2; k <= n; k++) f *= BigInt(k);
      expect(total).toBe(f);
    }
    // Check one shape by brute force over all 5! orders.
    const target = shapeKey(shapeOfOrder([3, 1, 2, 4, 5]));
    const perms: number[][] = [];
    const permute = (p: number[], rest: number[]) => {
      if (!rest.length) perms.push(p);
      rest.forEach((x, i) => permute([...p, x], [...rest.slice(0, i), ...rest.slice(i + 1)]));
    };
    permute([], [1, 2, 3, 4, 5]);
    const count = perms.filter((p) => shapeKey(shapeOfOrder(p)) === target).length;
    expect(BigInt(count)).toBe(ordersForShape(shapeOfOrder([3, 1, 2, 4, 5])));
  });

  it('gives the exact average depth and height distribution, matching all orders for small n', () => {
    for (let n = 1; n <= 6; n++) {
      // Average over all shapes weighted by orders.
      let f = 1;
      for (let k = 2; k <= n; k++) f *= k;
      let depthSum = 0;
      let heightSum = 0;
      for (const s of allShapes(n)) {
        const w = Number(ordersForShape(s)) / f;
        depthSum += w * internalPathLength(s);
        heightSum += w * shapeHeight(s);
      }
      expect(depthSum / n).toBeCloseTo(averageDepthExact(n), 10);
      expect(heightDistribution(n).expected).toBeCloseTo(heightSum, 10);
    }
    const d = heightDistribution(200);
    expect(d.pmf.reduce((s, p) => s + p, 0)).toBeCloseTo(1, 9);
    expect(d.expected).toBeGreaterThan(Math.log2(201));
    expect(d.expected).toBeLessThan(4.311 * Math.log(200));
  });

  it('gives the exact heights of uniformly random shapes', () => {
    for (let n = 1; n <= 8; n++) {
      const shapes = allShapes(n);
      const d = uniformHeightDistribution(n);
      for (let h = 0; h <= n; h++) expect(d.pmf[h] ?? 0).toBeCloseTo(shapes.filter((s) => shapeHeight(s) === h).length / shapes.length, 10);
    }
    // Flajolet and Odlyzko: the mean height grows like 2√(πn), approached from below.
    const d = uniformHeightDistribution(400);
    const limit = 2 * Math.sqrt(Math.PI * 400);
    expect(d.pmf.reduce((s, p) => s + p, 0)).toBeCloseTo(1, 9);
    expect(d.expected).toBeLessThan(limit);
    expect(d.expected).toBeGreaterThan(0.9 * limit);
  });

  it('matches simulation: random BSTs of 1,000 keys average depth near 2 ln n', () => {
    const rng = seededRng(21);
    const n = 1000;
    let total = 0;
    const trials = 20;
    for (let t = 0; t < trials; t++) {
      const s = shapeOfOrder(shuffled(Array.from({ length: n }, (_, i) => i), rng));
      total += internalPathLength(s) / n;
    }
    expect(total / trials).toBeGreaterThan(averageDepthExact(n) * 0.95);
    expect(total / trials).toBeLessThan(averageDepthExact(n) * 1.05);
  });
});

describe('union–find', () => {
  for (const link of ['naive', 'size', 'rank'] as const)
    for (const compress of ['none', 'full', 'halving'] as const)
      it(`${link} linking with ${compress} compression agrees with naive component labels`, () => {
        const n = 120;
        const uf = new UnionFind(n, link, compress);
        const label = Array.from({ length: n }, (_, i) => i);
        const rng = seededRng(link.length * 3 + compress.length);
        for (let i = 0; i < 2000; i++) {
          const a = Math.floor(rng() * n);
          const b = Math.floor(rng() * n);
          if (rng() < 0.3) {
            const merged = uf.union(a, b) !== null;
            expect(merged).toBe(label[a] !== label[b]);
            const old = label[b];
            for (let x = 0; x < n; x++) if (label[x] === old) label[x] = label[a];
          } else expect(uf.connected(a, b)).toBe(label[a] === label[b]);
        }
        expect(uf.sets).toBe(new Set(label).size);
        if (link !== 'naive') expect(uf.maxDepth()).toBeLessThanOrEqual(Math.log2(n));
      });

  it('makes naive linking quadratic on a chain, and the tricks fix it', () => {
    const ops = chainOps(2000, 2000);
    const naive = runOps(2000, ops, 'naive', 'none');
    const both = runOps(2000, ops, 'rank', 'full');
    expect(naive.maxDepth).toBe(1999);
    expect(naive.hops).toBeGreaterThanOrEqual(2000 * 1999);
    expect(both.hops).toBeLessThan(20_000);
    const rnd = randomOps(5000, 20_000, 2);
    expect(runOps(5000, rnd, 'rank', 'full').hops).toBeLessThan(3 * 20_000);
  });

  it('builds the deepest trees rank allows from a tournament', () => {
    const ops = tournamentOps(1024);
    const plain = runOps(1024, ops, 'rank', 'none');
    expect(plain.maxDepth).toBe(10);
    // Depths in a binomial tree are the numbers of 1 bits, which total n log₂(n) / 2.
    expect(plain.hops).toBe(1024 * 5);
    expect(runOps(1024, ops, 'rank', 'full').hops).toBeLessThan(2 * 1024);
  });

  it('evaluates Ackermann and its inverse', () => {
    expect([0, 1, 2, 3].map((m) => ackermann(m, m))).toEqual([1, 3, 7, 61]);
    expect(ackermann(4, 0)).toBe(13);
    expect(ackermann(4, 1)).toBe(65533);
    expect(ackermann(4, 2)).toBe(Infinity);
    expect(inverseAckermann(61)).toBe(3);
    expect(inverseAckermann(62)).toBe(4);
    expect(inverseAckermann(Number.MAX_SAFE_INTEGER)).toBe(4);
  });

  it('carves a perfect maze: a spanning tree of the grid', () => {
    const { removed } = kruskalMaze(20, 15, 4);
    expect(removed).toHaveLength(20 * 15 - 1);
    const uf = new UnionFind(300);
    for (const [a, b] of removed) expect(uf.union(a, b)).not.toBeNull();
    expect(uf.sets).toBe(1);
  });
});

describe('sketches', () => {
  it('Bloom filters never give false negatives, and their false positive rate matches theory', () => {
    const f = new BloomFilter(2000, 5);
    for (let i = 0; i < 200; i++) f.add(`w${i}`);
    for (let i = 0; i < 200; i++) expect(f.mightContain(`w${i}`)).toBe(true);
    for (const [m, n] of [
      [8000, 1000],
      [10_000, 2000],
      [4000, 1000],
    ]) {
      const k = bloomOptimalK(m, n);
      const measured = measureBloom(m, k, n, 20_000, 3);
      const theory = bloomFalsePositiveRate(m, n, k);
      expect(Math.abs(measured - theory)).toBeLessThan(0.25 * theory + 0.004);
    }
    expect(bloomOptimalK(1000, 100)).toBe(7);
  });

  it('count–min never undercounts and stays within its bound on Alice', () => {
    const cms = new CountMinSketch(128, 4);
    const words = aliceWords();
    for (const w of words) cms.add(w);
    const truth = aliceFrequencies();
    const { overBy } = countMinBound(128, 4, words.length);
    let within = 0;
    for (const { word, count } of truth) {
      const e = cms.estimate(word);
      expect(e).toBeGreaterThanOrEqual(count);
      if (e - count <= overBy) within++;
    }
    expect(within / truth.length).toBeGreaterThan(1 - Math.exp(-4));
  });

  it('HyperLogLog counts distinct items to within a few standard errors', () => {
    for (const [p, n] of [
      [10, 100_000],
      [12, 50_000],
      [8, 300],
      [14, 1_000_000],
    ]) {
      const errs = [1, 2, 3].map((seed) => measureHll(p, n, seed).error);
      const se = hllStandardError(2 ** p);
      for (const e of errs) expect(Math.abs(e)).toBeLessThan(4 * se);
    }
    // Repeats do not change the count.
    expect(measureHll(10, 5000, 1, 3).estimate).toBe(measureHll(10, 5000, 1, 1).estimate);
    const h = new HyperLogLog(10);
    for (const w of aliceWords()) h.add(w);
    const distinct = aliceFrequencies().length;
    expect(Math.abs(h.estimate() - distinct) / distinct).toBeLessThan(4 * hllStandardError(1024));
  });
});

describe('graph representations', () => {
  it('agree on edges and BFS distances', () => {
    const g = randomGraph(200, 0.03, 5);
    const adj = adjacencyLists(g);
    const { offsets, targets } = csr(g);
    expect(offsets[200]).toBe(2 * g.edges.length);
    for (let u = 0; u < 200; u++) expect([...targets.slice(offsets[u], offsets[u + 1])]).toEqual(adj[u]);
    const a = bfsCost('matrix', g, 0);
    const b = bfsCost('lists', g, 0);
    expect(a.dist).toEqual(b.dist);
    const reached = b.order.length;
    expect(a.reads).toBe(reached * 200);
    expect(b.reads).toBe(b.order.reduce((s, u) => s + adj[u].length, 0));
    expect(hasEdgeCost('matrix', { adj, n: 200, matrix: new Uint8Array(40000) }, 0, 1).reads).toBe(1);
  });

  it('draws G(n, p) with the right number of edges, no repeats', () => {
    const g = randomGraph(1000, 0.01, 2);
    const expected = 0.01 * (1000 * 999) / 2;
    expect(Math.abs(g.edges.length - expected)).toBeLessThan(4 * Math.sqrt(expected));
    expect(new Set(g.edges.map(([u, v]) => u * 1000 + v)).size).toBe(g.edges.length);
    for (const [u, v] of g.edges) expect(u < v && v < 1000).toBe(true);
    expect(randomGraph(10, 1, 1).edges).toHaveLength(45);
    expect(randomGraph(10, 0, 1).edges).toHaveLength(0);
  });

  it('costs memory as expected and breaks even where the formula says', () => {
    expect(memoryBytes('matrix', 1000, 0, true)).toBe(125_000);
    const n = 1000;
    const m = breakEvenEdges(n);
    expect(memoryBytes('lists', n, m)).toBeCloseTo(memoryBytes('matrix', n, m, true), 0);
  });

  it('builds the word graph of Alice', () => {
    const { graph, labels } = wordGraph(aliceWords());
    expect(labels.length).toBe(aliceFrequencies().length);
    expect(graph.edges.length).toBeGreaterThan(labels.length);
    expect(graph.edges.length).toBeLessThan(aliceWords().length);
  });
});

describe('choosing a structure', () => {
  it('every implementation gives the same answers as a reference set', () => {
    const ops = makeWorkload(300, 2000, { insert: 2, search: 3, delete: 2, min: 1, popMin: 1 }, 7);
    const ref = new Set<number>();
    const want = ops.map((op) => {
      if (op.kind === 'insert') {
        const had = ref.has(op.key);
        ref.add(op.key);
        return !had;
      }
      if (op.kind === 'search') return ref.has(op.key);
      if (op.kind === 'delete') return ref.delete(op.key);
      const m = ref.size ? Math.min(...ref) : null;
      if (op.kind === 'popMin' && m !== null) ref.delete(m);
      return m;
    });
    for (const { value } of IMPLS) expect(runWorkload(value, ops).answers).toEqual(want);
  });

  it('ranks structures the way the theory says', () => {
    const lookups = makeWorkload(2000, 2000, { search: 1 }, 1);
    const cost = (name: (typeof IMPLS)[number]['value'], ops = lookups) => runWorkload(name, ops).total;
    expect(cost('hash')).toBeLessThan(cost('avl'));
    expect(cost('avl')).toBeLessThan(cost('unsorted') / 20);
    const queue = makeWorkload(2000, 2000, { insert: 1, popMin: 1 }, 2);
    expect(cost('heap', queue)).toBeLessThan(cost('unsorted', queue) / 10);
    expect(cost('heap', queue)).toBeLessThan(cost('hash', queue) / 10);
  });

  it('checks ADT implementations against their contracts', () => {
    for (const { value, adt } of ADT_IMPLS) {
      const c = findCounterexample(value, 300, 4);
      if (value === 'queue-broken') {
        expect(c).not.toBeNull();
        expect(runAdt(value, c!)).not.toEqual(referenceAnswers(adt, c!));
      } else expect(c).toBeNull();
    }
  });

  it('answers range queries with segment trees for associative operations only', () => {
    const rng = seededRng(4);
    const values = Array.from({ length: 37 }, () => 1 + Math.floor(rng() * 60));
    for (const name of Object.keys(COMBINES) as CombineName[]) {
      const t = buildSegmentTree(name, values);
      let disagreements = 0;
      for (let q = 0; q < 200; q++) {
        let lo = Math.floor(rng() * 37);
        let hi = Math.floor(rng() * 37);
        if (lo > hi) [lo, hi] = [hi, lo];
        const r = segmentQuery(t, lo, hi);
        expect(r.used.length).toBeLessThanOrEqual(2 * Math.ceil(Math.log2(37)));
        if (r.value !== foldRange(name, values, lo, hi)) disagreements++;
      }
      if (COMBINES[name].associative) expect(disagreements).toBe(0);
      else expect(disagreements).toBeGreaterThan(0);
    }
    const t = buildSegmentTree('sum', values);
    const path = segmentUpdate(t, 5, 1000);
    expect(path.length).toBeLessThanOrEqual(Math.ceil(Math.log2(37)) + 1);
    values[5] = 1000;
    expect(segmentQuery(t, 0, 36).value).toBe(values.reduce((s, x) => s + x, 0));
  });
});
