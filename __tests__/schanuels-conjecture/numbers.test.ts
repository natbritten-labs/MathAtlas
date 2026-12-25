import { describe, expect, it } from 'vitest';
import { exactDigits, readNumber } from '@/lib/schanuel/evaluate';
import { Reals } from '@/lib/schanuel/ball';
import { closestRays, factor, logPoints, ratioOfLogs, togetherWhole } from '@/lib/schanuel/exponentials';
import { possibleFractions, simplestBetween } from '@/lib/schanuel/fractions';
import { padeErrors } from '@/lib/schanuel/hermite';
import { hunt, itemsFor, leanSteps, relationText, spikes, valuesOf } from '@/lib/schanuel/hunter';
import { closestPair, lindemann, PRETENDERS, rationalPoints } from '@/lib/schanuel/lindemann';
import { conicsNear, linesNear, logTable, readFraction } from '@/lib/schanuel/logs';
import { alreadyIn, askAbout, join, knownFree, NO_FAMILY } from '@/lib/schanuel/machine';
import { digitsBase, factorialValuation, GAMMA_QUARTER, nome, padicExp, ramanujan, spiral, sumAlong, valuation } from '@/lib/schanuel/periods';
import { CURVES, curvePoints, gelfondSchneider, throughZeros } from '@/lib/schanuel/powers';
import { rat } from '@/lib/schanuel/rational';
import { atomText, normalise, numText } from '@/lib/schanuel/tower';
import { zeroTest } from '@/lib/schanuel/zero';

const B = BigInt;
const n = (s: string) => normalise(readNumber(s));

describe('typed numbers', () => {
  it('keeps every digit of a long whole number', () => {
    expect(exactDigits('163')).toBe('163');
    expect(numText(n('262537412640768744'))).toBe('262537412640768744');
    expect(numText(n('262537412640768744 - 262537412640768743'))).toBe('1');
    expect(numText(n('0.1 + 0.2 - 0.3'))).toBe('0');
  });
  it('turns down what is too large in plain words', () => {
    for (const s of ['1e400', '10^100000']) expect(() => n(s)).toThrow(/too large/);
  });
});

describe('Lindemann’s step', () => {
  it('has the pretenders as roots, and no product that is zero', () => {
    for (const p of PRETENDERS) {
      // The polynomial at i·v: even powers only, with alternating signs.
      const at = p.poly.reduce((s, c, k) => s + (k % 2 ? NaN * c || 0 : c * p.value ** k * (k % 4 ? -1 : 1)), 0);
      expect(Math.abs(at) / p.poly[0], p.id).toBeLessThan(1e-9);
      const l = lindemann(p);
      expect(l.sums).toHaveLength(2 ** (p.poly.length - 1));
      expect(l.zeros).toBeGreaterThan(0);
      expect(Math.hypot(l.product.re, l.product.im), p.id).toBeGreaterThan(1e-9);
      expect(l.logBound(l.crossing * 1.1 + 1)).toBeLessThan(0);
    }
  });
  it('finds whole points on circles', () => {
    const points = rationalPoints(5);
    expect(points).toHaveLength(12);
    expect(points.every(({ a, b, c }) => a * a + b * b === c * c)).toBe(true);
    const near = closestPair(100, points);
    expect(near.gap).toBeGreaterThan(0);
  });
});

describe('powers and logarithms', () => {
  it('knows when the theorem speaks', () => {
    expect(gelfondSchneider(n('2'), n('sqrt(2)')).kind).toBe('transcendental');
    expect(gelfondSchneider(n('2'), n('3/7'))).toEqual({ kind: 'algebraic', values: 7 });
    expect(gelfondSchneider(n('1'), n('sqrt(2)')).kind).toBe('trivial');
    expect(gelfondSchneider(n('0'), n('sqrt(2)')).kind).toBe('trivial');
    expect(gelfondSchneider(n('pi'), n('sqrt(2)')).kind).toBe('silent');
  });
  it('puts fractions on curves only where they belong', () => {
    for (const c of CURVES) for (const { p, q, r, s } of curvePoints(c, 12)) expect(c.y(p / q), c.id).toBeCloseTo(r / s, 9);
    const wild = CURVES.filter((c) => c.kind === 'transcendental').map((c) => curvePoints(c, 12).length);
    const tame = CURVES.filter((c) => c.kind === 'algebraic').map((c) => curvePoints(c, 12).length);
    expect(Math.max(...wild)).toBeLessThan(Math.max(...tame));
  });
  it('puts zeros where it is told', () => {
    const c = throughZeros([0, 1, 2, 3], [-1, 0.5, 2]);
    for (const x of [-1, 0.5, 2]) expect(Math.abs(c.reduce((s, v, k) => s + v * Math.exp(k * x), 0)) / Math.max(...c.map(Math.abs))).toBeLessThan(1e-9);
  });
  it('finds the relations between logarithms', () => {
    const t = logTable([rat(2), rat(3), rat(12), rat(5, 6)]);
    expect([t.rank, t.fresh]).toEqual([3, [0, 1, 3]]);
    expect(t.relations).toHaveLength(1);
    expect(t.relations[0].reduce((s, m, i) => s * [2, 3, 12, 5 / 6][i] ** Number(m), 1)).toBeCloseTo(1, 12);
    expect(readFraction('0')).toMatch(/larger than 0/);
    expect(readFraction('3/0')).toMatch(/cannot be 0/);
    expect(readFraction('0.6')).toEqual(rat(3, 5));
  });
  it('measures how near the lines and conics pass', () => {
    const [u, v] = [Math.log(3) / Math.log(2), Math.log(5) / Math.log(2)];
    const lines = linesNear(u, v, 0.05, 6);
    expect(lines.length).toBeGreaterThan(0);
    for (const l of lines) expect(Math.abs(l.a + l.b * u + l.c * v) / Math.hypot(l.b, l.c)).toBeCloseTo(l.offset, 9);
    expect(lines.every((l) => l.offset > 0)).toBe(true);
    expect(conicsNear(u, v, 0.05, 2).every((c) => c.offset > 0)).toBe(true);
  });
});

