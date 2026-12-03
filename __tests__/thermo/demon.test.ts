import { describe, expect, it, vi } from 'vitest';
import { makeRng } from '@/lib/mechanics/numerics';
import { K_B } from '@/lib/thermo/constants';
import { kineticEnergy } from '@/lib/thermo/gas';
import {
  BARRIER,
  DEMON_COUNTS,
  DEMON_RADIUS,
  GATES,
  NOTEBOOK,
  TRAP_RADIUS,
  advancePistonParticle,
  bestPerBit,
  binaryEntropy,
  bitsAsFuel,
  createDemonRig,
  createPistonParticle,
  createRatchet,
  createSwarm,
  createTrapdoor,
  eraseExactly,
  eraseProtocol,
  flatGasEntropy,
  gasEntropyChange,
  gateAccount,
  partialErasureBound,
  pistonWork,
  pistonWorkProfile,
  ratchetRunner,
  ratchetSteady,
  readRooms,
  sharingEntropyLost,
  stallLoad,
  stepDemon,
  stepSwarm,
  stepTrapdoor,
  swarmSummary,
  szilardBest,
  szilardCycle,
  szilardMean,
  trapdoorEnergy,
  valveRatio,
  wellEnergy,
} from '@/lib/thermo/demon';

vi.setConfig({ testTimeout: 30_000 });

const average = (values: number[]) => {
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const spread = values.reduce((a, b) => a + (b - mean) ** 2, 0) / (values.length - 1);
  return { mean, error: Math.sqrt(spread / values.length) };
};

describe('the entropy of a yes or no', () => {
  it('is one bit for a fair coin, nothing for a certainty, and symmetrical', () => {
    expect(binaryEntropy(0.5)).toBeCloseTo(Math.LN2, 14);
    expect(binaryEntropy(0)).toBe(0);
    expect(binaryEntropy(1)).toBe(0);
    expect(binaryEntropy(0.2)).toBeCloseTo(binaryEntropy(0.8), 14);
  });
});

