import { describe, expect, it, vi } from 'vitest';
import { integrate, makeRng } from '@/lib/mechanics/numerics';
import { fitLine, meanWithError } from '@/lib/thermo/brownian';
import { R_GAS } from '@/lib/thermo/constants';
import { logBinomial } from '@/lib/thermo/counting';
import { temperatureOf } from '@/lib/thermo/gas';
import {
  BOND_ROOM,
  FARADAY,
  KT,
  OSMOSIS,
  PULLS,
  SITES,
  WATER,
  addToTerrace,
  atpFree,
  beadPlace,
  bigDistance,
  cellVoltage,
  closedFraction,
  countForce,
  createChain,
  createCrowding,
  createLatchRun,
  createOsmosis,
  createTerrace,
  crooksPoints,
  crowdingFactor,
  distanceDensity,
  dragBig,
  equilibriumConstant,
  equilibriumForce,
  extentFree,
  extentShares,
  groupFilled,
  groupHill,
  groupedJarzynski,
  heldLength,
  heldPull,
  helpForHill,
  hill,
  idealPotential,
  jarzynski,
  langevinExtension,
  langmuir,
  latchBoltzmann,
  latchEntropies,
  latchFree,
  latchShares,
  latchTemperature,
  lensArea,
  listLatticeChains,
  lnLatticeChains,
  logSum,
  meanPullWork,
  meltingPoint,
  molarThermal,
  movePull,
  osmosisCounts,
  planarEntropy,
  planarExtension,
  planarPull,
  propensities,
  pullDeltaF,
  pullForce,
  pullOnce,
  pullSteps,
  pullStops,
  raisedShare,
  randomLatticeChain,
  react,
  reactionTotal,
  restartOsmosis,
  roomForSmall,
  shares,
  soluteDensity,
  springWorkDensity,
  spreadOf,
  startPull,
  stepChain,
  stepCrowding,
  stepGroups,
  stepLatches,
  stepOsmosis,
  stepTerrace,
  stepUphill,
  stepZipper,
  storedFree,
  terraceCount,
  terraceShare,
  vantHoff,
  waterFree,
  zipperFree,
  zipperShares,
  type Conditions,
  type Counts,
  type PullKind,
  type Zipper,
} from '@/lib/thermo/free-energy';

vi.setConfig({ testTimeout: 60_000 });

