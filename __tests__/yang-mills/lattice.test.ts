import { describe, expect, it } from 'vitest';
import { GEV_PER_FM_IN_NEWTONS, pairEnergy, pairForce, raisedArea, STRING_TENSION } from '@/lib/yang-mills/strings';
import { advanceSu2Sim, makeGaugeLattice, makeSu2Sim, sampleHeatBathTrace, su2AveragePlaquette, su2Cold, su2Hot, su2LoopAverages, su2RandomGaugeTransform } from '@/lib/qft/lattice-gauge';
import { integrate, makeRng, meanAndError } from '@/lib/qft/numerics';
import {
  advanceCooling, chargeSlipped, coolSites, coshMass, glueballResult, instantonUnits, makeCooling, makeGlueballRun, makeTensionScan, makeU1Sim, metropolisLink, sliceLoops, smearSpatial, steepestFall, stepGlueball,
  stepTensionScan, su2StrongPlaquette, su2StrongTension, su2WeakPlaquette, topologicalCharge, traceDensity, u1LoopAverages, u1RandomGauge, u1Update, vonMises,
} from '@/lib/yang-mills/lattice';

const pull = (v: number, e: number, exact: number) => Math.abs(v - exact) / e;

describe('one link', () => {
  it('both samplers follow the exact density', () => {
    for (const alpha of [0.5, 3, 12]) {
      expect(integrate((a) => traceDensity(a, alpha), -1, 1, 20000)).toBeCloseTo(1, 4);
      const exact = integrate((a) => a * traceDensity(a, alpha), -1, 1, 20000);
      const rng = makeRng(11);
      const hb = Float64Array.from({ length: 20000 }, () => sampleHeatBathTrace(alpha, rng));
      const a = meanAndError(hb, 40);
      expect(pull(a.mean, a.error, exact)).toBeLessThan(4);
      const u = [1, 0, 0, 0];
      const m = Float64Array.from({ length: 60000 }, () => (metropolisLink(u, alpha, 0.8, rng), u[0]));
      const b = meanAndError(m, 40);
      expect(pull(b.mean, b.error, exact)).toBeLessThan(4);
      expect(Math.hypot(...u)).toBeCloseTo(1, 10);
    }
    expect(Number.isFinite(traceDensity(0.999, 400))).toBe(true);
  });
});

describe('plaquette expansions', () => {
  it('match the power series and each other where they should', () => {
    const b = 0.6;
    expect(su2StrongPlaquette(b, 4)).toBeCloseTo(b / 4 - b ** 3 / 96 + (7 * b ** 5) / 1536, 4);
    expect(su2StrongTension(0.5, 2)).toBeCloseTo(-Math.log(su2StrongPlaquette(0.5, 2)), 10);
    expect(su2WeakPlaquette(1000, 4)).toBeGreaterThan(0.999);
  });
  it('agree with the 4D simulation at strong and weak coupling', () => {
    for (const [beta, guess, tol] of [[1, su2StrongPlaquette(1, 4), 0.004], [8, su2WeakPlaquette(8, 4), 0.006]] as const) {
      const sim = makeSu2Sim([4, 4, 4, 4], beta, 5, 'cold');
      const xs: number[] = [];
      for (let k = 0; k < 160; k++) {
        while (!advanceSu2Sim(sim, sim.lat.volume));
        if (k >= 30) xs.push(su2AveragePlaquette(sim.lat, sim.links));
      }
      expect(Math.abs(meanAndError(xs).mean - guess)).toBeLessThan(tol);
    }
  });
});

