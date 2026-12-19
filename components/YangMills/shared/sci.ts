import { superscript } from '@/components/CollatzConjecture/shared/chart';

/** A small or large number in the form 1.2 × 10⁻⁵. */
export function sci(v: number, digits = 1): string {
  const [m, e] = v.toExponential(digits).split('e');
  return `${m}×10${superscript(Number(e))}`;
}
