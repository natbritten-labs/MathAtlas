import { describe, expect, it } from 'vitest';
import { flows, phillipsStep, respendShare } from '@/lib/cycles-and-chaos/phillips-machine';
import {
  ACCELERATORS, HIGHEST_INCOME, INVESTMENT_LAG, machineFlows, machineStep, opening, PHILLIPS_DEFAULTS, RESERVE, settled, steadyIncome, turned,
  type MachineSettings, type MachineState, type Valve,
} from '@/lib/cycles-and-chaos/phillips-room';
import { depth, GRAVITY, TALL, UNIT, WIDE } from '@/components/CyclesAndChaos/Room/machine';

const base = (accelerator: number): MachineSettings => ({ ...PHILLIPS_DEFAULTS, accelerator });
const water = (s: MachineState, lag: number) => lag * s.income + s.treasury + s.bank + s.foreign;
const VALVES: Valve[] = ['taxes', 'saving', 'imports', 'investment', 'government', 'exports'];

/** Income after `years`, sampled every `dt`, from rest and with investment then planned at `plan` */
function path(accelerator: number, plan: number, years: number, dt = 0.05): number[] {
  let s = settled(base(accelerator));
  const p = turned(base(accelerator), 'investment', plan / PHILLIPS_DEFAULTS.investment);
  return Array.from({ length: Math.round(years / dt) }, () => (s = machineStep(s, p, dt)).income);
}
/** How far each peak and trough is from `level` */
const swings = (xs: number[], level: number) =>
  xs.flatMap((x, i) => (i > 0 && i < xs.length - 1 && (x - xs[i - 1]) * (xs[i + 1] - x) < 0 ? [Math.abs(x - level)] : []));

/** Growth rate and period of small swings, from the eigenvalues of the linear equations by finite differences */
function eigen(p: MachineSettings) {
  const at = settled(p);
  const h = 1e-4;
  // Rates of change of income and investment, recovered from a very short step
  const rate = (dy: number, di: number) => {
    const s = { ...at, income: at.income + dy, invested: at.invested + di };
    const e = machineStep(s, p, 1e-5);
    return [(e.income - s.income) / 1e-5, (e.invested - s.invested) / 1e-5];
  };
  const [a, c] = rate(h, 0).map((x) => x / h);
  const [b, d] = rate(0, h).map((x) => x / h);
  const inside = ((a - d) / 2) ** 2 + b * c;
  return { grow: (a + d) / 2 + (inside > 0 ? Math.sqrt(inside) : 0), period: inside < 0 ? (2 * Math.PI) / Math.sqrt(-inside) : Infinity };
}

