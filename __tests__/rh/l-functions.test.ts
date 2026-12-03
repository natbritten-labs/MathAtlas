import { describe, it, expect, vi } from 'vitest';
import { Complex, cabs, ccos, cmul, complex, csub, realPow } from '@/lib/rh/complex';
import { primesUpTo } from '@/lib/rh/primes';
import { gamma, hardyZ, zeta, zetaZerosUpTo } from '@/lib/rh/zeta';
import {
  DH_COEFFICIENTS,
  DH_KAPPA,
  IMPOSTOR,
  advanceBiasSampler,
  advanceRaceEnvelope,
  advancePrimeRace,
  advanceStripSearch,
  biasEstimate,
  characterMod5,
  characterValue,
  characters,
  completedL,
  conjugateCharacter,
  davenportHeilbronn,
  dhFactor,
  dhZ,
  dirichletL,
  extendLZeroSearch,
  functionalFactor,
  gaussSum,
  gcd,
  genuineMod5,
  hardyZChi,
  hardyZChiParts,
  hurwitzZeta,
  inducingCharacter,
  lZeroCountSmooth,
  lZeroDensity,
  lZeroSearchState,
  lZerosSigned,
  lZerosUpTo,
  logLAtZero,
  makeBiasSampler,
  makePrimeRace,
  makeRaceEnvelope,
  makeStripSearch,
  newtonZero,
  normalCdf,
  partialSumsAndProducts,
  primesInClasses,
  raceCharacters,
  raceMean,
  raceOscillation,
  racePrediction,
  raceScale,
  raceWaves,
  rootCount,
  rootNumber,
  thetaChi,
  zerosInBox,
} from '@/lib/rh/l-functions';

vi.setConfig({ testTimeout: 30_000 });

const MODULI = Array.from({ length: 30 }, (_, i) => i + 1);
const totient = (q: number) => MODULI.slice(0, q).filter((n) => gcd(n, q) === 1).length;
const chi4 = () => characters(4)[1];
const chi3 = () => characters(3)[1];
const near = (a: Complex, b: Complex) => cabs(csub(a, b));