describe('a chain of links', () => {
  it('has the Bessel and Langevin extensions', () => {
    // I1/I0 and coth u − 1/u at a few points.
    expect(planarExtension(1)).toBeCloseTo(0.4463899659, 9);
    expect(planarExtension(5)).toBeCloseTo(0.893383, 5);
    expect(planarExtension(0)).toBeCloseTo(0, 12);
    expect(planarExtension(60)).toBeCloseTo(1 - 1 / 120, 3);
    expect(langevinExtension(2)).toBeCloseTo(0.5373147, 6);
    expect(langevinExtension(1e-4)).toBeCloseTo(1e-4 / 3, 12);
    expect(planarExtension(0.01)).toBeCloseTo(0.005, 6);
    // The slope of the entropy is the pull, and a limp chain has given up none.
    expect((planarEntropy(0.5) - planarEntropy(0.502)) / 0.002).toBeCloseTo(planarPull(0.501), 4);
    expect(planarEntropy(0)).toBe(0);
    expect(planarPull(planarExtension(3.3))).toBeCloseTo(3.3, 8);
  });

  it('hangs as far as the formula says, and shortens when heated', () => {
    const n = 40;
    const load = 1.2; // force × link
    const measured: number[] = [];
    for (const kT of [0.7, 1, 1.6]) {
      const c = createChain(n, 3);
      const u = load / kT;
      stepChain(c, u, 40_000);
      let sum = 0;
      for (let k = 0; k < 8000; k++) {
        stepChain(c, u, 80);
        sum += c.y;
      }
      const m = sum / 8000 / n;
      measured.push(m);
      expect(Math.abs(m / planarExtension(u) - 1)).toBeLessThan(0.03);
    }
    expect(measured[0]).toBeGreaterThan(measured[1]);
    expect(measured[1]).toBeGreaterThan(measured[2]);
  });

  it('matches Langevin in space too', () => {
    // Sampled links in space: cos θ with weight e^{u cos θ}, by Metropolis on one link.
    const rng = makeRng(5);
    const u = 1.7;
    let c = 0;
    let sum = 0;
    const tries = 400_000;
    for (let k = 0; k < tries; k++) {
      const next = 2 * rng.uniform() - 1;
      if (rng.uniform() < Math.exp(u * (next - c))) c = next;
      sum += c;
    }
    expect(Math.abs(sum / tries / langevinExtension(u) - 1)).toBeLessThan(0.03);
  });

  it('pulls on a hand that holds it, in proportion to temperature', () => {
    const n = 40;
    for (const m of [0.3, 0.6, 0.85]) {
      const c = createChain(n, 11);
      const hand = { at: m * n, stiffness: 0.6 };
      stepChain(c, 0, 100_000, hand);
      let pull = 0;
      let place = 0;
      const samples = 20_000;
      expect(heldLength(n, hand)).toBeLessThan(hand.at);
      for (let k = 0; k < samples; k++) {
        stepChain(c, 0, 80, hand);
        pull += hand.stiffness * (hand.at - c.y);
        place += c.y;
      }
      const want = heldPull(place / samples / n, n);
      expect(Math.abs(pull / samples / want - 1)).toBeLessThan(0.05);
      expect(Math.abs(place / samples - heldLength(n, hand))).toBeLessThan(0.3);
    }
    expect(heldPull(0, 40)).toBe(0);
  });

  it('is counted exactly on the lattice', () => {
    expect(listLatticeChains(6, 0)).toHaveLength(924);
    expect(listLatticeChains(6, 6)).toHaveLength(1);
    let all = 0;
    for (let y = -6; y <= 6; y++) {
      const n = y >= 0 ? listLatticeChains(6, y).length : Math.round(Math.exp(lnLatticeChains(6, y)));
      expect(Math.exp(lnLatticeChains(6, y))).toBeCloseTo(n, 6);
      all += n;
    }
    expect(all).toBe(4096);
    expect(countForce(6, 5)).toBeCloseTo(Math.log(12), 10);
    expect(lnLatticeChains(6, 7)).toBe(-Infinity);
  });

  it('draws lattice chains evenly', () => {
    const rng = makeRng(2);
    const seen = new Map<string, number>();
    const draws = 22_000;
    for (let k = 0; k < draws; k++) {
      const chain = randomLatticeChain(3, 1, rng);
      let y = 0;
      chain.forEach((d) => (y += d === 0 ? 1 : d === 1 ? -1 : 0));
      expect(y).toBe(1);
      seen.set(chain.join(''), (seen.get(chain.join('')) ?? 0) + 1);
    }
    expect(seen.size).toBe(15);
    for (const c of seen.values()) expect(Math.abs(c / (draws / 15) - 1)).toBeLessThan(0.12);
  });
});

describe('a hairpin', () => {
  const z: Zipper = { n: 10, energy: 33_000, entropy: 96, loop: 30 };
  it('melts where energy over entropy says', () => {
    const T = meltingPoint(z);
    expect(T).toBeCloseTo((10 * 33_000) / (960 + 30), 9);
    expect(zipperFree(z, 10, T)).toBeCloseTo(0, 6);
    expect(closedFraction(z, T - 25)).toBeGreaterThan(0.9);
    expect(closedFraction(z, T + 25)).toBeLessThan(0.1);
    // With no loop the half-way point is where the two terms per pair are equal.
    const bare = { ...z, loop: 0 };
    expect(closedFraction(bare, meltingPoint(bare))).toBeCloseTo(0.5, 9);
  });
  it('visits its states as Boltzmann says', () => {
    const T = meltingPoint(z);
    const tally = new Float64Array(11);
    const rng = makeRng(8);
    stepZipper(z, T, 0, 1_500_000, rng, tally);
    const exact = zipperShares(z, T);
    for (let k = 0; k <= 10; k++) expect(Math.abs(tally[k] / 1_500_000 - exact[k])).toBeLessThan(0.03);
  });
});

