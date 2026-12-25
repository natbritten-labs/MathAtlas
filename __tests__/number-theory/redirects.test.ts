import { describe, expect, it } from 'vitest';
import ids from '@/lib/generated-embeds/ids.json';
import nextConfig from '../../next.config.mjs';

/** Every demo the module offered for embedding before it was rebuilt. */
const BEFORE = `
number-theory--divisibility--factor-lattice-explorer
number-theory--divisibility--prime-factorization-animator
number-theory--divisibility--sieve-of-eratosthenes
number-theory--divisibility--ulam-spiral-explorer
number-theory--euclidean--bezout-identity-finder
number-theory--euclidean--euclidean-algorithm-stepper
number-theory--euclidean--gcd-grid-visualization
number-theory--euclidean--gcdlcm-relationship
number-theory--modular-arithmetic--chinese-remainder-demo
number-theory--modular-arithmetic--congruence-class-explorer
number-theory--modular-arithmetic--modular-clock-visualizer
number-theory--modular-arithmetic--modular-exponentiation-demo
number-theory--modular-arithmetic--modular-multiplication-table
number-theory--multiplicative--euler-totient-explorer
number-theory--multiplicative--fermat-little-theorem-verifier
number-theory--multiplicative--mobius-inversion-demo
number-theory--multiplicative--multiplicative-function-plotter
number-theory--prime-distribution--bertrands-postulate-demo
number-theory--prime-distribution--prime-counting-function-plot
number-theory--prime-distribution--prime-gaps-explorer
number-theory--prime-distribution--prime-spiral-visualizer
number-theory--zeta-function--euler-product-explorer
number-theory--zeta-function--explicit-formula-demo
number-theory--zeta-function--zeta-domain-coloring
number-theory--zeta-function--zeta-zero-explorer
number-theory--quadratic-residues--gaussian-integer-plotter
number-theory--quadratic-residues--legendre-symbol-calculator
number-theory--quadratic-residues--quadratic-reciprocity-visualizer
number-theory--quadratic-residues--quadratic-residue-grid
number-theory--continued-fractions--continued-fraction-builder
number-theory--continued-fractions--convergent-approximation-plot
number-theory--continued-fractions--ford-circles-visualization
number-theory--continued-fractions--pell-equation-solver
`.trim().split('\n');

describe('embedded Number Theory demos', () => {
  it('open the same demo or its replacement', async () => {
    const rules = new Map(((await nextConfig.redirects?.()) ?? []).map((r) => [r.source, r]));
    for (const id of BEFORE) {
      if (ids.includes(id)) continue;
      const rule = rules.get(`/embed/${id}`);
      expect(rule && 'permanent' in rule && rule.permanent, id).toBe(true);
      expect(ids, id).toContain(rule!.destination.replace('/embed/', ''));
    }
  });
});