describe('Dirichlet characters modulo q ≤ 30', () => {
  it('there are φ(q) of them, and the first is principal', () => {
    for (const q of MODULI) {
      const list = characters(q);
      expect(list.length).toBe(totient(q));
      expect(list[0].principal).toBe(true);
      expect(list.filter((c) => c.principal).length).toBe(1);
    }
  });

  it('each is periodic, vanishes exactly off the units, and is multiplicative (exactly, as roots of unity)', () => {
    for (const q of MODULI) {
      for (const chi of characters(q)) {
        for (let m = 0; m < q; m++) {
          expect(chi.exponent[m] >= 0).toBe(gcd(m, q) === 1);
          for (let n = 0; n < q; n++) {
            const product = chi.exponent[(m * n) % q];
            if (chi.exponent[m] < 0 || chi.exponent[n] < 0) expect(product).toBe(-1);
            else expect(product).toBe((chi.exponent[m] + chi.exponent[n]) % chi.denominator);
          }
        }
        expect(characterValue(chi, q + 1)).toEqual(characterValue(chi, 1));
        expect(characterValue(chi, -1)).toEqual(characterValue(chi, q - 1));
      }
    }
  });

  it('they are orthogonal: Σ χ(n) ψ̄(n) is φ(q) when χ = ψ and 0 otherwise', () => {
    for (const q of MODULI) {
      const list = characters(q);
      for (const chi of list) {
        for (const psi of list) {
          let re = 0;
          let im = 0;
          for (let n = 0; n < q; n++) {
            re += chi.re[n] * psi.re[n] + chi.im[n] * psi.im[n];
            im += chi.im[n] * psi.re[n] - chi.re[n] * psi.im[n];
          }
          expect(re).toBeCloseTo(chi === psi ? list.length : 0, 9);
          expect(im).toBeCloseTo(0, 9);
        }
      }
    }
  });

  it('order, parity, reality and the conjugate are right', () => {
    expect(chi4().odd).toBe(true);
    expect(chi4().real).toBe(true);
    expect(chi3().odd).toBe(true);
    const five = characters(5);
    expect(five.map((c) => c.order).sort()).toEqual([1, 2, 4, 4]);
    expect(five.filter((c) => c.odd).length).toBe(2);
    const chi = characterMod5();
    expect(characterValue(chi, 2)).toEqual({ re: 0, im: 1 });
    expect(characterValue(chi, 3)).toEqual({ re: 0, im: -1 });
    expect(characterValue(chi, 4)).toEqual({ re: -1, im: 0 });
    const bar = conjugateCharacter(chi);
    expect(characterValue(bar, 2)).toEqual({ re: 0, im: -1 });
    expect(conjugateCharacter(bar)).toBe(chi);
    for (const q of MODULI) {
      for (const c of characters(q)) {
        // The order divides the exponent of the group, and χ^order is principal.
        expect(c.denominator % c.order).toBe(0);
        for (let n = 0; n < q; n++) if (c.exponent[n] >= 0) expect((c.exponent[n] * c.order) % c.denominator).toBe(0);
      }
    }
  });

  it('counts primitive characters correctly and finds the character each one comes from', () => {
    // The number of primitive characters modulo q is Σ_{d | q} μ(q/d) φ(d).
    const primitive = (q: number) => characters(q).filter((c) => c.primitive).length;
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9, 12, 16, 24, 30].map(primitive)).toEqual([1, 0, 1, 1, 3, 0, 5, 2, 4, 1, 4, 2, 0]);
    for (const q of MODULI) {
      for (const chi of characters(q)) {
        expect(q % chi.conductor).toBe(0);
        const psi = inducingCharacter(chi);
        expect(psi.q).toBe(chi.conductor);
        expect(psi.primitive).toBe(true);
        for (let n = 0; n < q; n++) {
          if (gcd(n, q) === 1) expect(near(characterValue(chi, n), characterValue(psi, n))).toBeLessThan(1e-12);
        }
      }
    }
    expect(inducingCharacter(characters(30)[0]).q).toBe(1);
    expect(characters(8).filter((c) => c.conductor === 4).map(inducingCharacter)).toEqual([chi4()]);
  });

  it('the Gauss sum of a primitive character has absolute value √q, and the root number 1', () => {
    for (const q of MODULI) {
      for (const chi of characters(q)) {
        if (!chi.primitive) continue;
        expect(cabs(gaussSum(chi))).toBeCloseTo(Math.sqrt(q), 10);
        expect(cabs(rootNumber(chi))).toBeCloseTo(1, 10);
        // A real primitive character has root number exactly 1 (Gauss).
        if (chi.real) expect(near(rootNumber(chi), complex(1))).toBeLessThan(1e-10);
      }
    }
  });

  it('counts k-th roots modulo q', () => {
    expect([1, 3].map((a) => rootCount(4, a))).toEqual([2, 0]);
    expect([1, 2, 3, 4].map((a) => rootCount(5, a))).toEqual([2, 0, 0, 2]);
    expect([1, 3, 5, 7].map((a) => rootCount(8, a))).toEqual([4, 0, 0, 0]);
    expect([1, 2, 3, 4].map((a) => rootCount(5, a, 4))).toEqual([4, 0, 0, 0]);
    expect([1, 3].map((a) => rootCount(4, a, 3))).toEqual([1, 1]);
  });
});

