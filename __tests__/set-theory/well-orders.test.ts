import { describe, expect, it, vi } from 'vitest';

vi.setConfig({ testTimeout: 30_000 });
import {
  approxLog10,
  belowOmegaOmega,
  coefficientAt,
  cutHead,
  decrement,
  degree,
  endBaseDegree2,
  goodsteinRun,
  headCount,
  heads,
  hereditaryText,
  hydraFrom,
  hydraKey,
  hydraOrdinal,
  layout,
  lowerTerm,
  markLevel,
  NAT_ORDERS,
  ordinalText,
  picOf,
  plusPic,
  predecessor,
  timesPic,
  typeOf,
  type HydraNode,
} from '@/lib/set-theory/well-orders';
import { add, compare, equals, evaluate, format, goodstein, hereditary, mul, nat, OMEGA, omegaPow, ONE_ORD, successor, ZERO_ORD, type Ordinal } from '@/lib/set-theory/ordinals';
import { seededRng } from '@/lib/crypto/random';

/** A random ordinal below ω^4 with coefficients up to 4. */
function randomOrdinal(rng: () => number): Ordinal {
  let a: Ordinal = ZERO_ORD;
  for (let k = 3; k >= 0; k--) {
    const c = Math.floor(rng() * 5);
    if (c > 0) a = add(a, mul(omegaPow(nat(k)), nat(c)));
  }
  return a;
}

describe('text', () => {
  it('writes ω^ω without brackets and cuts long sums', () => {
    expect(ordinalText(omegaPow(OMEGA))).toBe('ω^ω');
    expect(ordinalText(add(mul(omegaPow(OMEGA), nat(2)), nat(1)))).toBe('ω^ω·2 + 1');
    expect(ordinalText(omegaPow(add(OMEGA, ONE_ORD)))).toBe('ω^(ω + 1)');
    const long = add(add(add(omegaPow(nat(3)), omegaPow(nat(2))), OMEGA), nat(5));
    expect(ordinalText(long, 2)).toBe('ω^3 + ω^2 + …');
    expect(ordinalText(long, 4)).toBe('ω^3 + ω^2 + ω + 5');
    // The top-level split ignores the " + " inside an exponent.
    expect(ordinalText(add(omegaPow(add(OMEGA, ONE_ORD)), nat(2)), 1)).toBe('ω^(ω + 1) + …');
  });

  it('writes hereditary base with plain exponents', () => {
    expect(hereditaryText(hereditary(BigInt(4), BigInt(2)), BigInt(2))).toBe('2^2');
    expect(hereditaryText(hereditary(BigInt(26), BigInt(3)), BigInt(3))).toBe('2·3^2 + 2·3 + 2');
  });
});

describe('small helpers', () => {
  it('finds predecessors of successors only', () => {
    expect(predecessor(ZERO_ORD)).toBeNull();
    expect(predecessor(OMEGA)).toBeNull();
    expect(equals(predecessor(add(OMEGA, nat(3)))!, add(OMEGA, nat(2)))).toBe(true);
    expect(equals(predecessor(add(OMEGA, ONE_ORD))!, OMEGA)).toBe(true);
    const rng = seededRng(11);
    for (let i = 0; i < 300; i++) {
      const a = randomOrdinal(rng);
      expect(equals(predecessor(successor(a))!, a)).toBe(true);
    }
  });

  it('reads degrees and coefficients', () => {
    const a = add(mul(omegaPow(nat(2)), nat(3)), nat(4));
    expect(degree(a)).toBe(2);
    expect(degree(ZERO_ORD)).toBe(0);
    expect(degree(omegaPow(OMEGA))).toBeNull();
    expect(coefficientAt(a, 2)).toBe(3);
    expect(coefficientAt(a, 1)).toBe(0);
    expect(belowOmegaOmega(a)).toBe(true);
    expect(belowOmegaOmega(omegaPow(OMEGA))).toBe(false);
    expect(markLevel(ZERO_ORD)).toBeGreaterThan(markLevel(omegaPow(nat(2))));
    expect(markLevel(omegaPow(nat(2)))).toBeGreaterThan(markLevel(OMEGA));
    expect(markLevel(OMEGA)).toBeGreaterThan(markLevel(nat(5)));
  });
});

