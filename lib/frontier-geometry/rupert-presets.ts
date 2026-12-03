import type { Orientation } from './rupert';

/**
 * An orientation pair through which a unit cube passes through a copy of
 * itself, found by the same hill climb the shadow demo runs and polished to a
 * Nieuwland number of 1.0602 — within 0.05% of the optimum 3√2/4. The inner
 * cube is viewed face-on (φ₂ = 0); the outer cube is tipped so its shadow is a
 * hexagon wide enough to swallow that square.
 */
export const RUPERT_CUBE_ORIENTATION: Orientation = {
  theta1: 0.46104675956357516,
  phi1: 0.8919454113278362,
  theta2: 4.244808938132563,
  phi2: 0,
  alpha: 5.494803200804557,
};