describe('latches and a bath', () => {
  it('count the same total as −F/T when the bath is large', () => {
    const l = { latches: 12, ways: 3, bath: 20_000, quanta: 20_000 };
    const T = latchTemperature(l);
    for (let k = 0; k <= 12; k++) {
      const counted = latchEntropies(l, k).total;
      expect(counted).toBeCloseTo(-(latchFree(l, k) - latchFree(l, 0)) / T, 2);
    }
    const small = { latches: 12, ways: 3, bath: 12, quanta: 12 };
    const gap = latchEntropies(small, 12).total + (latchFree(small, 12) - latchFree(small, 0)) / latchTemperature(small);
    expect(Math.abs(gap)).toBeGreaterThan(1);
  });
  it('is visited evenly', () => {
    const l = { latches: 12, ways: 3, bath: 60, quanta: 60 };
    const r = createLatchRun(l, 4);
    stepLatches(l, r, 20_000);
    const tally = new Float64Array(13);
    stepLatches(l, r, 600_000, tally);
    const exact = latchShares(l);
    for (let k = 0; k <= 12; k++) expect(Math.abs(tally[k] / 600_000 - exact[k])).toBeLessThan(0.01);
    let quanta = r.open;
    r.quanta.forEach((q) => (quanta += q));
    expect(quanta).toBe(60);
    expect(spreadOf(latchBoltzmann(l)).mean).toBeCloseTo(spreadOf(exact).mean, 0);
  });
});

describe('big discs in a crowd', () => {
  it('shares an area that counting confirms', () => {
    const rng = makeRng(3);
    const r = 0.3;
    const d = 0.35;
    let both = 0;
    const throws = 300_000;
    for (let k = 0; k < throws; k++) {
      const x = 2 * rng.uniform() - 1;
      const y = 2 * rng.uniform() - 1;
      if (x * x + y * y < r * r && (x - d) ** 2 + y * y < r * r) both++;
    }
    expect(Math.abs((4 * both) / throws / lensArea(d, r) - 1)).toBeLessThan(0.03);
    expect(lensArea(0.6, 0.3)).toBe(0);
    expect(lensArea(0, 0.3)).toBeCloseTo(Math.PI * 0.09, 9);
    const c = { big: 0.11, small: 0.02, n: 90 };
    expect(integrate(distanceDensity(c), 0.22, 0.5, 400)).toBeCloseTo(1, 2);
  });
  it('is pushed into contact by the small ones’ freedom, exactly as their room says', () => {
    const c = { big: 0.11, small: 0.025, n: 120 };
    const run = createCrowding({ ...c, bigs: 2, hard: false, seed: 5 });
    stepCrowding(run, 500);
    let near = 0;
    let far = 0;
    for (let k = 0; k < 900_000; k++) {
      stepCrowding(run, 1, 24);
      const d = bigDistance(run);
      if (d < 0.25) near++;
      else if (d > 0.3 && d < 0.5) far++;
    }
    const density = distanceDensity(c);
    const want = integrate(density, 0.22, 0.25, 100) / integrate(density, 0.3, 0.5, 100);
    expect(crowdingFactor(c, 0.22)).toBeGreaterThan(1.7);
    expect(Math.abs(near / far / want - 1)).toBeLessThan(0.15);
    // Twice what chance alone would give is well clear of the scatter.
    const chance = (0.25 ** 2 - 0.22 ** 2) / (0.5 ** 2 - 0.3 ** 2);
    expect(near / far).toBeGreaterThan(1.25 * chance);
  });
  it('never overlaps, and lets a big disc be moved by hand', () => {
    const run = createCrowding({ big: 0.07, small: 0.02, n: 140, bigs: 12, hard: true, seed: 2 });
    stepCrowding(run, 200);
    dragBig(run, 0, 0.9, 0.9);
    stepCrowding(run, 200);
    let overlaps = 0;
    for (let i = 0; i < 152; i++) {
      for (let j = 0; j < i; j++) {
        const reach = (i < 12 ? 0.07 : 0.02) + (j < 12 ? 0.07 : 0.02);
        const dx = run.x[i] - run.x[j];
        const dy = run.y[i] - run.y[j];
        if (Math.hypot(dx - Math.round(dx), dy - Math.round(dy)) < reach - 1e-12) overlaps++;
      }
    }
    expect(overlaps).toBe(0);
    expect(roomForSmall({ big: 0.11, small: 0.02, n: 1 }, 0.22)).toBeGreaterThan(roomForSmall({ big: 0.11, small: 0.02, n: 1 }, 0.3));
  });
});