describe('fractions still possible', () => {
  it('takes the simplest one in an interval', () => {
    expect(simplestBetween(rat(314, 100), rat(315, 100))).toEqual(rat(22, 7));
    expect(simplestBetween(rat(-315, 100), rat(-314, 100))).toEqual(rat(-22, 7));
    expect(simplestBetween(rat(-1), rat(1))).toEqual(rat(0));
  });
  it('needs larger and larger denominators', () => {
    const steps = possibleFractions(n('e+pi'), 60, 10);
    for (let k = 1; k < steps.length; k++) expect(steps[k].best.d >= steps[k - 1].best.d).toBe(true);
    expect(possibleFractions(n('22/7'), 40, 10).slice(-1)[0].best).toEqual(rat(22, 7));
  });
});

describe('exponentials that are whole together', () => {
  it('factors, and ties bases that are powers of one number', () => {
    expect(factor(360)).toEqual([[2, 3], [3, 2], [5, 1]]);
    expect(ratioOfLogs(8, 4)).toEqual([3, 2]);
    expect(ratioOfLogs(6, 12)).toBeNull();
  });
  it('finds exactly the honest hits', () => {
    expect(togetherWhole(2, [3], 100).filter((x) => x.hit).map((x) => x.n)).toEqual([2, 4, 8, 16, 32, 64]);
    for (const x of togetherWhole(4, [8], 60)) {
      const v = 8 ** x.t;
      expect(x.hit, String(x.n)).toBe(Math.abs(v - Math.round(v)) < 1e-9);
    }
  });
  it('measures misses beyond the reach of doubles', () => {
    // 10^t passes 10^16 here, where neighboring doubles are 2 apart and every miss would look like 0.
    const start = performance.now();
    const all = togetherWhole(2, [10], 1e5);
    expect(performance.now() - start).toBeLessThan(4000);
    const R = Reals.forDigits(60);
    for (const k of [1000, 3536, 5947, 99999]) {
      const x = all[k - 2];
      const v = R.exp(R.div(R.mul(R.log(R.int(k)), R.log(R.int(10))), R.log(R.int(2))));
      const part = v.m & (R.one - BigInt(1));
      const off = Number(part * BigInt(2) > R.one ? R.one - part : part) / Number(R.one);
      expect(x.off).toBeCloseTo(off, 12);
    }
    expect(all.filter((x) => !x.hit).every((x) => x.off > 0)).toBe(true);
  });
  it('gives points one key exactly when they share a ray', () => {
    const points = logPoints(40);
    const rays = new Map<string, number>();
    for (const p of points) {
      if (rays.has(p.key)) expect(p.slope).toBeCloseTo(rays.get(p.key)!, 12);
      rays.set(p.key, p.slope);
    }
    const slopes = [...rays.values()].sort((a, b) => a - b);
    for (let k = 1; k < slopes.length; k++) expect(slopes[k] - slopes[k - 1]).toBeGreaterThan(1e-9);
    expect(closestRays(points)[0].angle).toBeGreaterThan(0);
  });
});

