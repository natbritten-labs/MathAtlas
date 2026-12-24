import { describe, expect, it } from 'vitest';
import { allEquilibria, bestCorrelated, eliminate, guarantees, isEquilibrium, lemkeHowson, nextRemoval, outcome, pureEquilibria, solveZeroSum, temptation, weakDominator, type Bimatrix } from '@/lib/game-theory/bimatrix';
import { ONE, ZERO, compare, eq, matrix, parsePayoff, q, show, showShort, sign, simplex, solveSquare, sub, times, toNumber, total, transpose, type Q } from '@/lib/game-theory/exact';
import { makeRng } from '@/lib/codes/random';

const game = (a: number[][], b: number[][]): Bimatrix => ({ a: matrix(a), b: matrix(b) });
const text = (p: readonly Q[]) => p.map(show).join(' ');

/** Independent of the polytope method: guess which strategies are used, then solve for indifference. */
function bySupports(g: Bimatrix): string[] {
  const m = g.a.length;
  const n = g.a[0].length;
  const sets = (k: number) => Array.from({ length: 2 ** k - 1 }, (_, s) => Array.from({ length: k }, (__, i) => i).filter((i) => ((s + 1) >> i) & 1));
  const mix = (pays: Q[][], size: number, mine: number[], theirs: number[]): Q[] | null => {
    const k = theirs.length;
    const rows = [...mine.slice(1).map((i) => theirs.map((j) => sub(pays[i][j], pays[mine[0]][j]))), theirs.map(() => ONE)];
    const s = solveSquare(rows, [...mine.slice(1).map(() => ZERO), ONE]);
    if (!s || s.some((v) => sign(v) <= 0) || k !== mine.length) return null;
    return Array.from({ length: size }, (_, j) => (theirs.includes(j) ? s[theirs.indexOf(j)] : ZERO));
  };
  const found: string[] = [];
  for (const I of sets(m)) for (const J of sets(n)) {
    if (I.length !== J.length) continue;
    const y = mix(g.a.map((r) => [...r]), n, I, J);
    const x = mix(transpose(g.b), m, J, I);
    if (x && y && isEquilibrium(g, x, y)) found.push(`${text(x)} | ${text(y)}`);
  }
  return found.sort();
}

describe('exact arithmetic', () => {
  it('reads payoffs and refuses anything else', () => {
    for (const [t, v] of [['3', '3'], ['-2', '−2'], ['−2', '−2'], ['1.5', '3/2'], ['2/6', '1/3'], ['.5', '1/2'], ['-0', '0']]) expect(show(parsePayoff(t)!)).toBe(v);
    for (const t of ['', ' ', '-', '.', 'abc', '1/0', '1e9', '1000', '/3', '1/2/3', '1.2345', '∞']) expect(parsePayoff(t), t).toBeNull();
    expect(showShort(q(12345, 67891))).toBe('≈0.182');
  });
  it('the simplex method matches a worked example and spots an unbounded one', () => {
    // Maximise 3x + 5y with x ≤ 4, 2y ≤ 12, 3x + 2y ≤ 18: the answer is 36 at (2, 6).
    const r = simplex(matrix([[1, 0], [0, 2], [3, 2]]), [q(4), q(12), q(18)], [q(3), q(5)])!;
    expect([show(r.best), text(r.x), text(r.prices)]).toEqual(['36', '2 6', '0 3/2 1']);
    expect(simplex(matrix([[-1]]), [ONE], [ONE])).toBeNull();
  });
});

