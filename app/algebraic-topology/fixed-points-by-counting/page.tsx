import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { AlgebraicTopologyPageLayout } from '@/components/AlgebraicTopology/AlgebraicTopologyPageLayout';
import { DemoSection, LINK, Prose } from '@/components/ConvexityAndPolytopes/shared/DemoSection';
import { CountingPointsDemo } from '@/components/AlgebraicTopology/Fixed/CountingPointsDemo';
import { TorusMapDemo } from '@/components/AlgebraicTopology/Fixed/TorusMapDemo';
import { TraceTwoWaysDemo } from '@/components/AlgebraicTopology/Fixed/TraceTwoWaysDemo';

export const metadata: Metadata = {
  title: 'Fixed Points by Counting | Algebraic Topology | MathAtlas',
  description:
    'Move a torus and count the points that stay, compare traces on cells and on homology, and predict the points of a curve over a finite field.',
};

export default function FixedPointsByCountingPage() {
  return (
    <AlgebraicTopologyPageLayout slug="fixed-points-by-counting">
      <PageHeader title="Fixed Points by Counting" theme="rose">
        <p>Crumple a map of the town and drop it somewhere in the town. One point of the map lies exactly on the place that it shows. How can one be sure, without looking for it? There is a number that knows. It can be worked out from the holes alone, and if it is not zero, some point must stay where it is.</p>
      </PageHeader>

      <DemoSection title="What Stays on a Torus?" try="Change the four numbers and slide the shift. The points that stay move about. Can you get rid of them?" demo={<TorusMapDemo />} minHeight={950}>
        <Prose>
          Four whole numbers in a square make a map of the torus to itself: it stretches, turns and wraps the torus round itself. Some points come back to where they were. The number of them, counted with signs, depends only on the four numbers. Shifting the whole picture moves the points and leaves the count alone.
        </Prose>
        <Formula>L(<em>f</em>) = Σ<sub>k</sub> (−1)<sup>k</sup> trace(<em>f</em> on H<sub>k</sub>(X; ℚ))</Formula>
        <Prose>
          The <em>trace</em> is the sum of the numbers on the diagonal of a matrix. For the torus there are three terms: 1 for the single piece, minus the trace of the four numbers, plus their determinant. For the famous cat map with rows 2 1 and 1 1, that is 1 − 3 + 1 = −1. One point stays, and it counts as −1.
        </Prose>
      </DemoSection>

      <DemoSection title="Two Ways to the Same Sum" try="Choose a symmetry, or send corners elsewhere by hand. Compare the two rows of traces." demo={<TraceTwoWaysDemo />} minHeight={1050}>
        <Prose>
          Why should holes know about points that stay? If a map sends corners to corners and edges to edges, look at its action on the cells themselves. A cell that is sent somewhere else contributes nothing to the trace. So if nothing stays, all these traces are zero. And the alternating sum of the traces is the same on cells as on homology.
        </Prose>
        <TheoremProof kind="Theorem" name="Lefschetz fixed point theorem" accent="rose" statement={<>Let X be a space that can be cut into finitely many simplices, and let <em>f</em> : X → X be continuous. If L(<em>f</em>) is not zero, then <em>f</em>(<em>x</em>) = <em>x</em> for some point <em>x</em>.</>}>
          <p><em>Traces.</em> Let <em>f</em> act on a finite chain complex of vector spaces. The cycles Z<sub>k</sub> sit in C<sub>k</sub>, and C<sub>k</sub>/Z<sub>k</sub> is the same as the space of boundaries B<sub>k−1</sub> by way of ∂. Also H<sub>k</sub> = Z<sub>k</sub>/B<sub>k</sub>. Traces add up over a subspace and its quotient, so tr C<sub>k</sub> = tr B<sub>k−1</sub> + tr B<sub>k</sub> + tr H<sub>k</sub>. In the alternating sum the terms with B cancel in pairs. This is Hopf’s trace formula.</p>
          <p><em>Points.</em> Suppose that nothing stays. The space is compact, so every point is moved by at least some fixed distance. Cut X into simplices much smaller than that. Then <em>f</em> can be bent a little into a map that sends simplices of a still finer cutting into simplices, and even then every small simplex lands away from itself. So all traces on chains are zero. By the formula, L(<em>f</em>) = 0. Bending did not change the action on homology.</p>
        </TheoremProof>
        <DeepDive title="Brouwer’s theorem, in every dimension" accentColor="rose">
          <p>A ball of any dimension <em>n</em> can be shrunk to a point, so its only homology is H<sub>0</sub> = ℚ, on which every map acts as 1. So L(<em>f</em>) = 1 for every continuous map from the ball to itself, and it must leave a point in place. That is Brouwer’s fixed point theorem. The same works for every space of this kind with the rational homology of a point, such as the projective plane.</p>
          <p>There is also a proof from homology without traces. If <em>f</em> left no point of the ball in place, draw the ray from <em>f</em>(<em>x</em>) through <em>x</em> until it hits the skin. This would give a map from the ball to the sphere S<sup>n−1</sup> which leaves every point of the sphere in place. On H<sub>n−1</sub> (for <em>n</em> ≥ 2) the identity of ℤ would then pass through the group of the ball, which is 0. That can’t be. For pictures in the plane see <ModuleLink href="/topology/fixed-points">Fixed Points</ModuleLink>.</p>
          <p>If <em>f</em> can be bent into the identity, then L(<em>f</em>) = χ(X). So a flow on a sphere of even dimension always has a point at rest, which is the hairy ball theorem once more.</p>
        </DeepDive>
        <DeepDive title="Counting each point properly" accentColor="rose">
          <p>For a smooth map of a closed manifold whose fixed points are separate and not degenerate, more is true: L(<em>f</em>) is the sum of their signs, where the sign at a point is that of det(I − D<em>f</em>). On the torus, I − D<em>f</em> is the same matrix everywhere, so all signs agree, and the number of fixed points is |det(I − M)| whenever that is not zero.</p>
          <p>The theorem is no help in the other direction. L(<em>f</em>) = 0 does not say that <em>f</em> can be freed of fixed points. On a circle it does, and on simply connected closed manifolds of dimension at least three it does. For surfaces there is a finer count by Jakob Nielsen, and Boju Jiang showed in the 1980s that even this one can fall short of the true minimum there.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Points of a Curve" try="Change the curve and the prime. One count on the small field forecasts all the others." demo={<CountingPointsDemo />} minHeight={950}>
        <Prose>
          The most daring use is in number theory. Take the equation <em>y</em><sup>2</sup> = <em>x</em><sup>3</sup> + <em>ax</em> + <em>b</em> and count its solutions in a finite field with <em>p</em> elements, then in the larger fields with <em>p</em><sup>2</sup>, <em>p</em><sup>3</sup>, … elements. Over the large fields lies one map, “raise everything to the power <em>p</em>”, and the solutions in the small field are exactly the points that it leaves in place.
        </Prose>
        <Formula>number of points over 𝔽<sub>q</sub> with <em>q</em> = <em>p</em><sup>k</sup>: 1 − (α<sup>k</sup> + β<sup>k</sup>) + <em>p</em><sup>k</sup>, where αβ = <em>p</em></Formula>
        <Prose>
          This is the fixed point formula of a torus: 1, minus a trace, plus a determinant. The first count gives α + β, and all others follow. Yet there is no torus in sight, only finitely many dots. André Weil saw in 1949 that a homology theory for such equations would explain a whole series of patterns in the counts. More is in <ModuleLink href="/algebraic-geometry/counting-over-finite-fields">Counting over Finite Fields</ModuleLink>.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>The alternating sum of traces on homology is a number that bending cannot change.</li>
          <li>If it is not zero, every map in that class leaves some point in place.</li>
          <li>The same formula counts solutions of equations over finite fields.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">See also: <ModuleLink href="/topology/fixed-points">Fixed Points</ModuleLink> for discs, games and fair division, <Link href="/algebraic-topology/maps-have-degrees" className={LINK}>Maps Have Degrees</Link> for fields of vectors, and <ModuleLink href="/linear-algebra">Linear Algebra</ModuleLink> for trace and determinant.</p>
      </SummaryCard>
    </AlgebraicTopologyPageLayout>
  );
}
