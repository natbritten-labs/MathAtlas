import { computeRoot, type Interval } from '@/lib/diophantine/real';
import { numberValue } from '@/lib/diophantine/numbers';

/** The sets of numbers the subspace demos approximate together, each to 80 digits. */
export interface NumberSet {
  id: string;
  label: string;
  values: () => Interval[];
  note: string;
}

export const SETS: readonly NumberSet[] = [
  {
    id: 'sqrt2-sqrt3',
    label: '√2, √3',
    values: () => [numberValue('sqrt2', 80), numberValue('sqrt3', 80)],
    note: '1, √2 and √3 are linearly independent over the rationals, so Schmidt’s theorem applies.',
  },
  {
    id: 'cbrt2-cbrt4',
    label: '∛2, ∛4',
    values: () => [numberValue('cbrt2', 80), computeRoot(4, 3, 80)],
    note: '1, ∛2 and ∛4 span the cubic field ℚ(∛2), and are linearly independent, so Schmidt’s theorem applies.',
  },
  {
    id: 'sqrt2-sqrt3-cbrt2',
    label: '√2, √3, ∛2',
    values: () => [numberValue('sqrt2', 80), numberValue('sqrt3', 80), numberValue('cbrt2', 80)],
    note: 'Three numbers at once: Dirichlet’s exponent drops to 1/3.',
  },
];
