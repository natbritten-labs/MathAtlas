import { describe, expect, it } from 'vitest';
import { binomial, catalan, factorial } from '@/lib/combinatorics/exact';
import { makeRng } from '@/lib/combinatorics/random';
import * as C from '@/lib/combinatorics/catalan';
import * as P from '@/lib/combinatorics/permutations';
import * as N from '@/lib/combinatorics/partitions';
import * as T from '@/lib/combinatorics/tableaux';

const permutations = (n: number): number[][] => (n === 0 ? [[]] : permutations(n - 1).flatMap((p) => Array.from({ length: n }, (_, i) => [...p.slice(0, i), n - 1, ...p.slice(i)])));

describe('Catalan objects', () => {
  const distinct = <X,>(list: X[]) => new Set(list.map((x) => JSON.stringify(x))).size;
  it('every translation is one to one and can be undone', () => {
    for (let n = 1; n <= 7; n++) {
      const words = C.allWords(n);
      expect(BigInt(distinct(words))).toBe(catalan(n));
      expect(words.every(C.isWord)).toBe(true);
      const trees = words.map(C.wordToTree);
      trees.forEach((t, i) => expect(C.treeToWord(t)).toEqual(words[i]));
      expect(distinct(trees.map(C.treeToTriangles))).toBe(words.length);
      expect(distinct(words.map(C.wordToPairs))).toBe(words.length);
      const exits = words.map(C.wordToExits);
      expect(distinct(exits)).toBe(words.length);
      exits.forEach((e, i) => expect(C.exitsToWord(e)).toEqual(words[i]));
      words.forEach((w, i) => expect(C.wordRank(w)).toBe(BigInt(i)));
    }
  });
  it('gives real triangulations and handshakes that do not cross', () => {
    for (const w of C.allWords(6)) {
      const tri = C.treeToTriangles(C.wordToTree(w));
      const sides = new Map<string, number>();
      for (const [a, b, c] of tri) for (const e of [[a, b], [b, c], [a, c]]) sides.set(e.join(), (sides.get(e.join()) ?? 0) + 1);
      for (const [e, times] of sides) {
        const [a, b] = e.split(',').map(Number);
        expect(times).toBe(b - a === 1 || (a === 0 && b === 7) ? 1 : 2);
      }
      const pairs = C.wordToPairs(w);
      for (const [a, b] of pairs) for (const [c, d] of pairs) expect(a < c && c < b && b < d).toBe(false);
    }
  });
  it('orders that a siding cannot make are refused', () => {
    const possible = permutations(5).filter((p) => C.exitsToWord(p.map((v) => v + 1)));
    expect(BigInt(possible.length)).toBe(catalan(5));
    expect(C.exitsToWord([3, 1, 2])).toBeNull();
  });
  it('flips diagonals, and a second flip of the other node undoes the first', () => {
    for (const w of C.allWords(5)) {
      const t = C.wordToTree(w);
      for (const { node } of C.diagonals(t)) {
        const parent = C.parents(t)[node];
        const f = C.rotateUp(t, node);
        expect(C.spell(C.treeToWord(f))).not.toBe(C.spell(w));
        expect(C.treeToWord(C.rotateUp(f, parent))).toEqual(w);
        // Exactly one diagonal changes.
        const name = (x: C.Tree) => C.diagonals(x).map((d) => d.ends.join());
        expect(name(f).filter((d) => !name(t).includes(d))).toHaveLength(1);
      }
      expect(C.rotateUp(t, t.root)).toEqual(t);
    }
  });
  it('swaps and reconnections stay legal', () => {
    for (const w of C.allWords(5)) for (let i = 0; i < 10; i++) {
      const s = C.swapAt(w, i);
      if (s) expect(C.isWord(s)).toBe(true);
      for (let j = 0; j < 10; j++) {
        const r = C.reconnect(w, i, j);
        if (r) {
          expect(C.isWord(r)).toBe(true);
          expect(C.wordToPairs(r).some(([a, b]) => a === Math.min(i, j) && b === Math.max(i, j))).toBe(true);
        }
      }
    }
  });
  it('builds the associahedron', () => {
    const s = C.associahedron();
    expect(s.corners).toHaveLength(14);
    expect(s.edges).toHaveLength(21);
    expect(s.faces).toHaveLength(9);
    expect(s.faces.filter((f) => f.ring.length === 5)).toHaveLength(6);
    expect(s.faces.filter((f) => f.ring.length === 4)).toHaveLength(3);
    // Faces are flat and the solid is convex: every corner lies on one side of each face.
    for (const { ring } of s.faces) {
      const [a, b, c] = ring.map((i) => s.corners[i]);
      const u = b.map((v, k) => v - a[k]);
      const v = c.map((x, k) => x - a[k]);
      const m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const side = s.corners.map((p) => p.reduce((t, x, k) => t + (x - a[k]) * m[k], 0));
      for (const i of ring) expect(side[i]).toBeCloseTo(0, 9);
      expect(side.every((x) => x > -1e-9) || side.every((x) => x < 1e-9)).toBe(true);
    }
    expect(Math.max(...s.corners.flatMap((_, i) => s.corners.map((_, j) => C.shortestWalk(14, s.edges, i, j).length - 1)))).toBe(4);
    expect(C.shortestWalk(2, [], 0, 1)).toEqual([]);
  });
  it('draws words evenly and copes with large n', () => {
    const rng = makeRng(6);
    const seen = new Map<string, number>();
    for (let i = 0; i < 5000; i++) seen.set(C.spell(C.randomWord(3, rng)), (seen.get(C.spell(C.randomWord(3, rng))) ?? 0) + 1);
    expect(seen.size).toBe(5);
    expect(C.isWord(C.randomWord(100, rng))).toBe(true);
  });
});