describe('the machine in the room', () => {
  it('never gains or loses water, whatever is done to the valves', () => {
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const deepest = { income: 0, side: 0 };
    let least = Infinity;
    for (const accelerator of Object.values(ACCELERATORS)) {
      let p = base(accelerator);
      let s = settled(p);
      const total = water(s, p.lag);
      for (let k = 0; k < 400; k++) {
        p = turned(p, VALVES[Math.floor(random() * 6)], [0, 0, 1, 2, 2 * random()][Math.floor(random() * 5)]);
        for (let j = 0; j < 10; j++) {
          s = machineStep(s, p, 0.6);
          expect(water(s, p.lag)).toBeCloseTo(total, 7);
          deepest.income = Math.max(deepest.income, s.income);
          for (const x of [s.treasury, s.bank, s.foreign]) {
            deepest.side = Math.max(deepest.side, RESERVE + x);
            least = Math.min(least, RESERVE + x);
          }
          expect(s.income).toBeGreaterThan(-1e-9);
        }
      }
    }
    // No tank runs dry or over: check against the glass it is drawn with
    expect(least).toBeGreaterThan(0);
    for (const { tanks } of [TALL, WIDE]) {
      expect(depth(tanks.income, deepest.income)).toBeLessThan(tanks.income.height - tanks.income.base);
      for (const tank of [tanks.bank, tanks.treasury, tanks.foreign]) expect(depth(tank, deepest.side)).toBeLessThan(tank.height - tank.base);
    }
  });

  it('fills the glass with as much as flowed in', () => {
    for (const { tanks: { income } } of [TALL, WIDE]) {
      expect(depth(income, 100) * Math.PI * income.inner * income.inner).toBeCloseTo(100 * UNIT, 12);
    }
    expect(GRAVITY).toBeGreaterThan(0);
  });

  it('is the lesson’s machine when firms keep to their plans', () => {
    const p = { ...base(0), government: 35 };
    let ours = settled(base(0));
    let theirs = { income: ours.income, treasury: 0, bank: 0, foreign: 0 };
    for (let i = 0; i < 400; i++) {
      ours = machineStep(ours, p, 0.02);
      theirs = phillipsStep(theirs, p, 0.02);
    }
    expect(ours.income).toBeCloseTo(theirs.income, 3);
    // Lending moves water between the three tanks, and leaves their sum alone
    expect(ours.treasury + ours.bank + ours.foreign).toBeCloseTo(theirs.treasury + theirs.bank + theirs.foreign, 3);
  });

  it('rests where leaks match injections, at 2.5 times the injections', () => {
    for (const accelerator of [ACCELERATORS.steady, ACCELERATORS.settling]) {
      const last = path(accelerator, 7.5, 80).at(-1)!;
      expect(last).toBeCloseTo(2.5 * (7.5 + 20 + 10), 2);
      const f = flows(last, { ...PHILLIPS_DEFAULTS, investment: 7.5 });
      expect(f.taxes + f.saving + f.imports).toBeCloseTo(37.5, 2);
    }
  });

  it('glides, or swings and settles, or keeps swinging', () => {
    const level = 93.75;
    expect(swings(path(ACCELERATORS.steady, 7.5, 40), level)).toHaveLength(0);

    const settling = path(ACCELERATORS.settling, 7.5, 60);
    const fading = swings(settling, level);
    expect(Math.min(...settling)).toBeLessThan(level - 5); // it falls too far
    for (let i = 1; i < 6; i++) expect(fading[i]).toBeLessThan(0.8 * fading[i - 1]);

    const lasting = swings(path(ACCELERATORS.lasting, 7.5, 400), level).slice(-20);
    expect(Math.min(...lasting)).toBeGreaterThan(5);
    expect(lasting.at(-1)!).toBeCloseTo(lasting.at(-3)!, 1); // neither growing nor shrinking
  });

  it('swings as fast as the linear equations say, and crosses over where they do', () => {
    // Trace −ℓ/τ + (v/τ − 1)/θ and determinant ℓ/(τθ), worked out by hand
    const leak = 1 - respendShare(PHILLIPS_DEFAULTS);
    const trace = -leak + (ACCELERATORS.settling - 1) / INVESTMENT_LAG;
    const e = eigen(base(ACCELERATORS.settling));
    expect(e.grow).toBeCloseTo(trace / 2, 3);
    expect(e.period).toBeCloseTo((2 * Math.PI) / Math.sqrt(leak / INVESTMENT_LAG - trace ** 2 / 4), 2);
    const edge = 1 + leak * INVESTMENT_LAG;
    expect(eigen(base(edge - 0.02)).grow).toBeLessThan(0);
    expect(eigen(base(edge + 0.02)).grow).toBeGreaterThan(0);
  });

  it('keeps the promise of each button at every setting of the valves', () => {
    for (const taxes of [0, 1, 2]) for (const saving of [0, 1, 2]) for (const imports of [0, 1, 2]) for (const government of [0, 1]) {
      const set = (accelerator: number) => turned(turned(turned(turned(base(accelerator), 'government', government), 'taxes', taxes), 'saving', saving), 'imports', imports);
      expect(steadyIncome(set(0))).toBeLessThanOrEqual(HIGHEST_INCOME + 1e-6);
      expect(eigen(set(ACCELERATORS.settling)).grow).toBeLessThan(0);
      expect(eigen(set(ACCELERATORS.lasting)).grow).toBeGreaterThan(0);
    }
  });

  it('stops a valve where the tank would overflow, and nowhere else', () => {
    const shut = turned(base(0), 'taxes', 0);
    expect(steadyIncome(shut)).toBeCloseTo(HIGHEST_INCOME, 6);
    expect(opening(shut, 'taxes')).toBeGreaterThan(0);
    expect(turned(base(0), 'government', 0).government).toBe(0);
    expect(machineFlows(settled(base(0)), base(0)).spending).toBeCloseTo(112.5, 9);
  });
});
