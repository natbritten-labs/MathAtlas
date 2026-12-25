import { describe, expect, it } from 'vitest';
import { NeedMoreDigits, Reals, TooLarge } from '@/lib/schanuel/ball';
import { combine, huntRelation, lll } from '@/lib/schanuel/lattice';
import { kernel, rankOf, rat } from '@/lib/schanuel/rational';

const PI = '3.14159265358979323846264338327950288419716939937510582097494459230781640628620899862803482534211706798215';
const E = '2.71828182845904523536028747135266249775724709369995957496696762772407663035354759457138217852516642742747';
const LN2 = '0.69314718055994530941723212145817656807550013436025525412068000949339362196969471560586332699641868754200';

describe('ball arithmetic', () => {
  const R = Reals.forDigits(100);
  it('reproduces published digits', () => {
    expect(R.text(R.pi(), 95)).toBe(PI.slice(0, 97));
    expect(R.text(R.exp(R.int(1)), 95)).toBe(E.slice(0, 97));
    expect(R.text(R.log(R.int(2)), 95)).toBe(LN2.slice(0, 97));
  });
  it('agrees with doubles over a wide range', () => {
    for (const x of [-30, -3.3, -0.001, 0, 1e-9, 0.7, 5, 41.25, 300]) {
      expect(R.toNumber(R.exp(R.double(x))) / Math.exp(x)).toBeCloseTo(1, 12);
      const [c, s] = R.cosSin(R.double(x));
      expect(R.toNumber(c)).toBeCloseTo(Math.cos(x), 12);
      expect(R.toNumber(s)).toBeCloseTo(Math.sin(x), 12);
    }
    for (const x of [1e-20, 0.3, 1, 2, 1e15]) expect(R.toNumber(R.log(R.double(x)))).toBeCloseTo(Math.log(x), 11);
    for (const [x, y] of [[1, 2], [-1, 2], [-3, -0.1], [2, -5], [0, 1], [-1, 0]]) expect(R.toNumber(R.angle(R.double(x), R.double(y)))).toBeCloseTo(Math.atan2(y, x), 12);
  });
  it('always contains the exact answer, checked against twice the precision', () => {
    const [a, b] = [new Reals(120), new Reals(400)];
    const run = (Q: Reals) => {
      const x = Q.ratio(BigInt(22), BigInt(7));
      const y = Q.sqrt(Q.int(2));
      return [Q.exp(Q.mul(x, y)), Q.log(Q.add(x, y)), Q.div(Q.pi(), Q.sub(x, Q.pi())), Q.cosSin(Q.scale(Q.exp(y), BigInt(9)))[1], Q.angle(Q.neg(x), y)];
    };
    const [coarse, fine] = [run(a), run(b)];
    coarse.forEach((c, i) => {
      const exact = fine[i].m >> BigInt(280);
      const gap = c.m > exact ? c.m - exact : exact - c.m;
      expect(gap <= c.r + BigInt(1), String(i)).toBe(true);
      expect(c.r < BigInt(1) << BigInt(40), `radius ${i}`).toBe(true);
    });
  });
  it('inverts exp and closes Euler’s identity', () => {
    const x = R.sqrt(R.int(7));
    expect(R.touchesZero(R.sub(R.log(R.exp(x)), x))).toBe(true);
    const v = R.cexp({ re: R.int(0), im: R.pi() });
    expect(R.cTouchesZero(R.cadd(v, R.complex(R.int(1))))).toBe(true);
    expect(R.toNumber(R.clog({ re: R.int(-1), im: R.int(0) }).im)).toBeCloseTo(Math.PI, 12);
  });
  it('refuses rather than misleads', () => {
    expect(() => R.exp(R.int(10000))).toThrow(TooLarge);
    expect(() => R.div(R.int(1), { m: BigInt(0), r: BigInt(1) })).toThrow(NeedMoreDigits);
    expect(() => R.log(R.int(-2))).toThrow();
    expect(R.toNumber(R.exp(R.int(-5000)))).toBe(0);
  });
});

describe('lattice reduction', () => {
  it('finds the short basis of a skewed plane lattice', () => {
    const { basis } = lll([[BigInt(1), BigInt(0)], [BigInt(1000), BigInt(1)]]);
    expect(basis.map((r) => r.map(Number).map(Math.abs)).sort()).toEqual([[0, 1], [1, 0]]);
  });
  it('keeps the determinant and gives a true lower bound', () => {
    const rows = [[BigInt(1), BigInt(0), BigInt(0), BigInt(9134)], [BigInt(0), BigInt(1), BigInt(0), BigInt(7721)], [BigInt(0), BigInt(0), BigInt(1), BigInt(1235)]];
    const { basis, d } = lll(rows);
    expect(d[3]).toBe(BigInt(1) + BigInt(9134) ** BigInt(2) + BigInt(7721) ** BigInt(2) + BigInt(1235) ** BigInt(2));
    let best = Infinity;
    for (let a = -25; a <= 25; a++) for (let b = -25; b <= 25; b++) for (let c = -40; c <= 40; c++) if (a || b || c) best = Math.min(best, a * a + b * b + c * c + (9134 * a + 7721 * b + 1235 * c) ** 2);
    const bound = Math.min(...[0, 1, 2].map((i) => Number(d[i + 1]) / Number(d[i])));
    expect(bound).toBeLessThanOrEqual(best);
    expect(Math.min(...basis.map((r) => Number(r.reduce((s, v) => s + v * v, BigInt(0)))))).toBeLessThanOrEqual(8 * best);
  });
  it('recovers a planted relation and rules out small ones where there is none', () => {
    const R = Reals.forDigits(60);
    const c = (b: ReturnType<Reals['int']>) => R.complex(b);
    const [l2, l3, l5] = [2, 3, 5].map((n) => R.log(R.int(n)));
    const l360 = R.log(R.int(360));
    const found = huntRelation(R, [l2, l3, l5, l360].map(c), 40);
    expect(found.relation).toEqual([-BigInt(3), -BigInt(2), -BigInt(1), BigInt(1)]);
    expect(found.atLeast <= BigInt(4)).toBe(true);
    const e = R.exp(R.int(1));
    const none = huntRelation(R, [c(R.int(1)), c(e), c(R.pi())], 50);
    expect(none.atLeast > BigInt(10) ** BigInt(14)).toBe(true);
    expect(none.relation.reduce((s, v) => s + v * v, BigInt(0)) >= none.atLeast ** BigInt(2)).toBe(true);
    expect(R.cTouchesZero(combine(R, none.relation, [c(R.int(1)), c(e), c(R.pi())]))).toBe(false);
  });
  it('handles complex numbers', () => {
    const R = Reals.forDigits(50);
    const w = { re: R.ratio(-BigInt(1), BigInt(2)), im: { m: R.sqrt(R.int(3)).m >> BigInt(1), r: BigInt(2) } };
    const powers = [R.complex(R.int(1)), w, R.cmul(w, w)];
    expect(huntRelation(R, powers, 30).relation).toEqual([BigInt(1), BigInt(1), BigInt(1)]);
  });
});

describe('fractions', () => {
  it('solves exactly', () => {
    const m = [[1, 2, 3], [2, 4, 7]].map((r) => r.map((v) => rat(v)));
    expect(rankOf(m)).toBe(2);
    expect(kernel(m, 3)).toEqual([[BigInt(2), -BigInt(1), BigInt(0)]]);
  });
});