describe('permutations', () => {
  it('counts cycles by Stirling numbers', () => {
    const all = permutations(6);
    for (let k = 0; k <= 6; k++) expect(P.withCycles(6, k)).toBe(BigInt(all.filter((p) => P.cycles(p).length === k).length));
    expect(P.derangements(6)).toBe(BigInt(all.filter((p) => p.every((v, i) => v !== i)).length));
    for (const p of all.slice(0, 100)) {
      expect(P.inverse(P.inverse(p))).toEqual(p);
      // The parity of the number of crossings and of n minus the number of cycles agree.
      expect((P.inversions(p) + 6 - P.cycles(p).length) % 2).toBe(0);
      let q = p.map((_, i) => i);
      for (let i = 0; i < P.order(p); i++) q = q.map((v) => p[v]);
      expect(q).toEqual([0, 1, 2, 3, 4, 5]);
    }
  });
  it('matches the table of Bayer and Diaconis for 52 cards', () => {
    const table = [1, 1, 1, 1, 0.924, 0.614, 0.334, 0.167, 0.085, 0.043];
    table.forEach((v, i) => expect(P.distanceFromUniform(52, i + 1)).toBeCloseTo(v, 3));
  });
  it('gives riffle chances that add up to one and fit simulation', () => {
    for (let n = 2; n <= 8; n++) {
      expect(P.eulerianRow(n).reduce((a, b) => a + b, BigInt(0))).toBe(factorial(n));
      for (let k = 1; k <= 4; k++) {
        let s = BigInt(0);
        for (let r = 1; r <= n; r++) s += P.eulerianRow(n)[r - 1] * P.riffleChance(n, k, r)[0];
        expect(s).toBe(P.riffleChance(n, k, 1)[1]);
      }
    }
    const rng = makeRng(12);
    let same = 0;
    for (let i = 0; i < 40000; i++) if (P.riffle([0, 1, 2, 3], rng).deck.join() === '0,1,2,3') same++;
    const [a, b] = P.riffleChance(4, 1, 1);
    expect(same / 40000).toBeCloseTo(Number(a) / Number(b), 1.9);
    for (const p of permutations(6)) expect(P.risingSequences(p).flat().sort()).toEqual([0, 1, 2, 3, 4, 5]);
    const counts = [0, 0, 0, 0, 0, 0];
    for (const p of permutations(6)) counts[P.risingSequences(p).length - 1]++;
    expect(counts.map(BigInt)).toEqual(P.eulerianRow(6));
  });
  it('restores a deck after eight out-shuffles or fifty-two in-shuffles', () => {
    const start = Array.from({ length: 52 }, (_, i) => i);
    const back = (kind: 'in' | 'out') => {
      let d = start;
      for (let i = 1; ; i++) if ((d = P.perfectShuffle(d, kind).deck).join() === start.join()) return i;
    };
    expect(back('out')).toBe(8);
    expect(back('in')).toBe(52);
    for (const n of [1, 2, 7]) for (const k of ['in', 'out'] as const) expect([...P.perfectShuffle(start.slice(0, n), k).deck].sort((a, b) => a - b)).toEqual(start.slice(0, n));
  });
  it('rings true methods', () => {
    const bob = P.parseNotation('x16x16x16,12', 6);
    expect('changes' in bob && bob.changes).toHaveLength(12);
    const course = P.ring(6, 'changes' in bob ? bob.changes : []);
    expect(course.rows).toHaveLength(60);
    expect(course.closed).toBe(true);
    expect(course.falseAt).toBeNull();
    const again = P.ring(4, ['x', 'x', '12', '12']);
    expect(again.falseAt).not.toBeNull();
    for (const bad of ['', '1', 'q', '13,2,3', '7']) expect('error' in P.parseNotation(bad, 6)).toBe(true);
    expect('error' in P.parseNotation('x', 5)).toBe(true);
  });
  it('plain changes visit every order once, one swap at a time', () => {
    for (let n = 1; n <= 7; n++) {
      const rows = P.plainChanges(n);
      expect(BigInt(new Set(rows.map(String)).size)).toBe(factorial(n));
      rows.slice(1).forEach((r, i) => {
        const moved = r.flatMap((v, k) => (v === rows[i][k] ? [] : [k]));
        expect(moved).toHaveLength(2);
        expect(moved[1] - moved[0]).toBe(1);
      });
    }
  });
});

