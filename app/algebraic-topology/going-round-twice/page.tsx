import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { AlgebraicTopologyPageLayout } from '@/components/AlgebraicTopology/AlgebraicTopologyPageLayout';
import { DemoSection, LINK, Prose } from '@/components/ConvexityAndPolytopes/shared/DemoSection';
import { BeltDemo } from '@/components/AlgebraicTopology/Twice/BeltDemo';
import { OrientEverythingDemo } from '@/components/AlgebraicTopology/Twice/OrientEverythingDemo';
import { ProjectiveLoopDemo } from '@/components/AlgebraicTopology/Twice/ProjectiveLoopDemo';

export const metadata: Metadata = {
  title: 'Going Round Twice | Algebraic Topology | MathAtlas',
  description:
    'Pull a loop tight on the projective plane and see it stay, double it and see it slip off. Untwist a belt, and find the seam no one-sided surface can lose.',
};

export default function GoingRoundTwicePage() {
  return (
    <AlgebraicTopologyPageLayout slug="going-round-twice">
      <PageHeader title="Going Round Twice" theme="rose">
        <p>Lay a heavy book on the end of a belt and twist the belt once round. However you pass the belt over and under the book, the twist stays. Now twist it a second time in the same direction. That should be worse. But this time you can get rid of it all, without ever turning the book. What kind of thing is there once, and gone when it is there twice?</p>
      </PageHeader>

      <DemoSection title="The Loop That Lets Go" try="Let the rubber band pull tight. Then run the loop twice, and give it a kick." demo={<ProjectiveLoopDemo />} minHeight={1100}>
        <Prose>
          Take a ball and declare opposite points to be the same point. The result is the <em>projective plane</em>. A path from a point to its opposite is then a loop. Pull it tight and it lies along half of a great circle, and there it stays. Run it twice, and on the ball it is a whole closed curve. A rubber band round a ball has nothing to hold on to, and off it goes.
        </Prose>
        <TheoremProof kind="Theorem" accent="rose" statement="The group of loops of the projective plane has exactly two elements.">
          <p>The sphere covers the projective plane with two sheets: above each point lie two opposite points. Lift a loop from the point <em>x</em>. It ends at <em>x</em> or at −<em>x</em>, and which of the two does not change when the loop is bent.</p>
          <p>Both happen, since a path on the sphere from <em>x</em> to −<em>x</em> goes down to a loop. If two loops have lifts with the same end, the two lifts together form a closed curve on the sphere. Every closed curve on the sphere can be shrunk, so one lift can be bent into the other, and hence one loop into the other. So there are just two classes. The one that ends at −<em>x</em>, run twice, ends at <em>x</em> and is trivial.</p>
        </TheoremProof>
      </DemoSection>

      <DemoSection title="The Belt" try="Move the slider with one full twist and with two. The second picture shows the path of turns." demo={<BeltDemo />} minHeight={950}>
        <Prose>
          Every turn of space has an axis and an angle up to 180°. So put the turns in a ball: the direction from the middle is the axis and the distance is the angle. On the skin of the ball, a half turn about an axis and a half turn about the opposite axis are the same, so opposite points of the skin are one point. That is the projective space of dimension three.
        </Prose>
        <Prose>
          Walk along a belt and note how it is turned at each place. This is a path in the space of turns. One full twist is a path from the middle out to the skin and in again from the other side: a loop that can’t be shrunk. Two of them can. The electron has the same habit. Its state changes sign when it is turned once, and comes back when it is turned twice.
        </Prose>
        <DeepDive title="Turns as quaternions" accentColor="rose">
          <p>A quaternion <em>q</em> of length one turns space by <em>v</em> ↦ <em>qvq</em><sup>−1</sup>, where <em>v</em> is a vector written with <em>i</em>, <em>j</em>, <em>k</em>. The quaternions <em>q</em> and −<em>q</em> give the same turn, and no others do. So the unit quaternions, a sphere of dimension three, cover the group of turns SO(3) with two sheets. That sphere has no loops which can’t be shrunk, and so π<sub>1</sub>(SO(3)) = ℤ/2. For the belt with two twists, the path upstairs is closed, and the slider shrinks it over the sphere. See <ModuleLink href="/number-systems/numbers-that-turn-space">Numbers That Turn Space</ModuleLink>.</p>
          <p>In four dimensions and more the same happens: π<sub>1</sub>(SO(<em>n</em>)) = ℤ/2 for every <em>n</em> ≥ 3. In the plane it does not. There the turns form a circle, and twists of a belt that may not leave a tabletop add up for ever.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="A Seam That Never Closes" try="Turn triangles round to make neighbours agree. Try it on the torus first, then on the others." demo={<OrientEverythingDemo />} minHeight={900}>
        <Prose>
          Homology has the same effect. Paint a whole closed surface with triangles that all turn the same way, and every edge cancels. On a one-sided surface that can’t be done. A seam is left where neighbours disagree, and there the two edges add up instead of cancelling.
        </Prose>
        <Formula>∂(all triangles) = 2 · seam</Formula>
        <Prose>
          So twice the seam is a rim, while the seam alone is not. In H<sub>1</sub> of the projective plane and of the Klein bottle it gives an element of order two. Such elements of finite order are called <em>torsion</em>. Count with fractions, and they vanish without a trace, because half of a rim would be a rim.
        </Prose>
        <DeepDive title="Torsion and orientation" accentColor="rose">
          <p>Let M be a closed connected manifold of dimension <em>n</em>, cut into simplices. Every simplex of dimension <em>n</em> − 1 lies in exactly two of dimension <em>n</em>. A cycle of dimension <em>n</em> must give the two the same weight up to sign, so it is known from one of its weights. Hence H<sub>n</sub>(M) is ℤ or 0. It is ℤ if all simplices can be oriented so that they agree, and M is then called <em>orientable</em>.</p>
          <p>If not, take all simplices with some orientation. The boundary is twice a chain, as in the demo, and that chain is a cycle which is no rim. One finds that the torsion of H<sub>n−1</sub>(M) is ℤ/2 in this case, and 0 if M is orientable. Counting modulo 2 makes the signs disappear, and then every closed connected M has H<sub>n</sub>(M; ℤ/2) = ℤ/2.</p>
          <p>Torsion of any order occurs. The lens space L(<em>p</em>, 1) has H<sub>1</sub> = ℤ/<em>p</em>, and every finite abelian group is the H<sub>1</sub> of some closed three-dimensional manifold.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>On the projective plane one loop can’t be shrunk, and the same loop run twice can.</li>
          <li>The turns of space have the same property. That is why two twists come out of a belt and one doesn’t.</li>
          <li>Torsion in homology records loops that become rims only when they are repeated. It shows up with whole numbers, not with fractions.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">See also: <Link href="/algebraic-topology/covering-spaces" className={LINK}>Covering Spaces</Link> for lifting, <ModuleLink href="/poincare-conjecture/the-three-sphere">The Three-Sphere</ModuleLink> for the space of unit quaternions, and <Link href="/algebraic-topology/cohomology" className={LINK}>Cohomology</Link> for where torsion moves to.</p>
      </SummaryCard>
    </AlgebraicTopologyPageLayout>
  );
}