describe('the demon at the door', () => {
  it('starts with two equal rooms at temperature 1 and no disc in the partition', () => {
    for (const n of DEMON_COUNTS) {
      const rig = createDemonRig({ n, kind: 'pressure', seed: 4 });
      const rooms = readRooms(rig.gas);
      expect(rooms.nLeft).toBe(n / 2);
      expect(rooms.TLeft).toBeCloseTo(1, 12);
      expect(rooms.TRight).toBeCloseTo(1, 12);
      for (let i = 0; i < n; i++) expect(Math.abs(rig.gas.x[i] - 1)).toBeGreaterThanOrEqual(DEMON_RADIUS);
      expect(gasEntropyChange(rig)).toBe(0);
    }
  });

  it('entropy of the flat gas: doubling the area adds N ln 2, and nobody has none', () => {
    expect(flatGasEntropy(10, 2, 2) - flatGasEntropy(10, 2, 1)).toBeCloseTo(10 * Math.LN2, 12);
    expect(flatGasEntropy(10, 4, 1) - flatGasEntropy(10, 2, 1)).toBeCloseTo(10 * Math.LN2, 12);
    expect(flatGasEntropy(0, 0, 1)).toBe(0);
  });

  it('a shut door changes nothing, and records each refusal', () => {
    const rig = createDemonRig({ n: 32, kind: 'hand' });
    stepDemon(rig, 5);
    const rooms = readRooms(rig.gas);
    expect(rooms.nLeft).toBe(16);
    expect(rooms.TLeft).toBeCloseTo(1, 10);
    expect(rig.bits).toBeGreaterThan(10);
    expect(rig.passedLeft + rig.passedRight).toBe(0);
    expect(rig.notebook.length).toBe(NOTEBOOK);
  });

  it('a held door lets both ways pass, and the rooms stay alike on average', () => {
    const rig = createDemonRig({ n: 128, kind: 'hand' });
    rig.held = true;
    let right = 0;
    for (let k = 0; k < 40; k++) {
      stepDemon(rig, 0.5);
      right += readRooms(rig.gas).nRight / 40;
    }
    expect(rig.passedLeft).toBeGreaterThan(50);
    expect(Math.abs(right - 64)).toBeLessThan(8);
  });

  it('never removes more entropy than ln 2 per bit, for any seed, kind or error, and energy is conserved', () => {
    for (const kind of ['pressure', 'temperature'] as const) {
      for (const error of [0, 0.15, 0.5]) {
        for (let seed = 1; seed <= 5; seed++) {
          const rig = createDemonRig({ n: 32, kind, error, seed });
          const energy = kineticEnergy(rig.gas);
          for (let k = 0; k < 16; k++) {
            stepDemon(rig, 1);
            expect(gasEntropyChange(rig)).toBeLessThanOrEqual(1e-9);
            expect(gasEntropyChange(rig) + Math.LN2 * rig.bits).toBeGreaterThan(0);
            // The compressed notebook pays too.
            expect(gasEntropyChange(rig) + rig.compressed).toBeGreaterThan(0);
          }
          expect(kineticEnergy(rig.gas) / energy).toBeCloseTo(1, 10);
        }
      }
    }
  });

  it('with fallible eyes removes no more than ln 2 − H(error) per bit, on average', () => {
    for (const error of [0.1, 0.25]) {
      let removed = 0;
      let bits = 0;
      for (let seed = 1; seed <= 4; seed++) {
        const rig = createDemonRig({ n: 128, kind: 'pressure', error, seed });
        stepDemon(rig, 6);
        removed -= gasEntropyChange(rig);
        bits += rig.bits;
      }
      expect(removed / bits).toBeGreaterThan(0.01);
      expect(removed / bits).toBeLessThan(bestPerBit(error));
    }
    expect(bestPerBit(0.5)).toBeCloseTo(0, 14);
    expect(bestPerBit(0)).toBeCloseTo(Math.LN2, 14);
  });

  it('the temperature demon makes a hot room and a cold one', () => {
    const rig = createDemonRig({ n: 128, kind: 'temperature', threshold: 1.2 });
    stepDemon(rig, 20);
    const rooms = readRooms(rig.gas);
    expect(rooms.TRight).toBeGreaterThan(2 * rooms.TLeft);
  });

  it('the one-way door settles where (1 − error)/error says', () => {
    const error = 0.2;
    const rig = createDemonRig({ n: 32, kind: 'pressure', error });
    stepDemon(rig, 20);
    const shares: number[] = [];
    for (let k = 0; k < 250; k++) {
      stepDemon(rig, 1);
      shares.push(readRooms(rig.gas).nRight / 32);
    }
    const expected = valveRatio(error) / (1 + valveRatio(error));
    expect(expected).toBeCloseTo(0.8, 12);
    expect(Math.abs(average(shares).mean - expected)).toBeLessThan(0.06);
  });

  it('a demon that sees too late, or guesses, sorts little; a lazy one is only slower', () => {
    const sorted = (options: { delay?: number; error?: number; attention?: number }, time: number) => {
      const rig = createDemonRig({ n: 128, kind: 'pressure', seed: 2, ...options });
      stepDemon(rig, time);
      return { right: readRooms(rig.gas).nRight, bits: rig.bits };
    };
    const prompt = sorted({}, 8);
    const late = sorted({ delay: 1 }, 8);
    const lazy = sorted({ attention: 0.25 }, 8);
    expect(prompt.right).toBeGreaterThan(95);
    expect(late.right).toBeLessThan(prompt.right - 15);
    expect(lazy.bits).toBeLessThan(0.45 * prompt.bits);
    expect(sorted({ attention: 0.25 }, 32).right).toBeGreaterThan(90);
    expect(sorted({ error: 0.5 }, 8).right).toBeLessThan(80);
  });
});

