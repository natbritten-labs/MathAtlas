import { AJR_COLONIES, type AjrColony } from './data/ajr';
import { iv, ols, type IvFit, type OlsFit } from './regression';

/**
 * Acemoglu, Johnson and Robinson (2001): settler mortality as an instrument
 * for institutions (protection against expropriation), and David Albouy's
 * (2012) objections to the mortality data, which the reader can switch on.
 */

export interface IvOptions {
  /** Keep only countries whose mortality rate was measured there (Albouy). */
  ownDataOnly: boolean;
  /** Control for rates measured on soldiers on campaign or on forced labourers (Albouy). */
  campaignControls: boolean;
  /** Cap mortality at 250 per 1,000 a year (AJR's 2012 robustness check). */
  cap250: boolean;
  /** Add absolute latitude as a control. */
  latitude: boolean;
  /** Drop the four "neo-Europes" (USA, Canada, Australia, New Zealand). */
  dropNeoEuropes: boolean;
  /** Drop Africa. */
  dropAfrica: boolean;
}

export const NO_OPTIONS: IvOptions = { ownDataOnly: false, campaignControls: false, cap250: false, latitude: false, dropNeoEuropes: false, dropAfrica: false };

export interface IvResult {
  sample: AjrColony[];
  instrument: number[];
  ols: OlsFit;
  iv: IvFit;
}

function ivSample(opts: IvOptions): AjrColony[] {
  return AJR_COLONIES.filter((c) => (!opts.ownDataOnly || c.own === 1) && (!opts.dropNeoEuropes || c.neoEurope === 0) && (!opts.dropAfrica || c.africa === 0));
}

export function runIv(opts: IvOptions): IvResult | null {
  const sample = ivSample(opts);
  const instrument = sample.map((c) => (opts.cap250 ? Math.min(c.logMort, Math.log(250)) : c.logMort));
  const controls: number[][] = [];
  if (opts.latitude) controls.push(sample.map((c) => c.lat));
  if (opts.campaignControls) {
    const campaign = sample.map((c) => c.campaign);
    const labour = sample.map((c) => c.labour);
    // a control with no variation in the sample would make the regression singular
    if (new Set(campaign).size > 1) controls.push(campaign);
    if (new Set(labour).size > 1) controls.push(labour);
  }
  const y = sample.map((c) => c.logGdp);
  const x = sample.map((c) => c.risk);
  const o = ols(y, [x, ...controls]);
  const v = iv(y, x, instrument, controls);
  if (!o || !v) return null;
  return { sample, instrument, ols: o, iv: v };
}

/**
 * A simplified version of Acemoglu and Robinson's "political replacement
 * effect" (2000, 2006). An elite in power earns rents R plus a share σ of
 * output; an innovation raises output by G but makes the elite more likely to
 * lose power, raising the per-period probability of replacement from μ to
 * min(1, μ(1 + Δ)). With discount factor β, the value of staying on a path is
 * flow / (1 − β(1 − p)). The elite blocks when blocking is worth more.
 *
 * Fully entrenched elites (μ = 0) have nothing to fear and innovate; elites
 * under intense competition (μ near 1) will be replaced anyway and innovate;
 * those in between may block.
 */
export interface ReplacementParams {
  rent: number;
  share: number;
  gain: number;
  destabilise: number;
  discount: number;
}

export const DEFAULT_REPLACEMENT: ReplacementParams = { rent: 1, share: 0.5, gain: 1, destabilise: 0.6, discount: 0.9 };

export function eliteValues(p: ReplacementParams, mu: number): { block: number; innovate: number } {
  const value = (flow: number, q: number) => flow / (1 - p.discount * (1 - Math.min(1, Math.max(0, q))));
  const block = value(p.rent + p.share, mu);
  const innovate = value(p.rent + p.share * (1 + p.gain), Math.min(1, mu * (1 + p.destabilise)));
  return { block, innovate };
}

export function blocks(p: ReplacementParams, mu: number): boolean {
  const v = eliteValues(p, mu);
  return v.block > v.innovate + 1e-12;
}

/** The interval of μ (sampled on a grid) in which the elite blocks, or null. */
export function blockingRange(p: ReplacementParams, steps = 400): [number, number] | null {
  let lo: number | null = null;
  let hi: number | null = null;
  for (let i = 0; i <= steps; i++) {
    const mu = i / steps;
    if (blocks(p, mu)) {
      if (lo == null) lo = mu;
      hi = mu;
    }
  }
  return lo == null || hi == null ? null : [lo, hi];
}

/**
 * Smallest and largest elite value (blocking or innovating) over μ in
 * [0, 1], sampled on a grid, for the chart's axis. The smallest is the
 * one-period flow at μ = 1, which falls to the output share when rents are 0.
 */
export function eliteValueRange(p: ReplacementParams, steps = 200): [number, number] {
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i <= steps; i++) {
    const v = eliteValues(p, i / steps);
    lo = Math.min(lo, v.block, v.innovate);
    hi = Math.max(hi, v.block, v.innovate);
  }
  return [lo, hi];
}
