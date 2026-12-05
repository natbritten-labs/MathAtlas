/**
 * Expectations and credibility: the sacrifice ratio of a disinflation, the
 * inflation bias of discretion (Kydland and Prescott, 1977; Barro and
 * Gordon, 1983), and a small economy in which the reader sets interest
 * rates while the public decides how far to believe the target.
 */

import { NATURAL_UNEMPLOYMENT_Q } from './data/national-accounts';
import { UNEMPLOYMENT_Q } from './data/labour';
import { combine, valueAt } from './series';
import { inflation4q, type InflationMeasure } from './policy';

/**
 * The sacrifice ratio of a disinflation between two quarters: the
 * cumulative unemployment gap (point-years of unemployment above the CBO
 * natural rate) divided by the fall in four-quarter inflation.
 */
export function sacrificeRatio(from: number, to: number, measure: InflationMeasure = 'cpi') {
  const gap = combine(UNEMPLOYMENT_Q, NATURAL_UNEMPLOYMENT_Q, (u, n) => u - n);
  const pi = inflation4q(measure);
  let pointYears = 0;
  for (let t = from; t < to - 1e-9; t += 0.25) pointYears += (valueAt(gap, t) ?? 0) / 4;
  const pi0 = valueAt(pi, from) ?? NaN;
  const pi1 = valueAt(pi, to) ?? NaN;
  const fall = pi0 - pi1;
  return { pointYears, inflationStart: pi0, inflationEnd: pi1, fall, ratio: fall > 0.05 ? pointYears / fall : NaN };
}

export interface BarroGordon {
  /** Weight the policymaker puts on output relative to inflation. */
  lambda: number;
  /** How far above potential the policymaker would like output to be, percent. */
  ambition: number;
  /** Phillips slope: output gained per point of surprise inflation. */
  theta: number;
}

/**
 * Loss = π² + λ(y − k)², with output y = θ(π − πᵉ) relative to potential.
 * The policymaker's best response to expectations πᵉ is
 *   π = (λθ² πᵉ + λθk) / (1 + λθ²).
 */
export function bestResponse(m: BarroGordon, expected: number): number {
  const l = Math.max(0, m.lambda);
  return (l * m.theta * m.theta * expected + l * m.theta * m.ambition) / (1 + l * m.theta * m.theta);
}

export function loss(m: BarroGordon, pi: number, expected: number): number {
  const y = m.theta * (pi - expected);
  return pi * pi + m.lambda * (y - m.ambition) ** 2;
}

/** The three outcomes: commit to zero, discretion (rational expectations), and a one-off surprise. */
export function barroGordonOutcomes(m: BarroGordon) {
  const bias = Math.max(0, m.lambda) * m.theta * m.ambition; // π under discretion, where π = πᵉ
  const cheat = bestResponse(m, 0);
  return {
    commitment: { pi: 0, y: 0, loss: loss(m, 0, 0) },
    discretion: { pi: bias, y: 0, loss: loss(m, bias, bias) },
    surprise: { pi: cheat, y: m.theta * cheat, loss: loss(m, cheat, 0) },
  };
}

/* ---------------- run the Fed ---------------- */

export interface FedGameState {
  quarter: number;
  /** Inflation (annual rate), output gap and policy rate, percent. */
  pi: number;
  gap: number;
  rate: number;
  /** Inflation the public expects for the coming year. */
  expected: number;
  /** Credibility: the weight the public puts on the target (0–1). */
  credibility: number;
}

export type Scenario = 'oil' | 'slump' | 'overheating' | 'calm';

export interface FedGameSettings {
  target: number;
  /** Neutral real rate. */
  rStar: number;
  scenario: Scenario;
}

/** Supply (inflation) and demand (gap) shocks for each quarter of a scenario. */
export function scenarioShocks(scenario: Scenario, quarter: number): { supply: number; demand: number } {
  switch (scenario) {
    case 'oil':
      return { supply: quarter >= 2 && quarter < 6 ? 1.6 : 0, demand: quarter >= 2 && quarter < 6 ? -0.3 : 0 };
    case 'slump':
      return { supply: 0, demand: quarter >= 2 && quarter < 8 ? -1.2 : 0 };
    case 'overheating':
      return { supply: 0, demand: quarter >= 1 && quarter < 7 ? 0.9 : 0 };
    default:
      return { supply: 0, demand: 0 };
  }
}

export function initialFedState(s: FedGameSettings): FedGameState {
  return { quarter: 0, pi: s.target, gap: 0, rate: s.rStar + s.target, expected: s.target, credibility: 0.8 };
}

/**
 * Advance one quarter with the policy rate set to `rate`:
 *   gap(t+1) = 0.8·gap − 0.35·(rate − expected − r*) + demand shock
 *   π(t+1)   = expected + 0.25·gap + supply shock
 *   expected = credibility·target + (1 − credibility)·π
 * Credibility rises a little each quarter inflation sits near target and
 * drains when it strays more than a point. Everything is clamped, so any
 * sequence of choices stays finite.
 */
export function stepFed(s: FedGameState, settings: FedGameSettings, rate: number): FedGameState {
  const r = Math.max(0, Math.min(25, rate));
  const shock = scenarioShocks(settings.scenario, s.quarter);
  const realGap = r - s.expected - settings.rStar;
  const gap = clamp(0.8 * s.gap - 0.35 * realGap + shock.demand, -15, 15);
  const pi = clamp(s.expected + 0.25 * gap + shock.supply, -10, 40);
  const miss = Math.abs(pi - settings.target);
  const credibility = clamp(s.credibility + (miss < 1 ? 0.04 : -0.06 * Math.min(4, miss)), 0, 1);
  const expected = credibility * settings.target + (1 - credibility) * pi;
  return { quarter: s.quarter + 1, pi, gap, rate: r, expected, credibility };
}

/** The Taylor-rule rate the autopilot would set. */
export function autopilotRate(s: FedGameState, settings: FedGameSettings): number {
  return Math.max(0, settings.rStar + s.pi + 0.5 * (s.pi - settings.target) + 0.5 * s.gap);
}

/** Average loss over a history: inflation miss squared plus gap squared. */
export function fedScore(history: readonly FedGameState[], target: number): number {
  if (history.length < 2) return 0;
  const rest = history.slice(1);
  return rest.reduce((a, h) => a + (h.pi - target) ** 2 + h.gap ** 2, 0) / rest.length;
}

function clamp(v: number, lo: number, hi: number) {
  return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : lo;
}
