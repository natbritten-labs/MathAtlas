import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { AlgebraicTopologyPageLayout } from '@/components/AlgebraicTopology/AlgebraicTopologyPageLayout';
import { DemoSection, LINK, Prose } from '@/components/ConvexityAndPolytopes/shared/DemoSection';
import { CombThreeSphereDemo } from '@/components/AlgebraicTopology/Spheres/CombThreeSphereDemo';
import { RibbonLoopsDemo } from '@/components/AlgebraicTopology/Spheres/RibbonLoopsDemo';
import { StableStemsDemo } from '@/components/AlgebraicTopology/Spheres/StableStemsDemo';

export const metadata: Metadata = {
  title: 'Homotopy Groups of Spheres | Algebraic Topology | MathAtlas',
  description:
    'Walk along the skyline of the known homotopy groups of spheres, link and twist ribbons to read a class, and comb the three-sphere in three directions.',
};

export default function HomotopyGroupsOfSpheresPage() {
  return (
    <AlgebraicTopologyPageLayout slug="homotopy-groups-of-spheres">
      <PageHeader title="Homotopy Groups of Spheres" theme="rose">
        <p>In how many really different ways can one sphere be wrapped round another? It sounds like the simplest question of all. If both spheres are large and the first is one dimension larger, there are 2 ways. For two dimensions more there are 2 again, then 24, 1, 1, 2, 240, 4, 8, 6, 504. Nobody knows the rule.</p>
      </PageHeader>

      <DemoSection title="The Known World" try="Tap a tower to read its group. Then change to the table and find where the rows stop changing." demo={<StableStemsDemo />} minHeight={1200}>
        <Prose>
          The group π<sub>n+k</sub>(S<sup>n</sup>) holds the maps from a sphere to one that is <em>k</em> dimensions smaller. For <em>k</em> &lt; 0 there is nothing: such a map can be bent to miss a point, and then it slips off. For <em>k</em> = 0 there is the degree. For <em>k</em> &gt; 0 the zoo begins. Go along a row, making both spheres larger, and after a while the group stays the same. That last group is the <em>stable stem</em> of <em>k</em>.
        </Prose>
        <Formula>π<sub>n+k</sub>(S<sup>n</sup>) ≅ π<sub>n+k+1</sub>(S<sup>n+1</sup>) whenever <em>n</em> &gt; <em>k</em> + 1</Formula>
        <Prose>
          This is a theorem of Hans Freudenthal from 1937. Jean-Pierre Serre showed in the early 1950s that nearly all of these groups are finite. The infinite ones are π<sub>n</sub>(S<sup>n</sup>) and, for even <em>n</em>, π<sub>2n−1</sub>(S<sup>n</sup>), and no others.
        </Prose>
        <DeepDive title="What is known, as of 26 December 2026" accentColor="rose">
          <p>The tables rest on more than seventy years of work: Hiroshi Toda’s book of 1962 for the first dimensions, Douglas Ravenel’s for the primes 3 and 5, and for the prime 2 the computer-assisted work of Daniel Isaksen, Guozhen Wang and Zhouli Xu, published in 2023, which reaches about stem 90. For unstable groups, Jake Baer described automated proofs that bound the orders of their 2-parts through the unstable 50-stem in a preprint of September 2026.</p>
          <p><em>Proved.</em> In 2009 Michael Hill, Michael Hopkins and Douglas Ravenel announced that framed manifolds of Kervaire invariant one exist at most in dimensions 2, 6, 14, 30, 62 and 126. The proof was published in 2016. The first five were known to occur.</p>
          <p><em>Claimed, in a preprint.</em> For dimension 126, Weinan Lin, Guozhen Wang and Zhouli Xu gave a proof in December 2024 that such a manifold exists, with large computer calculations. Later work uses it. We found no record of its publication in a journal.</p>
          <p><em>Refuted, in a preprint.</em> Ravenel’s telescope conjecture of the late 1970s would have made a large part of the groups computable. Robert Burklund, Jeremy Hahn, Ishan Levy and Tomer Schlank presented counterexamples in 2023, for which they received a Clay Research Award. So there is more in the stable stems than hoped.</p>
          <p><em>Checked by computer.</em> A preprint of August 2026 by Daniel Carranza, Chunyi Liu, Emily Riehl and Egbert Rijke reports that a language model wrote a complete formal proof of π<sub>3</sub>(S<sup>2</sup>) = ℤ in the proof assistant Agda, which Agda then checked.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Ribbons That Stand for Maps" try="Twist, link and unlink the ribbons. Then give them one more dimension." demo={<RibbonLoopsDemo />} minHeight={1050}>
        <Prose>
          Lev Pontryagin found a way to see these groups. Take a map from S<sup>n+k</sup> to S<sup>n</sup> and look at all points that land on one ordinary point. They form a closed manifold of dimension <em>k</em>, and it comes with a framing: directions beside it that tell where the neighbouring points land. For <em>k</em> = 0 these are dots with signs, and we count them. For <em>k</em> = 1 they are loops with a second edge, which is a ribbon.
        </Prose>
        <TheoremProof kind="Theorem" name="Pontryagin" accent="rose" statement={<>The elements of π<sub>n+k</sub>(S<sup>n</sup>) correspond to closed framed manifolds of dimension <em>k</em> in ℝ<sup>n+k</sup>, where two count as equal when together they are the framed rim of a manifold of dimension <em>k</em> + 1 in ℝ<sup>n+k</sup> × [0, 1].</>}>
          <p><em>From maps to manifolds.</em> Bend the map to a smooth one. By Sard’s theorem almost every point is ordinary, meaning that the map has full rank wherever it lands there. The points above it then form a manifold of dimension <em>k</em>, and the <em>n</em> directions at the point below pull back to a frame. Bending the map gives such a manifold in the product with [0, 1], whose two ends belong to the two maps.</p>
          <p><em>And back.</em> Given a framed manifold, thicken it a little. The frame says for each point beside it which point of a ball of dimension <em>n</em> it corresponds to. Send the thick manifold to the ball in this way and all the rest to ∞, the skin of the ball squeezed to one point. This is a continuous map to S<sup>n</sup>, and the manifold is what lies above the middle. That the two ways are inverse to each other is checked by the same thickening.</p>
        </TheoremProof>
        <Prose>
          For loops in space the class is the total twist: the twists of each ribbon plus twice the linking. That is π<sub>3</sub>(S<sup>2</sup>) = ℤ. With one dimension more, only odd or even is left. That is why π<sub>4</sub>(S<sup>3</sup>), π<sub>5</sub>(S<sup>4</sup>) and all that follow in that row have two elements.
        </Prose>
      </DemoSection>

      <DemoSection title="Combing Spheres in Many Directions" try="Look at the three fields on the sphere of dimension three. Then tap a dimension: how many are possible there?" demo={<CombThreeSphereDemo />} minHeight={1050}>
        <Prose>
          The tall towers come from rotations. A family of rotations of space, one for each point of a sphere, can be turned into a map of spheres. What arises like that is called the image of J, and John Frank Adams worked out its size. On the way he answered another old question: in how many independent directions can a sphere be combed at once?
        </Prose>
        <DeepDive title="Vector fields and Adams’ number" accentColor="rose">
          <p>Write <em>n</em> + 1 = 2<sup>4a+b</sup> · <em>c</em>, where <em>c</em> is odd and <em>b</em> is 0, 1, 2 or 3. Then S<sup>n</sup> has exactly 2<sup>b</sup> + 8<em>a</em> − 1 fields of tangent vectors that are independent at every point. That at least so many exist follows from algebra by Johann Radon and Adolf Hurwitz, in work of the early 1920s. That there are no more is the theorem of Adams of 1962.</p>
          <p>For <em>n</em> = 1, 3, 7 the number is <em>n</em>. Unit complex numbers, quaternions and octonions give the fields by multiplication. That only dimensions 1, 2, 4 and 8 have a multiplication without divisors of zero was settled a few years earlier, by Michel Kervaire and, independently, by Raoul Bott and John Milnor, in 1958. See <ModuleLink href="/number-systems/why-it-stops-at-eight">Why It Stops at Eight</ModuleLink>.</p>
          <p>The towers in stems 3, 7, 11, 15, … have a cyclic part whose order is the denominator of B<sub>2m</sub>/4<em>m</em>, for the stem 4<em>m</em> − 1, where B<sub>2m</sub> is a Bernoulli number. For <em>m</em> = 1, 2, 3 this gives 24, 240 and 504.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>Spheres can be wrapped round smaller spheres in unexpected ways. Nearly all of these groups are finite, and no general rule is known.</li>
          <li>Along each row the groups settle down once the spheres are large enough.</li>
          <li>Each class can be seen as a manifold with a framing: dots, ribbons, and on from there.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">See also: <Link href="/algebraic-topology/higher-homotopy" className={LINK}>Higher Homotopy</Link> for the first surprising map, <ModuleLink href="/homotopy-type-theory/the-sphere-table">The Sphere Table</ModuleLink> for proofs in type theory, and <Link href="/algebraic-topology/maps-have-degrees" className={LINK}>Maps Have Degrees</Link> for the simplest case.</p>
      </SummaryCard>
    </AlgebraicTopologyPageLayout>
  );
}