describe('the hunter', () => {
  const find = (list: string[], degree: number, digits: number) => {
    const items = itemsFor(list.map(n), degree);
    return { items, s: hunt(items, valuesOf(items), digits) };
  };
  it('confirms a true relation exactly', () => {
    const { items, s } = find(['sqrt(2)+sqrt(3)'], 4, 40);
    expect(s.verdict).toBe('true');
    expect(relationText(s.relation, items, String).replace(/^−/, '')).toContain('10·');
    expect(find(['log(2)', 'log(3)', 'log(12)'], 0, 30).s.verdict).toBe('true');
  });
  it('unmasks a relation that only fits the digits', () => {
    const { s } = find(['e', 'pi'], 2, 20);
    expect(s.verdict).toBe('false');
    expect(s.power!).toBeLessThan(-15);
  });
  it('sees the spike at 163', () => {
    const list = spikes(1, 170);
    const best = list.reduce((a, b) => (b.power < a.power ? b : a));
    expect([best.d, best.near]).toEqual([163, B('262537412640768744')]);
    expect(best.power).toBeCloseTo(-12.12, 1);
  });
  it('leans a lattice without changing it', () => {
    const steps = leanSteps(Math.PI, 1000);
    const area = ([[a, b], [c, d]]: (typeof steps)[number]['basis']) => Math.abs(a * d - b * c);
    for (const s of steps) expect(area(s.basis)).toBeCloseTo(1000, 3);
    expect(steps.slice(-1)[0].what).toBe('done');
  });
  it('never divides by the zero of a Padé denominator', () => {
    expect(padeErrors(1, 200).pade).toBeNull();
    expect(padeErrors(1, 195).pade).not.toBeNull();
    expect(padeErrors(3, 100).pade!).toBeLessThan(-4);
  });
});

describe('what the machine says about single numbers', () => {
  it('sorts them by the ground they stand on', () => {
    const kind = (s: string) => askAbout(n(s)).kind;
    expect(kind('log(2)/log(3)')).toBe('classical');
    expect(kind('pi+log(2)')).toBe('classical');
    expect(kind('e^pi')).toBe('classical');
    expect(kind('sqrt(2)+1')).toBe('algebraic');
    for (const s of ['e+pi', 'e*pi', 'pi^e', 'e^e', 'log(pi)', '2^e', 'log(2)*log(3)']) expect(kind(s), s).toBe('schanuel');
    expect(knownFree(n('e+pi'))).toBeNull();
    expect(knownFree(n('3'))).toBeNull();
  });
  it('lets a family grow only by numbers it can settle', () => {
    let f = NO_FAMILY;
    for (const s of ['e', 'pi', 'e^pi', 'log(pi)', 'pi^e']) {
      const next = join(f, n(s));
      if (typeof next === 'string') throw new Error(next);
      f = next;
    }
    expect(f.atoms.map((a) => atomText(a))).toEqual(expect.arrayContaining(['e', 'π', 'e^π', 'log π', 'π^e']));
    expect(alreadyIn(f, n('e+pi'))).toBe(true);
    expect(join(f, n('e*pi'))).toMatch(/already here/);
  });
});

describe('is it zero?', () => {
  it('never mistakes one for the other', () => {
    const ask = (s: string) => zeroTest(readNumber(s)).answer;
    for (const s of ['log(6)-log(2)-log(3)', '(e+1)^2-e^2-2*e-1', 'e^(log(pi)/2)-sqrt(pi)', 'exp(i*pi)+1']) expect(ask(s), s).toBe('zero');
    for (const s of ['e^(pi*sqrt(163))-262537412640768744', 'e^pi-pi-20', 'pi-355/113', 'log(2)/log(3)-0.6309297535714574']) expect(ask(s), s).toBe('not zero');
  });
});

describe('periods and their cousins', () => {
  it('adds du/u to z plus whole turns', () => {
    const s = sumAlong(spiral({ re: 0.6, im: 2 }, 1), 20000);
    expect(s.re).toBeCloseTo(0.6, 3);
    expect(s.im).toBeCloseTo(2 + 2 * Math.PI, 3);
  });
  it('has the special values of Ramanujan’s functions', () => {
    const r = ramanujan(nome(1, false));
    expect(r.P).toBeCloseTo(3 / Math.PI, 12);
    expect(r.Q).toBeCloseTo((3 * GAMMA_QUARTER ** 8) / (64 * Math.PI ** 6), 12);
    expect(Math.abs(r.R)).toBeLessThan(1e-12);
  });
  it('multiplies p-adic exponentials as it should', () => {
    for (const [p, x] of [[2, 4], [2, 12], [3, 3], [5, 10], [7, 21]]) {
      const M = B(p) ** B(14);
      const [a, b, c] = [x, -x, 2 * x].map((v) => padicExp(B(v), p, 14)!);
      expect((((a * b) % M) + M) % M, `${p}, ${x}`).toBe(B(1));
      expect((((a * a - c) % M) + M) % M).toBe(B(0));
    }
    expect(padicExp(B(2), 2, 10)).toBeNull();
    expect(padicExp(B(1), 5, 10)).toBeNull();
  });
  it('counts factors', () => {
    expect(factorialValuation(100, 5)).toBe(24);
    expect(valuation(B(48), B(2))).toBe(4);
    expect(digitsBase(B(-1), 3, 4)).toEqual([2, 2, 2, 2]);
  });
});