describe('the Hurwitz zeta function and L(s, χ)', () => {
  const points: Complex[] = [complex(2), complex(0.5, 14.1), complex(0.3, 40), complex(-0.7, 3), complex(1.2, -25), complex(-3.5, 6)];

  it('ζ(s, 1) = ζ(s) and ζ(s, ½) = (2^s − 1) ζ(s) at complex s', () => {
    for (const s of points) {
      const z = zeta(s);
      // Far to the left the terms n^(−s) are large and cancel, which costs a digit.
      const tolerance = s.re < -1 ? 1e-9 : 1e-10;
      expect(near(hurwitzZeta(s, 1), z)).toBeLessThan(tolerance * Math.max(1, cabs(z)));
      const half = cmul(csub(realPow(2, s), complex(1)), z);
      expect(near(hurwitzZeta(s, 0.5), half)).toBeLessThan(tolerance * Math.max(1, cabs(half)));
    }
    expect(hurwitzZeta(complex(1), 0.3).re).toBe(Infinity);
  });

  it('ζ(s, a) − ζ(s, a + 1) = a^(−s)', () => {
    const s = complex(0.4, 9);
    const difference = csub(hurwitzZeta(s, 0.3), hurwitzZeta(s, 1.3));
    expect(near(difference, realPow(0.3, { re: -s.re, im: -s.im }))).toBeLessThan(1e-11);
  });

  it('reproduces the classical values', () => {
    expect(dirichletL(chi4(), complex(1)).re).toBeCloseTo(Math.PI / 4, 10);
    expect(dirichletL(chi4(), complex(1)).im).toBe(0);
    expect(dirichletL(chi4(), complex(2)).re).toBeCloseTo(0.915965594177219, 10);
    expect(dirichletL(chi3(), complex(1)).re).toBeCloseTo(Math.PI / (3 * Math.sqrt(3)), 10);
    expect(dirichletL(chi4(), complex(0)).re).toBeCloseTo(0.5, 10);
    expect(dirichletL(chi3(), complex(0)).re).toBeCloseTo(1 / 3, 10);
    // The principal character has the pole of ζ.
    expect(dirichletL(characters(4)[0], complex(1)).re).toBe(Infinity);
  });

  it('L(1, χ) is not zero for any non-principal character modulo q ≤ 30 (Dirichlet, 1837)', () => {
    let least = Infinity;
    for (const q of MODULI) {
      for (const chi of characters(q)) {
        if (!chi.principal) least = Math.min(least, cabs(dirichletL(chi, complex(1))));
      }
    }
    expect(least).toBeGreaterThan(0.3);
  });

  it('matches its Euler product at Re s = 2.5 to 1e-5', () => {
    const primes = primesUpTo(20000);
    for (const q of [1, 4, 5, 7, 12]) {
      for (const chi of characters(q)) {
        for (const s of [complex(2.5), complex(2.5, 3)]) {
          let product = complex(1);
          for (const p of primes) {
            const term = cmul(characterValue(chi, p), realPow(p, { re: -s.re, im: -s.im }));
            const d = (1 - term.re) ** 2 + term.im ** 2;
            product = cmul(product, { re: (1 - term.re) / d, im: term.im / d });
          }
          expect(near(dirichletL(chi, s), product)).toBeLessThan(1e-5);
        }
      }
    }
  });

  it('an imprimitive character gives the primitive L-function with Euler factors removed, on both sides of Re s = −1', () => {
    const principal6 = characters(6)[0];
    const lifted = characters(8).find((c) => c.conductor === 4)!;
    for (const s of [complex(0.5, 7), complex(-2.5, 4)]) {
      const two = csub(complex(1), realPow(2, { re: -s.re, im: -s.im }));
      const three = csub(complex(1), realPow(3, { re: -s.re, im: -s.im }));
      const expected = cmul(zeta(s), cmul(two, three));
      expect(near(dirichletL(principal6, s), expected)).toBeLessThan(1e-9 * Math.max(1, cabs(expected)));
      expect(near(dirichletL(lifted, s), dirichletL(chi4(), s))).toBeLessThan(1e-10);
    }
  });

  it('partial sums and partial products both close in on the value', () => {
    const trace = partialSumsAndProducts(chi4(), 1, 100000);
    const last = trace.n.length - 1;
    expect(trace.n[0]).toBe(1);
    expect(trace.sumRe[0]).toBe(1);
    expect(trace.sumRe[2]).toBeCloseTo(1 - 1 / 3, 14);
    expect(Math.abs(trace.sumRe[last] - Math.PI / 4)).toBeLessThan(1 / trace.n[last]);
    expect(Math.abs(trace.productRe[last] - Math.PI / 4)).toBeLessThan(0.01);
    const chi = characterMod5();
    const at2 = partialSumsAndProducts(chi, 2, 20000);
    const value = dirichletL(chi, complex(2));
    const end = at2.n.length - 1;
    expect(Math.hypot(at2.sumRe[end] - value.re, at2.sumIm[end] - value.im)).toBeLessThan(1e-4);
    expect(Math.hypot(at2.productRe[end] - value.re, at2.productIm[end] - value.im)).toBeLessThan(1e-4);
  });
});

