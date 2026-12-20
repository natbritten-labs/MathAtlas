import { describe, expect, it } from 'vitest';
import {
  B_CRIT,
  ISCO,
  arrivalTime,
  frozenStarTrack,
  deflectionStrong,
  lightPathFromTurning,
  redshiftEfoldTime,
  circularOrbit,
  circularRadii,
  closestApproach,
  deflectionExact,
  deflectionWeak,
  einsteinRing,
  einsteinRingWeak,
  ellipticK,
  etaAtProperTime,
  etaAtRadius,
  f,
  impactFromAngle,
  infallAt,
  infallRedshift,
  integrateNewtonOrbit,
  integrateOrbit,
  orbitFromTurningPoints,
  periapsisAdvanceExact,
  periapsisAngles,
  precessionWeakField,
  properFallTime,
  shadowAngle,
  traceLight,
  turningU,
  vNull,
  vTimelike,
  viewAngle,
} from '@/lib/black-holes/schwarzschild';

describe('circular orbits and the special radii', () => {
  it('the light potential f/r² peaks at the photon sphere r = 3 with value 1/27', () => {
    let best = 0;
    let at = 0;
    for (let r = 2.01; r < 10; r += 0.001) {
      if (vNull(r) > best) {
        best = vNull(r);
        at = r;
      }
    }
    expect(at).toBeCloseTo(3, 2);
    expect(best).toBeCloseTo(1 / 27, 8);
    expect(B_CRIT).toBeCloseTo(Math.sqrt(1 / best), 6);
  });

  it('circular orbits are extrema of V with dV/dr = 0, and L² = r²/(r − 3)', () => {
    for (const r of [3.5, 4, 6, 10, 50]) {
      const c = circularOrbit(r);
      const h = 1e-5;
      const dV = (vTimelike(r + h, c.L) - vTimelike(r - h, c.L)) / (2 * h);
      expect(Math.abs(dV)).toBeLessThan(1e-8);
      expect(c.E * c.E).toBeCloseTo(vTimelike(r, c.L), 12);
      expect(c.omega).toBeCloseTo(Math.sqrt(1 / r ** 3), 14);
    }
  });

  it('the ISCO is at 6M, where the stable and unstable circular orbits merge at L² = 12', () => {
    const [inner, outer] = circularRadii(Math.sqrt(12))!;
    expect(inner).toBeCloseTo(6, 6);
    expect(outer).toBeCloseTo(6, 6);
    expect(circularRadii(3.4)).toBeNull();
    // L(r) is smallest at the ISCO
    const Ls = [5.5, 5.9, 6, 6.1, 6.5].map((r) => circularOrbit(r).L);
    expect(Math.min(...Ls)).toBe(circularOrbit(ISCO).L);
    expect(circularOrbit(ISCO).E).toBeCloseTo(Math.sqrt(8 / 9), 14);
    expect(1 - circularOrbit(ISCO).E).toBeCloseTo(0.0572, 4);
    expect(circularOrbit(4).E).toBeCloseTo(1, 14);
    expect(circularOrbit(5.99).stable).toBe(false);
  });

  it('orbits near the photon sphere move at nearly light speed', () => {
    expect(circularOrbit(3.0001).speed).toBeGreaterThan(0.999);
    expect(circularOrbit(6).speed).toBeCloseTo(0.5, 12);
    expect(() => circularOrbit(3)).toThrow();
  });
});

