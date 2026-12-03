'use client';

import { AlgebraicTopologyPageLayout } from '@/components/AlgebraicTopology/AlgebraicTopologyPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { CohomologyDualVisualizer } from '@/components/AlgebraicTopology/Cohomology/CohomologyDualVisualizer';
import { CupProductVisualizer } from '@/components/AlgebraicTopology/Cohomology/CupProductVisualizer';
import { CohomologyRingExplorer } from '@/components/AlgebraicTopology/Cohomology/CohomologyRingExplorer';

export default function CohomologyPage() {
  return (
    <AlgebraicTopologyPageLayout slug="cohomology">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Dual Perspective
        </h2>
        <p className="text-foreground/80">
          Cohomology flips homology around: instead of drawing loops, you put numbers on edges.
          The payoff is a way to multiply, and that product tells apart spaces homology cannot.
        </p>
      </section>

      {/* Demo 1: Cohomology Duality */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Homology&ndash;Cohomology Duality
        </h2>
        <p className="text-foreground/80 mb-4">
          On this torus (a square with opposite edges glued), use <em>cycle mode</em> to click
          edges into a loop and <em>cocycle mode</em> to mark edges with 1. The pairing
          &lang;&phi;, c&rang; counts the loop&apos;s marked edges, mod 2.
        </p>
        <CohomologyDualVisualizer />
        <DeepDive title="Homology&ndash;Cohomology Duality" accentColor="rose">
          <p>
            <strong>Cohomology</strong> is the algebraic dual of homology: instead of building
            cycles from chains, we assign values to chains and ask when those assignments are
            consistent. A <strong>cocycle</strong> is a function on chains that vanishes on
            boundaries &mdash; it &ldquo;counts intersections&rdquo; with a dual object.
          </p>
          <p>
            Why bother with this dual viewpoint? Because cohomology carries <em>strictly more</em>
            structure than homology. The <strong>cup product</strong> turns H*(X) into a
            graded ring, and this ring structure can distinguish spaces that homology alone cannot.
          </p>
          <p>
            The punchline: two spaces can have identical homology groups yet completely different
            cohomology rings. The cup product detects how loops and surfaces are &ldquo;linked&rdquo;
            inside a space.
          </p>
          <p>
            <strong>Key insight:</strong> The Kronecker pairing &lang;&phi;, c&rang; is the
            bridge between cohomology and homology. A cocycle &phi; &ldquo;evaluates&rdquo;
            a cycle c by summing &phi;(e) over all edges e of c. This is the algebraic
            version of counting intersection points.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Cup Product */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Cup Product
        </h2>
        <p className="text-foreground/80 mb-4">
          The torus and S&sup1; &or; S&sup1; &or; S&sup2; have the same homology groups. Show
          &alpha;, then &beta;, then their cup product, and watch it come out nonzero on the
          torus and zero on the other space.
        </p>
        <CupProductVisualizer />
        <DeepDive title="The Cup Product" accentColor="rose">
          <p>
            The <strong>cup product</strong> &alpha; &cup; &beta; combines two cocycles into a
            higher-degree cocycle. On the torus T&sup2;, the two 1-cocycles &alpha; and &beta;
            (dual to the horizontal and vertical loops) have a nontrivial cup product that
            generates H&sup2;. But on S&sup1; &or; S&sup1; &or; S&sup2; &mdash; which has the
            <em> exact same homology groups</em> &mdash; the cup product is zero!
          </p>
          <p>
            <strong>Key insight:</strong> The cup product detects &ldquo;linking&rdquo; &mdash;
            on the torus, the two generating loops intersect transversally in a single point,
            so &alpha; &cup; &beta; &ne; 0. In the wedge sum, the loops live in separate
            circles and never interact, so the cup product vanishes. This is the fundamental
            example showing that cohomology rings are strictly stronger than homology groups.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Cohomology Ring */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Cohomology Ring Explorer
        </h2>
        <p className="text-foreground/80 mb-4">
          Select a space to see its multiplication table; nonzero products glow rose. Click a
          cell for its geometric meaning, and use <strong>compare mode</strong> to set two
          spaces side by side.
        </p>
        <CohomologyRingExplorer />
        <DeepDive title="Cohomology Ring Explorer" accentColor="rose">
          <p>
            The full cohomology ring H*(X; ℤ) organizes all cup products into a
            multiplication table.
          </p>
          <p>
            <strong>Key insight:</strong> The cohomology ring is a graded-commutative ring:
            &alpha; &cup; &beta; = (-1)&sup(deg &alpha;)(deg &beta;) &beta; &cup; &alpha;.
            For odd-degree classes this means 2(&alpha; &cup; &alpha;) = 0, so the square
            vanishes whenever the cohomology has no 2-torsion — which
            is why the torus has an exterior algebra. For even-degree classes like the
            hyperplane class of ℂP&sup2;, self-cup-products can be nontrivial &mdash;
            giving a polynomial ring truncated at the top dimension.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-rose-50 to-pink-50 dark:from-rose-900/20 dark:to-pink-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Cohomology assigns values to chains instead of tracing them out.</li>
          <li>The Kronecker pairing evaluates a cocycle on a cycle, linking H<sup>n</sup> and H<sub>n</sub>.</li>
          <li>The cup product multiplies cocycles and makes cohomology a graded ring.</li>
          <li>That ring tells T&sup2; from S&sup1; &or; S&sup1; &or; S&sup2;; homology groups cannot.</li>
        </ul>
      </section>
    </AlgebraicTopologyPageLayout>
  );
}