describe('reactions', () => {
  const swap: Conditions = { kind: 'swap', dE: 0.8, dS: 1, T: 1, V: 1, catalyst: false };
  const join: Conditions = { kind: 'join', dE: -2, dS: 0, T: 1, V: 1, catalyst: false };

  const average = (n: Counts, o: Conditions, t: number, seed: number) => {
    const rng = makeRng(seed);
    react(n, o, 40, rng, undefined, 1e7);
    let sum = 0;
    const slices = 4000;
    for (let k = 0; k < slices; k++) {
      react(n, o, t / slices, rng, undefined, 1e7);
      sum += o.kind === 'swap' ? n.b : n.c;
    }
    return sum / slices;
  };

  it('settles at K from either end, and balances in detail', () => {
    const K = equilibriumConstant(swap);
    expect(K).toBeCloseTo(Math.E * Math.exp(-0.8), 12);
    const want = (200 * K) / (1 + K);
    for (const start of [0, 200]) {
      const b = average({ a: 200 - start, b: start, c: 0 }, swap, 2000, 3 + start);
      expect(Math.abs(b / want - 1)).toBeLessThan(0.02);
    }
    // Detailed balance of the exact distribution: P(x) forward(x) = P(x + 1) backward(x + 1).
    for (const o of [swap, join]) {
      const n: Counts = { a: 30, b: 25, c: o.kind === 'join' ? 4 : 0 };
      const p = extentShares(n, o);
      const at = (x: number): Counts => (o.kind === 'swap' ? { a: 55 - x, b: x, c: 0 } : { a: 34 - x, b: 29 - x, c: x });
      for (let x = 0; x < reactionTotal(n, o.kind); x++) {
        const ahead = p[x] * propensities(at(x), o).forward;
        const back = p[x + 1] * propensities(at(x + 1), o).backward;
        if (ahead > 1e-290) expect(ahead / back).toBeCloseTo(1, 6);
      }
    }
  });

  it('obeys mass action for A + B ⇌ C, by the exact sum and by simulation', () => {
    const exact = spreadOf(extentShares({ a: 60, b: 60, c: 0 }, join)).mean;
    const c = average({ a: 60, b: 60, c: 0 }, join, 2000, 9);
    expect(Math.abs(c / exact - 1)).toBeLessThan(0.02);
    expect(equilibriumConstant(join)).toBeCloseTo(BOND_ROOM * Math.exp(2), 12);
    // Large numbers: c V/(ab) = K.
    const big = { a: 6000, b: 6000, c: 0 };
    const wide = { ...join, V: 100 };
    const x = spreadOf(extentShares(big, wide)).mean;
    expect(Math.abs((x * 100) / (6000 - x) ** 2 / equilibriumConstant(wide) - 1)).toBeLessThan(0.005);
  });

  it('shifts the way Le Chatelier said', () => {
    const n = { a: 60, b: 60, c: 0 };
    const mean = (o: Partial<Conditions>, m: Counts = n) => spreadOf(extentShares(m, { ...join, ...o })).mean;
    expect(mean({ V: 0.5 })).toBeGreaterThan(mean({}));
    expect(mean({ T: 1.5 })).toBeLessThan(mean({})); // joining gives out heat
    expect(mean({}, { a: 90, b: 60, c: 0 })).toBeGreaterThan(mean({}));
    const b = (T: number) => spreadOf(extentShares({ a: 100, b: 0, c: 0 }, { ...swap, T })).mean;
    expect(b(2)).toBeGreaterThan(b(1)); // the swap takes heat in
  });

  it('is hurried but not moved by a catalyst', () => {
    const n = { a: 80, b: 20, c: 0 };
    const slow = propensities(n, swap);
    const fast = propensities(n, { ...swap, catalyst: true });
    expect(fast.forward / slow.forward).toBeCloseTo(Math.exp(1.3), 9);
    expect(fast.backward / fast.forward).toBeCloseTo(slow.backward / slow.forward, 12);
    const f = extentFree(n, swap);
    expect(Math.min(...f)).toBe(0);
    expect(f.indexOf(0)).toBeCloseTo((100 * equilibriumConstant(swap)) / (1 + equilibriumConstant(swap)), -1);
  });
});

