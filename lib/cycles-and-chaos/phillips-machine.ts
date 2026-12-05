/**
 * The Phillips machine (MONIAC) as a stock-flow model. Water stands for
 * money. National income Y flows down the main column; taxes T = tY are
 * drawn off to the treasury, and of the disposable income left, a share s is
 * saved and a share m spent on imports. The rest is consumption, pumped back
 * to the top. Investment I, government spending G and exports X are pumped
 * in from their own tanks. Income moves toward total spending with a lag τ:
 *
 *   dY/dt = (C + I + G + X − Y)/τ,   C = (1 − t)(1 − s − m)·Y
 *
 * so the level settles where leakages equal injections, at
 * Y* = (I + G + X)/(1 − (1 − t)(1 − s − m)): the multiplier times the
 * injections. The side tanks accumulate the differences, the treasury
 * holding T − G (a deficit drains it), the bank S − I and the foreign
 * sector M − X.
 */

export interface PhillipsParams {
  taxRate: number;
  /** share of disposable income saved */
  savingRate: number;
  /** share of disposable income spent on imports */
  importRate: number;
  investment: number;
  government: number;
  exports: number;
  /** adjustment lag, in the model’s time units */
  lag: number;
}

/** Illustrative settings in arbitrary units of water flow. */
export const PHILLIPS_DEFAULTS: PhillipsParams = {
  taxRate: 0.2,
  savingRate: 0.15,
  importRate: 0.1,
  investment: 15,
  government: 20,
  exports: 10,
  lag: 1,
};

export interface PhillipsState {
  income: number;
  /** cumulative T − G */
  treasury: number;
  /** cumulative S − I */
  bank: number;
  /** cumulative M − X */
  foreign: number;
}

export interface Flows {
  income: number;
  taxes: number;
  disposable: number;
  saving: number;
  imports: number;
  consumption: number;
  investment: number;
  government: number;
  exports: number;
  /** C + I + G + X */
  spending: number;
}

/**
 * The most of each unit that can come back round. With no leaks at all the
 * multiplier would be infinite and income would never settle, so at least
 * 1% always leaks away (a multiplier of at most 100).
 */
export const MAX_RESPEND = 0.99;

/** Share of each unit of income that comes back round as consumption. */
export function respendShare(p: Pick<PhillipsParams, 'taxRate' | 'savingRate' | 'importRate'>): number {
  return Math.min(MAX_RESPEND, (1 - p.taxRate) * (1 - p.savingRate - p.importRate));
}

export function multiplier(p: Pick<PhillipsParams, 'taxRate' | 'savingRate' | 'importRate'>): number {
  return 1 / (1 - respendShare(p));
}

export function injections(p: PhillipsParams): number {
  return p.investment + p.government + p.exports;
}

export function steadyIncome(p: PhillipsParams): number {
  return multiplier(p) * injections(p);
}

export function flows(income: number, p: PhillipsParams): Flows {
  const taxes = p.taxRate * income;
  const disposable = income - taxes;
  const saving = p.savingRate * disposable;
  const imports = p.importRate * disposable;
  const consumption = disposable - saving - imports;
  return {
    income,
    taxes,
    disposable,
    saving,
    imports,
    consumption,
    investment: p.investment,
    government: p.government,
    exports: p.exports,
    spending: consumption + p.investment + p.government + p.exports,
  };
}

export function phillipsStep(s: PhillipsState, p: PhillipsParams, dt: number): PhillipsState {
  // the income equation is linear, so step it exactly; the tanks integrate the midpoint flows
  const target = steadyIncome(p);
  const rate = (1 - respendShare(p)) / p.lag;
  // a state that has gone bad restarts at the steady level rather than staying NaN
  const start = Number.isFinite(s.income) ? s.income : target;
  const income = target + (start - target) * Math.exp(-rate * dt);
  const f = flows((start + income) / 2, p);
  const tank = (v: number) => (Number.isFinite(v) ? v : 0);
  return {
    income,
    treasury: tank(s.treasury) + (f.taxes - f.government) * dt,
    bank: tank(s.bank) + (f.saving - f.investment) * dt,
    foreign: tank(s.foreign) + (f.imports - f.exports) * dt,
  };
}

export function incomePath(p: PhillipsParams | ((t: number) => PhillipsParams), income0: number, duration: number, dt = 0.05): number[] {
  const at = typeof p === 'function' ? p : () => p;
  let s: PhillipsState = { income: income0, treasury: 0, bank: 0, foreign: 0 };
  const out = [income0];
  const n = Math.round(duration / dt);
  for (let i = 0; i < n; i++) {
    s = phillipsStep(s, at(i * dt), dt);
    out.push(s.income);
  }
  return out;
}

/**
 * The rounds of the multiplier: an injection is spent, a share of it comes
 * back as someone else’s consumption, a share of that comes back again, and
 * so on. Their sum approaches the injection times the multiplier.
 */
export function multiplierRounds(injection: number, p: Pick<PhillipsParams, 'taxRate' | 'savingRate' | 'importRate'>, rounds: number): number[] {
  const r = respendShare(p);
  return Array.from({ length: rounds }, (_, k) => injection * Math.pow(r, k));
}
