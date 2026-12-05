/**
 * Aggregate demand and aggregate supply, in index units: output relative to
 * potential (100 = potential) and the price level (100 = last year's
 * level). Demand slopes down, short-run supply slopes up from the price
 * level people expected, and long-run supply stands at potential.
 *
 *   AD:   Y = D − η(P − 100)
 *   SRAS: P = Pᵉ + κ(Y − Y*) + s
 *   LRAS: Y = Y*
 */

import { CORE_PCE_PRICE_Q } from './data/prices';
import { outputGap } from './policy';
import { annualAverage, percentChange, valueAt } from './series';

export interface ADAS {
  /** Demand shifter: output demanded when P = 100. */
  demand: number;
  /** Slope of demand: output lost per point of price level. */
  eta: number;
  /** Expected price level. */
  expectedPrice: number;
  /** Slope of short-run supply: price points per point of output above potential. */
  kappa: number;
  /** Supply shock: a cost push that raises prices at every output level. */
  supplyShock: number;
  /** Potential output. */
  potential: number;
}

export const ADAS_BASE: ADAS = { demand: 100, eta: 1, expectedPrice: 100, kappa: 0.5, supplyShock: 0, potential: 100 };

/** Output demanded at price level P. */
export function adOutput(m: ADAS, P: number): number {
  return m.demand - m.eta * (P - 100);
}

/** Price level firms set at output Y in the short run. */
export function srasPrice(m: ADAS, Y: number): number {
  return m.expectedPrice + m.kappa * (Y - m.potential) + m.supplyShock;
}

/** The short-run equilibrium where AD meets SRAS. */
export function shortRun(m: ADAS): { Y: number; P: number } {
  // Y = D − η(Pe + κ(Y − Y*) + s − 100)  ⇒  Y(1 + ηκ) = D − η(Pe + s − 100 − κY*)
  const Y = (m.demand - m.eta * (m.expectedPrice + m.supplyShock - 100 - m.kappa * m.potential)) / (1 + m.eta * m.kappa);
  return { Y, P: srasPrice(m, Y) };
}

/** The long-run equilibrium: output at potential, prices wherever AD crosses it. */
export function longRun(m: ADAS): { Y: number; P: number } {
  return { Y: m.potential, P: 100 + (m.demand - m.potential) / Math.max(1e-9, m.eta) };
}

export type PolicyResponse = 'none' | 'stabiliseOutput' | 'stabilisePrices';

/**
 * Follow the economy year by year after its settings change. Each year
 * expectations catch up a fraction `learning` of the way to last year's
 * actual price level, which shifts SRAS until output returns to potential.
 * The supply shock fades by `shockPersistence` each year. A policymaker can
 * shift demand to hold output at potential, or to hold prices at 100.
 */
export function adjustmentPath(start: ADAS, years: number, learning = 0.5, shockPersistence = 0.6, policy: PolicyResponse = 'none') {
  const path: { Y: number; P: number; expected: number; demand: number; shock: number }[] = [];
  let m = { ...start };
  for (let t = 0; t < years; t++) {
    if (policy === 'stabiliseOutput') {
      // choose D so that the short-run equilibrium sits at Y*
      const P = srasPrice(m, m.potential);
      m = { ...m, demand: m.potential + m.eta * (P - 100) };
    } else if (policy === 'stabilisePrices') {
      // choose D so that the short-run price level is 100: Y solves srasPrice(Y) = 100
      const Y = m.potential + (100 - m.expectedPrice - m.supplyShock) / Math.max(1e-9, m.kappa);
      m = { ...m, demand: Y };
    }
    const eq = shortRun(m);
    path.push({ Y: eq.Y, P: eq.P, expected: m.expectedPrice, demand: m.demand, shock: m.supplyShock });
    m = {
      ...m,
      expectedPrice: m.expectedPrice + learning * (eq.P - m.expectedPrice),
      supplyShock: m.supplyShock * shockPersistence,
    };
  }
  return path;
}

export type ShockKind = 'demand up' | 'demand down' | 'supply (adverse)' | 'supply (favourable)';

/**
 * Classify a change in the output gap and in inflation by its signature.
 * Demand shocks move output and inflation together; supply shocks move
 * them in opposite directions.
 */
export function classifyShock(dGap: number, dPi: number): ShockKind {
  if (dGap >= 0 && dPi >= 0) return 'demand up';
  if (dGap < 0 && dPi < 0) return 'demand down';
  if (dGap < 0 && dPi >= 0) return 'supply (adverse)';
  return 'supply (favourable)';
}

export interface ShockYear {
  year: number;
  dGap: number;
  dPi: number;
  kind: ShockKind;
}

/** Each year's change in the annual-average output gap and in core PCE inflation (Q4 over Q4). */
export function shockYears(from = 1961, to = 2100): ShockYear[] {
  const gapA = annualAverage(outputGap());
  const pi = percentChange(CORE_PCE_PRICE_Q, 4);
  const piQ4 = (y: number) => valueAt(pi, y + 0.75);
  const out: ShockYear[] = [];
  for (let y = from; y <= to; y++) {
    const g1 = valueAt(gapA, y);
    const g0 = valueAt(gapA, y - 1);
    const p1 = piQ4(y);
    const p0 = piQ4(y - 1);
    if (g1 === null || g0 === null || p1 === null || p0 === null) continue;
    out.push({ year: y, dGap: g1 - g0, dPi: p1 - p0, kind: classifyShock(g1 - g0, p1 - p0) });
  }
  return out;
}