describe('chemical potential', () => {
  it('is what comes out level, not the density', () => {
    const t = createTerrace({ n: 1500, left: 1, right: 0.7, step: 0.8, T: 1, seed: 6, capacity: 1600 });
    for (let k = 0; k < 2400; k++) stepTerrace(t, 1 / 120);
    let left = 0;
    for (let k = 0; k < 4000; k++) {
      stepTerrace(t, 1 / 120);
      left += terraceCount(t);
    }
    left /= 4000;
    const right = 1500 - left;
    expect(Math.abs(right / 1500 / terraceShare(t) - 1)).toBeLessThan(0.03);
    expect(Math.abs(idealPotential(left / 1, 0, 1) - idealPotential(right / 0.7, 0.8, 1))).toBeLessThan(0.05);
    let speed = 0;
    for (let i = 0; i < t.n; i++) speed += (t.vx[i] ** 2 + t.vy[i] ** 2) / 2 / t.n;
    expect(speed).toBeCloseTo(1, 0);
    expect(addToTerrace(t, 'right')).toBe(true);
    expect(t.n).toBe(1501);
  });
  it('also holds when the second floor is the lower', () => {
    const t = createTerrace({ n: 800, left: 1, right: 1, step: -1, T: 0.8, seed: 2 });
    for (let k = 0; k < 1800; k++) stepTerrace(t, 1 / 120);
    let left = 0;
    for (let k = 0; k < 3000; k++) {
      stepTerrace(t, 1 / 120);
      left += terraceCount(t) / 3000;
    }
    expect(Math.abs(left / 800 / (1 - terraceShare(t)) - 1)).toBeLessThan(0.08);
  });
});

describe('binding', () => {
  it('follows Langmuir for one site, and steepens when sites help', () => {
    expect(langmuir(2, 2)).toBe(0.5);
    for (const p of [0.3, 1, 4]) expect(groupFilled(p, 1.5, 0)).toBeCloseTo(langmuir(p, 1.5), 10);
    expect(groupHill(0)).toBeCloseTo(1, 10);
    const help = helpForHill(2.8);
    expect(groupHill(help)).toBeCloseTo(2.8, 6);
    expect(groupFilled(3.6, 3.6, help)).toBeCloseTo(0.5, 9);
    for (const p of [1, 2, 3.6, 6, 12]) expect(Math.abs(groupFilled(p, 3.6, help) - hill(p, 3.6, 2.8))).toBeLessThan(0.025);
  });
  it('is simulated site by site', () => {
    const rng = makeRng(7);
    for (const help of [0, 1.5]) {
      const taken = new Uint8Array(400);
      stepGroups(taken, 2.5, 3.6, help, 40_000, rng);
      let sum = 0;
      for (let k = 0; k < 800; k++) {
        stepGroups(taken, 2.5, 3.6, help, 400, rng);
        sum += taken.reduce((s, v) => s + v, 0) / 400 / 800;
      }
      expect(Math.abs(sum - groupFilled(2.5, 3.6, help))).toBeLessThan(0.02);
    }
    expect(SITES).toBe(4);
  });
});

describe('osmosis', () => {
  it('presses on the membrane as a gas of the dissolved discs would', () => {
    const o = createOsmosis(60, 1, 4);
    stepOsmosis(o, 6);
    restartOsmosis(o);
    stepOsmosis(o, 110);
    const { corrected, ideal } = vantHoff(soluteDensity(60, OSMOSIS.width), 1);
    const found = o.push / o.since / OSMOSIS.height;
    expect(Math.abs(found / corrected - 1)).toBeLessThan(0.05);
    expect(ideal).toBeLessThan(corrected);
    expect(corrected / ideal).toBeLessThan(1.05);
    expect(osmosisCounts(o).leaked).toBe(0);
    expect(Math.abs(temperatureOf(o.gas) - 1)).toBeLessThan(0.25);
    // The side with the dissolved discs holds more in all.
    expect(osmosisCounts(o).waterRight + 60).toBeGreaterThan(osmosisCounts(o).waterLeft);
  });
});

