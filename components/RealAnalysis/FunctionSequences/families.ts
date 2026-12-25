import { family, tryFamily, tryFormula } from '@/lib/real-analysis/formula';

export interface Preset {
  /** The nth function and the function it tends to, with the interval on which it does. */
  source: string;
  limit: string;
  on: [number, number];
  /** Whether the second end can be moved, and how far. */
  most?: number;
  /** Points at which the limit is a different number from the one the formula gives. */
  odd?: { x: number; y: number };
}
export const PRESETS: readonly Preset[] = [
  { source: 'x^n', limit: '0', on: [0, 1], most: 1, odd: { x: 1, y: 1 } },
  { source: 'n x e^(-n x)', limit: '0', on: [0, 2] },
  { source: 'sqrt(x^2 + 1/n)', limit: 'abs(x)', on: [-1, 1] },
  { source: 'sin(n x)/n', limit: '0', on: [0, 3] },
  { source: 'x/(1 + n x^2)', limit: '0', on: [-2, 2] },
  { source: '(1 + x/n)^n', limit: 'e^x', on: [0, 2], most: 3 },
];
export const presetFor = (source: string) => PRESETS.find((p) => p.source === source);
export const checkFamily = (s: string) => tryFamily(s).error;
export const checkLimit = (s: string) => tryFormula(s).error;
export const good = family;
