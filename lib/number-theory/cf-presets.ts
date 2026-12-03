import type { ContinuedFraction } from './types';
import { sqrtContinuedFraction } from './continued-fractions';

export interface CfPreset {
  label: string;
  value: number;
  cfFn?: () => ContinuedFraction;
}

/**
 * Shared catalog of continued-fraction presets used by multiple visualizers.
 */
export const CF_PRESETS = {
  sqrt2: { label: '√2', value: Math.SQRT2, cfFn: () => sqrtContinuedFraction(2) },
  sqrt3: { label: '√3', value: Math.sqrt(3), cfFn: () => sqrtContinuedFraction(3) },
  sqrt5: { label: '√5', value: Math.sqrt(5), cfFn: () => sqrtContinuedFraction(5) },
  phi: { label: 'φ (golden ratio)', value: (1 + Math.sqrt(5)) / 2 },
  e: { label: 'e', value: Math.E },
  pi: { label: 'π', value: Math.PI },
  custom: { label: 'Custom', value: 3.14159 },
} satisfies Record<string, CfPreset>;
