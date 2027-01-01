import { describe, expect, it } from 'vitest';
import { log10Abs, sign } from '@/lib/skolem/bigint';
import { CertificateSearch } from '@/lib/skolem/certificate';
import { exampleById } from '@/lib/skolem/data';
import { LAST_PLACE, Leaps, NEAR_MISS, REACH, ZeroHunt, lift, nextNearMiss } from '@/lib/skolem/leaps';
import { makeRecurrence, nthTerm, terms, zerosOf, type Recurrence } from '@/lib/skolem/recurrence';
import { RULES, windowOf } from '@/lib/skolem/school';

const ZERO = BigInt(0);
/** Nothing from the library: the rule as anybody would run it by hand */
function plain(coeffs: readonly number[], init: readonly number[], count: number): bigint[] {
  const u = init.map(BigInt);
  while (u.length < count) u.push(coeffs.reduce((s, a, i) => s + BigInt(a) * u[u.length - 1 - i], ZERO));
  return u.slice(0, count);
}
const ruleOf = (id: string) => RULES.find((r) => r.id === id)!;
const recOf = (id: string): Recurrence => makeRecurrence(ruleOf(id).coeffs, ruleOf(id).init);

/** Edited rules, among them some with a root at 0, a double root, classes of different growth, and a long tail of zeros */
const ODD: [number[], number[]][] = [
  [[2, -4, 4], [3, -2, 1]], [[1, 1, 0], [0, 1, 1]], [[2, -1], [-3, 1]], [[0, 5, 0, -4], [0, 1, 0, 2]], [[0, 0, 0], [4, 0, 1]],
  [[2, -3, 2, -1], [0, 1, 0, 0]], [[-1, -1], [1, 0]], [[0, 3, 0, -2], [1, 1, 1, 2]], [[0, 0, 2], [1, 0, -1]],
];

describe('the line of dolphins', () => {
  it.each(RULES.map((r) => r.id))('agrees with the rule run by hand: %s', (id) => {
    const { coeffs, init } = ruleOf(id);
    const line = new Leaps(makeRecurrence(coeffs, init));
    plain(coeffs, init, 2500).forEach((x, n) => {
      const { sign: s, log10 } = line.at(n);
      expect(s).toBe(sign(x));
      if (x !== ZERO) expect(Math.abs(log10 - log10Abs(x))).toBeLessThan(1e-8);
    });
  });

  it.each(ODD)('agrees for the edited rule %j from %j', (coeffs, init) => {
    const line = new Leaps(makeRecurrence(coeffs, init));
    plain(coeffs, init, 1400).forEach((x, n) => expect(line.at(n).sign).toBe(sign(x)));
  });

  it('agrees with whole terms of a quarter of a million digits', () => {
    const line = new Leaps(recOf('berstel'));
    for (const n of [200_003, 1_000_000]) {
      const x = nthTerm(recOf('berstel'), n);
      expect(line.at(n).sign).toBe(sign(x));
      // Leading bits and length, without the slow conversion to decimal
      const bits = Math.floor(line.at(n).log10 / Math.log10(2));
      const size = x < ZERO ? -x : x;
      expect(Number(size >> BigInt(bits - 50)) / 2 ** 50).toBeCloseTo(2 ** (line.at(n).log10 / Math.log10(2) - bits), 5);
    }
  });

  it('writes the terms and counts their digits', () => {
    const line = new Leaps(recOf('berstel'));
    plain([2, -4, 4], [0, 0, 1], 900).forEach((x, n) => {
      const digits = (x < ZERO ? -x : x).toString().length;
      expect(line.digits(n)).toBe(digits);
      const whole = line.exact(n);
      if (whole !== null) expect(whole).toBe(x);
      else expect(digits).toBeGreaterThan(17);
    });
  });

  it('shares follow the closed form of Berstel’s sequence, even far away', () => {
    // u(n)/(2|c|ρⁿ) tends to a cosine: the pair's angle from the cubic alone
    let r = 1.3;
    for (let i = 0; i < 60; i++) r -= (r ** 3 - 2 * r ** 2 + 4 * r - 4) / (3 * r ** 2 - 4 * r + 4);
    const rho = Math.sqrt(4 / r);
    const angle = Math.acos((2 - r) / 2 / rho);
    const line = new Leaps(recOf('berstel'));
    const v = (n: number) => { const a = line.at(n); return a.sign * a.share; };
    for (const n of [5000, 1_234_567, 88_000_001]) {
      // cos(a + θ) + cos(a − θ) = 2 cos a cos θ
      expect(v(n + 1) + v(n - 1)).toBeCloseTo(2 * Math.cos(angle) * v(n), 4);
      expect(v(n) ** 2 + ((v(n + 1) - v(n) * Math.cos(angle)) / Math.sin(angle)) ** 2).toBeCloseTo(1, 4);
    }
  });
});

