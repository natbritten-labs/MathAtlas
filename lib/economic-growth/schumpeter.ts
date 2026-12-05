import { mulberry32 } from '@/lib/rl/random';

/**
 * Aghion and Howitt's (1992) quality ladder. Each of many sectors has a
 * leading technology; innovations arrive at random (rate μ per sector per
 * year) and each multiplies the sector's productivity by γ, replacing the
 * incumbent: creative destruction. Average growth is μ ln γ.
 */

export interface LadderParams {
  sectors: number;
  /** Innovation arrival rate per sector per year. */
  rate: number;
  /** Size of each quality step, γ > 1. */
  step: number;
  years: number;
  seed: number;
}

export interface LadderRun {
  /** log productivity of each sector, per year: [year][sector]. */
  logQ: number[][];
  /** Mean log productivity each year. */
  mean: number[];
  /** Number of incumbents replaced each year. */
  replacements: number[];
}

export function expectedGrowth(rate: number, step: number): number {
  return rate * Math.log(step);
}

export function simulateLadder(p: LadderParams): LadderRun {
  const rng = mulberry32(p.seed);
  const prob = 1 - Math.exp(-Math.max(0, p.rate));
  const logStep = Math.log(Math.max(1, p.step));
  const q = new Array(p.sectors).fill(0);
  const logQ: number[][] = [q.slice()];
  const mean = [0];
  const replacements = [0];
  for (let t = 1; t <= p.years; t++) {
    let replaced = 0;
    for (let i = 0; i < p.sectors; i++) {
      if (rng() < prob) {
        q[i] += logStep;
        replaced++;
      }
    }
    logQ.push(q.slice());
    mean.push(q.reduce((s, v) => s + v, 0) / p.sectors);
    replacements.push(replaced);
  }
  return { logQ, mean, replacements };
}
