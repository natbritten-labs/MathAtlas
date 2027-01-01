import { describe, expect, it } from 'vitest';
import { getEntry } from '@/lib/bsd/catalogue';
import { chainOfLamps, allLamps, keyOf, overMiddle, sendBeam, shoreCubic, standsAt, type Place } from '@/lib/bsd/coast';
import { addPoints, invariants, negate, onCurve, samePoint, type Curve } from '@/lib/bsd/curve';
import { countedTo, HILLS, HILL_RANGE, HILL_STEPS, steepness, surveyHills } from '@/lib/bsd/hills';
import { fitExponent, runningProduct } from '@/lib/bsd/experiment';
import { independenceCheck, searchPoints } from '@/lib/bsd/point-search';
import { add, eq, mul, neg, q } from '@/lib/bsd/rational';
import { isClosedUnderAddition, torsionPoints } from '@/lib/bsd/torsion';

const ENDLESS = ['37a1', '389a1', '5077a1'];
/** The opening of the room starts its chain from these multiples of (0, 0) */
const OPENING_START = [[7], [5], [12], [2]];
const chains = ENDLESS.map((label) => ({ label, E: getEntry(label).curve, chain: chainOfLamps(label, 72, label === '37a1' ? OPENING_START : undefined) }));

/** Whether three places lie on one straight line, by the exact area of their triangle */
const inLine = (a: Place, b: Place, c: Place) => eq(
  mul(add(b.x, neg(a.x)), add(c.y, neg(a.y))),
  mul(add(c.x, neg(a.x)), add(b.y, neg(a.y))),
);

/** N_p by trying every pair, the point at infinity included */
const brute = (E: Curve, p: number) => {
  let n = 1;
  for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) {
    const d = y * y + E.a1 * x * y + E.a3 * y - (x * x * x + E.a2 * x * x + E.a4 * x + E.a6);
    if (((d % p) + p) % p === 0) n++;
  }
  return n;
};

describe('the lamps', () => {
  it('all satisfy the equation exactly, and none comes twice', () => {
    for (const { E, chain } of chains) {
      expect(chain).toHaveLength(72);
      const names = new Set<string>();
      for (const { at } of chain) {
        expect(onCurve(E, at)).toBe(true);
        names.add(keyOf(at));
        names.add(keyOf(negate(E, at)!));
      }
      expect(names.size).toBe(144);
    }
  });

  it('are each found by a beam between two that were lit before, apart from the first', () => {
    for (const { label, E, chain } of chains) {
      const lit = new Set<string>();
      for (const { at, from } of chain) {
        if (from) {
          for (const P of from) expect(lit.has(keyOf(P))).toBe(true);
          const { third } = sendBeam(label, ...from);
          expect(keyOf(negate(E, third)!)).toBe(keyOf(at));
        }
        lit.add(keyOf(at));
        lit.add(keyOf(negate(E, at)!));
      }
      expect(chain.filter(({ from }) => !from)).toHaveLength(label === '37a1' ? 4 : getEntry(label).rank);
    }
  });

  it('the opening’s later starting lamps come from its first two beams', () => {
    const { E, chain } = chains[0];
    const [seven, five, twelve, two] = chain.map(({ at }) => at);
    expect(samePoint(addPoints(E, seven, five), twelve)).toBe(true);
    expect(samePoint(addPoints(E, seven, negate(E, five)), two)).toBe(true);
    expect(keyOf(seven)).toBe('-5/9 8/27');
    expect(keyOf(five)).toBe('1/4 -5/8');
  });

  it('a plain search for short fractions finds no lamp that the chains miss', () => {
    for (const { label, E, chain } of chains) {
      const lit = new Set(chain.flatMap(({ at }) => [keyOf(at), keyOf(negate(E, at)!)]));
      const hits = searchPoints(E, 6).flatMap(({ point }) => (point ? [point] : []));
      expect(hits.length).toBeGreaterThan(4);
      for (const P of hits) expect(lit.has(keyOf(P)), `${label} ${keyOf(P)}`).toBe(true);
    }
  });

  it('the starting lamps are independent', () => {
    for (const { label, E } of chains) expect(independenceCheck(E, getEntry(label).generators).independent, label).toBe(true);
  });
});