describe('coupling and cells', () => {
  it('values ATP as the textbooks do', () => {
    expect(atpFree(1, 1, 1, 298.15)).toBeCloseTo(-30.5, 9);
    expect(atpFree(5e-3, 0.5e-3, 5e-3, 310)).toBeCloseTo(-50.1, 0);
    expect(molarThermal(310)).toBeCloseTo(2.577, 2);
  });
  it('lifts molecules only as far as the fuel reaches', () => {
    expect(raisedShare(14, -50, false, 310)).toBeLessThan(0.005);
    expect(raisedShare(14, -50, true, 310)).toBeGreaterThan(0.999);
    expect(raisedShare(60, -50, true, 310)).toBeLessThan(0.05);
    const u = { n: 4000, raised: 0, spent: 0, rng: makeRng(3) };
    for (let k = 0; k < 400; k++) stepUphill(u, 50, -50, true, 310, 0.05);
    expect(u.raised / 4000).toBeCloseTo(0.5, 1);
    expect(u.spent).toBe(u.raised);
    const alone = { n: 4000, raised: 0, spent: 0, rng: makeRng(4) };
    for (let k = 0; k < 400; k++) stepUphill(alone, 6, -50, false, 310, 0.05);
    expect(Math.abs(alone.raised / 4000 - raisedShare(6, -50, false, 310))).toBeLessThan(0.02);
    expect(alone.spent).toBeGreaterThan(1000);
    expect(storedFree(100, 100, 14, 310)).toBeGreaterThan(13.9);
    expect(storedFree(1000, 1000 * raisedShare(6, 0, false, 310), 6, 310)).toBeCloseTo(0, 9);
  });
  it('gets 1.23 volts from water', () => {
    expect(FARADAY).toBeCloseTo(96485.33, 1);
    expect(waterFree(298.15)).toBeCloseTo(-237.13, 1);
    expect(cellVoltage(waterFree(298.15), WATER.electrons)).toBeCloseTo(1.229, 3);
  });
});

