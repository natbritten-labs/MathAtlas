import { describe, expect, it } from 'vitest';
import { covers, evalSop, literalCount, minimalSop, type Cell, type Implicant } from '@/lib/computers/boolean';

/**
 * The exact minimum cost of a sum of products by brute force: every product term that covers no 0
 * is a candidate, and a memoised search over the set of still-uncovered 1s finds the cover with
 * the fewest terms, then the fewest literals (the order minimalSop promises).
 */
function bruteMinimum(table: readonly Cell[], n: number): number {
  const ones = table.flatMap((v, i) => (v === 1 ? [i] : []));
  if (!ones.length) return 0;
  const cand: { mask: number; lits: number }[] = [];
  for (let m = 0; m < 1 << n; m++) {
    for (let v = 0; v < 1 << n; v++) {
      if (v & m) continue;
      const t: Implicant = { value: v, mask: m };
      let ok = true;
      let cover = 0;
      for (let r = 0; r < 1 << n; r++) {
        if (!covers(t, r)) continue;
        if (table[r] === 0) {
          ok = false;
          break;
        }
        const k = ones.indexOf(r);
        if (k >= 0) cover |= 1 << k;
      }
      if (ok && cover) cand.push({ mask: cover, lits: literalCount(t, n) });
    }
  }
  const memo = new Map<number, number>();
  const full = (1 << ones.length) - 1;
  const best = (uncovered: number): number => {
    if (!uncovered) return 0;
    const hit = memo.get(uncovered);
    if (hit !== undefined) return hit;
    const low = uncovered & -uncovered;
    let b = Infinity;
    for (const c of cand) if (c.mask & low) b = Math.min(b, 1000 + c.lits + best(uncovered & ~c.mask));
    memo.set(uncovered, b);
    return b;
  };
  return best(full);
}

const cost = (ts: Implicant[], n: number) => ts.length * 1000 + ts.reduce((s, t) => s + literalCount(t, n), 0);

function check(table: Cell[], n: number) {
  const got = minimalSop(table, n);
  for (let r = 0; r < 1 << n; r++) {
    if (table[r] === 1) expect(evalSop(got, r)).toBe(true);
    if (table[r] === 0) expect(evalSop(got, r)).toBe(false);
  }
  expect(cost(got, n), table.join('')).toBe(bruteMinimum(table, n));
}

describe('minimalSop really is minimal', () => {
  it('for every function of 2 and 3 variables, with and without don’t-cares', () => {
    for (const n of [2, 3]) {
      const rows = 1 << n;
      for (let code = 0; code < 3 ** rows; code++) {
        const table: Cell[] = [];
        let c = code;
        for (let r = 0; r < rows; r++) {
          table.push(([0, 1, 'x'] as Cell[])[c % 3]);
          c = Math.floor(c / 3);
        }
        check(table, n);
      }
    }
  });

  it('for every function of 4 variables, and a sample with don’t-cares', () => {
    for (let f = 0; f < 1 << 16; f += 1) {
      const table: Cell[] = Array.from({ length: 16 }, (_, r) => ((f >> r) & 1) as Cell);
      check(table, 4);
    }
    let s = 12345;
    const rand = () => ((s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 2 ** 32);
    for (let k = 0; k < 3000; k++) {
      const table: Cell[] = Array.from({ length: 16 }, () => ([0, 1, 'x'] as Cell[])[Math.floor(rand() * 3)]);
      check(table, 4);
    }
  });
});
