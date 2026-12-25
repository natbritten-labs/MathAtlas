import { describe, expect, it } from 'vitest';
import { changeTable, changeWay, largestGap, randomWay } from '@/lib/combinatorics/change';
import { cyclotomic, dieFactors, lookalikes, product, readDie } from '@/lib/combinatorics/dice';
import { listObjects, thingText } from '@/lib/combinatorics/objects';
import { SOUTH, direction, emptyAztec, inDiamond, shuffleStep, turnPair, type Aztec } from '@/lib/combinatorics/dominoes';
import { makeRng } from '@/lib/combinatorics/random';
import { CornerGrowth, cornerProfile, turnedEdge } from '@/lib/combinatorics/tableaux';
import { allStrips, aroundCircle, randomStrip, ruleFromRoots, runRule, stripCounts, stripGrowth, tileShares, type Complex } from '@/lib/combinatorics/recurrence';
import { countSpec, readSpec } from '@/lib/combinatorics/series';

const spec = (text: string) => {
  const s = readSpec(text);
  if (!s.ok) throw new Error(s.error);
  return s.value;
};

describe('objects written out', () => {
  it('lists exactly as many different objects as the machine counts', () => {
    for (const text of ['T = Z * Seq(T)', 'T = Seq(T) * Z', 'B = 1 + Z*B*B', 'P = Set(Z Seq(Z))', 'D = Distinct(Z Seq(Z))', 'N = Cyc(2Z)', 'R = Z*Set(R)', 'M = 1 + Z*M + Z^2*M*M', 'W = Seq(3Z + Z^2)', 'W = 1 + A + B; A = Z*(1 + B); B = Z*(1 + A)', 'C = Set(Cyc(Z))']) {
      const s = spec(text);
      const counts = countSpec(s, 6);
      if (!counts.ok) throw new Error(counts.error);
      counts.value.forEach((c, n) => {
        const all = listObjects(s, n)!;
        expect(all.length, `${text} at ${n}`).toBe(Number(c));
        expect(all.every((t) => (thingText(t).match(/●/g) ?? []).length === n)).toBe(true);
      });
    }
    // Different trees read differently.
    const trees = listObjects(spec('T = Z * Seq(T)'), 5)!.map(thingText);
    expect(new Set(trees).size).toBe(14);
  });
  it('stops at its budget instead of running away', () => {
    expect(listObjects(spec('W = Seq(9Z)'), 8, 2000)).toBeNull();
    expect(listObjects(spec('W = 999 Z'), 1)).toBeNull();
  });
});

describe('making change', () => {
  it('agrees with trying every handful', () => {
    const coins = [2, 5, 7];
    const table = changeTable(coins, 40);
    for (let a = 0; a <= 40; a++) {
      const seen = new Set<string>();
      for (let x = 0; 2 * x <= a; x++) for (let y = 0; 2 * x + 5 * y <= a; y++) if ((a - 2 * x - 5 * y) % 7 === 0) seen.add([x, y, (a - 2 * x - 5 * y) / 7].join());
      expect(Number(table[3][a])).toBe(seen.size);
      const listed = Array.from({ length: seen.size }, (_, i) => changeWay(coins, table, a, BigInt(i)).join());
      expect(new Set(listed)).toEqual(seen);
    }
    // Pólya's dollar: 292 ways with 1, 5, 10, 25 and 50 cents.
    expect(Number(changeTable([1, 5, 10, 25, 50], 100)[5][100])).toBe(292);
    expect(randomWay([4, 6], changeTable([4, 6], 10), 7, makeRng(1))).toBeNull();
  });
  it('knows the largest amount that cannot be made', () => {
    expect(largestGap([3, 5])).toBe(7);
    expect(largestGap([6, 9, 20])).toBe(43);
    expect(largestGap([1, 7])).toBe(-1);
    expect(largestGap([4, 6])).toBeNull();
    expect(largestGap([])).toBeNull();
    expect(largestGap([5])).toBeNull();
  });
});

describe('dice', () => {
  it('splits an ordinary die into factors', () => {
    expect(cyclotomic(6)).toEqual([BigInt(1), -BigInt(1), BigInt(1)]);
    for (const n of [4, 6, 8, 9, 12, 20]) expect(readDie(product(dieFactors(n)), n)).toEqual({ ok: true, faces: Array.from({ length: n }, (_, i) => i + 1) });
    expect(readDie(product(dieFactors(6).slice(0, 2)), 6)).toEqual({ ok: false, why: 'sides', sides: 2 });
  });
  it('finds Sicherman’s dice and no other pair, against a full search', () => {
    expect(lookalikes(6)).toEqual([[[1, 2, 2, 3, 3, 4], [1, 3, 4, 5, 6, 8]], [[1, 2, 3, 4, 5, 6], [1, 2, 3, 4, 5, 6]]].sort((a, b) => a[0][5] - b[0][5]));
    // Four sides: try every pair of dice with faces from 1 to 7.
    const dice: number[][] = [];
    for (let a = 1; a <= 7; a++) for (let b = a; b <= 7; b++) for (let c = b; c <= 7; c++) for (let d = c; d <= 7; d++) dice.push([a, b, c, d]);
    const sums = (x: number[], y: number[]) => x.flatMap((u) => y.map((v) => u + v)).sort((p, q) => p - q).join();
    const want = sums([1, 2, 3, 4], [1, 2, 3, 4]);
    const found = dice.flatMap((x, i) => dice.slice(i).filter((y) => x[0] + y[0] === 2 && x[3] + y[3] === 8 && sums(x, y) === want).map((y) => [x, y]));
    expect(new Set(lookalikes(4).map((p) => p.map(String).sort().join('|')))).toEqual(new Set(found.map((p) => p.map(String).sort().join('|'))));
  });
});

