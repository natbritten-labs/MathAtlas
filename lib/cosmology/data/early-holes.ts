/**
 * The heaviest known black holes at the earliest known times. Masses in Suns, as log₁₀, with one
 * standard error as given in the papers (for UHZ1 the range of its estimates). Read 2026-12-25.
 */
export const EARLY_HOLES = [
  { name: 'J0313−1806', z: 7.642, mass: 9.2, error: 0.11, source: 'arXiv:2101.03179' },
  { name: 'CAPERS-LRD-z9', z: 9.288, mass: 7.58, error: 0.15, source: 'arXiv:2505.04609' },
  { name: 'UHZ1', z: 10.07, mass: 7.5, error: 0.5, source: 'arXiv:2305.15458; redshift arXiv:2308.02750' },
  { name: 'GN-z11', z: 10.6, mass: 6.2, error: 0.3, source: 'arXiv:2305.12492' },
] as const;