describe('partitions', () => {
  it('counts by recurrence what listing finds', () => {
    for (let n = 0; n <= 25; n++) expect(N.partitionCount(n)).toBe(BigInt(N.partitionsOf(n).length));
    expect(N.partitionCount(100)).toBe(BigInt(190569292));
    expect(N.partitionCount(1000)).toBe(BigInt('24061467864032622473692149727991'));
    expect(N.hardyRamanujan(1000)).toBeCloseTo(31.38, 1);
    expect(N.partitionCount(-1)).toBe(BigInt(0));
  });
  it('conjugates, and finds the Durfee square', () => {
    for (const p of N.partitionsOf(12)) {
      expect(N.conjugate(N.conjugate(p))).toEqual(p);
      expect(N.durfee(p)).toBe(N.durfee(N.conjugate(p)));
    }
  });
  it('pairs odd parts with different parts', () => {
    for (let n = 1; n <= 22; n++) {
      const all = N.partitionsOf(n);
      const odd = all.filter(N.allOdd);
      const merged = odd.map(N.mergeEqual);
      expect(merged.every((p) => N.allDifferent(p) && N.size(p) === n)).toBe(true);
      expect(new Set(merged.map(String)).size).toBe(odd.length);
      merged.forEach((m, i) => expect(N.splitEven(m)).toEqual(odd[i]));
      expect(N.oddAndDistinct(n)).toEqual([BigInt(odd.length), BigInt(all.filter(N.allDifferent).length)]);
    }
  });
  it('splits evenly by rank and crank where Ramanujan says it can', () => {
    for (const n of [4, 9, 14, 19]) expect(new Set(N.sortByRemainder(n, 5, N.rank).map((b) => b.length)).size).toBe(1);
    for (const n of [5, 12, 19]) expect(new Set(N.sortByRemainder(n, 7, N.rank).map((b) => b.length)).size).toBe(1);
    for (const n of [6, 17]) expect(new Set(N.sortByRemainder(n, 11, N.crank).map((b) => b.length)).size).toBe(1);
    expect(new Set(N.sortByRemainder(6, 11, N.rank).map((b) => b.length)).size).toBeGreaterThan(1);
    expect(new Set(N.sortByRemainder(8, 5, N.rank).map((b) => b.length)).size).toBeGreaterThan(1);
  });
  it('draws partitions evenly', () => {
    const rng = makeRng(77);
    const seen = new Map<string, number>();
    const draws = 22000;
    for (let i = 0; i < draws; i++) {
      const p = N.randomPartition(8, rng)!;
      seen.set(p.join(), (seen.get(p.join()) ?? 0) + 1);
    }
    expect(seen.size).toBe(22);
    const chi = [...seen.values()].reduce((s, v) => s + (v - 1000) ** 2 / 1000, 0);
    expect(chi).toBeLessThan(48);
    const big = N.randomPartition(20000, rng)!;
    expect(N.size(big)).toBe(20000);
    expect(N.randomPartition(0, rng)).toEqual([]);
    expect(N.randomPartition(1, rng)).toEqual([1]);
  });
  it('follows the limit curve', () => {
    const n = 60000;
    const p = N.randomPartition(n, makeRng(5))!;
    for (const x of [0.3, 0.8, 1.5]) {
      const height = p[Math.floor(x * Math.sqrt(n))] / Math.sqrt(n);
      expect(Math.abs(height - N.limitCurve(x))).toBeLessThan(0.12);
    }
    expect(N.limitCurve(N.limitCurve(0.7))).toBeCloseTo(0.7, 10);
  });
});