describe('recurrences', () => {
  it('turns roots into a rule and back into a sequence', () => {
    const phi = (1 + Math.sqrt(5)) / 2;
    const rule = ruleFromRoots([[phi, 0], [1 - phi, 0]]);
    expect(rule[0]).toBeCloseTo(1, 12);
    expect(rule[1]).toBeCloseTo(1, 12);
    expect(runRule([1, 1], [0, 1], 10)).toEqual([0, 1, 1, 2, 3, 5, 8, 13, 21, 34, 55]);
    // A pair on the unit circle at 60° repeats every six steps.
    const six = runRule(ruleFromRoots([[0.5, Math.sqrt(3) / 2], [0.5, -Math.sqrt(3) / 2]]), [0, 1], 18);
    six.slice(6).forEach((v, i) => expect(v).toBeCloseTo(six[i], 9));
    expect(ruleFromRoots([[1, 0], [1, 0], [1, 0]])).toEqual([3, -3, 1]);
  });
  it('counts and samples strips', () => {
    for (const colours of [[1, 1], [2, 0, 1], [0, 1, 1], [1, 2, 0, 1]]) {
      const f = stripCounts(colours, 9);
      f.forEach((v, n) => expect(allStrips(colours, n).length).toBe(Number(v)));
      const long = stripCounts(colours, 400);
      expect(Number((long[400] * BigInt(10) ** BigInt(9)) / long[399]) / 1e9).toBeCloseTo(stripGrowth(colours), 6);
      expect(tileShares(colours).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 9);
    }
    expect(stripGrowth([0, 0])).toBe(0);
    expect(randomStrip([0, 1], 7, makeRng(1))).toBeNull();
    // All eight coverings of five cells turn up equally often.
    const rng = makeRng(3);
    const seen = new Map<string, number>();
    for (let i = 0; i < 8000; i++) {
      const key = randomStrip([1, 1], 5, rng)!.map((t) => t.length).join('');
      seen.set(key, (seen.get(key) ?? 0) + 1);
    }
    expect(seen.size).toBe(8);
    for (const v of seen.values()) expect(Math.abs(v - 1000)).toBeLessThan(150);
  });
  it('reads coefficients off a circle, and loses a pole’s share outside it', () => {
    const inverse = ([x, y]: Complex): Complex => [x / (x * x + y * y), -y / (x * x + y * y)];
    const fib = ([x, y]: Complex): Complex => inverse([1 - x - (x * x - y * y), -y - 2 * x * y]);
    for (const r of [0.2, 0.4, 0.58]) expect(aroundCircle(fib, 10, r).mean[0]).toBeCloseTo(89, 5);
    // Past the pole at 0.618 only the other root's part is left; past both, nothing.
    const psi = (1 - Math.sqrt(5)) / 2;
    expect(aroundCircle(fib, 10, 1).mean[0]).toBeCloseTo(-(psi ** 11) / Math.sqrt(5), 6);
    expect(aroundCircle(fib, 10, 2.5).mean[0]).toBeCloseTo(0, 6);
  });
});

describe('turning pairs in the Aztec diamond', () => {
  /** The dominoes as cell pairs, checked to cover every square of the diamond once. */
  const cover = (a: Aztec): boolean => {
    const s = 2 * a.order;
    const hit = new Uint8Array(s * s);
    a.tiles.forEach((code, k) => {
      const d = direction(code);
      if (!d) return;
      hit[k]++;
      hit[d <= SOUTH ? k + 1 : k + s]++;
    });
    return hit.every((v, k) => v === (inDiamond(a.order, k % s, Math.floor(k / s)) ? 1 : 0));
  };
  it('keeps a tiling a tiling, also when it grows on', () => {
    const rng = makeRng(8);
    let a = emptyAztec();
    for (let i = 0; i < 9; i++) a = shuffleStep(a, rng);
    let turned = 0;
    for (let i = 0; i < 400; i++) {
      const next = turnPair(a, Math.floor(rng() * 18), Math.floor(rng() * 18));
      if (!next) continue;
      turned++;
      a = next;
      expect(cover(a)).toBe(true);
    }
    expect(turned).toBeGreaterThan(50);
    // Every direction still agrees with the chessboard, or the next step would leave gaps.
    for (let i = 0; i < 6; i++) {
      a = shuffleStep(a, rng);
      expect(cover(a)).toBe(true);
    }
  });
});

describe('shapes grown at the corners', () => {
  it('stay partitions and settle on the parabola', () => {
    const g = new CornerGrowth(makeRng(4));
    for (let i = 0; i < 4000; i++) g.step();
    expect(g.shape.reduce((a, b) => a + b, 0)).toBe(4000);
    expect(g.shape.every((v, i) => i === 0 || v <= g.shape[i - 1])).toBe(true);
    const root = Math.sqrt(4000);
    for (const [u, v] of turnedEdge(g.shape)) if (Math.abs(u / root) < 1.8) expect(Math.abs(v / root - cornerProfile(u / root))).toBeLessThan(0.16);
  });
  it('has a limit curve that encloses area one and meets the axes at √6', () => {
    let area = 0;
    for (let i = 0; i < 4000; i++) {
      const u = -Math.sqrt(6) + (2 * Math.sqrt(6) * (i + 0.5)) / 4000;
      area += ((cornerProfile(u) - Math.abs(u)) * 2 * Math.sqrt(6)) / 4000 / 2;
    }
    expect(area).toBeCloseTo(1, 5);
    expect(cornerProfile(Math.sqrt(6))).toBeCloseTo(Math.sqrt(6), 9);
  });
});
