// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { abs, add, cx, div, exp, I, log, mul, polar, scale, sub, TAU, ZERO, type Complex } from '@/lib/complex/arithmetic';
import { formula } from '@/lib/complex/formula';
import { circle } from '@/lib/complex/find';
import { resample } from '@/lib/complex/contour';
import { gamma } from '@/lib/complex/special';
import { evalPoly, fromRoots, polyRoots } from '@/lib/complex/polynomial';
import { anatomy, applyMobius, circleThrough, compose, crossRatio, fromSphere, inverseMobius, rotation, throughThree, toSphere, type Mobius } from '@/lib/complex/mobius';
import { harmonicMeasure, makeRegion, nearestSegment, seededRandom, SEGMENTS, temperature, walkOut } from '@/lib/complex/harmonic';
import { clockwiseTurns, closedPoles, marginOf, nyquistCurve, openPoles, PLANTS, stepResponse } from '@/lib/complex/feedback';
import { blasiusForce, drawnBody, fringePoint, joukowsky, kuttaCirculation, pressureForce, streamline, potential, velocity } from '@/lib/complex/flow';
import { chainOfDiscs, chainValue, followPath, dirichletSums, eta, gammaByRecurrence, gammaIntegral, lacunary, zetaFromEta } from '@/lib/complex/continuation';

const close = (a: Complex, b: Complex, tol = 1e-9) => expect(abs(sub(a, b))).toBeLessThan(tol * Math.max(1, abs(b)));

describe('polynomials', () => {
  it('roots and coefficients go both ways', () => {
    const roots = [cx(1), cx(-2, 1), cx(0.5, -0.5), cx(0.5, -0.5), cx(3, 3)];
    const p = fromRoots(roots);
    for (const r of roots) expect(abs(evalPoly(p, r))).toBeLessThan(1e-10);
    const found = polyRoots(p);
    for (const r of roots) expect(Math.min(...found.map((q) => abs(sub(q, r))))).toBeLessThan(1e-5);
    expect(polyRoots([cx(1)])).toEqual([]);
    for (const r of polyRoots([cx(-1), ...Array(11).fill(ZERO), cx(1)])) expect(abs(r)).toBeCloseTo(1, 12);
  });
});

describe('Möbius maps', () => {
  const m: Mobius = { a: cx(1, 1), b: cx(2), c: cx(0, 1), d: cx(1, -1) };
  it('compose, invert, and are fixed by three points', () => {
    const z = cx(0.3, 0.7);
    close(applyMobius(inverseMobius(m), applyMobius(m, z)) as Complex, z);
    close(applyMobius(compose(m, m), z) as Complex, applyMobius(m, applyMobius(m, z)) as Complex);
    const from = [cx(0), cx(1), cx(2, 1)] as const;
    const to = from.map((p) => applyMobius(m, p)) as unknown as [Complex, Complex, Complex];
    close(applyMobius(throughThree(from, to)!, z) as Complex, applyMobius(m, z) as Complex);
    expect(throughThree([cx(0), cx(0), cx(1)], to)).toBeNull();
    close(crossRatio(applyMobius(m, z) as Complex, ...to) as Complex, crossRatio(z, ...from) as Complex);
  });
  it('take circles to circles or lines', () => {
    const image = circle(cx(1, 0.5), 0.8, 24).map((p) => applyMobius(m, p) as Complex);
    const c = circleThrough(image[0], image[8], image[16]);
    expect('radius' in c).toBe(true);
    if ('radius' in c) for (const p of image) expect(abs(sub(p, c.centre))).toBeCloseTo(c.radius, 9);
    expect('direction' in circleThrough(cx(0), cx(1, 1), cx(2, 2))).toBe(true);
  });
  it('are sorted by their multiplier', () => {
    const conjugate = (l: Complex) => compose(inverseMobius(m), compose({ a: l, b: ZERO, c: ZERO, d: cx(1) }, m));
    expect(anatomy(conjugate(polar(1, 1))).kind).toBe('elliptic');
    expect(anatomy(conjugate(cx(2))).kind).toBe('hyperbolic');
    expect(anatomy(conjugate(polar(1.5, 0.6))).kind).toBe('loxodromic');
    expect(anatomy({ a: cx(1), b: cx(1), c: ZERO, d: cx(1) })).toMatchObject({ kind: 'parabolic', fixed: ['infinity'] });
    expect(anatomy({ a: I, b: ZERO, c: ZERO, d: I }).kind).toBe('identity');
    for (const f of anatomy(m).fixed) if (f !== 'infinity') close(applyMobius(m, f) as Complex, f);
  });
  it('turning the sphere is a Möbius map', () => {
    const axis: [number, number, number] = [2 / 3, 1 / 3, 2 / 3];
    const t = 0.9;
    for (const z of [cx(0.2, 0.5), cx(-3, 1), cx(0)]) {
      close(fromSphere(toSphere(z)) as Complex, z);
      const v = toSphere(z);
      const dot = v[0] * axis[0] + v[1] * axis[1] + v[2] * axis[2];
      const cross = [axis[1] * v[2] - axis[2] * v[1], axis[2] * v[0] - axis[0] * v[2], axis[0] * v[1] - axis[1] * v[0]];
      const turned = v.map((x, k) => x * Math.cos(t) + cross[k] * Math.sin(t) + axis[k] * dot * (1 - Math.cos(t)));
      const got = toSphere(applyMobius(rotation(axis, t), z));
      turned.forEach((x, k) => expect(got[k]).toBeCloseTo(x, 10));
    }
    expect(toSphere('infinity')).toEqual([0, 0, 1]);
  });
});