describe('cooling and charge', () => {
  it('lowers the action every sweep and keeps charge gauge-invariant', () => {
    const lat = makeGaugeLattice([4, 4, 4, 4]);
    const rng = makeRng(2);
    const links = su2Hot(lat, rng);
    const q = topologicalCharge(lat, links);
    const s = instantonUnits(lat, links);
    su2RandomGaugeTransform(lat, links, rng);
    expect(topologicalCharge(lat, links)).toBeCloseTo(q, 9);
    expect(instantonUnits(lat, links)).toBeCloseTo(s, 9);
    let last = s;
    for (let i = 0; i < 12; i++) {
      coolSites(lat, links);
      const now = instantonUnits(lat, links);
      expect(now).toBeLessThanOrEqual(last + 1e-12);
      last = now;
    }
    expect(topologicalCharge(lat, su2Cold(lat))).toBeCloseTo(0, 12);
  });
  it('gives a uniform abelian field its exact charge', () => {
    // Flux 2π/L² per plaquette in two orthogonal planes, along σ₃, carries charge 2 up to lattice error.
    const L = 12;
    const lat = makeGaugeLattice([L, L, L, L]);
    const links = su2Cold(lat);
    const f = (2 * Math.PI) / (L * L);
    const set = (i: number, t: number) => {
      links[i] = Math.cos(t);
      links[i + 3] = Math.sin(t);
    };
    for (let x = 0; x < lat.volume; x++) {
      const c = [x % L, Math.floor(x / L) % L, Math.floor(x / L ** 2) % L, Math.floor(x / L ** 3)];
      for (const a of [0, 2]) {
        set(4 * (4 * x + a + 1), f * c[a]);
        if (c[a] === L - 1) set(4 * (4 * x + a), -f * L * c[a + 1]);
      }
    }
    expect(Math.abs(topologicalCharge(lat, links))).toBeCloseTo(2 * (Math.sin(f) / f) ** 2, 8);
    expect(instantonUnits(lat, links)).toBeCloseTo(2, 2);
  });
  it('reads charge near ±1 and action near 1 for a cooled lump', () => {
    // Search a few seeds; a smooth single lump must satisfy action ≈ |charge| within lattice errors.
    let found = 0;
    for (let seed = 1; seed <= 8; seed++) {
      const run = makeCooling(8, 2.3, seed);
      while (run.sweeps < 60) advanceCooling(run, 4096);
      const a = run.action[run.action.length - 1];
      const q = run.charge[run.charge.length - 1];
      expect(a).toBeGreaterThan(Math.abs(q) * 0.85 - 0.1);
      if (process.env.YM_PRINT) console.log(seed, a.toFixed(3), q.toFixed(3));
      if (Math.abs(q) > 0.75) found++;
    }
    expect(found).toBeGreaterThan(0);
  }, 60000);
});

describe('glueball measurement', () => {
  it('smears gauge-covariantly and inverts the periodic effective mass', () => {
    const lat = makeGaugeLattice([4, 4, 6]);
    const rng = makeRng(4);
    const links = su2Hot(lat, rng);
    const out = new Float64Array(links.length);
    const slices = (l: Float64Array) => {
      smearSpatial(lat, l, 0.5, out);
      const s = new Float64Array(6);
      sliceLoops(lat, out, 2, s);
      return s;
    };
    const a = slices(links);
    su2RandomGaugeTransform(lat, links, rng);
    slices(links).forEach((x, i) => expect(x).toBeCloseTo(a[i], 10));
    for (const m of [0.3, 1.1, 2.4]) expect(coshMass(Math.cosh(m * 6) / Math.cosh(m * 5), 0, 12)).toBeCloseTo(m, 8);
    expect(coshMass(0.9, 0, 12)).toBeNaN();
  });
  it('reproduces the published plaquette and lightest mass at β = 6', () => {
    const run = makeGlueballRun(12, 12, 6, 7, 4000);
    while (run.count < 1800) stepGlueball(run);
    const r = glueballResult(run);
    if (process.env.YM_PRINT) console.log(r.plaquette, r.correlator.slice(0, 5), r.mass.slice(0, 4));
    expect(pull(r.plaquette.value, r.plaquette.error, 0.82477909)).toBeLessThan(4);
    // 1.1908(26) at this coupling in arXiv:1609.03873; the effective mass approaches it from above.
    expect(r.mass[0].value).toBeGreaterThan(1.1908 - 3 * r.mass[0].error);
    expect(r.mass[0].value).toBeLessThan(1.1908 + 0.2 + 3 * r.mass[0].error);
    expect(pull(r.mass[1].value, r.mass[1].error, 1.1908)).toBeLessThan(3.5);
  }, 60000);
});