describe('the beams', () => {
  it('land in line with both lamps, at a third place that has the right sum of x', () => {
    for (const { label, E, chain } of chains) {
      for (const { from } of chain.slice(0, 40)) {
        if (!from) continue;
        const [a, b] = from;
        const { kind, slope, third } = sendBeam(label, a, b);
        expect(onCurve(E, third)).toBe(true);
        if (kind === 'chord') expect(inLine(a, b, third!)).toBe(true);
        // The three roots of the cubic along a line of slope m add up to m² + a₁m − a₂
        const sum = add(add(mul(slope!, slope!), mul(q(E.a1), slope!)), q(-E.a2));
        expect(eq(add(add(a.x, b.x), third!.x), sum)).toBe(true);
      }
    }
  });

  it('a lamp and its mirror image stand equally far from the middle line, and the beam between them never lands', () => {
    for (const { label, E, chain } of chains) for (const { at } of chain.slice(0, 20)) {
      const twin = negate(E, at)!;
      expect(eq(at.x, twin.x)).toBe(true);
      expect(eq(overMiddle(E, at), neg(overMiddle(E, twin)))).toBe(true);
      expect(sendBeam(label, at, twin).third).toBeNull();
    }
  });

  it('every lamp stands on the symmetric curve that is drawn', () => {
    for (const { E, chain } of chains) {
      const [a, b, c, d] = shoreCubic(E);
      for (const { at } of chain) {
        const { x, y } = standsAt(E, at);
        const cubic = ((a * x + b) * x + c) * x + d;
        expect(Math.abs(y * y - cubic) / Math.max(1, Math.abs(x) ** 3)).toBeLessThan(1e-9);
      }
    }
  });
});

describe('the shore of four lamps', () => {
  const E = getEntry('11a1').curve;
  const four = allLamps('11a1');

  it('has four, and a fifth place at infinity', () => {
    expect(four.map(keyOf).sort()).toEqual(['16/1 -61/1', '16/1 60/1', '5/1 -6/1', '5/1 5/1']);
    expect(torsionPoints(E)).toHaveLength(5);
    expect(isClosedUnderAddition(E, torsionPoints(E))).toBe(true);
  });

  it('every beam finds one of the four again, or never lands', () => {
    const names = new Set(four.map(keyOf));
    for (const a of four) for (const b of four) {
      const { third } = sendBeam('11a1', a, b);
      if (third) expect(names.has(keyOf(third))).toBe(true);
      else expect(samePoint(b, negate(E, a))).toBe(true);
    }
  });

  it('refuses to make an endless chain there, or a full list elsewhere', () => {
    expect(() => chainOfLamps('11a1', 5)).toThrow(/few/);
    expect(() => allLamps('37a1')).toThrow(/endless/);
  });
});

describe('the hills', () => {
  it('have the height that counting every pair gives, for the primes up to 97', () => {
    for (const [label, heights] of Object.entries(HILLS)) {
      const { curve: E } = getEntry(label);
      const { discriminant } = invariants(E);
      let log = 0;
      let i = 0;
      for (let n = 2; n <= 97; n++) {
        while (i <= HILL_STEPS && countedTo(i / HILL_STEPS) < n) { expect(Math.abs(heights[i] - log), `${label} at ${i}`).toBeLessThan(0.00051); i++; }
        const prime = Array.from({ length: n - 2 }, (_, k) => k + 2).every((k) => n % k !== 0);
        if (prime && discriminant % BigInt(n) !== BigInt(0)) log += Math.log(brute(E, n) / n);
      }
      expect(i).toBeGreaterThan(20);
    }
  });

  it('are what a fresh count gives all the way to 100,000', () => {
    expect(countedTo(0)).toBe(HILL_RANGE[0]);
    expect(countedTo(1)).toBe(HILL_RANGE[1]);
    for (const [label, heights] of Object.entries(HILLS)) {
      expect(heights).toHaveLength(HILL_STEPS + 1);
      surveyHills(label).forEach((h, i) => expect(Math.abs(h - heights[i])).toBeLessThan(0.0011));
    }
  }, 30_000);

  it('grow steeper in the order of the ranks, near the slope that the lesson fits', () => {
    const slopes = ['11a1', ...ENDLESS].map((label) => steepness(HILLS[label])!);
    slopes.forEach((s, rank) => expect(Math.abs(s - rank)).toBeLessThan(0.35));
    for (let i = 1; i < 4; i++) expect(slopes[i]).toBeGreaterThan(slopes[i - 1] + 0.6);
    expect(Math.abs(slopes[1] - fitExponent(runningProduct(getEntry('37a1').curve, 100_000), 50)!.slope)).toBeLessThan(0.05);
    expect(steepness(HILLS['37a1'], 0.3)).toBeNull();
  }, 30_000);
});