describe('the functional equation', () => {
  const points = [complex(0.3, 5.2), complex(1.7, -11), complex(-2.4, 8.5)];

  it('Λ(s, χ) = ε Λ(1 − s, χ̄) with |ε| = 1 for every primitive character modulo q ≤ 13', () => {
    let checked = 0;
    for (let q = 1; q <= 13; q++) {
      for (const chi of characters(q)) {
        if (!chi.primitive) continue;
        const eps = rootNumber(chi);
        expect(cabs(eps)).toBeCloseTo(1, 10);
        const bar = conjugateCharacter(chi);
        for (const s of points) {
          const left = completedL(chi, s);
          const right = cmul(eps, completedL(bar, { re: 1 - s.re, im: -s.im }));
          expect(near(left, right)).toBeLessThan(1e-9 * Math.max(1, cabs(left)));
          checked++;
        }
      }
    }
    // Σ over q ≤ 13 of the number of primitive characters is 38.
    expect(checked).toBe(3 * 38);
  });

  it('the direct series and the reflected one agree where both are accurate', () => {
    // Just right of Re s = −1 the series is summed directly; just left, the functional equation is used.
    for (const chi of [chi4(), characterMod5(), characters(7)[2]]) {
      const right = dirichletL(chi, complex(-0.999, 6));
      const left = dirichletL(chi, complex(-1.001, 6));
      expect(near(left, right)).toBeLessThan(0.02 * cabs(right));
      const eps = rootNumber(chi);
      const s = complex(-0.5, 6);
      const mirror = dirichletL(conjugateCharacter(chi), { re: 1 - s.re, im: -s.im });
      const viaEquation = cmul(cmul(eps, functionalFactor(chi.q, chi.odd, s)), mirror);
      expect(near(dirichletL(chi, s), viaEquation)).toBeLessThan(1e-10 * cabs(viaEquation));
    }
  });

  it('Z_χ is real on the critical line, with the size of L', () => {
    for (const chi of [chi4(), chi3(), characterMod5(), characters(7)[1], characters(13)[5], characters(8)[3]]) {
      for (const t of [-33.3, -4, 0, 2.5, 17, 39.9]) {
        const z = hardyZChiParts(chi, t);
        expect(Math.abs(z.im)).toBeLessThan(1e-10);
        expect(Math.abs(z.re)).toBeCloseTo(cabs(dirichletL(chi, complex(0.5, t))), 9);
        expect(hardyZChi(chi, t)).toBe(z.re);
      }
    }
  });

  it('for the trivial character modulo 1 it is Hardy’s Z', () => {
    const one = characters(1)[0];
    for (const t of [5, 14.2, 30]) {
      expect(hardyZChi(one, t)).toBeCloseTo(hardyZ(t), 9);
      expect(thetaChi(1, false, -t)).toBe(-thetaChi(1, false, t));
    }
    expect(hardyZChi(characters(6)[0], 20)).toBeCloseTo(hardyZ(20), 9);
  });
});

describe('zeros on the critical line', () => {
  it('finds the first zeros of L(s, χ₄) and of the real character modulo 3', () => {
    const four = lZerosUpTo(chi4(), 14);
    expect(four.length).toBe(3);
    expect(four[0]).toBeCloseTo(6.0209489, 5);
    expect(four[1]).toBeCloseTo(10.2437703, 5);
    expect(four[2]).toBeCloseTo(12.988098, 5);
    const three = lZerosUpTo(chi3(), 12);
    expect(three.length).toBe(2);
    expect(three[0]).toBeCloseTo(8.0397, 4);
    expect(three[1]).toBeCloseTo(11.2492, 4);
  });

  it('agrees with the cached search for the zeros of ζ', () => {
    const viaL = lZerosUpTo(characters(1)[0], 50);
    const viaZeta = zetaZerosUpTo(50);
    expect(viaL.length).toBe(viaZeta.length);
    viaL.forEach((g, i) => expect(g).toBeCloseTo(viaZeta[i], 8));
  });

  it('the argument principle finds no zero in the strip that the sign changes missed', () => {
    // An independent method: count the zeros in a box by the winding of L around its edge.
    for (const chi of [chi4(), chi3(), characterMod5(), characters(11)[3]]) {
      const signed = lZerosSigned(chi, 30.2);
      const box = zerosInBox((s) => dirichletL(chi, s), { sigmaMin: 0, sigmaMax: 1, tMin: -30.2, tMax: 30.2 });
      expect(box.unresolved).toBe(0);
      expect(box.count).toBe(signed.length);
      for (const g of signed) expect(cabs(dirichletL(chi, complex(0.5, g)))).toBeLessThan(1e-8);
    }
  });

  it('a complex character has different zeros above and below the real axis; a real one is symmetric', () => {
    const chi = characterMod5();
    const signed = lZerosSigned(chi, 20);
    const above = signed.filter((g) => g > 0);
    const below = signed.filter((g) => g < 0).map((g) => -g).reverse();
    expect(above.length).toBeGreaterThan(3);
    expect(Math.abs(above[0] - below[0])).toBeGreaterThan(0.1);
    expect(below).toEqual(lZerosUpTo(conjugateCharacter(chi), 20));
    const real = lZerosSigned(chi4(), 20);
    expect(real.map((g) => -g).reverse()).toEqual(real);
  });

  it('the count follows the smooth count, and zeros are lower and denser for larger moduli', () => {
    for (const chi of [chi4(), characterMod5(), characters(13)[1]]) {
      const zeros = lZerosUpTo(chi, 60);
      expect(Math.abs(zeros.length - lZeroCountSmooth(chi, 60))).toBeLessThan(1.5);
    }
    const first = (q: number) => Math.min(...characters(q).filter((c) => c.primitive).map((c) => lZerosUpTo(c, 15)[0]));
    expect(first(13)).toBeLessThan(first(4));
    expect(first(4)).toBeLessThan(zetaZerosUpTo(15)[0]);
    expect(lZeroDensity(13, 50)).toBeGreaterThan(lZeroDensity(4, 50));
    expect(lZeroDensity(4, 50)).toBeCloseTo(Math.log(200 / (2 * Math.PI)) / (2 * Math.PI), 12);
    // The search extends in blocks and remembers where it has reached.
    const before = lZeroSearchState(chi4()).reached;
    expect(extendLZeroSearch(chi4(), 5).reached).toBeCloseTo(before + 5, 10);
  });
});