describe('zeros', () => {
  it('Berstel: 0, 1, 4, 6, 13, 52 and no other, by search and by the certificate', () => {
    const line = new Leaps(recOf('berstel'));
    const hunt = new ZeroHunt(line, 300_000);
    while (!hunt.done) hunt.advance(50_000);
    expect(hunt.strays).toEqual([0, 1, 4, 6, 13, 52]);
    expect(zerosOf(terms(recOf('berstel'), 6000, Infinity).values)).toEqual([0, 1, 4, 6, 13, 52]);
    expect(line.chains.size).toBe(0);
    expect(hunt.after(6)).toBe(13);
    expect(hunt.after(52)).toBeNull();
    const proof = new CertificateSearch(recOf('berstel'), 3);
    while (proof.step(1000));
    expect(proof.state).toBe('done');
    expect(proof.leaves.some((l) => l.status === 'open')).toBe(false);
    expect([...proof.zerosFound].filter((n) => n >= 0).sort((a, b) => a - b)).toEqual([0, 1, 4, 6, 13, 52]);
  });

  it('every fourth: u(n + 4) = −4u(n) for every n, so the chain never ends and holds all the zeros', () => {
    const { coeffs, init } = ruleOf('fourth');
    // As polynomials: x⁴ + 4 = (x² − 2x + 2)(x² + 2x + 2), and the rule’s is the first factor
    expect(coeffs).toEqual([2, -2]);
    const [a, b] = [[2, -2, 1], [2, 2, 1]];
    const product = [0, 0, 0, 0, 0];
    a.forEach((x, i) => b.forEach((y, j) => { product[i + j] += x * y; }));
    expect(product).toEqual([4, 0, 0, 0, 1]);
    expect(plain(coeffs, init, 4).map(Number)).toEqual([0, 1, 2, 2]);
    const line = new Leaps(recOf('fourth'));
    expect([...line.chains]).toEqual([0]);
    expect(line.period).toBe(4);
    for (const n of [0, 4, 4_000_000, 999_999_996]) expect(line.at(n).sign).toBe(0);
    for (const n of [1, 2, 3, 4_000_001, 999_999_999]) expect(line.at(n).sign).not.toBe(0);
  });

  it('strays and a chain: Berstel on the even places, nothing on the odd ones', () => {
    const { coeffs, init } = ruleOf('both');
    // Each term is made only from terms an even number of places back
    expect(coeffs.filter((_, i) => i % 2 === 0).every((a) => a === 0)).toBe(true);
    expect(init.filter((_, i) => i % 2 === 1).every((x) => x === 0)).toBe(true);
    const u = plain(coeffs, init, 800);
    plain([2, -4, 4], [0, 0, 1], 400).forEach((x, m) => { expect(u[2 * m]).toBe(x); expect(u[2 * m + 1]).toBe(ZERO); });
    const line = new Leaps(recOf('both'));
    const hunt = new ZeroHunt(line, 20_000);
    while (!hunt.done) hunt.advance(3000);
    expect(hunt.strays).toEqual([0, 1, 4, 6, 13, 52].map((m) => 2 * m));
    expect(hunt.after(104)).toBe(105);
    for (const n of [1, 105, 77_777_777]) { expect(line.chained(n)).toBe(true); expect(line.at(n).sign).toBe(0); }
  });

  it('Lucas: never divisible by 5, so never zero', () => {
    const { coeffs, init } = ruleOf('lucas');
    const five = plain(coeffs, init, 6).map((x) => Number(x % BigInt(5)));
    expect(five).toEqual([2, 1, 3, 4, 2, 1]);
    const hunt = new ZeroHunt(new Leaps(recOf('lucas')), 20_000);
    hunt.advance(20_000);
    expect(hunt.strays).toEqual([]);
  });

  it('order five: the lesson’s eight zeros', () => {
    const hunt = new ZeroHunt(new Leaps(recOf('five')), 50_000);
    hunt.advance(50_000);
    expect(hunt.strays).toEqual([0, 1, 2, 3, 5, 9, 17, 21]);
  });

  it('uses the lessons’ own rules', () => {
    expect(ruleOf('berstel').coeffs).toEqual(exampleById('berstel').coeffs);
    expect(ruleOf('lucas').init).toEqual(exampleById('lucas').init);
  });
});

describe('heights', () => {
  it('keep the sign, grow with the number, and leave daylight round every near miss', () => {
    let last = 0;
    for (let e = -300; e <= 9; e += 0.25) {
      const h = lift(1, 10 ** e);
      expect(h).toBeGreaterThanOrEqual(REACH.air);
      if (e > -12) expect(h).toBeGreaterThan(last);
      last = h;
      expect(lift(-1, 10 ** e)).toBeLessThanOrEqual(-REACH.water);
    }
    expect(lift(0, 0)).toBe(0);
    expect(lift(1, 1)).toBeCloseTo(REACH.top);
    expect(lift(-1, 1)).toBeCloseTo(-REACH.top);
  });

  it('near misses are not zeros', () => {
    const line = new Leaps(recOf('berstel'));
    for (const from of [60, 5000, 40_000_000]) {
      const n = nextNearMiss(line, from)!;
      expect(n).toBeGreaterThan(from);
      expect(line.at(n).share).toBeLessThan(NEAR_MISS);
      expect(line.at(n).sign).not.toBe(0);
    }
  });
});

describe('the school', () => {
  it('gives each dolphin the height of its own place after any jump', () => {
    const line = new Leaps(recOf('berstel'));
    const all = plain([2, -4, 4], [0, 0, 1], 1200);
    for (const first of [-4, 0, 37, 700]) {
      const w = windowOf(line, first, 300);
      w.forEach((h, slot) => {
        const n = first + slot;
        if (n < 0) expect(h).toBeNaN();
        else expect(Math.sign(h)).toBe(sign(all[n]));
      });
    }
    // Two windows in the millions overlap, and a fresh line agrees with one that has been elsewhere
    const [a, b] = [windowOf(line, 7_654_000, 600), windowOf(new Leaps(recOf('berstel')), 7_654_321, 200)];
    b.forEach((h, slot) => expect(h).toBe(a[321 + slot]));
    const end = windowOf(line, LAST_PLACE - 5, 20);
    expect(Number.isFinite(end[5])).toBe(true);
    expect(end[6]).toBeNaN();
  });
});