describe('the trapdoor', () => {
  it('conserves energy to rounding when it is left alone in an insulated box', () => {
    const trap = createTrapdoor({ bath: null });
    trap.gas.bath = {};
    const energy = trapdoorEnergy(trap);
    stepTrapdoor(trap, 30);
    expect(trapdoorEnergy(trap) / energy).toBeCloseTo(1, 9);
    expect(trap.q).toBeGreaterThanOrEqual(0);
    expect(trap.q).toBeLessThanOrEqual(trap.travel);
    for (let i = 0; i < trap.gas.n; i++) expect(Math.abs(trap.gas.x[i] - 1)).toBeLessThan(1 - TRAP_RADIUS / 2);
  });

  const run = (bath: number | null, time: number, seed = 1) => {
    const trap = createTrapdoor({ bath, seed });
    stepTrapdoor(trap, 20);
    trap.time = trap.motion = trap.onRight = trap.ajar = trap.heatOut = 0;
    stepTrapdoor(trap, time);
    return { right: trap.onRight / trap.time, T: trap.motion / trap.time, heat: trap.heatOut / trap.time };
  };

  it('has no net effect at the temperature of the gas', () => {
    const { right, T } = run(1, 180);
    expect(Math.abs(T - 1)).toBeLessThan(0.08);
    expect(Math.abs(right - 25)).toBeLessThan(4);
  });

  it('left to itself warms up to the gas', () => {
    const { T } = run(null, 120);
    expect(Math.abs(T - 1)).toBeLessThan(0.3);
  });

  it('works while something keeps it cold, at the cost of heat; and backwards when hot', () => {
    const cold = run(0.05, 80);
    expect(cold.right).toBeGreaterThan(32);
    expect(cold.heat).toBeGreaterThan(0.3);
    // The heat it leaks makes far more entropy than the sorting removes over this time.
    expect(80 * cold.heat * (1 / 0.05 - 1)).toBeGreaterThan(10 * sharingEntropyLost(50 - cold.right, cold.right));
    const hot = run(3, 80);
    expect(hot.right).toBeLessThan(23);
    expect(hot.heat).toBeLessThan(0);
  });

  it('sharing unequally costs N ln 2 at most', () => {
    expect(sharingEntropyLost(25, 25)).toBeCloseTo(0, 12);
    expect(sharingEntropyLost(0, 50)).toBeCloseTo(50 * Math.LN2, 12);
  });
});

