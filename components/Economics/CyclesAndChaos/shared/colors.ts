import type { MARegion } from '@/lib/economics/cycles-and-chaos/multiplier-accelerator';

/**
 * Colours for the Cycles and Chaos demos, the same in every lesson. Economic
 * meanings shared across the atlas (prices, demand, supply) keep the ECON
 * palette; this module adds the four supply-chain stages, Samuelson's
 * regions, the two Goodwin shares and the Phillips machine's water.
 */

export const FUCHSIA = '#e879f9';

/** Retailer, wholesaler, distributor, factory: cool near the customer, warm near the brewery. */
export const STAGE_COLORS = ['#38bdf8', '#a78bfa', '#f472b6', '#fb923c'] as const;
export const CUSTOMER = '#e2e8f0';
export const BEER = '#fbbf24';
export const ORDER = '#f8fafc';
export const BACKLOG = '#f43f5e';

/** Samuelson's four regions of the (accelerator, propensity to consume) plane. */
export const REGION_COLORS: Record<MARegion, string> = {
  monotone: '#34d399',
  damped: '#38bdf8',
  'explosive-oscillation': '#e879f9',
  explosive: '#f43f5e',
};

/** Goodwin: employment rate and wage share. */
export const EMPLOYMENT = '#38bdf8';
export const WAGES = '#fb923c';
export const ORBIT_COLORS = ['#e879f9', '#38bdf8', '#fbbf24', '#34d399', '#fb7185'] as const;

/** A second market for the twin-trajectories chart. */
export const TWIN = '#22d3ee';

/** Phillips machine water and its tanks. */
export const WATER = '#38bdf8';
export const TAX_WATER = '#a78bfa';
export const SAVING_WATER = '#34d399';
export const IMPORT_WATER = '#fb923c';

/** A hex colour (#rrggbb) at the given opacity. */
export function withAlpha(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}