describe('dominance', () => {
  it('finds a strategy beaten only by a mix', () => {
    const g = game([[3, 0], [0, 3], [1, 1]], [[0, 0], [0, 0], [0, 0]]);
    const step = nextRemoval(g, [0, 1, 2], [0, 1])!;
    expect(step).toMatchObject({ player: 'row', index: 2, pure: false });
    const gains = times(transpose(g.a), step.by).map((v, j) => sign(sub(v, g.a[2][j])));
    expect(gains).toEqual([1, 1]);
    // At 3/2 it is only matched, not beaten.
    expect(nextRemoval({ ...g, a: [...matrix([[3, 0], [0, 3]]), [q(3, 2), q(3, 2)]] }, [0, 1, 2], [0, 1])).toBeNull();
  });
  it('solves a game by striking out one strategy after another', () => {
    const g = game([[3, 0, 2], [1, 2, 1], [0, 1, 4]], [[1, 2, 0], [2, 1, 0], [1, 3, 0]]);
    const { steps, rows, cols } = eliminate(g);
    expect(steps[0]).toMatchObject({ player: 'column', index: 2 });
    expect(rows.length * cols.length).toBeGreaterThan(0);
    for (const s of allEquilibria(g)) for (const e of s.corners) {
      e.x.forEach((p, i) => sign(p) > 0 && expect(rows).toContain(i));
      e.y.forEach((p, j) => sign(p) > 0 && expect(cols).toContain(j));
    }
  });
  it('tells weak from strict', () => {
    expect(weakDominator(matrix([[1, 1], [1, 0]]), 1)).toBe(0);
    expect(weakDominator(matrix([[1, 1], [1, 1]]), 1)).toBeNull();
  });
});

describe('equilibria', () => {
  it('of the classic games', () => {
    const list = (g: Bimatrix) => allEquilibria(g).flatMap((s) => s.corners.map((e) => `${text(e.x)} | ${text(e.y)}`)).sort();
    expect(list(game([[3, 0], [5, 1]], [[3, 5], [0, 1]]))).toEqual(['0 1 | 0 1']);
    expect(list(game([[1, -1], [-1, 1]], [[-1, 1], [1, -1]]))).toEqual(['1/2 1/2 | 1/2 1/2']);
    expect(list(game([[3, 0], [0, 2]], [[2, 0], [0, 3]]))).toEqual(['0 1 | 0 1', '1 0 | 1 0', '3/5 2/5 | 2/5 3/5']);
    expect(list(game([[0, -1, 1], [1, 0, -1], [-1, 1, 0]], [[0, 1, -1], [-1, 0, 1], [1, -1, 0]]))).toEqual(['1/3 1/3 1/3 | 1/3 1/3 1/3']);
  });
  it('reports a continuum as a family, not as points', () => {
    // The row player does not care; any mix with at least half on the first row keeps the column player at the first column.
    const [s, ...more] = allEquilibria(game([[1, 0], [1, 0]], [[1, 0], [0, 1]]));
    expect(more).toHaveLength(0);
    expect(s.continuum).toBe(true);
    expect(s.corners.length).toBeGreaterThan(2);
    const nothing = allEquilibria(game([[0, 0], [0, 0]], [[0, 0], [0, 0]]));
    expect(nothing).toHaveLength(1);
    expect(nothing[0].corners).toHaveLength(4);
  });
  it('agrees with support enumeration, Lemke–Howson and Wilson’s odd-number rule on random games', () => {
    const rng = makeRng(7);
    for (let t = 0; t < 40; t++) {
      const m = 2 + (t % 3);
      const n = 2 + (Math.floor(t / 3) % 3);
      const roll = () => Array.from({ length: m }, () => Array.from({ length: n }, () => Math.floor(rng() * 1000)));
      const g = game(roll(), roll());
      const sets = allEquilibria(g);
      expect(sets.every((s) => !s.continuum)).toBe(true);
      const mine = sets.map((s) => `${text(s.corners[0].x)} | ${text(s.corners[0].y)}`).sort();
      expect(mine).toEqual(bySupports(g));
      expect(mine.length % 2).toBe(1);
      for (let k = 0; k < m + n; k++) {
        const e = lemkeHowson(g, k);
        expect(mine).toContain(`${text(e.x)} | ${text(e.y)}`);
      }
      const sure = pureEquilibria(g).length;
      expect(sets.filter((s) => s.corners[0].x.some((p) => eq(p, ONE)) && s.corners[0].y.some((p) => eq(p, ONE)))).toHaveLength(sure);
    }
  });
  it('every corner of every family is an equilibrium, ties included, and Lemke–Howson still ends', () => {
    const rng = makeRng(11);
    for (let t = 0; t < 60; t++) {
      const roll = () => Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => Math.floor(rng() * 3)));
      const g = game(roll(), roll());
      const sets = allEquilibria(g);
      expect(sets.length).toBeGreaterThan(0);
      for (const s of sets) for (const e of s.corners) expect(isEquilibrium(g, e.x, e.y)).toBe(true);
      for (const [i, j] of pureEquilibria(g)) expect(sets.some((s) => s.corners.some((e) => eq(e.x[i], ONE) && eq(e.y[j], ONE)))).toBe(true);
      for (let k = 0; k < 6; k++) {
        const e = lemkeHowson(g, k);
        expect(isEquilibrium(g, e.x, e.y)).toBe(true);
      }
    }
  });
});