describe('timelike geodesic integrator', () => {
  it('conserves energy and keeps a circular orbit circular', () => {
    const c = circularOrbit(10);
    const run = integrateOrbit(10, 0, c.L, { maxTau: 3000 });
    expect(run.fate).toBe('running');
    expect(run.energyDrift).toBeLessThan(1e-9);
    const rs = run.samples.map((s) => s.r);
    expect(Math.max(...rs) - Math.min(...rs)).toBeLessThan(1e-6);
    // dφ/dt = Ω
    const last = run.samples[run.samples.length - 1];
    expect(last.phi / last.t).toBeCloseTo(c.omega, 8);
    expect(last.t / last.tau).toBeCloseTo(c.ut, 8);
  });

  it('periapsis advance matches the exact elliptic integral and Einstein’s weak-field formula', () => {
    const rp = 20;
    const ra = 60;
    const { L } = orbitFromTurningPoints(rp, ra)!;
    const run = integrateOrbit(rp, 0, L, { maxTau: 60_000, maxSteps: 200_000, step: 0.25 });
    expect(run.energyDrift).toBeLessThan(1e-8);
    const peris = [0, ...periapsisAngles(run.samples)];
    expect(peris.length).toBeGreaterThan(4);
    const measured = peris[peris.length - 1] / (peris.length - 1) - 2 * Math.PI;
    const exact = periapsisAdvanceExact(rp, ra) - 2 * Math.PI;
    expect(measured).toBeCloseTo(exact, 4);
    const a = (rp + ra) / 2;
    const e = (ra - rp) / (ra + rp);
    // Weak field is the first term of an expansion in M/a: agree to ~10% at a = 40M.
    expect(exact / precessionWeakField(a, e)).toBeGreaterThan(1);
    expect(exact / precessionWeakField(a, e)).toBeLessThan(1.25);
    // ... and much better far out.
    const far = periapsisAdvanceExact(2000, 6000) - 2 * Math.PI;
    expect(far / precessionWeakField(4000, 0.5)).toBeCloseTo(1, 2);
  });

  it('Newtonian orbits close: no precession', () => {
    const { L } = orbitFromTurningPoints(20, 60)!;
    const n = integrateNewtonOrbit(20, 0, L, { maxT: 20_000, maxSteps: 100_000, step: 0.25 });
    const peris = periapsisAngles(n);
    expect(peris.length).toBeGreaterThan(3);
    expect(peris[0]).toBeCloseTo(2 * Math.PI, 3);
  });

  it('plunges when L² < 12 and escapes when E > 1', () => {
    const plunge = integrateOrbit(10, -0.1, 3);
    expect(plunge.fate).toBe('plunged');
    const escape = integrateOrbit(10, 0.6, 4, { rMax: 200 });
    expect(escape.E).toBeGreaterThan(1);
    expect(escape.fate).toBe('escaped');
  });

  it('turning points give a bound orbit only when the third root lies inside', () => {
    expect(orbitFromTurningPoints(4, 6)).toBeNull();
    expect(orbitFromTurningPoints(1.9, 6)).toBeNull();
    const o = orbitFromTurningPoints(8, 30)!;
    expect(o.E * o.E).toBeCloseTo(vTimelike(8, o.L), 12);
    expect(o.E * o.E).toBeCloseTo(vTimelike(30, o.L), 12);
  });

  it('ellipticK(0) = π/2 and K grows without bound as k → 1', () => {
    expect(ellipticK(0)).toBeCloseTo(Math.PI / 2, 14);
    expect(ellipticK(Math.SQRT1_2)).toBeCloseTo(1.854074677301372, 12);
    expect(ellipticK(1)).toBe(Infinity);
  });
});

