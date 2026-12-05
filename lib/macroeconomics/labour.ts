/**
 * The labour market as flows between three states, employed (E),
 * unemployed (U) and not in the labour force (N), and the official
 * measures of unemployment.
 */

import {
  EMPLOYED_M,
  FLOW_EN,
  FLOW_EU,
  FLOW_NE,
  FLOW_NU,
  FLOW_UE,
  FLOW_UN,
  POPULATION_16_M,
  UNEMPLOYED_M,
} from './data/labour';
import { startYear, timeAt, valueAt, type Series } from './series';

/** Monthly transition probabilities between the three states. */
export interface Transitions {
  EU: number;
  EN: number;
  UE: number;
  UN: number;
  NE: number;
  NU: number;
}

export interface Stocks {
  E: number;
  U: number;
  N: number;
}

/** Stocks in thousands at decimal year t (N is the population 16+ outside the labour force). */
export function stocksAt(t: number): Stocks | null {
  const E = valueAt(EMPLOYED_M, t);
  const U = valueAt(UNEMPLOYED_M, t);
  const P = valueAt(POPULATION_16_M, t);
  if (E === null || U === null || P === null) return null;
  return { E, U, N: P - E - U };
}

/**
 * Transition probabilities for the month starting at decimal year t: the
 * gross flow into each state divided by the stock it left the month before.
 */
export function transitionsAt(t: number): Transitions | null {
  const prev = stocksAt(t - 1 / 12);
  const f = (s: Series) => valueAt(s, t);
  const flows = [f(FLOW_EU), f(FLOW_EN), f(FLOW_UE), f(FLOW_UN), f(FLOW_NE), f(FLOW_NU)];
  if (!prev || flows.some((x) => x === null)) return null;
  const [eu, en, ue, un, ne, nu] = flows as number[];
  return { EU: eu / prev.E, EN: en / prev.E, UE: ue / prev.U, UN: un / prev.U, NE: ne / prev.N, NU: nu / prev.N };
}

/** Average transitions over the 12 months starting at t, skipping missing months. */
export function averageTransitions(t: number, months = 12): Transitions | null {
  const acc: Transitions = { EU: 0, EN: 0, UE: 0, UN: 0, NE: 0, NU: 0 };
  let n = 0;
  for (let k = 0; k < months; k++) {
    const tr = transitionsAt(t + k / 12);
    if (!tr) continue;
    for (const key of Object.keys(acc) as (keyof Transitions)[]) acc[key] += tr[key];
    n++;
  }
  if (!n) return null;
  for (const key of Object.keys(acc) as (keyof Transitions)[]) acc[key] /= n;
  return acc;
}

/** First and last decimal years with flow data. */
export function flowRange(): { first: number; last: number } {
  const first = startYear(FLOW_UE) + 1 / 12;
  let last = timeAt(FLOW_UE, FLOW_UE.values.length - 1);
  while (last > first && !transitionsAt(last)) last -= 1 / 12;
  return { first, last };
}

/** Move a population (shares or levels) forward one month. */
export function stepFlows(s: Stocks, p: Transitions): Stocks {
  const eu = s.E * p.EU;
  const en = s.E * p.EN;
  const ue = s.U * p.UE;
  const un = s.U * p.UN;
  const ne = s.N * p.NE;
  const nu = s.N * p.NU;
  return {
    E: s.E - eu - en + ue + ne,
    U: s.U - ue - un + eu + nu,
    N: s.N - ne - nu + en + un,
  };
}

/**
 * The steady state of the three-state chain: the shares at which inflows to
 * each state balance outflows. Solved exactly from the balance equations.
 */
export function steadyState(p: Transitions): Stocks {
  // Solve πQ = 0 with π summing to 1 for the generator of the chain.
  const a = p.EU + p.EN; // out of E
  const b = p.UE + p.UN; // out of U
  const c = p.NE + p.NU; // out of N
  // Balance for E: a·E = UE·U + NE·N; for U: b·U = EU·E + NU·N; E + U + N = 1.
  // Eliminate N = 1 − E − U.
  const m11 = a + p.NE;
  const m12 = -(p.UE - p.NE);
  const r1 = p.NE;
  const m21 = -(p.EU - p.NU);
  const m22 = b + p.NU;
  const r2 = p.NU;
  const det = m11 * m22 - m12 * m21;
  if (Math.abs(det) < 1e-12 || c < 0) return { E: NaN, U: NaN, N: NaN };
  const E = (r1 * m22 - m12 * r2) / det;
  const U = (m11 * r2 - m21 * r1) / det;
  return { E, U, N: 1 - E - U };
}

export function unemploymentRate(s: Stocks): number {
  const lf = s.E + s.U;
  return lf > 0 ? (100 * s.U) / lf : NaN;
}

export function participationRate(s: Stocks): number {
  const pop = s.E + s.U + s.N;
  return pop > 0 ? (100 * (s.E + s.U)) / pop : NaN;
}

/** Simulate the chain for `months` months from `start`, returning every month's stocks. */
export function simulateFlows(start: Stocks, p: Transitions, months: number): Stocks[] {
  const out = [start];
  let s = start;
  for (let k = 0; k < months; k++) {
    s = stepFlows(s, p);
    out.push(s);
  }
  return out;
}

/** The two-state shortcut: the unemployment rate s/(s + f) at separation rate s and job-finding rate f. */
export function twoStateRate(separation: number, finding: number): number {
  return separation + finding > 0 ? (100 * separation) / (separation + finding) : NaN;
}

/** Months until the unemployment rate first comes within `tol` points of its steady state. */
export function monthsToSettle(start: Stocks, p: Transitions, tol = 0.1, maxMonths = 240): number {
  const target = unemploymentRate(steadyState(p));
  let s = start;
  for (let k = 0; k <= maxMonths; k++) {
    if (Math.abs(unemploymentRate(s) - target) < tol) return k;
    s = stepFlows(s, p);
  }
  return maxMonths;
}

/** A small town's population sorted the way the Current Population Survey sorts people. */
export interface Town {
  fullTime: number;
  /** Working part time but want full-time work. */
  partTimeForEconomicReasons: number;
  /** No job, looked in the last four weeks. */
  unemployed: number;
  /** Want a job and looked in the past year but not the past month (includes discouraged workers). */
  marginallyAttached: number;
  /** Retired, studying, caring, or otherwise not wanting a job. */
  notInLabourForce: number;
}

/** The BLS headline measures for a town. */
export function townMeasures(t: Town) {
  const employed = t.fullTime + t.partTimeForEconomicReasons;
  const labourForce = employed + t.unemployed;
  const pop = labourForce + t.marginallyAttached + t.notInLabourForce;
  const pct = (a: number, b: number) => (b > 0 ? (100 * a) / b : 0);
  return {
    employed,
    labourForce,
    population: pop,
    u3: pct(t.unemployed, labourForce),
    u6: pct(t.unemployed + t.marginallyAttached + t.partTimeForEconomicReasons, labourForce + t.marginallyAttached),
    participation: pct(labourForce, pop),
    employmentRatio: pct(employed, pop),
  };
}