describe('zero-sum games', () => {
  it('both players’ guarantees meet', () => {
    const rng = makeRng(3);
    for (let t = 0; t < 40; t++) {
      const m = 1 + (t % 5);
      const n = 1 + (Math.floor(t / 5) % 5);
      const a = matrix(Array.from({ length: m }, () => Array.from({ length: n }, () => Math.floor(rng() * 13) - 6)));
      const s = solveZeroSum(a);
      const { floor, ceiling } = guarantees(a, s.x, s.y);
      expect([show(floor), show(ceiling)]).toEqual([show(s.value), show(s.value)]);
      expect([show(total(s.x)), show(total(s.y))]).toEqual(['1', '1']);
      expect([...s.x, ...s.y].every((p) => sign(p) >= 0)).toBe(true);
    }
  });
  it('knows two games by heart', () => {
    expect(show(solveZeroSum(matrix([[0, -1, 1], [1, 0, -1], [-1, 1, 0]])).value)).toBe('0');
    // Two-finger Morra: the player who wins on even totals loses 1/12 a round.
    const morra = solveZeroSum(matrix([[2, -3], [-3, 4]]));
    expect([show(morra.value), text(morra.x), text(morra.y)]).toEqual(['−1/12', '7/12 5/12', '7/12 5/12']);
  });
});

describe('correlated equilibrium', () => {
  const chicken = game([[6, 2], [7, 0]], [[6, 7], [2, 0]]);
  it('beats every mixture of equilibria in Aumann’s example', () => {
    const c = bestCorrelated(chicken);
    expect([show(c.rowGets), show(c.columnGets)]).toEqual(['21/4', '21/4']);
    expect(c.p.map(text)).toEqual(['1/2 1/4', '1/4 0']);
    expect(temptation(chicken, c.p.map((r) => r.map(toNumber)))).toBeLessThan(1e-12);
    expect(temptation(chicken, [[1, 0], [0, 0]])).toBe(1);
  });
  it('does at least as well as any Nash equilibrium', () => {
    const rng = makeRng(5);
    for (let t = 0; t < 25; t++) {
      const roll = () => Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => Math.floor(rng() * 9) - 4));
      const g = game(roll(), roll());
      const c = bestCorrelated(g);
      expect(show(total(c.p.flat()))).toBe('1');
      expect(temptation(g, c.p.map((r) => r.map(toNumber)))).toBeLessThan(1e-12);
      const best = sub(c.rowGets, sub(ZERO, c.columnGets));
      for (const s of allEquilibria(g)) for (const e of s.corners) {
        expect(compare(best, sub(e.rowGets, sub(ZERO, e.columnGets)))).toBeGreaterThanOrEqual(0);
        const p = e.x.map((v) => e.y.map((w) => toNumber(v) * toNumber(w)));
        expect(temptation(g, p)).toBeLessThan(1e-9);
      }
    }
  });
  it('outcome multiplies through', () => {
    const e = outcome(chicken, [q(2, 3), q(1, 3)], [q(2, 3), q(1, 3)]);
    expect(show(e.rowGets)).toBe('14/3');
  });
});
