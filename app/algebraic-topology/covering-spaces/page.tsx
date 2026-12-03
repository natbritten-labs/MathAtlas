'use client';

import { AlgebraicTopologyPageLayout } from '@/components/AlgebraicTopology/AlgebraicTopologyPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { CoveringSpaceUnwrapper } from '@/components/AlgebraicTopology/CoveringSpaces/CoveringSpaceUnwrapper';
import { PathLiftingVisualizer } from '@/components/AlgebraicTopology/CoveringSpaces/PathLiftingVisualizer';
import { GaloisCorrespondenceTree } from '@/components/AlgebraicTopology/CoveringSpaces/GaloisCorrespondenceTree';

export default function CoveringSpacesPage() {
  return (
    <AlgebraicTopologyPageLayout slug="covering-spaces">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Unwrapping Spaces
        </h2>
        <p className="text-foreground/80">
          Unwind a circle and you get an endless helix. Covering spaces unwrap a space layer by
          layer, and the way loops lift into the cover reveals the space&apos;s fundamental group.
        </p>
      </section>

      {/* Demo 1: Covering Space Unwrapper */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Covering Space Unwrapper
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a cover and drag the <strong>peel slider</strong> to lift it off the base circle.
          Press <strong>deck transformation</strong> to shift the helix up one level, or turn
          an n-fold cover by 1/n of a circle.
        </p>
        <CoveringSpaceUnwrapper />
        <DeepDive title="Covering Space Unwrapper" accentColor="rose">
          <p>
            A <strong>covering space</strong> is a space that maps onto another space by
            &ldquo;evenly covering&rdquo; it &mdash; locally the map looks like stacking
            identical copies, but globally the covering space may have a very different shape.
            The classic example: the real line ℝ wraps helically over the circle S&sup1;,
            unwinding it into something simply connected.
          </p>
          <p>
            Covering spaces are intimately connected to the <strong>fundamental group</strong>.
            Paths in the base space <em>lift</em> uniquely to the cover, and whether a loop
            lifts to a loop or an open path tells you everything about &pi;₁. The
            crowning result is the <strong>Galois correspondence</strong>: there is a bijection
            between covering spaces and subgroups of the fundamental group, paralleling the
            classical correspondence in field theory.
          </p>
          <p>
            <strong>Key insight:</strong> The deck transformations of a covering form a group
            that acts freely on each fiber. For the universal cover ℝ &rarr; S&sup1;, the
            deck group is ℤ (integer shifts of the helix). For the n-fold cover, it is
            ℤ/nℤ (rotations by multiples of 2&pi;/n). This group is isomorphic to
            &pi;₁(base) / p&#8346;(&pi;₁(cover)).
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Path Lifting */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Path Lifting
        </h2>
        <p className="text-foreground/80 mb-4">
          Click points on the base circle to draw a path and watch it lift to the helix, or
          load a preset. A loop that doesn&apos;t wind around comes back to its start upstairs;
          a loop that goes once around ends on the next level up.
        </p>
        <PathLiftingVisualizer />
        <DeepDive title="Path Lifting" accentColor="rose">
          <p>
            Every path in the base space lifts uniquely to the covering space once you fix
            a starting point.
          </p>
          <p>
            <strong>Key insight:</strong> A loop in the base lifts to a loop in the cover if
            and only if it represents an element of the subgroup p&#8346;(&pi;₁(cover))
            &le; &pi;₁(base). For the universal cover, only contractible loops lift to
            loops &mdash; because &pi;₁(ℝ) is trivial. This is how covering spaces
            &ldquo;detect&rdquo; the fundamental group.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Galois Correspondence */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Galois Correspondence
        </h2>
        <p className="text-foreground/80 mb-4">
          Click a subgroup of ℤ in the lattice to see the covering of the circle that
          matches it. Notice the order flips: bigger subgroups give smaller covers.
        </p>
        <GaloisCorrespondenceTree />
        <DeepDive title="The Galois Correspondence" accentColor="rose">
          <p>
            The classification theorem for covering spaces establishes a lattice-reversing
            bijection: <strong>subgroups of &pi;₁</strong> correspond to covering spaces,
            with bigger subgroups giving smaller (more folded) covers.
          </p>
          <p>
            <strong>Key insight:</strong> The trivial subgroup &#123;0&#125; corresponds to the
            universal cover ℝ, which is the &ldquo;largest&rdquo; covering space. The
            whole group ℤ corresponds to the identity cover. Subgroups nℤ of index n
            give exactly the n-fold covers. This mirrors the Galois correspondence between
            subgroups and intermediate field extensions.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-rose-50 to-pink-50 dark:from-rose-900/20 dark:to-pink-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>A covering space looks like stacked copies up close but can unwrap the space globally.</li>
          <li>Paths lift uniquely; a loop lifts to a loop only if it lies in the cover&apos;s subgroup.</li>
          <li>Deck transformations are the symmetries of a cover, and they form a group.</li>
          <li>Covers match subgroups of &pi;&#8321;: the bigger the subgroup, the smaller the cover.</li>
        </ul>
      </section>
    </AlgebraicTopologyPageLayout>
  );
}