describe('primes in residue classes and the race', () => {
  it('counts the primes up to a million in each class', () => {
    const four = primesInClasses(4, 1e6);
    expect(Array.from(four)).toEqual([0, 39175, 1, 39322]);
    const ten = primesInClasses(10, 1e6);
    expect(ten[1] + ten[3] + ten[7] + ten[9] + 2).toBe(78498);
    // Dirichlet: the classes coprime to 10 each get close to a quarter.
    for (const a of [1, 3, 7, 9]) expect(Math.abs(ten[a] / 78496 - 0.25)).toBeLessThan(0.001);
    expect([ten[0], ten[2], ten[4], ten[5], ten[6], ten[8]]).toEqual([0, 1, 0, 1, 0, 0]);
  });

  it('modulo 4 the lead first changes at 26 861, and next near 616 841', () => {
    const race = makePrimeRace(4, 1e6);
    // In slices, as the demo runs it.
    let slices = 0;
    while (advancePrimeRace(race, 0)) slices++;
    expect(slices).toBeGreaterThan(1);
    expect(race.done).toBe(true);
    expect(race.changes[3][0]).toBe(26861);
    expect(race.changes[3][1]).toBe(26879);
    expect(race.changes[3][2]).toBe(616841);
    expect(Array.from(race.counts)).toEqual([0, 39175, 1, 39322]);
    // The 3s are ahead for almost the whole race, measured in ln x.
    const total = Math.log(1e6 / 2);
    expect(race.aheadLog[3] / total).toBeGreaterThan(0.9);
    expect(race.behindLog[3] / total).toBeLessThan(0.01);
    expect(race.aheadLog[3] + race.behindLog[3]).toBeLessThan(total);
    // The columns record the lead and its range.
    expect(race.filled).toBe(race.columnEnd.length);
    const lastColumn = (race.filled - 1) * 4 + 3;
    expect(race.lead[lastColumn]).toBe(39322 - 39175);
    let least = Infinity;
    for (let k = 0; k < race.filled; k++) {
      least = Math.min(least, race.leadMin[k * 4 + 3]);
      expect(race.leadMin[k * 4 + 3]).toBeLessThanOrEqual(race.lead[k * 4 + 3]);
      expect(race.leadMax[k * 4 + 3]).toBeGreaterThanOrEqual(race.lead[k * 4 + 3]);
    }
    expect(least).toBeLessThan(0);
  });

  it('modulo 3 the 2s lead all the way to a million', () => {
    const race = makePrimeRace(3, 1e6);
    advancePrimeRace(race);
    expect(race.changeCount[2]).toBe(0);
    expect(race.counts[2]).toBeGreaterThan(race.counts[1]);
  });

  it('the explicit formula has the stated form modulo 4: bias 1 and waves 2 Re(e^(iγu)/(½ + iγ))', () => {
    const waves = raceWaves(4, 3, 1, 60);
    const zeros = lZerosUpTo(chi4(), 60);
    expect(waves.bias).toBe(1);
    expect(Array.from(waves.gamma)).toEqual(zeros);
    const u = 9.3;
    let direct = 0;
    for (const g of zeros) direct += (2 * (0.5 * Math.cos(g * u) + g * Math.sin(g * u))) / (0.25 + g * g);
    expect(raceOscillation(waves, u)).toBeCloseTo(direct, 12);
    // The leading form 2 Σ sin(γu)/γ is close to it.
    let leading = 0;
    for (const g of zeros) leading += (2 * Math.sin(g * u)) / g;
    expect(Math.abs(direct - leading)).toBeLessThan(0.05);
    // The constant from s = 0 is −ln L(0, χ₄) = ln 2, and there is no ln ln x term for an odd character.
    expect(waves.constant).toBeCloseTo(Math.LN2, 9);
    expect(waves.logCoefficient).toBe(0);
    expect(logLAtZero(chi3()).re).toBeCloseTo(Math.log(1 / 3), 9);
  });

  it('the bias is (square roots of b − square roots of a)/φ(q): non-squares lead squares', () => {
    expect(raceWaves(3, 2, 1, 20).bias).toBe(1);
    expect(raceWaves(5, 2, 1, 20).bias).toBe(0.5);
    expect(raceWaves(5, 4, 1, 20).bias).toBe(0);
    expect(raceWaves(8, 7, 1, 20).bias).toBe(1);
    expect(raceCharacters(8).map((c) => c.q).sort()).toEqual([4, 8, 8]);
  });

  it('the mean counts prime powers exactly, and tends to the bias', () => {
    const waves = raceWaves(4, 3, 1, 20);
    // Up to 100: squares 9, 25, 49 (weight ½), fourth powers 81 (¼); 27 = 3³ is in class 3 (−⅓).
    const u = Math.log(100);
    const fading = Math.LN2 * u * Math.exp(-u / 2);
    expect(raceMean(waves, u)).toBeCloseTo(((3 / 2 + 1 / 4 - 1 / 3) * u) / 10 + fading, 10);
    expect(raceMean(waves, Math.log(1e12))).toBeGreaterThan(1.05);
    expect(raceMean(waves, Math.log(1e12))).toBeLessThan(1.12);
    expect(raceMean(waves, 400)).toBeCloseTo(1 + 2 / 400, 3);
    // No jump where the exact count hands over to the smooth one.
    expect(Math.abs(raceMean(waves, Math.log(1e8) - 1e-6) - raceMean(waves, Math.log(1e8) + 1e-6))).toBeLessThan(0.004);
  });

  it('the prediction from zeros tracks the sieved race on 10³ … 10⁶ (correlation above 0.95) for every race shown', () => {
    for (const [q, a] of [[4, 3], [3, 2], [5, 2], [5, 3], [5, 4], [8, 3], [8, 5], [8, 7]]) {
      const race = makePrimeRace(q, 1e6);
      advancePrimeRace(race);
      const waves = raceWaves(q, a, 1, 200);
      const actual: number[] = [];
      const predicted: number[] = [];
      for (let k = 0; k < race.filled; k++) {
        const x = race.columnEnd[k];
        if (x < 1e3) continue;
        actual.push(race.lead[k * q + a] * raceScale(x));
        predicted.push(racePrediction(waves, Math.log(x)));
      }
      const n = actual.length;
      const meanA = actual.reduce((s, v) => s + v, 0) / n;
      const meanP = predicted.reduce((s, v) => s + v, 0) / n;
      let cross = 0;
      let varA = 0;
      let varP = 0;
      for (let i = 0; i < n; i++) {
        cross += (actual[i] - meanA) * (predicted[i] - meanP);
        varA += (actual[i] - meanA) ** 2;
        varP += (predicted[i] - meanP) ** 2;
      }
      expect(cross / Math.sqrt(varA * varP)).toBeGreaterThan(0.95);
      // The averages agree too: the bias is real, and of the predicted size.
      expect(Math.abs(meanA - meanP)).toBeLessThan(0.02);
    }
  });

  it('the share of time ahead comes out near Rubinstein and Sarnak’s 0.9959 (mod 4) and 0.9990 (mod 3)', () => {
    for (const [q, a, expected] of [[4, 3, 0.9959], [3, 2, 0.999]]) {
      const waves = raceWaves(q, a, 1, 150);
      expect(waves.variance).toBeGreaterThan(8 * waves.tailVariance);
      const sampler = makeBiasSampler(waves);
      advanceBiasSampler(sampler, 0, 1_200_000);
      const estimate = biasEstimate(sampler);
      expect(sampler.samples).toBe(1_200_000);
      expect(estimate.span).toBeCloseTo(1_200_000 * sampler.du, 6);
      expect(Math.abs(estimate.fraction - expected)).toBeLessThan(0.0006);
      expect(estimate.error).toBeLessThan(0.0004);
      // Leaving the missing zeros out altogether overstates the lead.
      expect(estimate.truncated).toBeGreaterThan(estimate.fraction);
    }
  });

  it('the envelope of the prediction contains the prediction, and is tight', () => {
    const waves = raceWaves(4, 3, 1, 100);
    const envelope = makeRaceEnvelope(waves, 30, 36, 300);
    let slices = 0;
    while (advanceRaceEnvelope(envelope, 0)) slices++;
    expect(slices).toBe(299);
    expect(envelope.done).toBe(300);
    let widest = 0;
    for (let c = 0; c < 300; c++) {
      const centre = 30 + ((c + 0.5) * 6) / 300;
      const mean = raceMean(waves, centre);
      for (const offset of [-0.4, 0, 0.4]) {
        // The same mean as the envelope uses (it barely changes across a column).
        const value = mean + raceOscillation(waves, centre + (offset * 6) / 300);
        expect(value).toBeGreaterThan(envelope.min[c] - 0.01);
        expect(value).toBeLessThan(envelope.max[c] + 0.01);
      }
      widest = Math.max(widest, envelope.max[c] - envelope.min[c]);
    }
    expect(widest).toBeLessThan(1);
  });

  it('with no bias the race is even', () => {
    const waves = raceWaves(5, 4, 1, 80);
    const sampler = makeBiasSampler(waves);
    advanceBiasSampler(sampler, 0, 600_000);
    expect(Math.abs(biasEstimate(sampler).fraction - 0.5)).toBeLessThan(0.02);
  });

  it('Φ is the normal distribution function', () => {
    expect(normalCdf(0)).toBeCloseTo(0.5, 7);
    expect(normalCdf(1.959964)).toBeCloseTo(0.975, 6);
    expect(normalCdf(-1)).toBeCloseTo(0.1586553, 6);
    expect(normalCdf(3) + normalCdf(-3)).toBeCloseTo(1, 12);
  });
});