describe('pictures', () => {
  it('round trips through picOf, typeOf and format', () => {
    const rng = seededRng(3);
    for (let i = 0; i < 300; i++) {
      const a = randomOrdinal(rng);
      const back = typeOf(picOf(a)!);
      expect(format(back)).toBe(format(a));
    }
    expect(format(typeOf(picOf(omegaPow(OMEGA))!))).toBe(format(omegaPow(OMEGA)));
    expect(picOf(omegaPow(add(OMEGA, ONE_ORD)))).toBeNull();
  });

  it('adds and multiplies pictures exactly as ordinals', () => {
    const rng = seededRng(5);
    for (let i = 0; i < 300; i++) {
      const a = randomOrdinal(rng);
      const b = randomOrdinal(rng);
      expect(equals(typeOf(plusPic(picOf(a)!, picOf(b)!)), add(a, b))).toBe(true);
      expect(equals(typeOf(timesPic(picOf(a)!, picOf(b)!)), mul(a, b))).toBe(true);
    }
    // The textbook cases: 1 + ω = ω, ω + 1 > ω, 2·ω = ω, ω·2 = ω + ω.
    expect(equals(typeOf(plusPic(picOf(ONE_ORD)!, picOf(OMEGA)!)), OMEGA)).toBe(true);
    expect(compare(typeOf(plusPic(picOf(OMEGA)!, picOf(ONE_ORD)!)), OMEGA)).toBeGreaterThan(0);
    expect(equals(typeOf(timesPic(picOf(nat(2))!, picOf(OMEGA)!)), OMEGA)).toBe(true);
    expect(equals(typeOf(timesPic(picOf(OMEGA)!, picOf(nat(2))!)), add(OMEGA, OMEGA))).toBe(true);
  });

  it('lays points out in increasing order, each tick labelled with its position', () => {
    const rng = seededRng(8);
    for (let i = 0; i < 40; i++) {
      const a = randomOrdinal(rng);
      if (a.length === 0) continue;
      const { ticks } = layout(picOf(a)!, 0, 800);
      expect(ticks.length).toBeGreaterThan(0);
      expect(ticks.length).toBeLessThan(4000);
      expect(format(ticks[0].pos)).toBe('0');
      for (let j = 1; j < ticks.length; j++) {
        expect(compare(ticks[j - 1].pos, ticks[j].pos)).toBeLessThan(0);
        expect(ticks[j].x).toBeGreaterThanOrEqual(ticks[j - 1].x);
        expect(compare(ticks[j].pos, a)).toBeLessThan(0);
      }
    }
  });

  it('shows ω·2 + 3 as two runs then three points, with the limits ω and ω·2 on the ruler', () => {
    const a = add(mul(OMEGA, nat(2)), nat(3));
    const { ticks } = layout(picOf(a)!, 0, 1000);
    const texts = ticks.map((t) => ordinalText(t.pos));
    expect(texts).toContain('ω');
    expect(texts).toContain('ω·2');
    expect(texts.slice(-3)).toEqual(['ω·2', 'ω·2 + 1', 'ω·2 + 2']);
    // The tower 1 + ω + ω² + … reaches past every ω^k.
    const tower = layout(picOf(omegaPow(OMEGA))!, 0, 1000).ticks.map((t) => ordinalText(t.pos));
    for (const s of ['0', '1', 'ω', 'ω^2', 'ω^3', 'ω^4']) expect(tower).toContain(s);
  });

  it('marks the copies of a product', () => {
    // ω·3 is three copies of ω: three brackets.
    expect(layout(timesPic(picOf(OMEGA)!, picOf(nat(3))!), 0, 600).brackets).toHaveLength(3);
    expect(layout(picOf(ZERO_ORD)!, 0, 600).ticks).toHaveLength(0);
  });
});