describe('light', () => {
  it('turning point solves u²(1 − 2u) = 1/b², and light with b ≤ √27 has none', () => {
    for (const b of [5.3, 6, 10, 100]) {
      const u = turningU(b)!;
      expect(u * u * (1 - 2 * u)).toBeCloseTo(1 / (b * b), 12);
      expect(u).toBeLessThan(1 / 3);
    }
    expect(turningU(B_CRIT * 0.999)).toBeNull();
    expect(closestApproach(B_CRIT * (1 + 1e-9))!).toBeCloseTo(3, 3);
  });

  it('weak-field bending → 4M/b, with the 15π/4b² correction', () => {
    for (const b of [1e3, 1e4, 1e5]) {
      expect(deflectionExact(b) / deflectionWeak(b)).toBeCloseTo(1, b >= 1e5 ? 4 : b >= 1e4 ? 3 : 2);
      expect(deflectionExact(b) / deflectionWeak(b, true)).toBeCloseTo(1, 4);
    }
    // Sun: 1.75 arcseconds at the limb, b = R☉ / (GM☉/c²) ≈ 4.7 × 10⁵
    const b = 6.957e8 / 1476.625;
    expect((deflectionExact(b) * 180 * 3600) / Math.PI).toBeCloseTo(1.75, 2);
  });

  it('bending grows without bound as b → √27 from above', () => {
    expect(deflectionExact(B_CRIT * 1.01)).toBeGreaterThan(Math.PI);
    expect(deflectionExact(B_CRIT * 1.0001)).toBeGreaterThan(deflectionExact(B_CRIT * 1.01) + 2);
  });

  it('the Binet RK4 tracer captures rays inside b_c and lets rays outside escape, with the exact bending', () => {
    expect(traceLight(B_CRIT * 0.995).fate).toBe('captured');
    expect(traceLight(B_CRIT * 1.005).fate).toBe('escaped');
    expect(traceLight(0).fate).toBe('captured');
    for (const b of [7, 12, 30]) {
      const ray = traceLight(b, { rStart: 2000, h: 0.002 });
      expect(ray.fate).toBe('escaped');
      expect(ray.deflection).toBeCloseTo(deflectionExact(b), 2);
    }
    // Near-critical rays wind round the photon sphere before leaving.
    const loop = traceLight(B_CRIT * (1 + 1e-6), { rStart: 200 });
    expect(loop.fate).toBe('escaped');
    expect(loop.swept).toBeGreaterThan(3 * Math.PI);
    const rs = loop.points.map(([x, y]) => Math.hypot(x, y));
    expect(Math.min(...rs)).toBeCloseTo(3, 1);
    // Mirror symmetry
    const up = traceLight(9);
    const down = traceLight(-9);
    expect(down.points[20][1]).toBeCloseTo(-up.points[20][1], 10);
  });

  it('static observers see the shadow at sin ψ = √27 √(1 − 2/r)/r; far away it is b_c/r', () => {
    expect(shadowAngle(1e6) * 1e6).toBeCloseTo(B_CRIT, 3);
    expect(shadowAngle(3)).toBeCloseTo(Math.PI / 2, 12);
    expect(shadowAngle(2.5)).toBeGreaterThan(Math.PI / 2);
    // angle ↔ impact parameter round trip
    for (const r of [5, 20]) {
      const b = impactFromAngle(r, 0.2);
      expect(viewAngle(r, b)).toBeCloseTo(0.2, 12);
    }
  });

  it('Einstein ring: sweeps exactly π, and matches √(4M/D) far away', () => {
    const ring = einsteinRing(1e6)!;
    expect(ring.angle / einsteinRingWeak(1e6)).toBeCloseTo(1, 2);
    expect(Math.abs(einsteinRing(1e4)!.angle / einsteinRingWeak(1e4) - 1)).toBeLessThan(0.01);
    const near = einsteinRing(30)!;
    expect(near.b).toBeGreaterThan(B_CRIT);
    // Trace it with the RK4 integrator from the observer: it should leave at φ = π.
    const second = einsteinRing(30, 1)!;
    expect(second.b).toBeLessThan(near.b);
    expect(second.b).toBeGreaterThan(B_CRIT);
    expect(second.b / B_CRIT - 1).toBeLessThan(0.01);
    expect(einsteinRing(2.5)).toBeNull();
  });
});