describe('Szilard’s engine', () => {
  it('keeps the books: heat in = work out + energy kept', () => {
    const p = createPistonParticle(0.5, 0.02, makeRng(5));
    const before = 0.5 * p.v * p.v;
    advancePistonParticle(p, 25);
    expect(p.length).toBeCloseTo(1, 10);
    expect(p.heat - p.work).toBeCloseTo(0.5 * p.v * p.v - before, 10);
    expect(p.x).toBeGreaterThanOrEqual(0);
    expect(p.x).toBeLessThanOrEqual(p.length + 1e-9);
    expect(p.wallHits).toBeGreaterThan(5);
  });

  it('pays kT ln 2 per cycle when slow, and less when hurried', () => {
    const rng = makeRng(11);
    const slow = average(Array.from({ length: 600 }, () => szilardCycle(0, 1, 0.002, rng).work));
    expect(Math.abs(slow.mean / Math.LN2 - 1)).toBeLessThan(0.02);
    const brisk = average(Array.from({ length: 2000 }, () => szilardCycle(0, 1, 0.1, rng).work));
    const rushed = average(Array.from({ length: 2000 }, () => szilardCycle(0, 1, 1, rng).work));
    expect(brisk.mean).toBeLessThan(slow.mean - 0.05);
    expect(rushed.mean).toBeLessThan(brisk.mean - 0.2);
    expect(rushed.mean).toBeGreaterThan(0);
  });

  it('costs work to push the particle into a smaller space, as the logarithm says', () => {
    const rng = makeRng(3);
    const squeeze = average(Array.from({ length: 300 }, () => pistonWork(0.5, 0.1, 0.002, rng)));
    expect(squeeze.mean / Math.log(0.2)).toBeGreaterThan(0.98);
    expect(squeeze.mean / Math.log(0.2)).toBeLessThan(1.04);
    expect(pistonWork(0.5, 0.5, 0.1, rng)).toBe(0);
  });

  it('pushes with an average force of kT over the length', () => {
    const rng = makeRng(6);
    const total = new Float64Array(10);
    for (let k = 0; k < 2000; k++) pistonWorkProfile(0.002, 10, rng).forEach((w, i) => (total[i] += w / 2000));
    total.forEach((w, i) => expect(w / Math.log((0.55 + 0.05 * i) / (0.5 + 0.05 * i))).toBeGreaterThan(0.9));
    expect(total.reduce((a, b) => a + b, 0) / Math.LN2).toBeGreaterThan(0.98);
    expect(total.reduce((a, b) => a + b, 0) / Math.LN2).toBeLessThan(1.01);
  });

  it('guessing never pays', () => {
    for (let stop = 0.02; stop < 1; stop += 0.02) expect(szilardMean(0.5, stop)).toBeLessThanOrEqual(1e-12);
    const rng = makeRng(8);
    const guess = average(Array.from({ length: 600 }, () => szilardCycle(0.5, 0.8, 0.01, rng).work));
    expect(guess.mean).toBeLessThan(0);
    expect(Math.abs(guess.mean - szilardMean(0.5, 0.8))).toBeLessThan(0.1);
  });

  it('with a fallible reading, the best stopping place is 1 − error and earns ln 2 − H', () => {
    for (const error of [0, 0.05, 0.2, 0.4, 0.5]) {
      let best = -Infinity;
      let at = 0;
      for (let k = 1; k <= 1000; k++) {
        const stop = k / 1000;
        if (error > 0 && stop === 1) continue;
        const w = szilardMean(error, stop);
        if (w > best) [best, at] = [w, stop];
      }
      expect(at).toBeCloseTo(szilardBest(error).stop, 2);
      expect(best).toBeCloseTo(szilardBest(error).work, 5);
      expect(szilardBest(error).work).toBeCloseTo(bestPerBit(error), 14);
    }
  });

  it('a bit at 300 K is worth 2.87 zeptojoules, and a gigabyte 23 picojoules', () => {
    expect(bitsAsFuel(1, 300)).toBeCloseTo(K_B * 300 * Math.LN2, 30);
    expect(bitsAsFuel(1, 300) * 1e21).toBeCloseTo(2.871, 3);
    expect(bitsAsFuel(8e9, 300) * 1e12).toBeCloseTo(22.97, 2);
  });
});