describe('steady temperature', () => {
  const disc = makeRegion('disc');
  const ell = makeRegion('ell');
  const square = makeRegion('square');
  it('the formula reproduces harmonic functions', () => {
    // x³ − 3xy² + y is harmonic, so its edge values determine it
    const u = (z: Complex) => z.re ** 3 - 3 * z.re * z.im ** 2 + z.im;
    for (const region of [disc, square, ell]) {
      const edge = region.edge.map((p, k) => {
        const q = region.edge[(k + 1) % SEGMENTS];
        return u(cx((p.re + q.re) / 2, (p.im + q.im) / 2));
      });
      for (const z of [cx(-0.4, -0.3), cx(-0.5, 0.4), cx(0.3, -0.5)]) expect(temperature(harmonicMeasure(region, z), edge)).toBeCloseTo(u(z), 1);
    }
  });
  it('random walkers agree with it', () => {
    const random = seededRandom(5);
    for (const region of [disc, square, ell]) {
      const z = cx(-0.5, -0.2);
      const exact = harmonicMeasure(region, z);
      expect(exact.reduce((s, v) => s + v, 0)).toBeCloseTo(1, 12);
      const n = 6000;
      const quarter = new Float64Array(4);
      for (let k = 0; k < n; k++) quarter[Math.floor(walkOut(region, z, random) / (SEGMENTS / 4))]++;
      quarter.forEach((c, q) => {
        const p = exact.slice((q * SEGMENTS) / 4, ((q + 1) * SEGMENTS) / 4).reduce((s, v) => s + v, 0);
        expect(Math.abs(c / n - p)).toBeLessThan(5 * Math.sqrt((p * (1 - p)) / n) + 0.004);
      });
    }
    expect(nearestSegment(disc, polar(1, 0.03))).toBe(0);
  });
});

describe('feedback', () => {
  it('turns round −1 count closed-loop poles in the right half-plane', () => {
    for (const plant of PLANTS) {
      const P = openPoles(plant).filter((p) => p.re > 0).length;
      for (const k of [0.001, 0.0028, 0.0035, 0.05, 0.4, 0.7, 1, 2, 3, 5, 7.5, 9, 40]) {
        const curve = nyquistCurve(plant, k, 6000);
        if (marginOf(curve) < 0.01) continue;
        const Z = closedPoles(plant, k).filter((p) => p.re > 0).length;
        expect(clockwiseTurns(curve), `${plant.name} at ${k}`).toBe(Z - P);
        const y = stepResponse(plant, k, 400, 800);
        const dc = (k * plant.num[0]) / plant.den[0];
        const settled = y.length === 801 && Math.abs(y[800].y - dc / (1 + dc)) < 0.05;
        const slowest = Math.min(...closedPoles(plant, k).map((p) => Math.abs(p.re)));
        if (slowest > 0.03) expect(settled, `${plant.name} at ${k} in time`).toBe(Z === 0);
      }
    }
  });
  it('knows the textbook limit: 1/(s + 1)³ is stable up to gain 8', () => {
    expect(closedPoles(PLANTS[0], 7.99).every((p) => p.re < 0)).toBe(true);
    expect(closedPoles(PLANTS[0], 8.01).some((p) => p.re > 0)).toBe(true);
  });
  it('settles where algebra says', () => {
    const y = stepResponse(PLANTS[1], 3, 40);
    expect(y[y.length - 1].y).toBeCloseTo(3 / 4, 6);
  });
});

