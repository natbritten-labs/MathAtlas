'use client';

import { AlgebraicTopologyPageLayout } from '@/components/AlgebraicTopology/AlgebraicTopologyPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { CycleVsBoundaryExplorer } from '@/components/AlgebraicTopology/Homology/CycleVsBoundaryExplorer';
import { HomologyGallery } from '@/components/AlgebraicTopology/Homology/HomologyGallery';
import { MayerVietorisCalculator } from '@/components/AlgebraicTopology/Homology/MayerVietorisCalculator';

export default function HomologyPage() {
  return (
    <AlgebraicTopologyPageLayout slug="homology">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Detecting Holes Algebraically
        </h2>
        <p className="text-foreground/80">
          A loop that closes up but fills nothing marks a hole. Homology turns that idea into
          algebra and counts the holes of a space in every dimension.
        </p>
      </section>

      {/* Demo 1: Cycle vs Boundary Explorer */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Cycles vs. Boundaries on the Torus
        </h2>
        <p className="text-foreground/80 mb-4">
          Click edges on the torus (a square with opposite edges glued) to build a chain, or
          try the presets. Draw a horizontal loop, a vertical loop, and the outline of one
          triangle, and see which ones count as holes.
        </p>
        <CycleVsBoundaryExplorer />
        <DeepDive title="Cycles vs. Boundaries on the Torus" accentColor="rose">
          <p>
            <strong>Homology</strong> assigns to each topological space a sequence of abelian
            groups H&#8320;, H&#8321;, H&#8322;, &hellip; that count its &ldquo;holes&rdquo; in
            each dimension. The idea is beautifully simple: a <strong>cycle</strong> is a chain
            with zero boundary (a loop that closes up), and a <strong>boundary</strong> is a cycle
            that bounds something (a loop that can be filled in). Homology is the quotient &mdash;
            cycles modulo boundaries.
          </p>
          <p>
            If a cycle is not a boundary, it detects a genuine hole in the space. The rank of
            H&#8342; counts the number of independent n-dimensional holes: H&#8320; counts
            connected components, H&#8321; counts loops, H&#8322; counts enclosed voids, and so on.
            These invariants are computable, powerful, and form the backbone of algebraic topology.
          </p>
          <p>
            <strong>Key insight:</strong> The torus has two independent nontrivial cycles &mdash;
            the horizontal a-cycle and the vertical b-cycle. These generate
            H&#8321;(T&sup2;) &cong; ℤ &oplus; ℤ. The boundary of any triangle is a cycle,
            but it bounds the triangle itself, so it represents zero in homology.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Homology Gallery */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Gallery of Homology Groups
        </h2>
        <p className="text-foreground/80 mb-4">
          Step through the spaces and compare their homology groups. Glowing loops mark
          H&#8321; generators and shaded regions mark H&#8322;; look at how the torus and the
          Klein bottle differ.
        </p>
        <HomologyGallery />
        <DeepDive title="Gallery of Homology Groups" accentColor="rose">
          <p>
            <strong>Key insight:</strong> Homology is a topological invariant &mdash; if two spaces
            have different homology groups, they cannot be homeomorphic. For example, the torus
            (H&#8321; &cong; ℤ&sup2;) and the Klein bottle
            (H&#8321; &cong; ℤ &oplus; ℤ/2ℤ) are distinguished by torsion in
            H&#8321;, reflecting the Klein bottle&apos;s non-orientability.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Mayer-Vietoris Calculator */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Mayer-Vietoris Sequence
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a space split into two overlapping pieces, then step through the exact sequence
          and watch each map pin down the next group until the answer drops out.
        </p>
        <MayerVietorisCalculator />
        <DeepDive title="Mayer-Vietoris Sequence" accentColor="rose">
          <p>
            The <strong>Mayer-Vietoris sequence</strong> is the workhorse for computing homology.
            If a space X = U &cup; V, the sequence relates the homology of X to the homology of U,
            V, and their intersection.
          </p>
          <p>
            <strong>Key insight:</strong> Exactness means that at each position in the sequence,
            the image of the incoming map equals the kernel of the outgoing map. This powerful
            constraint lets you deduce unknown groups from known ones &mdash; like solving a
            system of algebraic equations. The connecting homomorphism &part; is the key map that
            links different dimensions.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-rose-50 to-pink-50 dark:from-rose-900/20 dark:to-pink-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Homology groups H&#8342; count holes in each dimension: components, loops, voids.</li>
          <li>A cycle that bounds nothing is a hole; homology is cycles modulo boundaries.</li>
          <li>Spaces with different homology groups cannot be homeomorphic.</li>
          <li>Mayer-Vietoris builds a space&apos;s homology from simpler overlapping pieces.</li>
        </ul>
      </section>
    </AlgebraicTopologyPageLayout>
  );
}