describe('the ratchet and pawl', () => {
  const base = { T1: 1, T2: 1, tooth: 3, load: 0, leak: 0 };

  it('does not turn when both gases are at one temperature, however it leaks', () => {
    for (const T of [0.5, 1, 2]) {
      for (const leak of [0, 0.1, 0.4]) {
        const steady = ratchetSteady({ ...base, T1: T, T2: T, leak });
        expect(Math.abs(steady.turning)).toBeLessThan(1e-14);
        expect(Math.abs(steady.heat1)).toBeLessThan(1e-14);
        expect(steady.share.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
      }
    }
  });

  it('turns forwards when the vane is hotter and backwards when the pawl is', () => {
    expect(ratchetSteady({ ...base, T1: 2 }).turning).toBeGreaterThan(0.001);
    expect(ratchetSteady({ ...base, T2: 2 }).turning).toBeLessThan(-0.001);
  });

  it('conserves energy and never beats Carnot', () => {
    for (const T1 of [0.5, 1, 2, 3]) {
      for (const T2 of [0.5, 1, 2, 3]) {
        for (const load of [0, 0.5, 1, 3, 6]) {
          for (const leak of [0, 0.05, 0.4]) {
            for (const tooth of [1, 3, 6]) {
              const s = ratchetSteady({ T1, T2, tooth, load, leak });
              expect(Number.isFinite(s.turning)).toBe(true);
              expect(Math.abs(s.heat1 - s.heat2 - s.power)).toBeLessThan(1e-12);
              // Entropy is made, never destroyed.
              expect(s.heat2 / T2 - s.heat1 / T1).toBeGreaterThan(-1e-13);
              if (s.efficiency !== null) expect(s.efficiency).toBeLessThanOrEqual(s.carnot + 1e-9);
            }
          }
        }
      }
    }
  });

  it('reaches Carnot’s limit at the stalling load, and not with a leak', () => {
    const setup = { ...base, T1: 2 };
    const stall = stallLoad(setup);
    expect(stall).toBe(3);
    expect(Math.abs(ratchetSteady({ ...setup, load: stall }).turning)).toBeLessThan(1e-14);
    const near = ratchetSteady({ ...setup, load: 0.999 * stall });
    expect(near.efficiency! / near.carnot).toBeCloseTo(1, 2);
    for (let load = 0.1; load < stall; load += 0.1) {
      const leaky = ratchetSteady({ ...setup, load, leak: 0.2 });
      if (leaky.efficiency !== null) expect(leaky.efficiency).toBeLessThan(0.6 * leaky.carnot);
    }
  });

  it('turns at the exact rate when run one random hop at a time, and not at all at equal temperatures', () => {
    for (const [T1, T2] of [
      [2, 1],
      [1, 2],
      [1, 1],
    ]) {
      const setup = { ...base, T1, T2, load: 0, leak: 0.1 };
      const advance = ratchetRunner(setup);
      const rates = Array.from({ length: 40 }, (_, seed) => {
        const r = createRatchet(seed + 1);
        for (let k = 0; k < 10; k++) advance(r, 100);
        expect(r.time).toBeCloseTo(1000, 9);
        // Energy taken in is given out, but for what is stored on the slope.
        expect(Math.abs(r.heat1 - r.heat2)).toBeLessThan(setup.tooth + 1e-9);
        return r.teeth / r.time;
      });
      const { mean, error } = average(rates);
      expect(Math.abs(mean - ratchetSteady(setup).turning)).toBeLessThan(4 * error);
      if (T1 === T2) expect(Math.abs(mean)).toBeLessThan(4 * error);
    }
  });
});

describe('erasing a bit', () => {
  it('has two wells a full barrier apart, merged when the barrier is down', () => {
    expect(wellEnergy(0, 1, 0) - wellEnergy(1, 1, 0)).toBeCloseTo(BARRIER, 12);
    expect(wellEnergy(-1, 1, 0)).toBeCloseTo(wellEnergy(1, 1, 0), 12);
    expect(wellEnergy(0.5, 0, 0)).toBeGreaterThan(wellEnergy(0, 0, 0));
    expect(wellEnergy(1, 1, 2)).toBeCloseTo(wellEnergy(1, 1, 0) - 2, 12);
  });

  it('follows a closed protocol', () => {
    for (const s of [0, 1]) expect(eraseProtocol(s, 5)).toMatchObject({ barrier: 1, tilt: 0 });
    expect(eraseProtocol(0.5, 5)).toMatchObject({ barrier: 0, tilt: 5 });
    expect(eraseProtocol(0.75, 5)).toMatchObject({ barrier: 1, tilt: 5 });
  });

  it('never costs less than the bound for its success rate, at any speed or tilt', () => {
    for (const duration of [0.5, 2, 5, 20, 60, 200]) {
      for (const tilt of [0, 0.5, 1, 2, 4, 6, 10]) {
        const { work, right } = eraseExactly(duration, tilt);
        expect(right).toBeGreaterThan(0.49999);
        expect(work).toBeGreaterThan(partialErasureBound(right) - 1e-3);
      }
    }
  });

  it('approaches ln 2 as one over the time taken', () => {
    const excess = (duration: number) => eraseExactly(duration, 6).work - Math.LN2;
    expect(excess(200)).toBeLessThan(0.05 * Math.LN2);
    expect(excess(200)).toBeGreaterThan(0);
    for (const duration of [20, 50, 100]) expect((excess(duration) * duration) / (excess(10) * 10)).toBeCloseTo(1, 1);
    expect(eraseExactly(50, 6).right).toBeGreaterThan(0.999);
    // The grid’s answer does not depend on the number of steps.
    expect(eraseExactly(20, 6, 4000).work).toBeCloseTo(eraseExactly(20, 6).work, 2);
  });

  it('untilted, leaves the bit random and costs next to nothing when slow', () => {
    const { work, right } = eraseExactly(200, 0);
    expect(right).toBeCloseTo(0.5, 6);
    expect(work).toBeLessThan(0.05);
  });

  it('jiggling beads agree with the grid, and obey Jarzynski’s equality', () => {
    const duration = 6;
    const swarm = createSwarm(600, 21);
    const start = swarmSummary(swarm);
    expect(start.mean).toBe(0);
    expect(Math.abs(start.right - 0.5)).toBeLessThan(0.08);
    const steps = duration * 1000;
    for (let k = 1; k <= steps; k++) {
      const p = eraseProtocol(k / steps, 3);
      stepSwarm(swarm, p.barrier, p.tilt);
    }
    const end = swarmSummary(swarm);
    const exact = eraseExactly(duration, 3);
    expect(swarm.time).toBeCloseTo(duration, 8);
    expect(Math.abs(end.mean - exact.work)).toBeLessThan(4 * end.error + 0.03);
    expect(Math.abs(end.right - exact.right)).toBeLessThan(0.03);
    const jarzynski = average(Array.from(swarm.work, (w) => Math.exp(-w)));
    expect(Math.abs(jarzynski.mean - 1)).toBeLessThan(4 * jarzynski.error + 0.02);
  });

  it('keeps its memory when left alone', () => {
    const swarm = createSwarm(100, 2);
    const sides = Array.from(swarm.x, (x) => x > 0);
    for (let k = 0; k < 5000; k++) stepSwarm(swarm, 1, 0);
    expect(Array.from(swarm.x, (x) => x > 0)).toEqual(sides);
    expect(swarmSummary(swarm).mean).toBe(0);
  });
});

describe('gates', () => {
  const account = (id: string, p: number) => gateAccount(GATES.find((g) => g.id === id)!, p);

  it('reversible gates keep all their entropy, for any bias', () => {
    for (const id of ['not', 'cnot', 'copy', 'toffoli']) {
      for (const p of [0, 0.1, 0.5, 0.9, 1]) {
        const a = account(id, p);
        expect(a.reversible).toBe(true);
        expect(a.after).toBeCloseTo(a.before, 12);
      }
    }
  });

  it('AND, XOR and ERASE throw some away', () => {
    expect(account('and', 0.5).before).toBeCloseTo(2 * Math.LN2, 12);
    expect(account('and', 0.5).after).toBeCloseTo(binaryEntropy(0.25), 12);
    expect(account('xor', 0.5).before - account('xor', 0.5).after).toBeCloseTo(Math.LN2, 12);
    expect(account('erase', 0.5).before - account('erase', 0.5).after).toBeCloseTo(Math.LN2, 12);
    for (const gate of GATES) {
      for (const p of [0, 0.3, 0.7, 1]) {
        const a = gateAccount(gate, p);
        expect(a.before).toBeGreaterThanOrEqual(a.after - 1e-12);
        expect(a.states.reduce((s, x) => s + x.probability, 0)).toBeCloseTo(1, 12);
      }
    }
  });

  it('COPY is only defined on a blank', () => {
    expect(account('copy', 0.5).states).toHaveLength(2);
    expect(account('toffoli', 0.5).states).toHaveLength(8);
  });
});