describe('the Davenport–Heilbronn function', () => {
  const points = [complex(0.3, 5.1), complex(0.7, 40), complex(1.4, -12), complex(-0.4, 88), complex(0.5, 3)];

  it('κ is the stated constant, and tan of half the angle of the root number', () => {
    expect(DH_KAPPA).toBeCloseTo(0.284079, 6);
    expect(DH_COEFFICIENTS).toEqual([0, 1, DH_KAPPA, -DH_KAPPA, -1]);
    // (1 − iκ) ε(χ) = 1 + iκ is what makes the combination symmetric.
    const eps = rootNumber(characterMod5());
    const left = cmul({ re: 1, im: -DH_KAPPA }, eps);
    expect(near(left, { re: 1, im: DH_KAPPA })).toBeLessThan(1e-12);
  });

  it('is ½(1 − iκ) L(s, χ) + ½(1 + iκ) L(s, χ̄)', () => {
    const chi = characterMod5();
    const bar = conjugateCharacter(chi);
    for (const s of points) {
      const a = cmul({ re: 0.5, im: -DH_KAPPA / 2 }, dirichletL(chi, s));
      const b = cmul({ re: 0.5, im: DH_KAPPA / 2 }, dirichletL(bar, s));
      const f = davenportHeilbronn(s);
      expect(near(f, { re: a.re + b.re, im: a.im + b.im })).toBeLessThan(1e-10 * Math.max(1, cabs(f)));
    }
  });

  it('satisfies f(s) = 5^(½ − s) · 2(2π)^(s − 1) Γ(1 − s) cos(πs/2) · f(1 − s) at five points to 1e-9', () => {
    for (const s of points) {
      const stated = cmul(
        cmul(realPow(5, { re: 0.5 - s.re, im: -s.im }), realPow(2 * Math.PI, { re: s.re - 1, im: s.im })),
        cmul({ re: 2, im: 0 }, cmul(gamma({ re: 1 - s.re, im: -s.im }), ccos({ re: (Math.PI * s.re) / 2, im: (Math.PI * s.im) / 2 }))),
      );
      expect(near(dhFactor(s), stated)).toBeLessThan(1e-9 * cabs(stated));
      const f = davenportHeilbronn(s);
      const reflected = cmul(stated, davenportHeilbronn({ re: 1 - s.re, im: -s.im }));
      expect(near(f, reflected)).toBeLessThan(1e-9 * Math.max(1, cabs(f)));
    }
    // Far to the left the function is computed through the equation itself; check it against the series.
    const left = complex(-3, 7);
    const viaSeries = cmul(
      realPow(5, { re: -left.re, im: -left.im }),
      [1, 2, 3, 4].reduce(
        (sum, a) => {
          const h = hurwitzZeta(left, a / 5);
          return { re: sum.re + DH_COEFFICIENTS[a] * h.re, im: sum.im + DH_COEFFICIENTS[a] * h.im };
        },
        complex(0),
      ),
    );
    expect(near(davenportHeilbronn(left), viaSeries)).toBeLessThan(1e-9 * cabs(viaSeries));
  });

  it('is real on the critical line after the same twist as an odd character modulo 5', () => {
    for (const t of [3, 20.5, 85.7, 150]) {
      const f = davenportHeilbronn(complex(0.5, t));
      expect(Math.abs(dhZ(t))).toBeCloseTo(cabs(f), 9);
      const angle = thetaChi(5, true, t);
      expect(Math.abs(Math.sin(angle) * f.re + Math.cos(angle) * f.im)).toBeLessThan(1e-10);
    }
  });

  it('Newton’s method polishes a zero', () => {
    const zero = newtonZero((s) => cmul(csub(s, complex(0.3, 2)), csub(s, complex(5, 5))), complex(0.5, 1.6));
    expect(zero).not.toBeNull();
    expect(near(zero!, complex(0.3, 2))).toBeLessThan(1e-10);
    expect(newtonZero(() => complex(1), complex(0, 0))).toBeNull();
  });

  // Spira (1994), Some zeros of the Titchmarsh counterexample.
  const SPIRA: Complex[] = [complex(0.808517, 85.699348), complex(0.65083, 114.163343), complex(0.574356, 166.479306), complex(0.724258, 176.702461)];

  it('has zeros off the critical line where Spira found them, and the box count accounts for every zero', () => {
    const search = makeStripSearch(IMPOSTOR);
    while (search.reached < 100) advanceStripSearch(search);
    expect(search.mismatches).toBe(0);
    expect(search.offLine.length).toBe(1);
    expect(near(search.offLine[0], SPIRA[0])).toBeLessThan(1e-4);
    expect(cabs(davenportHeilbronn(search.offLine[0]))).toBeLessThan(1e-10);
    // The mirror image is a zero too.
    const mirror = { re: 1 - search.offLine[0].re, im: search.offLine[0].im };
    expect(cabs(davenportHeilbronn(mirror))).toBeLessThan(1e-9);
    expect(search.boxCount).toBe(search.onLine.length + 2 * search.offLine.length);
    for (const g of search.onLine) expect(Math.abs(dhZ(g))).toBeLessThan(1e-8);
    // One independent count of the whole box 0 ≤ σ ≤ 1, 0 < t ≤ reached (f has no zero with 0 ≤ t ≤ 0.5 in the strip).
    const whole = zerosInBox(davenportHeilbronn, { sigmaMin: 0, sigmaMax: 1, tMin: 0.5, tMax: search.reached });
    expect(whole.unresolved).toBe(0);
    expect(whole.count).toBe(search.boxCount);
    const low = zerosInBox(davenportHeilbronn, { sigmaMin: 0, sigmaMax: 1, tMin: -0.5, tMax: 0.5 });
    expect(low.count).toBe(0);

    while (search.reached < 200) advanceStripSearch(search);
    expect(search.mismatches).toBe(0);
    expect(search.offLine.length).toBe(4);
    search.offLine.forEach((z, i) => expect(near(z, SPIRA[i])).toBeLessThan(1e-4));
    expect(search.boxCount).toBe(search.onLine.length + 8);
  });

  it('a wider box finds nothing more below height 200: no zero there has real part outside the strip', () => {
    const wide = makeStripSearch(IMPOSTOR, { sigmaMin: -1.5, sigmaMax: 2.5 });
    while (wide.reached < 200) advanceStripSearch(wide, 8);
    expect(wide.mismatches).toBe(0);
    expect(wide.offLine.length).toBe(4);
    expect(wide.boxCount).toBe(wide.onLine.length + 8);
  });

  it('the genuine L-function it is made from has every zero in the same window on the line', () => {
    const search = makeStripSearch(genuineMod5());
    while (search.reached < 200) advanceStripSearch(search);
    expect(search.mismatches).toBe(0);
    expect(search.offLine.length).toBe(0);
    expect(search.boxCount).toBe(search.onLine.length);
    expect(search.onLine.length).toBe(lZerosUpTo(characterMod5(), search.reached).length);
    expect(search.evaluations).toBeGreaterThan(1000);
  });
});
