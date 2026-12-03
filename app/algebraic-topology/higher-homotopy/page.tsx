'use client';

import { AlgebraicTopologyPageLayout } from '@/components/AlgebraicTopology/AlgebraicTopologyPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { HigherHomotopyVisualizer } from '@/components/AlgebraicTopology/HigherHomotopy/HigherHomotopyVisualizer';
import { FibrationSequenceExplorer } from '@/components/AlgebraicTopology/HigherHomotopy/FibrationSequenceExplorer';
import { HomotopyVsHomologyComparer } from '@/components/AlgebraicTopology/HigherHomotopy/HomotopyVsHomologyComparer';

export default function HigherHomotopyPage() {
  return (
    <AlgebraicTopologyPageLayout slug="higher-homotopy">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Beyond the Fundamental Group
        </h2>
        <p className="text-foreground/80">
          Wrap whole spheres around spheres instead of loops, and you find twisting that
          counting holes cannot see. Its most famous example fills space with circles that are
          all linked together.
        </p>
      </section>

      {/* Demo 1: Higher Homotopy Visualizer (Crown Jewel) */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Hopf Fibration &amp; Sphere Wrapping
        </h2>
        <p className="text-foreground/80 mb-4">
          In wrapping mode, set the winding number and watch one sphere wrap around another n
          times. Then switch to Hopf Fibration mode and rotate the view: every circle is a fiber,
          and any two of them link exactly once.
        </p>
        <HigherHomotopyVisualizer />
        <DeepDive title="The Hopf Fibration &amp; Sphere Wrapping" accentColor="rose">
          <p>
            The fundamental group &pi;₁(X) classifies loops in a space up to deformation.
            The <strong>higher homotopy groups</strong> &pi;&#8345;(X) do the same for
            maps from the n-sphere S&#8319; into X. While &pi;₁ detects
            1-dimensional holes (tunnels), &pi;₂ detects 2-dimensional holes
            (cavities), and higher groups detect increasingly subtle topological
            structure.
          </p>
          <p>
            Unlike homology, which is relatively easy to compute, homotopy groups are
            notoriously difficult. Even the homotopy groups of spheres &mdash; the
            simplest possible spaces &mdash; remain only partially known. This is one of
            the great open frontiers of mathematics.
          </p>
          <p>
            This is the crown jewel of algebraic topology visualization. Two modes let
            you explore the most important higher homotopy groups:
          </p>
          <ul className="ml-4 space-y-1">
            <li>
              <strong>&pi;₂(S&sup2;) = ℤ</strong> &mdash; maps from a
              sphere to itself are classified by their <em>degree</em>: how many times
              the domain wraps around the target.
            </li>
            <li>
              <strong>Hopf fibration: &pi;₃(S&sup2;) = ℤ</strong> &mdash; the
              astonishing fact that there is a topologically nontrivial map from S&sup3;
              to S&sup2;. Discovered by Heinz Hopf in 1931, this map decomposes S&sup3;
              into a family of interlocking circles, each one a fiber over a point of
              S&sup2;. Any two fibers are linked exactly once.
            </li>
          </ul>
          <p>
            The Hopf fibration appears throughout mathematics and physics &mdash; in
            magnetic monopoles, the Berry phase in quantum mechanics, and as the
            generator of the stable homotopy group of spheres.
          </p>
          <p>
            <strong>Key insight:</strong> The existence of &pi;₃(S&sup2;) = ℤ is
            deeply surprising: there is no 3-dimensional &ldquo;hole&rdquo; in S&sup2;,
            yet there are nontrivial maps S&sup3; &rarr; S&sup2; that cannot be
            continuously deformed to a constant. Homotopy groups detect subtler
            structure than holes &mdash; they detect <em>twisting</em>.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Fibration Sequence Explorer */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Long Exact Sequence of a Fibration
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick one of the three fibrations and step through its exact sequence. Watch how
          known groups at each position force the unknown ones.
        </p>
        <FibrationSequenceExplorer />
        <DeepDive title="Long Exact Sequence of a Fibration" accentColor="rose">
          <p>
            A <strong>fibration</strong> F &rarr; E &rarr; B is a map that looks locally
            like a product. Its great power is the <strong>long exact sequence of
            homotopy groups</strong>: an infinite chain
            &hellip; &rarr; &pi;&#8345;(F) &rarr; &pi;&#8345;(E) &rarr; &pi;&#8345;(B)
            &rarr; &pi;&#8345;&minus;₁(F) &rarr; &hellip; where exactness at each
            node lets you compute unknown groups from known ones.
          </p>
          <p>
            <strong>Key insight:</strong> The long exact sequence is the primary
            computational tool for homotopy groups. The connecting homomorphism
            &part;: &pi;&#8345;(B) &rarr; &pi;&#8345;&minus;₁(F) is the
            secret weapon &mdash; it relates groups in different dimensions and
            different spaces. The Hopf fibration&apos;s connecting map shows
            &pi;₂(S&sup2;) &cong; &pi;₁(S&sup1;) = ℤ.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Homotopy vs Homology */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Homotopy vs. Homology
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a space and compare its homotopy and homology groups side by side. Look for
          where they agree, where they split apart (the 2-sphere has &pi;&#8323; = ℤ but
          H&#8323; = 0), and where the groups are still unknown.
        </p>
        <HomotopyVsHomologyComparer />
        <DeepDive title="Homotopy vs. Homology" accentColor="rose">
          <p>
            The <strong>Hurewicz theorem</strong> says that for a simply connected space,
            the first nonvanishing homotopy and homology groups agree. But beyond that,
            they diverge dramatically. Homology is computable but coarse; homotopy is
            subtle but nearly impossible to compute.
          </p>
          <p>
            <strong>Key insight:</strong> Homotopy groups are strictly finer invariants
            than homology groups. The Hurewicz isomorphism connects them in low
            dimensions, but higher homotopy groups contain information invisible to
            homology &mdash; this is why they are so hard to compute and why they
            remain an active area of research.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-rose-50 to-pink-50 dark:from-rose-900/20 dark:to-pink-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Higher homotopy groups &pi;&#8345;(X) classify maps from spheres into X.</li>
          <li>The Hopf fibration S&sup3; &rarr; S&sup2; shows &pi;&#8323;(S&sup2;) = ℤ: twisting, not a hole.</li>
          <li>A fibration&apos;s long exact sequence computes unknown groups from known ones.</li>
          <li>Homotopy sees more than homology, and the homotopy groups of spheres are still open.</li>
        </ul>
      </section>
    </AlgebraicTopologyPageLayout>
  );
}