describe('well-orders of ℕ', () => {
  it('has the named order types', () => {
    const types = Object.fromEntries(NAT_ORDERS.map((o) => [o.id, ordinalText(o.type)]));
    expect(types).toEqual({ usual: 'ω', zeroLast: 'ω + 1', evensOdds: 'ω·2', mod3: 'ω·3', pairs: 'ω^2' });
  });

  it('places the numbers bijectively below the order type, in agreement with numberAt', () => {
    for (const o of NAT_ORDERS) {
      const seen = new Set<string>();
      for (let n = 0; n < 5000; n++) {
        const p = o.position(n);
        expect(compare(p, o.type)).toBeLessThan(0);
        expect(o.numberAt(p)).toBe(n);
        const key = format(p);
        expect(seen.has(key)).toBe(false);
        seen.add(key);
      }
      // Onto: every position ω·i + j with small i and j below the type holds a number.
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 30; j++) {
          const p = add(mul(OMEGA, nat(i)), nat(j));
          if (compare(p, o.type) < 0) expect(o.numberAt(p)).not.toBeNull();
          else expect(o.numberAt(p)).toBeNull();
        }
    }
  });

  it('agrees with the pictures: 0 moved to the end sits at the last point of ω + 1', () => {
    const zl = NAT_ORDERS.find((o) => o.id === 'zeroLast')!;
    const { ticks } = layout(picOf(zl.type)!, 0, 800);
    expect(zl.numberAt(ticks[ticks.length - 1].pos)).toBe(0);
  });
});

describe('descending chains', () => {
  it('always goes down, however much is put back', () => {
    const rng = seededRng(21);
    for (let i = 0; i < 400; i++) {
      const a = randomOrdinal(rng);
      for (let t = 0; t < a.length; t++) {
        const m = Math.floor(rng() * 1e6);
        const b = lowerTerm(a, t, m)!;
        expect(compare(b, a)).toBeLessThan(0);
        expect(belowOmegaOmega(b)).toBe(true);
      }
    }
    expect(lowerTerm(OMEGA, 1, 3)).toBeNull();
    expect(lowerTerm(OMEGA, 0, -1)).toBeNull();
    expect(ordinalText(lowerTerm(add(mul(OMEGA, nat(2)), nat(3)), 0, 50)!)).toBe('ω + 50');
  });

  it('reaches 0 in finitely many random steps', () => {
    const rng = seededRng(4);
    let a: Ordinal = add(add(omegaPow(nat(2)), mul(OMEGA, nat(2))), nat(3));
    let steps = 0;
    while (a.length > 0 && steps < 1e6) {
      const t = Math.floor(rng() * a.length);
      a = lowerTerm(a, t, Math.floor(rng() * 20))!;
      steps++;
    }
    expect(a.length).toBe(0);
  });
});

describe('Goodstein sequences', () => {
  it('agrees with the exact sequence in ordinals.ts', () => {
    for (let n = 1; n <= 20; n++) {
      const exact = goodstein(n, 60, 3000);
      const run = goodsteinRun(n, 60, 3002);
      const k = Math.min(exact.steps.length, run.rows.length);
      expect(k).toBeGreaterThan(0);
      for (let i = 0; i < k; i++) {
        expect(run.rows[i].base).toBe(exact.steps[i].base);
        expect(run.rows[i].value).toBe(exact.steps[i].value);
        expect(format(run.rows[i].ordinal)).toBe(format(exact.steps[i].ordinal));
      }
    }
  });

  it('ends 3, 3, 3, 2, 1, 0 for 3 and has strictly falling ordinals', () => {
    const r3 = goodsteinRun(3, 100);
    expect(r3.reachedZero).toBe(true);
    expect(r3.rows.map((r) => Number(r.value))).toEqual([3, 3, 3, 2, 1, 0]);
    for (const n of [4, 5, 8, 16, 19]) {
      const run = goodsteinRun(n, 400);
      for (let i = 1; i < run.rows.length; i++) expect(compare(run.rows[i].ordinal, run.rows[i - 1].ordinal)).toBeLessThan(0);
    }
  });

  it('keeps the form and ordinal once values pass the digit budget', () => {
    const run = goodsteinRun(16, 50, 100);
    const big = run.rows.find((r) => r.value === null);
    expect(big).toBeDefined();
    expect(big!.form.length).toBeGreaterThan(0);
    expect(run.rows[2].log10).toBeCloseTo(Math.log10(Number(evaluate(run.rows[2].form, run.rows[2].base))), 6);
    // Past the exact range the leading term alone is used: within log₁₀ 2 of the truth.
    const far = goodsteinRun(8, 3000).rows[3000];
    const exactDigits = evaluate(far.form, far.base).toString().length;
    expect(Math.abs(far.log10! - (exactDigits - 1))).toBeLessThan(1.31);
    expect(approxLog10([], BigInt(3))).toBeNull();
    expect(decrement([], BigInt(3))).toBeNull();
    // 3^1000 − 1 would need 1000 terms: too many.
    expect(decrement(hereditary(BigInt(3) ** BigInt(1000), BigInt(3)), BigInt(3), 400)).toBeNull();
  });

  it('predicts the end of degree-2 sequences, matching brute force', () => {
    // 1·3² + 1·3 + 1 at base 3: units → base 4; one b-term → base + 1 = 5·2 = 10; one b²-term → 10·2^10.
    for (const [n, b] of [
      [13, 3],
      [9, 3],
      [20, 4],
      [7, 3],
    ] as const) {
      const form = hereditary(BigInt(n), BigInt(b));
      const end = endBaseDegree2(form, BigInt(b))!;
      const endBase = (end.odd << end.pow) - BigInt(1);
      let h = form;
      let base = BigInt(b);
      let guard = 0;
      while (h.length > 0 && guard++ < 200000) {
        h = decrement(h, base + BigInt(1))!;
        base += BigInt(1);
      }
      expect(h.length).toBe(0);
      expect(base).toBe(endBase);
    }
    expect(Number((() => {
      const e = endBaseDegree2(hereditary(BigInt(13), BigInt(3)), BigInt(3))!;
      return (e.odd << e.pow) - BigInt(1);
    })())).toBe(10239);
  });

  it('gives the published end of G(4): base 3·2^402653211 − 1', () => {
    // Standard figure (e.g. Wikipedia, "Goodstein's theorem"): G(4) reaches 0 at base 3·2^402653211 − 1.
    const run = goodsteinRun(4, 30);
    // Step 0 is 2^2 in base 2, whose exponent is the base itself; from step 1 the form has degree 2.
    expect(endBaseDegree2(run.rows[0].form, run.rows[0].base)).toBeNull();
    for (const row of run.rows.slice(1)) {
      const end = endBaseDegree2(row.form, row.base)!;
      expect(end.odd).toBe(BigInt(3));
      expect(end.pow).toBe(BigInt(402653211));
    }
    // About 121 million digits.
    const digits = Math.floor(Math.log10(3) + 402653211 * Math.log10(2)) + 1;
    expect(digits).toBeGreaterThan(121_000_000);
    expect(digits).toBeLessThan(122_000_000);
  });
});