describe('pulling', () => {
  const works = (kind: PullKind, duration: number, n: number, seed: number, back = false) => {
    const rng = makeRng(seed);
    return Float64Array.from({ length: n }, () => pullOnce(kind, duration, rng, back));
  };

  it('has the force as the slope of the free energy', () => {
    for (const kind of ['spring', 'hairpin'] as const) {
      const { from, to } = PULLS[kind];
      expect(integrate((l) => equilibriumForce(kind, l), from, to, 2000) / KT).toBeCloseTo(pullDeltaF(kind), 4);
    }
    expect(pullDeltaF('spring')).toBeCloseTo((0.5 * 0.02 * 0.05 * 3600) / 0.07 / KT, 9);
    expect(KT).toBeCloseTo(4.116, 2);
  });

  it('has the average and the Gaussian spread the formulas give', () => {
    for (const duration of [0.3, 3, 20]) {
      const w = works('spring', duration, 8000, 2);
      const [mean, error] = meanWithError(w);
      const want = meanPullWork('spring', duration);
      expect(Math.abs(mean - want)).toBeLessThan(4 * error);
      let v = 0;
      for (const x of w) v += (x - mean) ** 2 / w.length;
      expect(Math.abs(v / (2 * (want - pullDeltaF('spring'))) - 1)).toBeLessThan(0.07);
    }
    const density = springWorkDensity(3);
    expect(integrate(density, -20, 40, 2000)).toBeCloseTo(1, 6);
    // The Gaussian itself satisfies Jarzynski's equality.
    expect(-Math.log(integrate((w) => density(w) * Math.exp(-w), -40, 60, 4000))).toBeCloseTo(pullDeltaF('spring'), 6);
  });

  it('agrees with the textbook waste for a steady pull', () => {
    // v²κ²/((κ + k) r) [τ − (1 − e^{−rτ})/r], for steps fine enough to be steady.
    const D = 5;
    const want = (((60 / D) ** 2 * 0.05 ** 2) / 0.07) * (D - 1 + Math.exp(-D));
    expect(Math.abs((meanPullWork('spring', D) - pullDeltaF('spring')) / (want / KT) - 1)).toBeLessThan(0.05);
  });

  it('gives ΔF back through Jarzynski at any speed, and never less on average', () => {
    const cases: [PullKind, number, number, number][] = [
      ['spring', 40, 4000, 0.05],
      ['spring', 10, 30000, 0.2],
      ['spring', 7, 40000, 0.9],
      ['hairpin', 40, 4000, 0.15],
      ['hairpin', 8, 20000, 0.3],
    ];
    for (const [kind, duration, n, tolerance] of cases) {
      const w = works(kind, duration, n, 17);
      const [mean] = meanWithError(w);
      expect(mean).toBeGreaterThan(pullDeltaF(kind));
      expect(Math.abs(jarzynski(w) - pullDeltaF(kind))).toBeLessThan(tolerance);
    }
    for (const kind of ['spring', 'hairpin'] as const) {
      for (const duration of [0.1, 1, 10, 100]) {
        expect(meanPullWork(kind, duration)).toBeGreaterThan(pullDeltaF(kind));
        expect(meanPullWork(kind, duration, true)).toBeGreaterThan(-pullDeltaF(kind));
      }
      expect(meanPullWork(kind, 100)).toBeLessThan(meanPullWork(kind, 10));
      const w = works(kind, 2, 4000, 5);
      const [mean, error] = meanWithError(w);
      expect(Math.abs(mean - meanPullWork(kind, 2))).toBeLessThan(4 * error);
    }
  });

  it('keeps lucky runs within the bound', () => {
    const w = works('spring', 8, 20_000, 3);
    const dF = pullDeltaF('spring');
    for (const zeta of [0.5, 1, 2]) {
      const share = w.filter((x) => x < dF - zeta).length / w.length;
      expect(share).toBeLessThan(Math.exp(-zeta));
      expect(share).toBeGreaterThan(0);
    }
  });

  it('is biased high with few runs, and less so with more', () => {
    const w = works('spring', 4, 20_000, 4);
    const one = groupedJarzynski(w, 1);
    const some = groupedJarzynski(w, 16);
    const many = groupedJarzynski(w, 1000);
    expect(one.mean).toBeCloseTo(meanWithError(w)[0], 9);
    expect(one.mean).toBeGreaterThan(some.mean);
    expect(some.mean).toBeGreaterThan(many.mean);
    expect(many.mean).toBeGreaterThan(pullDeltaF('spring') - 0.1);
    expect(groupedJarzynski(w, 30_000).groups).toBe(0);
  });

  it('obeys Crooks: the log ratio is a line of slope 1 that crosses zero at ΔF', () => {
    for (const [kind, duration] of [['spring', 10], ['hairpin', 12]] as const) {
      const f = works(kind, duration, 24_000, 21);
      const r = works(kind, duration, 24_000, 22, true);
      const points = crooksPoints(f, r, 0.5, 20);
      expect(points.length).toBeGreaterThan(5);
      const line = fitLine(points);
      expect(Math.abs(line.slope - 1)).toBeLessThan(0.05);
      expect(Math.abs(-line.intercept / line.slope - pullDeltaF(kind))).toBeLessThan(0.15);
    }
  });

  it('stops at even steps, the same backwards as forwards', () => {
    const rng = makeRng(4);
    const spring = pullStops('spring', 10, rng);
    expect(spring).toHaveLength(pullSteps('spring', 10) + 1);
    expect(spring[spring.length - 1]).toBe(1);
    for (let k = 0; k < spring.length - 1; k++) expect(spring[k] + spring[spring.length - 2 - k]).toBeCloseTo(1, 12);
    const hairpin = pullStops('hairpin', 10, rng);
    expect(hairpin[0]).toBeGreaterThanOrEqual(0);
    expect(hairpin[1] - hairpin[0]).toBeCloseTo(1 / pullSteps('hairpin', 10), 12);
  });

  it('adds up the work of a pull done by hand', () => {
    const rng = makeRng(1);
    const r = startPull('hairpin', 16, rng);
    movePull(r, 20, 1000, rng);
    expect(beadPlace('hairpin', 1)).toBe(12);
    expect(pullForce('spring', 10, 30)).toBeCloseTo(1, 12);
    // Shut throughout: work is ½κ(20² − 16²).
    expect(r.work * KT).toBeCloseTo(0.15 * (400 - 256), 9);
  });
});

it('sums logarithms', () => {
  expect(logSum([Math.log(2), Math.log(3)])).toBeCloseTo(Math.log(5), 12);
  expect(shares([0, 0])).toEqual([0.5, 0.5]);
  expect(logBinomial(4, 2)).toBeCloseTo(Math.log(6), 10);
  expect(R_GAS).toBeCloseTo(8.314, 3);
});
