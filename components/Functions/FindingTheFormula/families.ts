import type { FamilyFit, FamilyId } from '@/lib/functions/fit';
import { plus, polyText, show, times } from '@/lib/functions/format';

/** Names and formulas for the five families of curves the fitting demos choose between. */
export const FAMILIES: readonly { id: FamilyId; name: string }[] = [
  { id: 'line', name: 'Line' },
  { id: 'quadratic', name: 'Quadratic' },
  { id: 'power', name: 'Power' },
  { id: 'exponential', name: 'Exponential' },
  { id: 'logistic', name: 'Logistic' },
];

export const nameOf = (id: FamilyId) => FAMILIES.find((f) => f.id === id)?.name ?? '';

/** The fitted curve as a formula. Exponentials are shown by their growth factor per unit of x. */
export function fitText({ family, params }: FamilyFit): string {
  const [a, b, c] = params;
  switch (family) {
    case 'line':
      return `y = ${times(a, 'x')}${plus(b)}`;
    case 'quadratic':
      return `y = ${polyText([c, b, a])}`;
    case 'power':
      return `y = ${show(a)} × x to the power ${show(b)}`;
    case 'exponential':
      return `y = ${show(a)} × ${show(Math.exp(b))} to the power x`;
    case 'logistic':
      return b > 0 ? `a limit of ${show(a)}, half reached at x = ${show(c)}` : `falling from ${show(a)}, half gone at x = ${show(c)}`;
  }
}

/** How often neighbouring misses change sign: few changes mean a pattern the curve has not caught. */
export function signChanges(misses: readonly number[]): number {
  const signs = misses.map(Math.sign).filter((s) => s !== 0);
  return signs.filter((s, i) => i > 0 && s !== signs[i - 1]).length;
}
