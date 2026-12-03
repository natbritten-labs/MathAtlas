import type { Metadata } from 'next';
import { TopologyPageLayout } from '@/components/Topology/TopologyPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { CrossingNumberCalculator } from '@/components/Topology/CrossingNumberCalculator';
import { TricolorabilityChecker } from '@/components/Topology/TricolorabilityChecker';
import { UnknottingNumberExplorer } from '@/components/Topology/UnknottingNumberExplorer';
import { KnotSignatureCalculator } from '@/components/Topology/KnotSignatureCalculator';

export const metadata: Metadata = {
  title: 'Basic Invariants | Topology & Knot Theory',
  description:
    'Explore fundamental knot invariants: crossing number, tricolorability, unknotting number, and signature.',
};

export default function BasicInvariantsPage() {
  return (
    <TopologyPageLayout slug="basic-invariants">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Knot Invariants
        </h2>
        <p className="text-foreground/80">
          How do you prove two knots are different? Find a number that never changes when you
          redraw a knot, then show the two knots disagree on it.
        </p>
      </section>

      {/* Demo 1: Crossing Number Calculator */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Crossing Number Calculator
        </h2>
        <p className="text-foreground/80 mb-4">
          Select a knot to see its crossing number, the fewest crossings any drawing of it can
          have.
        </p>
        <CrossingNumberCalculator />
        <DeepDive title="Crossing Number Calculator" accentColor="purple">
          <p>
            A <strong>knot invariant</strong> is a property that remains unchanged under ambient
            isotopy -- if two knots are equivalent, they must have the same invariant values.
            Invariants are the primary tool for distinguishing knots and proving two knots are
            different.
          </p>
          <p>
            This module covers four fundamental knot invariants: the <strong>crossing number</strong>{' '}
            (minimum crossings in any diagram), <strong>tricolorability</strong> (a simple but powerful
            coloring property), <strong>unknotting number</strong> (minimum crossing changes to unknot),
            and the <strong>signature</strong> (an integer derived from the Seifert matrix). Together,
            these give us powerful tools for understanding and classifying knots.
          </p>
          <p>
            The crossing number is the minimum number of crossings in any diagram of a knot.
            It is a fundamental topological invariant -- no matter how you deform the knot,
            you cannot reduce the crossing count below this minimum.
          </p>
          <p>
            <strong>Key insight:</strong> If two knots have different crossing numbers, they
            cannot be equivalent. However, computing the crossing number is surprisingly
            difficult -- for many knots, we still do not know if their minimal diagrams have
            been found.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Tricolorability Checker */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Tricolorability Checker
        </h2>
        <p className="text-foreground/80 mb-4">
          Select a knot and look for a coloring with three colors where every crossing shows all
          three colors or just one. The trefoil has one; the unknot does not.
        </p>
        <TricolorabilityChecker />
        <DeepDive title="Tricolorability Checker" accentColor="purple">
          <p>
            A knot is tricolorable if you can color each strand with one of three colors such
            that at each crossing, either all three colors meet or only one color is present.
            This simple rule creates a powerful knot invariant.
          </p>
          <p>
            <strong>Key insight:</strong> Since the unknot is not tricolorable but the trefoil
            is, we can prove that the trefoil is knotted. Tricolorability is preserved under the
            Reidemeister moves, making it a true knot invariant.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Unknotting Number Explorer */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Unknotting Number Explorer
        </h2>
        <p className="text-foreground/80 mb-4">
          Select a knot and see how few crossing changes untie it. The stevedore knot has 6
          crossings but needs only 1 change.
        </p>
        <UnknottingNumberExplorer />
        <DeepDive title="Unknotting Number Explorer" accentColor="purple">
          <p>
            The unknotting number is the minimum number of crossing changes needed to transform
            a knot into the unknot. A crossing change switches an over-crossing to an
            under-crossing or vice versa.
          </p>
          <p>
            <strong>Key insight:</strong> The unknotting number can be much smaller than the
            crossing number. The stevedore knot has 6 crossings but unknotting number 1 -- you
            only need to change one crossing to unknot it. Computing exact unknotting numbers
            remains an active area of research.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Knot Signature Calculator */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Knot Signature Calculator
        </h2>
        <p className="text-foreground/80 mb-4">
          Select a knot to see its signature. Compare a knot with its mirror image: their
          signatures have opposite signs.
        </p>
        <KnotSignatureCalculator />
        <DeepDive title="Knot Signature Calculator" accentColor="purple">
          <p>
            The signature is an integer-valued knot invariant derived from the Seifert matrix.
            It can distinguish knots and detect chirality -- mirror images have opposite signatures.
          </p>
          <p>
            <strong>Key insight:</strong> The signature is always an even integer. If a knot
            has nonzero signature, it is chiral (not equivalent to its mirror image). The
            signature is also additive under connected sum, making it a powerful algebraic
            invariant.
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <section className="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>The crossing number is fundamental but hard to compute.</li>
          <li>Tricolorability proves the trefoil is knotted.</li>
          <li>The unknotting number can be much smaller than the crossing number.</li>
          <li>A nonzero signature shows a knot differs from its mirror image.</li>
        </ul>
      </section>
    </TopologyPageLayout>
  );
}
