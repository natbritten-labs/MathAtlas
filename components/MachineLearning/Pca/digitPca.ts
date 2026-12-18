import { DIGITS } from '@/lib/machine-learning/data/digits';
import { pca, project, type Pca } from '@/lib/machine-learning/pca';

/** PCA of the 800 digits, computed once on first use and shared by the PCA demos. */
let cached: { p: Pca; coords: number[][] } | null = null;

export function digitPca(): { p: Pca; coords: number[][] } {
  if (!cached) {
    const p = pca(DIGITS.map((d) => d.pixels));
    cached = { p, coords: DIGITS.map((d) => project(p, d.pixels, 8)) };
  }
  return cached;
}
