import { describe, expect, it } from 'vitest';
import { binomial } from '@/lib/combinatorics/exact';
import { makeRng } from '@/lib/combinatorics/random';
import * as J from '@/lib/combinatorics/juggling';
import * as Y from '@/lib/combinatorics/polya';
import * as D from '@/lib/combinatorics/designs';
import * as L from '@/lib/combinatorics/latin';

describe('juggling', () => {
  it('counts patterns by the formula and by listing', () => {
    for (let n = 1; n <= 5; n++) for (let b = 0; b <= 4; b++) {
      const all = J.allPatterns(n, b);
      expect(BigInt(all.length)).toBe(J.patternCount(n, b));
      expect(all.every((p) => J.isJuggleable(p) && J.ballCount(p) === b)).toBe(true);
    }
  });
  it('reads patterns and finds what collides', () => {
    expect(J.readPattern('5 3 1')).toEqual({ ok: true, throws: [5, 3, 1] });
    expect(J.readPattern('b').ok).toBe(true);
    for (const bad of ['', '!', 'z', '1'.repeat(30)]) expect(J.readPattern(bad).ok).toBe(false);
    expect(J.isJuggleable([5, 4, 3])).toBe(false);
    expect(J.collisions([5, 4, 3])).toEqual([[0, 1], [0, 2], [1, 2]]);
    expect(J.orbits([4, 4, 1]).reduce((s, o) => s + o.balls, 0)).toBe(3);
  });
  it('rows of cards and patterns match one to one', () => {
    for (const [n, b] of [[1, 5], [2, 4], [3, 3], [4, 3], [5, 2]]) {
      const seen = new Set<string>();
      for (let code = 0; code < (b + 1) ** n; code++) {
        const cards = Array.from({ length: n }, (_, i) => Math.floor(code / (b + 1) ** i) % (b + 1));
        const { throws } = J.runCards(cards);
        expect(J.isJuggleable(throws)).toBe(true);
        expect(J.ballCount(throws)).toBe(Math.max(...cards));
        expect(J.cardsFor(throws)).toEqual(cards);
        seen.add(throws.join());
      }
      expect(seen.size).toBe((b + 1) ** n);
      for (const p of J.allPatterns(n, b)) expect(seen.has(p.join())).toBe(true);
    }
  });
  it('site swaps keep a pattern juggleable with the same balls', () => {
    for (const p of J.allPatterns(4, 3).slice(0, 60)) for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
      const s = J.siteSwap(p, i, j);
      if (!s) continue;
      expect(J.isJuggleable(s)).toBe(true);
      expect(J.ballCount(s)).toBe(3);
      expect(J.siteSwap(s, i, j)).toEqual(p);
    }
  });
  it('walks the states', () => {
    expect(BigInt(J.states(3, 5).length)).toBe(binomial(5, 3));
    for (const p of [[3], [5, 3, 1], [4, 4, 1], [5, 1], [7, 1], [4, 2, 3], [0, 6]]) {
      let s = J.startState(p);
      for (const v of p) {
        const step = J.throwsFrom(s, 9).find((x) => x.value === v);
        expect(step, `${p} at ${v}`).toBeDefined();
        s = step!.to;
      }
      expect(s).toBe(J.startState(p));
    }
  });
  it('keeps every ball in one piece: positions are continuous and the number of balls is right', () => {
    for (const p of [[3], [5, 3, 1], [4, 4, 1], [4, 2, 3], [5, 1], [7, 5, 3, 1], [9, 7, 1, 3, 1, 9], [2], [6, 0, 6]]) {
      if (!J.isJuggleable(p)) continue;
      let last = J.juggle(p, 0);
      for (let t = 0; t < 14; t += 0.002) {
        const now = J.juggle(p, t);
        expect(now).toHaveLength(J.ballCount(p));
        expect(new Set(now.map((b) => b.ball)).size).toBe(now.length);
        now.forEach((b, i) => {
          if (b.ball !== last[i].ball || Math.hypot(b.x - last[i].x, b.y - last[i].y) > 0.025) throw new Error(`${p} jumps at ${t}`);
        });
        last = now;
      }
    }
  });
  it('puts a held ball in the hand', () => {
    for (const p of [[3], [5, 3, 1], [4, 4, 1], [4, 2, 3]]) for (let t = 10; t < 22; t += 0.037) {
      const hands = [J.handAt(p, 0, t), J.handAt(p, 1, t)];
      for (const b of J.juggle(p, t)) if (b.held) expect(Math.min(...hands.map(([x, y]) => Math.hypot(b.x - x, b.y - y)))).toBeLessThan(0.02);
    }
  });
});