describe('tableaux', () => {
  it('turns permutations into pairs of tableaux and back', () => {
    const pairs = new Set<string>();
    for (const p of permutations(6)) {
      const q = p.map((v) => v + 1);
      const { P: a, Q: b } = T.robinsonSchensted(q);
      expect(T.reverseSchensted(a, b)).toEqual(q);
      pairs.add(JSON.stringify([a, b]));
      // Schensted: first row and first column. Schützenberger: the inverse swaps the two.
      expect(a[0].length).toBe(T.longestIncreasing(q).length);
      expect(a.length).toBe(T.longestDecreasing(q).length);
      const inv = P.inverse(p).map((v) => v + 1);
      expect(T.robinsonSchensted(inv).P).toEqual(b);
    }
    expect(pairs.size).toBe(720);
  });
  it('counts by hooks what listing finds, and the squares add to n!', () => {
    for (let n = 1; n <= 8; n++) {
      let s = BigInt(0);
      for (const shape of N.partitionsOf(n)) {
        const f = T.standardCount(shape);
        expect(BigInt(T.standardTableaux(shape).length)).toBe(f);
        s += f * f;
      }
      expect(s).toBe(factorial(n));
    }
    expect(T.standardCount([5, 5])).toBe(catalan(5));
  });
  it('fills tableaux evenly by hook walks', () => {
    const rng = makeRng(3);
    const seen = new Map<string, number>();
    for (let i = 0; i < 8000; i++) {
      const t = JSON.stringify(T.randomTableau([3, 2, 1], rng));
      seen.set(t, (seen.get(t) ?? 0) + 1);
    }
    expect(seen.size).toBe(16);
    for (const v of seen.values()) expect(Math.abs(v - 500)).toBeLessThan(110);
  });
  it('grows shapes towards the limit curve', () => {
    const g = new T.GrowingShape(makeRng(21));
    for (let i = 0; i < 20000; i++) g.step();
    const shape = g.shape;
    expect(N.size(shape)).toBe(20000);
    shape.slice(1).forEach((v, i) => expect(v).toBeLessThanOrEqual(shape[i]));
    expect(shape[0] / Math.sqrt(20000)).toBeGreaterThan(1.85);
    expect(shape[0] / Math.sqrt(20000)).toBeLessThan(2.03);
    let worst = 0;
    for (const [u, v] of T.turnedEdge(shape)) worst = Math.max(worst, Math.abs(v / Math.sqrt(20000) - T.limitProfile(u / Math.sqrt(20000))));
    expect(worst).toBeLessThan(0.1);
    expect(T.limitProfile(3)).toBe(3);
    expect(T.turnedEdge([2, 1])).toEqual([[-2, 2], [-1, 3], [0, 2], [1, 3], [2, 2]]);
    expect(binomial(3, 1)).toBe(BigInt(3));
  });
});