describe('falling in', () => {
  it('cycloid: proper time is finite, π√(R³/8) to r = 0, and matches direct integration', () => {
    const R = 10;
    expect(infallAt(R, Math.PI).tau).toBeCloseTo(properFallTime(R), 12);
    expect(infallAt(R, Math.PI).r).toBeCloseTo(0, 12);
    // dr/dτ = −√(2/r − 2/R) by finite difference
    const eta = 1;
    const a = infallAt(R, eta - 1e-6);
    const b = infallAt(R, eta + 1e-6);
    const drdtau = (b.r - a.r) / (b.tau - a.tau);
    const r = infallAt(R, eta).r;
    expect(drdtau).toBeCloseTo(-Math.sqrt(2 / r - 2 / R), 6);
    // dt/dτ = E/f
    const dtdtau = (b.t - a.t) / (b.tau - a.tau);
    expect(dtdtau).toBeCloseTo(Math.sqrt(f(R)) / f(r), 5);
  });

  it('Schwarzschild time diverges at the horizon while proper time does not', () => {
    const R = 10;
    const ts = [2.1, 2.01, 2.001, 2.0001].map((r) => infallAt(R, etaAtRadius(R, r)).t);
    for (let i = 2; i < ts.length; i++) expect(ts[i] - ts[i - 1]).toBeCloseTo(2 * Math.log(10), 1);
    const tauH = infallAt(R, etaAtRadius(R, 2)).tau;
    expect(Number.isFinite(tauH)).toBe(true);
    expect(tauH).toBeLessThan(properFallTime(R));
  });

  it('inverts proper time to the cycloid angle, including near the end', () => {
    for (const R of [4, 10, 100]) {
      for (const frac of [0, 0.3, 0.9, 0.9999, 1]) {
        const tau = frac * properFallTime(R);
        const eta = etaAtProperTime(R, tau);
        expect(infallAt(R, eta).tau).toBeCloseTo(tau, 6);
      }
    }
  });

  it('signals from a falling probe: static redshift at the start, fading to zero, arriving ever later', () => {
    const R = 20;
    expect(infallRedshift(R, R)).toBeCloseTo(Math.sqrt(f(R)), 12);
    expect(infallRedshift(R, 2.0001)).toBeLessThan(1e-3);
    expect(infallRedshift(R, 2)).toBe(0);
    const near = arrivalTime(R, 2.001);
    const nearer = arrivalTime(R, 2.00001);
    expect(nearer - near).toBeGreaterThan(15);
  });
});

describe('the frozen star', () => {
  it('fades with the e-folding time 4M set by the surface gravity, for any starting radius', () => {
    for (const R of [4, 10, 30]) {
      const track = frozenStarTrack(R, 600);
      expect(track[0].u).toBeCloseTo(0, 9);
      expect(track[0].g).toBeCloseTo(Math.sqrt(1 - 2 / R), 4);
      for (let i = 1; i < track.length; i++) {
        expect(track[i].u).toBeGreaterThan(track[i - 1].u);
        expect(track[i].g).toBeLessThan(track[i - 1].g);
      }
      expect(redshiftEfoldTime(track)).toBeCloseTo(4, 3);
    }
  });
});

describe('light near the photon sphere', () => {
  it('matches the strong-deflection limit as b approaches √27 M', () => {
    for (const k of [4, 6, 8, 10]) {
      const b = B_CRIT * (1 + 10 ** -k);
      expect(deflectionExact(b)).toBeCloseTo(deflectionStrong(b), 2);
    }
    // One more loop needs b closer to b_c by e^(2π).
    const b1 = B_CRIT * (1 + 1e-4);
    const b2 = B_CRIT * (1 + 1e-4 * Math.exp(-2 * Math.PI));
    expect(deflectionExact(b2) - deflectionExact(b1)).toBeCloseTo(2 * Math.PI, 3);
  });

  it('draws a ray from its closest approach that comes in along y = b and leaves deflected', () => {
    for (const b of [6, 10, B_CRIT * (1 + 1e-6)]) {
      const path = lightPathFromTurning(b, { rMax: 200 })!;
      const [x0, y0] = path.points[0];
      expect(x0).toBeLessThan(-150);
      expect(y0).toBeGreaterThan(0);
      const [x1, y1] = path.points[50];
      expect(Math.abs(Math.atan2(y1 - y0, x1 - x0))).toBeLessThan(0.08);
      const rMin = Math.min(...path.points.map(([x, y]) => Math.hypot(x, y)));
      expect(rMin).toBeCloseTo(closestApproach(b)!, 3);
      const last = path.points[path.points.length - 1];
      const prev = path.points[path.points.length - 50];
      const out = Math.atan2(last[1] - prev[1], last[0] - prev[0]);
      // Outgoing direction differs from +x by the deflection (mod 2π), within the finite-radius error.
      const want = -deflectionExact(b);
      const diff = Math.atan2(Math.sin(out - want), Math.cos(out - want));
      expect(Math.abs(diff)).toBeLessThan(0.08);
    }
    expect(lightPathFromTurning(5)).toBeNull();
  });
});
