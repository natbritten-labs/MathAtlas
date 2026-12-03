'use client';

import { GaloisTheoryPageLayout } from '@/components/GaloisTheory/GaloisTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { RadicalTowerAnimator } from '@/components/GaloisTheory/Solvability/RadicalTowerAnimator';
import { DerivedSeriesVisualizer } from '@/components/GaloisTheory/Solvability/DerivedSeriesVisualizer';
import { CompositionSeriesCompare } from '@/components/GaloisTheory/Solvability/CompositionSeriesCompare';

export default function SolvabilityPage() {
  return (
    <GaloisTheoryPageLayout slug="solvability">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Solvability &amp; Radicals
        </h2>
        <p className="text-foreground/80">
          Why is there a formula for the quartic but none for the quintic? The answer lies in
          whether a group can be broken into simple cyclic pieces. Watch S<sub>4</sub> come apart and S<sub>5</sub>{' '}
          refuse.
        </p>
      </section>

      {/* Demo 1 */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Radical Tower Animator
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a polynomial and press Adjoin Next Root to climb the radical tower. Notice that each
          step adjoins one nth root and adds one cyclic piece of the group.
        </p>
        <RadicalTowerAnimator />
        <DeepDive title="Radical Tower Animator" accentColor="purple">
          <p>
          An equation is <strong>solvable by radicals</strong> if its roots can be expressed using
          only the four arithmetic operations and nth roots, starting from the coefficients.
          Galois&apos;s great insight: an equation is solvable by radicals if and only if its
          Galois group is a <strong>solvable group</strong> — one whose composition factors are
          all cyclic (abelian).
          </p>
          <p>
          For a solvable polynomial, the solution by radicals corresponds to a tower of field
          extensions where each step adjoins an nth root. Each cyclic extension in the tower
          corresponds to one radical extraction. Step through the tower to see the correspondence
          between group theory and radicals.
          </p>
          <p>
            <strong>Key insight:</strong> Adjoining an nth root creates a cyclic extension of
            degree dividing n. A solvable group decomposes into cyclic pieces (composition factors),
            and each piece corresponds to one radical step. The quadratic formula uses one square
            root (one cyclic step); Cardano&apos;s formula uses a square root inside a cube root
            (two cyclic steps).
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Derived Series Visualizer
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a group and watch its derived series descend. S<sub>3</sub>, S<sub>4</sub>, and A<sub>4</sub> reach the trivial group;
          S<sub>5</sub> and A<sub>5</sub> get stuck at A<sub>5</sub>.
        </p>
        <DerivedSeriesVisualizer />
        <DeepDive title="Derived Series Visualizer" accentColor="purple">
          <p>
          The <strong>derived series</strong> repeatedly takes commutator subgroups: G &gt; [G,G]
          &gt; [[G,G],[G,G]] &gt; ... A group is solvable if and only if this series eventually
          reaches the trivial group. For A<sub>5</sub>, the series gets stuck: [A<sub>5</sub>, A<sub>5</sub>] = A<sub>5</sub> itself, because
          A<sub>5</sub> is simple and non-abelian.
          </p>
          <p>
            <strong>Key insight:</strong> The commutator [g, h] = ghg<sup>-1</sup>h<sup>-1</sup> measures how
            far g and h are from commuting. If [G, G] = G, the group is &quot;as non-abelian as
            possible&quot; — it cannot be built from abelian pieces. A<sub>5</sub> (order 60) is the smallest
            such group, which is why degree 5 is where insolvability first appears.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Composition Series: S<sub>4</sub> vs S<sub>5</sub>
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose a group for each side and compare their composition series. S<sub>4</sub> breaks into cyclic
          pieces; S<sub>5</sub> hits A<sub>5</sub>, which cannot be broken further.
        </p>
        <CompositionSeriesCompare />
        <DeepDive title="Composition Series: S₄ vs S₅" accentColor="purple">
          <p>
          The <strong>composition series</strong> breaks a group into its simplest building blocks
          (composition factors). For S<sub>4</sub>, all factors are cyclic — it decomposes into abelian
          pieces. For S<sub>5</sub>, one factor is A<sub>5</sub>: simple and non-abelian, with no further decomposition
          possible. This is the obstruction to solvability.
          </p>
          <p>
            <strong>Key insight:</strong> S<sub>4</sub> has composition series S<sub>4</sub> &gt; A<sub>4</sub> &gt; V<sub>4</sub> &gt; Z<sub>2</sub>{' '}
            &gt; 1, with cyclic quotients of orders 2, 3, 2, 2. S<sub>5</sub> has S<sub>5</sub> &gt; A<sub>5</sub> &gt; 1, and A<sub>5</sub>{' '}
            (order 60) is simple and non-abelian. Since A<sub>5</sub> cannot be broken into cyclic pieces,
            S<sub>5</sub> is not solvable — and therefore the general quintic cannot be solved by radicals.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-purple-50 to-fuchsia-50 dark:from-purple-900/20 dark:to-fuchsia-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li><strong>Solvable by radicals &#8596; solvable Galois group</strong></li>
          <li><strong>Composition series</strong> — solvable means every factor is cyclic</li>
          <li><strong>Derived series</strong> — a direct test for solvability</li>
          <li><strong>A<sub>5</sub> is the obstruction</strong> — so the general quintic has no formula</li>
        </ul>
      </section>
    </GaloisTheoryPageLayout>
  );
}
