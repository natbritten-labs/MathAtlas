'use client';

import { NumberLandscape } from '../shared/NumberLandscape';

/** The first forty million numbers on two spirals. */
export function UlamSpiralExplorer() {
  return <NumberLandscape start="ulam" layouts={[{ value: 'ulam', label: 'Ulam’s square spiral' }, { value: 'sacks', label: 'Sacks’s round spiral' }]} />;
}
