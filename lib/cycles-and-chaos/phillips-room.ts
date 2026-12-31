/**
 * The machine in the room that opens the module. It is the Phillips machine
 * of `phillips-machine.ts` with two more things that move:
 *
 * - The accelerator. Firms plan to invest I₀, and more while income is
 *   growing: I₀ + v·dY/dt. They carry a plan out with a lag θ, and the valve
 *   can only be between shut and fully open:
 *
 *     θ·dI/dt = min(ceiling, max(0, I₀ + v·dY/dt)) − I
 *
 *   The ceiling comes down as the income tank gets full, as in Hicks's
 *   account of the cycle, where output cannot pass full employment.
 *   Away from those limits, income and investment together make a linear
 *   oscillator with trace −ℓ/τ + (v/τ − 1)/θ and determinant ℓ/(τθ), where ℓ
 *   is the share of income that leaks away. Its swings die out while the
 *   trace is negative, so while v < τ + ℓθ.
 *
 * - Lending. The treasury, the bank and the tank for abroad stand on one pipe,
 *   so the one that is running low is slowly topped up by the others.
 *
 * The income tank holds τ·Y, so the water in the four tanks together never
 * changes: what leaves one enters another.
 */
import {
  PHILLIPS_DEFAULTS, flows, respendShare, steadyIncome,
  type Flows, type PhillipsParams, type PhillipsState,
} from './phillips-machine';

export interface MachineSettings extends PhillipsParams {
  /** v: extra investment for each unit a year by which income is growing */
  accelerator: number;
}

export interface MachineState extends PhillipsState {
  /** What firms are investing now. `investment` in the settings is what they plan when income is level. */
  invested: number;
}

/** θ, in years */
export const INVESTMENT_LAG = 0.5;
/** The investment valve fully open, and the levels of income between which it is forced shut */
const INVESTMENT_CEILING = 40;
const FULL = [168, 190];
/** How fast the three tanks level out, per year */
const LENDING = 2;
/** What each of the three tanks holds at the start */
export const RESERVE = 62;
/** A valve closes no further than this level of income allows, so that a swing does not reach the rim */
export const HIGHEST_INCOME = 165;
/** The least that must leak away. With less than about 0.12, even the swings that fade would not. */
const LEAST_LEAK = 0.15;

/** How firms can behave: they keep to their plans, they follow income a little, or they follow it closely */
export const ACCELERATORS = { steady: 0, settling: 1.06, lasting: 1.45 } as const;

export const settled = (p: MachineSettings): MachineState => ({
  income: steadyIncome(p), invested: p.investment, treasury: 0, bank: 0, foreign: 0,
});

/** Every flow of water in the machine now */
export const machineFlows = (s: MachineState, p: MachineSettings): Flows => flows(s.income, { ...p, investment: s.invested });

function rates(s: MachineState, p: MachineSettings): MachineState {
  const f = machineFlows(s, p);
  const growth = (f.spending - f.income) / p.lag;
  const ceiling = INVESTMENT_CEILING * Math.min(1, Math.max(0, (FULL[1] - s.income) / (FULL[1] - FULL[0])));
  // With the valve shut, firms cannot invest however fast income grows
  const plan = p.investment > 0 ? Math.min(ceiling, Math.max(0, p.investment + p.accelerator * growth)) : 0;
  const level = (s.treasury + s.bank + s.foreign) / 3;
  return {
    income: growth,
    invested: (plan - s.invested) / INVESTMENT_LAG,
    treasury: f.taxes - f.government - LENDING * (s.treasury - level),
    bank: f.saving - f.investment - LENDING * (s.bank - level),
    foreign: f.imports - f.exports - LENDING * (s.foreign - level),
  };
}

const along = (s: MachineState, r: MachineState, h: number): MachineState => ({
  income: s.income + h * r.income,
  invested: s.invested + h * r.invested,
  treasury: s.treasury + h * r.treasury,
  bank: s.bank + h * r.bank,
  foreign: s.foreign + h * r.foreign,
});

/** The machine `years` later, by Heun's method in small steps */
export function machineStep(s: MachineState, p: MachineSettings, years: number): MachineState {
  const n = Math.max(1, Math.ceil(years / 0.01));
  const h = years / n;
  for (let i = 0; i < n; i++) {
    const a = rates(s, p);
    const b = rates(along(s, a, h), p);
    s = along(along(s, a, h / 2), b, h / 2);
  }
  return s;
}

/** The six valves, by the name of what flows through them */
export type Valve = 'taxes' | 'saving' | 'imports' | 'investment' | 'government' | 'exports';
export const SETTING = {
  taxes: 'taxRate', saving: 'savingRate', imports: 'importRate',
  investment: 'investment', government: 'government', exports: 'exports',
} as const satisfies Record<Valve, keyof PhillipsParams>;

/** Where a valve stands: 0 shut, 1 as the module's lesson sets it, 2 fully open */
export const opening = (p: MachineSettings, valve: Valve) => p[SETTING[valve]] / PHILLIPS_DEFAULTS[SETTING[valve]];

/**
 * Turn a valve to `to`, or as near to it as the income tank has room for.
 * Shutting two leaks at once, say, would make income climb over the rim.
 */
export function turned(p: MachineSettings, valve: Valve, to: number): MachineSettings {
  const key = SETTING[valve];
  const at = (x: number): MachineSettings => ({ ...p, [key]: x * PHILLIPS_DEFAULTS[key] });
  const fits = (x: number) => steadyIncome(at(x)) <= HIGHEST_INCOME + 1e-9 && 1 - respendShare(at(x)) >= LEAST_LEAK;
  const goal = Math.min(2, Math.max(0, to));
  if (fits(goal)) return at(goal);
  let [good, bad] = [opening(p, valve), goal];
  for (let i = 0; i < 40; i++) {
    const mid = (good + bad) / 2;
    if (fits(mid)) good = mid; else bad = mid;
  }
  return at(good);
}

export { PHILLIPS_DEFAULTS, steadyIncome };