describe('the hydra', () => {
  it('has the expected ordinals', () => {
    expect(format(hydraOrdinal(hydraFrom([[], []])))).toBe('2');
    expect(ordinalText(hydraOrdinal(hydraFrom([[[[]]]])))).toBe('ω^ω');
    expect(ordinalText(hydraOrdinal(hydraFrom([[[], []], []])))).toBe('ω^2 + 1');
    expect(headCount(hydraFrom([[[], []], []]))).toBe(BigInt(3));
  });

  it('regrows the neck step times beside itself', () => {
    // Root — a — b — c. Cutting c at step 1: b becomes a head, a carries 2 copies of it.
    const h = cutHead(hydraFrom([[[[]]]]), [0, 0, 0], 1)!;
    expect(hydraKey(h)).toBe(hydraKey(hydraFrom([[[], []]])));
    expect(cutHead(h, [0], 1)).toBeNull();
    // A head on the root just goes.
    expect(hydraKey(cutHead(hydraFrom([[], []]), [0], 5)!)).toBe(hydraKey(hydraFrom([[]])));
  });

  it('has a strictly smaller ordinal after every cut, and Hercules wins', () => {
    const rng = seededRng(17);
    const starts = [[[[[]]]], [[[], []], [[[]]]], [[[[], []]], []]];
    for (const spec of starts) {
      for (let trial = 0; trial < 2; trial++) {
        let h: HydraNode = hydraFrom(spec);
        let step = 1;
        while (h.groups.length > 0 && step < 600) {
          const hs = heads(h);
          // Mostly cut heads on the root, so a run ends quickly; sometimes a random head.
          const rootHeads = hs.filter((p) => p.length === 1);
          const path = rootHeads.length && rng() < 0.9 ? rootHeads[0] : hs[Math.floor(rng() * hs.length)];
          const next = cutHead(h, path, step)!;
          expect(compare(hydraOrdinal(next), hydraOrdinal(h))).toBeLessThan(0);
          h = next;
          step++;
        }
      }
    }
    let h = hydraFrom([[[[]]]]);
    let step = 1;
    while (h.groups.length > 0 && step < 10000) {
      const hs = heads(h);
      h = cutHead(h, hs[hs.length - 1], step++)!;
    }
    expect(h.groups).toHaveLength(0);
  });
});