describe('counting up to symmetry', () => {
  const brute = (g: Y.Group, k: number) => {
    const n = g[0].length;
    const seen = new Set<string>();
    let orbits = 0;
    for (let m = 0; m < k ** n; m++) {
      const c = Array.from({ length: n }, (_, i) => Math.floor(m / k ** i) % k);
      if (seen.has(c.join())) continue;
      orbits++;
      for (const o of Y.orbit(g, c)) seen.add(o.join());
    }
    return orbits;
  };
  it('has groups of the right size that count what listing counts', () => {
    expect(Y.dihedral(6)).toHaveLength(12);
    expect(Y.dihedral(2)).toHaveLength(2);
    for (const part of ['faces', 'corners', 'edges'] as const) {
      const g = Y.cubeGroup(part);
      expect(g).toHaveLength(24);
      expect(new Set(g.map(String)).size).toBe(24);
      expect(g.every((p) => new Set(p).size === p.length && !p.includes(-1))).toBe(true);
    }
    expect(Y.patternTotal(Y.cubeGroup('faces'), 3)).toBe(BigInt(57));
    expect(Y.patternTotal(Y.cubeGroup('faces'), 2)).toBe(BigInt(10));
    expect(Y.patternTotal(Y.cubeGroup('corners'), 2)).toBe(BigInt(23));
    expect(Y.patternTotal(Y.cubeGroup('edges'), 2)).toBe(BigInt(218));
    for (const g of [Y.rotations(6), Y.dihedral(6), Y.dihedral(5), Y.cubeGroup('faces')]) for (const k of [2, 3]) expect(Y.patternTotal(g, k)).toBe(BigInt(brute(g, k)));
  });
  it('has an inventory that adds up, term by term', () => {
    for (const g of [Y.dihedral(6), Y.rotations(5), Y.cubeGroup('faces')]) {
      const inv = Y.inventory(g, 3);
      expect([...inv.values()].reduce((a, b) => a + b, BigInt(0))).toBe(Y.patternTotal(g, 3));
      for (const [key, v] of inv) expect(BigInt(Y.patternsWith(g, key.split(',').map(Number), 1000).length)).toBe(v);
    }
    // Two chlorines on benzene: ortho, meta and para.
    expect(Y.inventory(Y.dihedral(6), 2).get('4,2')).toBe(BigInt(3));
    expect(Y.typeText([4, 1, 1])).toBe('a_{1}^{2}a_{4}');
  });
  it('counts alkanes as OEIS A000602 does, and as drawing them does', () => {
    const known = [0, 1, 1, 1, 2, 3, 5, 9, 18, 35, 75, 159, 355, 802, 1858, 4347, 10359, 24894, 60523, 148284, 366319].map(BigInt);
    expect(Y.alkaneCounts(20)).toEqual(known);
    for (let n = 1; n <= 9; n++) expect(BigInt(Y.allSkeletons(n).length)).toBe(known[n]);
    expect(Y.treeName(4, [[0, 1], [1, 2], [2, 3]])).toBe(Y.treeName(4, [[2, 0], [0, 3], [3, 1]]));
    expect(Y.treeName(4, [[0, 1], [0, 2], [0, 3]])).not.toBe(Y.treeName(4, [[0, 1], [1, 2], [2, 3]]));
    expect(Y.treeName(1, [])).toBe('()');
    for (const t of Y.allSkeletons(8)) {
      const at = Y.drawSkeleton(8, t);
      for (const [a, b] of t) expect(Math.hypot(at[a][0] - at[b][0], at[a][1] - at[b][1])).toBeGreaterThan(0.5);
      at.forEach((p, i) => at.forEach((q, j) => i < j && expect(Math.hypot(p[0] - q[0], p[1] - q[1])).toBeGreaterThan(0.4)));
    }
  });
});

describe('designs', () => {
  it('has fields with inverses', () => {
    for (const q of D.ORDERS) {
      const { add, mul } = D.field(q);
      for (let a = 1; a < q; a++) expect(new Set(mul[a]).size).toBe(q);
      for (let a = 0; a < q; a++) for (let b = 0; b < q; b++) for (let c = 0; c < q; c++) expect(mul[a][add[b][c]]).toBe(add[mul[a][b]][mul[a][c]]);
    }
  });
  it('builds planes in which two lines always share one point', () => {
    for (const q of D.ORDERS) {
      const p = D.projectivePlane(q);
      expect(p.points).toHaveLength(q * q + q + 1);
      expect(p.lines.every((l) => l.length === q + 1)).toBe(true);
      const c = D.checkBlocks(p.points.length, p.lines);
      expect([c.missing, c.repeated, c.badMeetings]).toEqual([0, 0, 0]);
    }
  });
  it('completes triple systems when it can', () => {
    const seven = D.completeTriples(7, [[0, 1, 2]])!;
    expect(seven).toHaveLength(6);
    expect(D.checkBlocks(7, [[0, 1, 2], ...seven])).toMatchObject({ missing: 0, repeated: 0, badMeetings: 0 });
    expect(D.completeTriples(6, [])).toBeNull();
    expect(D.completeTriples(7, [[0, 1, 2], [0, 1, 3]])).toBeNull();
    // Two triples of seven that miss each other can never both be lines.
    expect(D.completeTriples(7, [[0, 1, 2], [3, 4, 5]])).toBeNull();
    expect(D.completeTriples(9, [])).toHaveLength(12);
  });
  it('has perfect clocks whose turns form a plane', () => {
    for (const [v, marks] of Object.entries(D.PERFECT_CLOCKS)) {
      const n = Number(v);
      expect(D.isDifferenceSet(n, marks)).toBe(true);
      const lines = Array.from({ length: n }, (_, k) => marks.map((m) => (m + k) % n));
      expect(D.checkBlocks(n, lines)).toMatchObject({ missing: 0, repeated: 0, badMeetings: 0 });
    }
    expect(D.isDifferenceSet(7, [0, 1, 2])).toBe(false);
    expect(D.completeMarks(13, 4, [0, 2])).toHaveLength(4);
    expect(D.completeMarks(7, 3, [0, 1, 2])).toBeNull();
    expect(D.completeMarks(43, 7, [])).toBeNull(); // no plane of order six
  });
  it('sends fifteen girls for seven walks', () => {
    for (const seed of [1, 2]) {
      const w = D.kirkmanWeek(makeRng(seed));
      expect(w).toHaveLength(7);
      expect(D.walkingPairs(w)).toMatchObject({ repeats: 0, never: 0 });
    }
  });
});

