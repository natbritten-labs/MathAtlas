/**
 * Measurements of the Hubble constant, km/s/Mpc, as quoted in the papers named; read from their
 * abstracts, retrieved 2026-12-25. `kind` says what the value leans on: a ladder of distances to
 * supernovae, the length of the sound ruler from the early universe, or neither.
 */
export interface HubbleValue {
  name: string;
  value: number;
  /** One standard error; where a paper gives two sides or several parts, combined in quadrature. */
  error: number;
  kind: 'ladder' | 'ruler' | 'other';
  year: number;
  source: string;
}
export const HUBBLE_VALUES: readonly HubbleValue[] = [
  { name: 'Planck', value: 67.4, error: 0.5, kind: 'ruler', year: 2018, source: 'arXiv:1807.06209' },
  { name: 'SPT, ACT, Planck', value: 67.19, error: 0.38, kind: 'ruler', year: 2025, source: 'arXiv:2506.20707' },
  { name: 'DESI and nuclei', value: 66.5, error: 1.3, kind: 'ruler', year: 2026, source: 'arXiv:2607.27410' },
  { name: 'Lensed quasars', value: 71.1, error: 2.35, kind: 'other', year: 2026, source: 'arXiv:2610.14881' },
  { name: 'Chicago–Carnegie', value: 70.39, error: 1.94, kind: 'ladder', year: 2025, source: 'arXiv:2408.06153' },
  { name: 'SH0ES', value: 73.04, error: 1.04, kind: 'ladder', year: 2022, source: 'arXiv:2112.04510' },
  { name: 'Distance Network', value: 73.5, error: 0.81, kind: 'ladder', year: 2026, source: 'arXiv:2510.23823' },
];
/** Effect of two suspected mistakes: supernovae really `magnitudes` brighter than calibrated, and a ruler `shorter` (a fraction) than calculated. */
export function corrected(v: HubbleValue, magnitudes: number, shorter: number): { value: number; error: number } {
  const k = v.kind === 'ladder' ? 10 ** (-magnitudes / 5) : v.kind === 'ruler' ? 1 / (1 - shorter) : 1;
  return { value: v.value * k, error: v.error * k };
}
