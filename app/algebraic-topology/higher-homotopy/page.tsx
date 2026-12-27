import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { AlgebraicTopologyPageLayout } from '@/components/AlgebraicTopology/AlgebraicTopologyPageLayout';
import { DemoSection, LINK, Prose } from '@/components/ConvexityAndPolytopes/shared/DemoSection';
import { HopfHandDemo } from '@/components/AlgebraicTopology/Higher/HopfHandDemo';
import { SwapBlocksDemo } from '@/components/AlgebraicTopology/Higher/SwapBlocksDemo';
import { SweepSphereDemo } from '@/components/AlgebraicTopology/Higher/SweepSphereDemo';

export const metadata: Metadata = {
  title: 'Higher Homotopy | Algebraic Topology | MathAtlas',
  description:
    'Draw on a ball and hold what lies over it in the three-sphere, swap two maps by moving blocks, and sweep loops over a ball to find a number.',
};

export default function HigherHomotopyPage() {
  return (
    <AlgebraicTopologyPageLayout slug="higher-homotopy">
      <PageHeader title="Higher Homotopy" theme="rose">
        <p>A loop is a rubber band laid into a space. One dimension up, take a balloon. On the surface of a ball a balloon can be wrapped round, and then it is stuck. That much one expects. But in 1931 Heinz Hopf wrapped a sphere of dimension three round the ordinary sphere, where there should be nothing to be caught on, and it was stuck as well.</p>
      </PageHeader>

      <DemoSection title="Hopf’s Map in Your Hands" try="Draw on the ball below and see what lies over it. Move the two dots. Can you unlink their circles?" demo={<HopfHandDemo />} minHeight={1200}>
        <Prose>
          Over every point of the ball lies a circle, and any two of these circles are linked. The map sends the whole three-dimensional sphere to the ball, and the linking number of the curves over two points does not change when the map is bent. If the map could be shrunk to a constant one, the number would be 0. Here it is 1.
        </Prose>
        <Prose>
          Maps of other kinds have other numbers. The curves over one point may be trefoil knots or pairs of circles, and still only the linking counts. More on the circles themselves is in <ModuleLink href="/hopf-fibration">Hopf Fibration</ModuleLink>.
        </Prose>
      </DemoSection>

      <DemoSection title="Why the Order Does Not Matter" try="Drag f round g. Then try the same on the line." demo={<SwapBlocksDemo />} minHeight={950}>
        <Prose>
          Maps from a sphere of dimension <em>n</em>, up to bending with the base point held, form a group π<sub>n</sub>(X). Think of the sphere as a cube whose whole skin goes to the base point. To add two maps, put two cubes side by side. For loops the order matters. In dimension two there is room to walk round each other, and the order is gone.
        </Prose>
        <TheoremProof kind="Theorem" accent="rose" statement={<>For <em>n</em> ≥ 2 the group π<sub>n</sub>(X) is abelian.</>}>
          <p>Let <em>f</em> and <em>g</em> be maps from the cube to X that send its skin to the base point <em>o</em>. Their sum is <em>f</em> on the first half and <em>g</em> on the second. Shrink both halves to smaller blocks and send everything outside the blocks to <em>o</em>. This is a bending of the sum, since on the skin of the blocks the maps have the value <em>o</em> already.</p>
          <p>For <em>n</em> ≥ 2 two small blocks in a cube can be moved to change places without ever overlapping. At each moment, <em>f</em> on one block, <em>g</em> on the other and <em>o</em> elsewhere is a continuous map. At the end <em>g</em> is on the first half and <em>f</em> on the second. Let the blocks grow again, and this is the sum in the other order.</p>
        </TheoremProof>
        <DeepDive title="When these groups are easy, and when not" accentColor="rose">
          <p>If X is path-connected and simply connected, and H<sub>k</sub>(X) = 0 for 0 &lt; <em>k</em> &lt; <em>n</em>, with <em>n</em> ≥ 2, then π<sub>k</sub>(X) = 0 for these <em>k</em> too and π<sub>n</sub>(X) ≅ H<sub>n</sub>(X). That is Hurewicz’s theorem, and so the first group that is not zero is easy. For a sphere it gives π<sub>n</sub>(S<sup>n</sup>) = ℤ. The groups after that may be very hard, as Hopf’s map shows.</p>
          <p>A theorem of J. H. C. Whitehead says why the groups matter. Let X and Y be connected spaces made of cells. If a map X → Y gives an isomorphism on π<sub>n</sub> for every <em>n</em> ≥ 1, then it is a homotopy equivalence. There must be one map that does it for all <em>n</em>. Two spaces whose groups agree without such a map can be different, and S<sup>2</sup> × ℝP<sup>3</sup> and ℝP<sup>2</sup> × S<sup>3</sup> are an example.</p>
          <p>Together the two show: a closed simply connected manifold of dimension <em>n</em> with the homology of the sphere is homotopy equivalent to S<sup>n</sup>. Whether it is a sphere is the <ModuleLink href="/poincare-conjecture">Poincaré conjecture</ModuleLink>, now a theorem, in topological form, in every dimension.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="A Whole Turn Appears" try="Let the loop sweep over the ball. How far has the arrow turned at the end?" demo={<SweepSphereDemo />} minHeight={1050}>
        <Prose>
          Here is a way to trade a dimension for a turn. Sweep a loop once over the whole ball, from nothing to nothing. Carry an arrow round each loop. It comes back turned by the area that the loop encloses. At the end the loop is small again, but the arrow has made two full turns on the way: 4π, the area of the ball. The two is the Euler characteristic of the ball.
        </Prose>
        <Formula>… → π<sub>n</sub>(F) → π<sub>n</sub>(E) → π<sub>n</sub>(B) → π<sub>n−1</sub>(F) → …</Formula>
        <Prose>
          When a space E lies over B with the same fibre F above every point, like the arrows over the ball or the circles in Hopf’s map, the groups of the three form a long exact sequence. The number of turns is the map from π<sub>2</sub>(B) to π<sub>1</sub>(F).
        </Prose>
        <TheoremProof kind="Theorem" accent="rose" statement={<>π<sub>n</sub>(S<sup>3</sup>) ≅ π<sub>n</sub>(S<sup>2</sup>) for all <em>n</em> ≥ 3. In particular π<sub>3</sub>(S<sup>2</sup>) ≅ ℤ, generated by Hopf’s map.</>}>
          <p>The line covers the circle. A map from S<sup>n</sup> with <em>n</em> ≥ 2 lifts to a covering, as S<sup>n</sup> has no loops that can’t be shrunk. On the line everything can be shrunk. So π<sub>n</sub>(S<sup>1</sup>) = 0 for <em>n</em> ≥ 2.</p>
          <p>Hopf’s map S<sup>3</sup> → S<sup>2</sup> has fibre S<sup>1</sup>. For <em>n</em> ≥ 3 the sequence reads 0 = π<sub>n</sub>(S<sup>1</sup>) → π<sub>n</sub>(S<sup>3</sup>) → π<sub>n</sub>(S<sup>2</sup>) → π<sub>n−1</sub>(S<sup>1</sup>) = 0. By exactness the map in the middle is an isomorphism, and it is given by Hopf’s map.</p>
          <p>For <em>n</em> = 3, π<sub>3</sub>(S<sup>3</sup>) = ℤ by degree, generated by the identity. It goes to Hopf’s map itself.</p>
        </TheoremProof>
        <DeepDive title="What the sequence needs" accentColor="rose">
          <p>The sequence holds for <em>fibrations</em>, maps in which every bending of a map into B can be lifted to E once its beginning is lifted. Bundles over spaces made of cells are of this kind, and coverings are the case where the fibre is a set of separate points. For a covering the sequence says that π<sub>n</sub> is the same above and below for <em>n</em> ≥ 2.</p>
          <p>So for every closed surface other than the sphere and the projective plane, all π<sub>n</sub> with <em>n</em> ≥ 2 are 0, because the <Link href="/algebraic-topology/the-universal-cover" className={LINK}>universal covering</Link> is a plane.</p>
          <p>The Hopf invariant of the map given by z<sub>1</sub><sup>p</sup> and z<sub>2</sub><sup>q</sup> is <em>pq</em>. The map is Hopf’s own after a map of S<sup>3</sup> to itself of degree <em>pq</em>, and that is one way to see it.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>Maps from spheres, up to bending, form groups. From dimension two on these are abelian.</li>
          <li>Hopf’s map from the three-dimensional sphere to the ordinary one can’t be shrunk, and linking proves it.</li>
          <li>A long exact sequence ties together the groups of a fibre, a total space and a base.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">See also: <ModuleLink href="/hopf-fibration/linked-circles">Linked Circles</ModuleLink> for Hopf’s map in detail, <ModuleLink href="/homotopy-type-theory/the-sphere-table">The Sphere Table</ModuleLink> for the same groups in a language made for them, and <Link href="/algebraic-topology/homotopy-groups-of-spheres" className={LINK}>Homotopy Groups of Spheres</Link> for what comes next.</p>
      </SummaryCard>
    </AlgebraicTopologyPageLayout>
  );
}
