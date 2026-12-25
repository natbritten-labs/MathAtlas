'use client';

import { NumberLandscape } from '../shared/NumberLandscape';

/** The primes among the numbers a + bi, to drag, zoom and factor. */
export function GaussianIntegerPlotter() {
  return <NumberLandscape start="gauss" layouts={[{ value: 'gauss', label: 'Gaussian integers' }]} />;
}
