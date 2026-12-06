/**
 * Fiscal policy: spending, transfer and tax multipliers in an economy with
 * leakages and a central bank that may lean against the stimulus;
 * automatic stabilisers; and crowding out in the market for loanable funds.
 */

import { mulberry32, randn } from '@/lib/rl/random';

export interface MultiplierSettings {
  /** Marginal propensity to consume out of disposable income. */
  mpc: number;
  /** Marginal tax rate. */
  tax: number;
  /** Marginal propensity to import. */
  imports: number;
  /**
   * Monetary offset: how strongly the central bank raises rates in response
   * to extra output, times how much investment falls per point of rates.
   * Zero at the zero lower bound, when the central bank holds rates fixed.
   */
  offset: number;
}

/** The spending multiplier dY/dG = 1 / (1 − c(1 − t) + m + offset). */
export function spendingMultiplier(s: MultiplierSettings): number {
  const denom = 1 - s.mpc * (1 - s.tax) + s.imports + s.offset;
  return denom > 1e-6 ? 1 / denom : Infinity;
}

/** Transfers and lump-sum tax cuts pass through the first round of saving: multiplier c·k. */
export function transferMultiplier(s: MultiplierSettings): number {
  return s.mpc * spendingMultiplier(s);
}

/** Spending financed by an equal lump-sum tax: (1 − c)·k, exactly 1 with no other leakages. */
export function balancedBudgetMultiplier(s: MultiplierSettings): number {
  return (1 - s.mpc) * spendingMultiplier(s);
}

/**
 * The effect of a stimulus of `amount`: the rise in output, the extra tax
 * revenue it brings back and the net rise in the deficit.
 */
export function stimulusEffect(s: MultiplierSettings, amount: number, kind: 'spending' | 'transfers' | 'balanced') {
  const k = kind === 'spending' ? spendingMultiplier(s) : kind === 'transfers' ? transferMultiplier(s) : balancedBudgetMultiplier(s);
  const output = k * amount;
  const revenue = s.tax * output;
  const cost = kind === 'balanced' ? 0 : amount;
  return { multiplier: k, output, revenue, deficit: cost - revenue };
}

/** Rounds of spending after an injection: amount, amount·r, amount·r², … where r is the share re-spent domestically. */
export function multiplierRounds(s: MultiplierSettings, amount: number, rounds: number): number[] {
  const r = s.mpc * (1 - s.tax) - s.imports - s.offset;
  const out: number[] = [];
  let x = amount;
  for (let k = 0; k < rounds; k++) {
    out.push(x);
    x *= Math.max(-0.99, Math.min(0.99, r));
  }
  return out;
}

export interface StabiliserSettings {
  mpc: number;
  /** Strength of automatic stabilisers: the effective marginal tax-and-transfer rate. */
  stabilisers: number;
  imports: number;
  /** Persistence of private demand shocks (AR(1) coefficient). */
  persistence: number;
  /** Size of shocks, percent of GDP. */
  shockSize: number;
  seed: number;
}

/**
 * Simulate `years × 4` quarters of an economy hit by random private demand
 * shocks. Output responds to each quarter's demand through the multiplier;
 * the stronger the stabilisers, the smaller the multiplier. Returns the
 * output gap, the cyclical deficit (stabilisers × −gap) and summary
 * statistics. The same seed gives the same shocks with and without
 * stabilisers.
 */
export function simulateStabilisers(s: StabiliserSettings, quarters: number) {
  const rng = mulberry32(s.seed);
  const k = 1 / Math.max(1e-6, 1 - s.mpc * (1 - s.stabilisers) + s.imports);
  const gap: number[] = [];
  const deficit: number[] = [];
  let z = 0;
  for (let q = 0; q < quarters; q++) {
    z = s.persistence * z + s.shockSize * randn(rng);
    // the shock is an autonomous change in private spending, scaled so that
    // with no stabilisers the multiplier would be 1/(1 − c + m)
    const y = Math.max(-60, Math.min(60, k * z * (1 - s.mpc + s.imports)));
    gap.push(y);
    deficit.push(-s.stabilisers * y);
  }
  const sd = Math.sqrt(gap.reduce((a, x) => a + x * x, 0) / Math.max(1, gap.length));
  const worst = gap.reduce((a, x) => Math.min(a, x), 0);
  return { gap, deficit, sd, worst, multiplier: k };
}

export interface LoanableFunds {
  /** Private saving at a zero real rate and its slope per point of rate. */
  saving0: number;
  savingSlope: number;
  /** Investment demand at a zero real rate and its slope. */
  investment0: number;
  investmentSlope: number;
  /** Government borrowing (the deficit). */
  borrowing: number;
  /** Foreign capital supply per point of rate above the world rate (0 = closed economy). */
  foreignSlope: number;
  worldRate: number;
}

/**
 * Equilibrium of the loanable funds market: saving + foreign inflows =
 * investment + government borrowing. Returns the real rate, investment and
 * the foreign inflow (which shows up as a trade deficit).
 */
export function loanableFunds(m: LoanableFunds) {
  // s0 + s1 r + f (r − r_w) = i0 − i1 r + B
  const denom = m.savingSlope + m.investmentSlope + m.foreignSlope;
  const r = denom > 1e-9 ? (m.investment0 + m.borrowing - m.saving0 + m.foreignSlope * m.worldRate) / denom : m.worldRate;
  const investment = Math.max(0, m.investment0 - m.investmentSlope * r);
  const saving = m.saving0 + m.savingSlope * r;
  const foreign = m.foreignSlope * (r - m.worldRate);
  return { rate: r, investment, saving, foreign };
}

/** Crowding out: how much investment and net exports fall when borrowing rises from `before` to `after`. */
export function crowdingOut(m: LoanableFunds, before: number, after: number) {
  const a = loanableFunds({ ...m, borrowing: before });
  const b = loanableFunds({ ...m, borrowing: after });
  const extra = after - before;
  return {
    before: a,
    after: b,
    rateRise: b.rate - a.rate,
    investmentLost: a.investment - b.investment,
    foreignInflow: b.foreign - a.foreign,
    extraSaving: b.saving - a.saving,
    /** Share of the extra borrowing paid for by lost private investment. */
    crowdedShare: extra !== 0 ? (a.investment - b.investment) / extra : 0,
  };
}