describe('ideal flow', () => {
  const wing = joukowsky(cx(-0.1, 0.12));
  it('the map and its inverse', () => {
    for (const z of [cx(3, 1), cx(-2.5, 0.4), cx(0.2, 1.4), cx(0, -0.9)]) close(wing.toPlane(wing.toCircle(z)), z);
  });
  it('the pressure adds up to no drag, and to lift equal to the circulation (Kutta–Joukowsky)', () => {
    for (const alpha of [0, 0.1, 0.2]) {
      const g = kuttaCirculation(wing, alpha)!;
      const f = pressureForce(wing, alpha, g, 20000);
      expect(f.lift).toBeCloseTo(g, 2);
      expect(f.drag).toBeCloseTo(0, 2);
    }
    const cylinder = { toPlane: (z: Complex) => z, toCircle: (z: Complex) => z, slope: () => cx(1), size: 1, outline: [], trailing: null };
    expect(pressureForce(cylinder, 0.3, 2.5).lift).toBeCloseTo(2.5, 9);
  });
  it('velocity is the slope of the potential, and streamlines keep the stream function', () => {
    const [a, g] = [0.15, 2];
    const F = (z: Complex) => potential(wing, wing.toCircle(z), a, g);
    const z = cx(0.4, 1.2);
    const h = 1e-5;
    const d = scale(sub(F(cx(z.re + h, z.im)), F(cx(z.re - h, z.im))), 1 / (2 * h));
    close(velocity(wing, wing.toCircle(z), a, g), cx(d.re, -d.im), 1e-6);
    const line = streamline(wing, cx(-3, 0.8), a, g, 4);
    expect(line.length).toBeGreaterThan(100);
    const psi = line.map((p) => F(p).im);
    expect(Math.max(...psi) - Math.min(...psi)).toBeLessThan(0.03);
  });
  it('works for a drawn body: an ellipse against Joukowsky’s exact map', () => {
    // ζ ↦ 1.25ζ + 0.75/ζ gives the ellipse with half-axes 2 and 0.5
    const body = drawnBody(resample(circle(cx(0), 1, 400).map((p) => cx(2 * p.re, 0.5 * p.im)), 220, true))!;
    expect(body.size).toBeCloseTo(1.25, 2);
    for (const zeta of [polar(1.3, 0.5), polar(2, 2), polar(1.1, 4)]) close(body.toPlane(zeta), add(scale(zeta, 1.25), div(cx(0.75), zeta)), 0.01);
    const f = blasiusForce(body, 0.2, 1.5);
    expect(f.lift).toBeCloseTo(1.5, 2);
    expect(f.drag).toBeCloseTo(0, 2);
    expect(blasiusForce(wing, 0.1, 2).lift).toBeCloseTo(2, 9);
  });
  it('the fringe map puts the plates where they belong', () => {
    for (const x of [-3, 0, 1]) {
      expect(fringePoint(cx(x, Math.PI)).im).toBeCloseTo(0.5, 12);
      expect(fringePoint(cx(x, Math.PI)).re).toBeLessThanOrEqual(1e-12);
    }
    expect(fringePoint(cx(-8, 1)).im).toBeCloseTo(1 / TAU, 3);
  });
});