describe('compact U(1)', () => {
  it('samples von Mises angles', () => {
    const rng = makeRng(8);
    for (const k of [0.4, 4]) {
      const z = integrate((t) => Math.exp(k * Math.cos(t)), 0, Math.PI);
      const exact = integrate((t) => Math.cos(t) * Math.exp(k * Math.cos(t)), 0, Math.PI) / z;
      const r = meanAndError(Float64Array.from({ length: 20000 }, () => Math.cos(vonMises(k, rng))), 40);
      expect(pull(r.mean, r.error, exact)).toBeLessThan(4);
    }
  });
  it('has gauge-invariant loops, unit links and the exact 2D plaquette', () => {
    const s = makeU1Sim([12, 12], 1.5, 3);
    const xs: number[] = [];
    for (let i = 0; i < 1500; i++) {
      u1Update(s);
      if (i > 50) xs.push(u1LoopAverages(s, 1)[0]);
    }
    const z = integrate((t) => Math.exp(1.5 * Math.cos(t)), 0, Math.PI);
    const exact = integrate((t) => Math.cos(t) * Math.exp(1.5 * Math.cos(t)), 0, Math.PI) / z;
    const r = meanAndError(xs);
    expect(pull(r.mean, r.error, exact)).toBeLessThan(4);
    const a = u1LoopAverages(s, 3);
    u1RandomGauge(s);
    u1LoopAverages(s, 3).forEach((x, i) => expect(x).toBeCloseTo(a[i], 10));
    for (let i = 0; i < s.c.length; i++) expect(Math.hypot(s.c[i], s.s[i])).toBeCloseTo(1, 9);
  });
  it('loses its force in 4D at weak coupling while SU(2) keeps one', () => {
    const run = (g: 'SU(2)' | 'U(1)', betas: number[]) => {
      const t0 = Date.now();
      const scan = makeTensionScan(g, 4, betas, 30, 60, 3);
      while (stepTensionScan(scan));
      if (process.env.YM_PRINT) console.log(g, Date.now() - t0, scan.points.map((p) => [p.beta, p.plaquette.value.toFixed(3), p.force.value.toFixed(3), p.force.error.toFixed(3)].join(' ')));
      return scan.points;
    };
    const u = run('U(1)', [0.7, 0.9, 1.1, 1.4]);
    const s = run('SU(2)', [1, 1.6, 2, 2.4]);
    expect(u[0].force.value).toBeGreaterThan(0.6);
    expect(u[2].force.value).toBeLessThan(0.2);
    expect(s[1].force.value).toBeGreaterThan(0.5);
    const loops = su2LoopAverages(makeGaugeLattice([4, 4]), su2Cold(makeGaugeLattice([4, 4])), 2);
    expect(loops[3]).toBeCloseTo(1, 12);
  }, 60000);
});

describe('strings and surfaces', () => {
  it('counts the walls of a raised surface', () => {
    const tiles = (s: string) => Array.from(s, (c) => c === '1');
    expect(raisedArea(tiles('000000000'), 3, 3)).toBe(9);
    expect(raisedArea(tiles('000010000'), 3, 3)).toBe(13);
    expect(raisedArea(tiles('100000000'), 3, 3)).toBe(13);
    expect(raisedArea(tiles('110000000'), 3, 3)).toBe(15);
    expect(raisedArea(tiles('111111111'), 3, 3)).toBe(21);
  });
  it('has forces that are the slopes of the energies', () => {
    for (const kind of ['electric', 'heavy', 'light', 'adjoint'] as const) {
      for (const r of [0.3, 0.9, 1.1, 2]) {
        const slope = (pairEnergy(kind, r + 1e-5) - pairEnergy(kind, r - 1e-5)) / 2e-5;
        expect(pairForce(kind, r)).toBeCloseTo(slope, 5);
      }
    }
    expect((STRING_TENSION * GEV_PER_FM_IN_NEWTONS) / 9806.65).toBeCloseTo(16, 0);
  });
});

describe('what the demos say about their own runs', () => {
  it('finds the U(1) transition in the shortest scan, where single points at strong coupling are noise', () => {
    const betas = Array.from({ length: 15 }, (_, i) => 0.6 + 0.05 * i);
    const scan = makeTensionScan('U(1)', 4, betas, 40, 20, 23);
    while (stepTensionScan(scan));
    expect(Math.abs(steepestFall(scan.points) - 1)).toBeLessThan(0.06);
    expect(steepestFall([])).toBeNaN();
  });
  it('tells an instanton that slipped through the lattice from a field that never had one', () => {
    const run = (charge: number[]) => ({ ...makeCooling(4, 2.3, 1), charge });
    const held = Array.from({ length: 60 }, () => -0.8);
    expect(chargeSlipped(run([...held, -0.01]))).toBe(true);
    expect(chargeSlipped(run(held))).toBe(false);
    expect(chargeSlipped(run(Array.from({ length: 60 }, () => 0)))).toBe(false);
  });
});