describe('Latin squares', () => {
  it('has orthogonal pairs, order ten included', () => {
    for (const n of [3, 4, 5, 7, 8, 9, 10]) {
      const [a, b] = L.orthogonalPair(n)!;
      expect(L.isLatin(a) && L.isLatin(b)).toBe(true);
      expect(L.pairsSeen(a, b)).toBe(n * n);
      const board = a.flatMap((r, i) => r.map((v, j) => v + n * b[i][j]));
      expect(L.officerFaults(n, board).total).toBe(0);
    }
    expect(L.orthogonalPair(6)).toBeNull();
  });
  it('counts completions', () => {
    const empty = (n: number) => Array.from({ length: n }, () => new Array<number>(n).fill(-1));
    for (let n = 1; n <= 5; n++) expect(L.completions(empty(n))).toBe(L.LATIN_COUNTS[n]);
    const s = empty(4);
    s[0][0] = 0;
    expect(L.completions(s)).toBe(BigInt(144));
    s[0][1] = 0;
    expect(L.completions(s)).toBe(BigInt(0));
    expect(L.clashes(s).size).toBe(2);
    // Given entries lower down are respected.
    const t = empty(3);
    t[2] = [0, 1, 2];
    expect(L.completions(t)).toBe(BigInt(2));
  });
  it('always finds a next row, and explains a dead end', () => {
    const rng = makeRng(10);
    for (const n of [4, 7, 10]) {
      const rows: number[][] = [];
      while (rows.length < n) {
        const r = L.completeRow(rows, new Array(n).fill(-1), rng);
        if (!('row' in r)) throw new Error('stuck');
        rows.push(r.row);
      }
      expect(L.isLatin(rows)).toBe(true);
    }
    const rows = [[0, 1, 2], [1, 2, 0]];
    const stuck = L.completeRow(rows, [-1, -1, -1].map((v, i) => (i === 0 ? 2 : v)));
    expect('row' in stuck && stuck.row).toEqual([2, 0, 1]);
    const bad = L.completeRow([[0, 1, 2, 3]], [1, 0, -1, -1]);
    expect('row' in bad && bad.row).toEqual([1, 0, 3, 2]);
    const dead = L.completeRow([[0, 1, 2, 3], [1, 0, 3, 2]], [2, -1, -1, 1]);
    if ('row' in dead) expect(dead.row).toHaveLength(4);
    else expect(dead.columns.length).toBe(dead.symbols.length + 1);
  });
  it('searches officers: orders four and five are solved, six is not', () => {
    for (const n of [4, 5]) {
      const s = new L.OfficerSearch(n, Array.from({ length: n * n }, (_, i) => i), makeRng(n));
      for (let i = 0; i < 60 && s.bestFaults; i++) s.run(50_000);
      expect(s.bestFaults).toBe(0);
      expect(L.officerFaults(n, s.best).total).toBe(0);
    }
    const six = new L.OfficerSearch(6, Array.from({ length: 36 }, (_, i) => i), makeRng(6));
    six.run(400_000);
    expect(six.bestFaults).toBeGreaterThan(0);
    expect(L.officerFaults(6, six.best).total).toBe(six.bestFaults);
    expect([...six.best].sort((a, b) => a - b)).toEqual(Array.from({ length: 36 }, (_, i) => i));
  });
  it('solves and makes sudokus', () => {
    const rng = makeRng(3);
    const full = L.shuffledSudoku(rng);
    expect(L.sudokuClashes(full).size).toBe(0);
    const puzzle = L.sudokuPuzzle(full, 28, rng);
    const s = L.sudokuSolutions(puzzle, 5);
    expect(s).toMatchObject({ count: 1, finished: true });
    expect(s.first).toEqual(full);
    expect(L.sudokuSolutions(new Array(81).fill(0), 50)).toMatchObject({ count: 50, finished: true });
    const clash = [...puzzle];
    clash[0] = clash[1] = 5;
    expect(L.sudokuSolutions(clash, 5).count).toBe(0);
  });
});