describe('continuation', () => {
  const loop = (turns: number, n = 48) => Array.from({ length: n * Math.abs(turns) + 1 }, (_, k) => polar(1, (Math.sign(turns) * TAU * k) / n));
  const lg = formula('log(z)');
  it('a chain of discs round 0 brings log back 2πi higher, every series agreeing with the one before', () => {
    const chain = chainOfDiscs(lg, loop(1));
    expect(chain.stuck).toBe(false);
    expect(chain.discs.length).toBeGreaterThan(8);
    for (const d of chain.discs) {
      expect(d.radius).toBeCloseTo(1, 1);
      expect(d.mismatch).toBeLessThan(1e-9);
    }
    close(chainValue(chain), cx(0, TAU), 1e-9);
    close(chainValue(chainOfDiscs(lg, loop(-2))), cx(0, -2 * TAU), 1e-9);
  });
  it('a loop round nothing changes nothing, √z changes sign, z^(1/3) needs three turns', () => {
    const f = formula('sqrt(z)');
    close(chainValue(chainOfDiscs(f, loop(1))), cx(-1));
    close(chainValue(chainOfDiscs(formula('z^(1/3)'), loop(3))), cx(1));
    close(chainValue(chainOfDiscs(formula('z^(1/3)'), loop(1))), polar(1, TAU / 3));
    const small = Array.from({ length: 25 }, (_, k) => add(cx(1.5), polar(0.5, Math.PI + (TAU * k) / 24)));
    close(chainValue(chainOfDiscs(f, small)), cx(1));
    // round both branch points of √(z² − 1) at once, nothing happens
    const big = loop(1).map((z) => scale(z, 2));
    const g = formula('sqrt(z-1)sqrt(z+1)');
    close(chainValue(chainOfDiscs(g, big)), g.at(2, 0));
  });
  it('agrees with the function where it is single-valued, far outside the first disc', () => {
    const f = formula('1/(1+z^2)');
    const chain = chainOfDiscs(f, [ZERO, cx(2), cx(2, 2), cx(0, 2)]);
    expect(chain.discs[0].radius).toBeCloseTo(1, 1);
    close(chainValue(chain), f.at(0, 2), 1e-9);
    for (const d of chain.discs) expect(d.mismatch).toBeLessThan(1e-7);
  });
  it('gets stuck when the path hits the singularity', () => {
    expect(chainOfDiscs(lg, [cx(1), cx(-1)]).stuck).toBe(true);
    expect(chainOfDiscs(formula('1/z'), [cx(1), cx(-1)]).stuck).toBe(true);
  });
  it('inverse functions follow their other branches', () => {
    // round z = 1, arcsine becomes π − arcsine
    const round = Array.from({ length: 61 }, (_, k) => add(cx(1), polar(1, Math.PI + (TAU * k) / 60)));
    const values = followPath(formula('asin(z)'), round.flatMap((z, k) => (k ? [scale(add(z, round[k - 1]), 0.5), z] : [z])));
    close(values[values.length - 1], cx(Math.PI));
    close(chainValue(chainOfDiscs(formula('asin(z)'), round.map((z) => add(z, cx(0.2, 0))))), sub(cx(Math.PI), formula('asin(z)').at(0.2, 0)), 1e-8);
    const i2 = Array.from({ length: 61 }, (_, k) => add(I, polar(1, -Math.PI / 2 + (TAU * k) / 60)));
    close(chainValue(chainOfDiscs(formula('atan(z)'), i2)), cx(Math.PI), 1e-8);
  });
  it('gamma from its integral, then stepped to the left', () => {
    for (const z of [cx(0.5), cx(3, 2), cx(1.2, -4)]) close(gammaIntegral(z).value, gamma(z), 1e-9);
    for (const z of [cx(-0.5), cx(-2.3, 0.4), cx(-3.5, 1)]) close(gammaByRecurrence(z).value, gamma(z), 1e-9);
  });
  it('zeta from the alternating series', () => {
    close(zetaFromEta(cx(2)), cx(Math.PI ** 2 / 6), 1e-12);
    close(zetaFromEta(cx(0)), cx(-0.5), 1e-12);
    close(zetaFromEta(cx(-1)), cx(-1 / 12), 1e-10);
    expect(abs(zetaFromEta(cx(0.5, 14.134725141734693)))).toBeLessThan(1e-9);
    const s = dirichletSums(cx(0.6, 3), 20000, true);
    close(scale(add(s[19999], s[19998]), 0.5), eta(cx(0.6, 3)), 1e-5);
  });
  it('the gap series obeys f(z) = z + f(z²)', () => {
    const z = polar(0.97, 1);
    close(lacunary(z), add(z, lacunary(mul(z, z))), 1e-12);
  });
  it('exp undoes log', () => close(exp(log(cx(2, 3))), cx(2, 3)));
});
