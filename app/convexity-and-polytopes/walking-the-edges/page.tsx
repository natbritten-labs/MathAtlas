import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ConvexityAndPolytopesPageLayout } from '@/components/ConvexityAndPolytopes/ConvexityAndPolytopesPageLayout';
import { DemoSection, LINK, Prose } from '@/components/ConvexityAndPolytopes/shared/DemoSection';
import { BentCubeDemo } from '@/components/ConvexityAndPolytopes/Climb/BentCubeDemo';
import { RaceDemo } from '@/components/ConvexityAndPolytopes/Climb/RaceDemo';
import { SculptAndClimbDemo } from '@/components/ConvexityAndPolytopes/Climb/SculptAndClimbDemo';

export const metadata: Metadata = {
  title: 'Walking the Edges | Convexity and Polytopes | MathAtlas',
  description:
    'Send the simplex method up a solid you carve yourself, bend a cube until a sensible rule visits every corner, and race five rules in many dimensions.',
};

export default function WalkingTheEdgesPage() {
  return (
    <ConvexityAndPolytopesPageLayout slug="walking-the-edges">
      <PageHeader title="Walking the Edges" theme="rose">
        <p>Airlines, bakeries and power stations all ask the same kind of question: with so much of this and so much of that, what is the best plan? The possible plans fill a solid with flat walls, often in thousands of dimensions. The best one sits at a corner. How do you find it without looking at them all?</p>
      </PageHeader>

      <DemoSection title="Climb What You Carve" try="Cut off the highest corner a few times and watch the walk find its new way. Then drag the arrow." demo={<SculptAndClimbDemo />} minHeight={1250}>
        <Prose>
          Each wall is a limit: no more than so much flour, no more than so many hours. Each point inside is a plan, and up is what you want more of. Stand on a corner. If some edge goes up, follow it to its end and look again. This is the <em>simplex method</em>, which George Dantzig found in 1947.
        </Prose>
        <TheoremProof kind="Theorem" accent="rose" statement="Let K be a convex polytope. If no edge at a corner v goes up, then no point of K is higher than v.">
          <p>Near <em>v</em>, the polytope is a cone whose sides are the edges at <em>v</em>. Any point <em>x</em> of K can be reached from <em>v</em> by adding positive amounts of the directions of these edges. None of them goes up, so their sum does not go up either, and <em>x</em> is not higher than <em>v</em>.</p>
          <p>So a corner that is the best among its neighbours is the best of all. Each step of the walk goes strictly up, so no corner is visited twice. There are finitely many corners, so the walk ends, and it ends at the top.</p>
        </TheoremProof>
        <Prose>
          One thing is left open: which edge, when several go up? The demo knows five answers. They often agree, and where they differ no one of them is always best.
        </Prose>
      </DemoSection>

      <DemoSection title="A Cube Bent to Fool It" try="Play the walk on the cube. Then raise the dimension, and after that shake the walls a little." demo={<BentCubeDemo />} minHeight={1300}>
        <Prose>
          Dantzig’s own rule takes the edge that looks steepest in the numbers the problem is written in. In practice it is quick. In 1972 Victor Klee and George Minty bent a cube so that this rule goes past every single corner. In 50 dimensions that would take a million steps a second for more than thirty years.
        </Prose>
        <TheoremProof kind="Theorem" name="Klee and Minty" accent="rose" statement={<>Let 0 &lt; <em>s</em> &lt; ½. In <em>n</em> dimensions take 0 ≤ <em>x</em><sub>1</sub> ≤ 1 and <em>s</em> · <em>x</em><sub><em>i</em>−1</sub> ≤ <em>x</em><sub><em>i</em></sub> ≤ 1 − <em>s</em> · <em>x</em><sub><em>i</em>−1</sub> for <em>i</em> = 2, …, <em>n</em>, and let <em>x</em><sub><em>n</em></sub> be the height. Start at the origin, and always take the rising edge with the smallest number, where edge <em>i</em> leaves one of the two walls for <em>x</em><sub><em>i</em></sub>. This walk visits all 2<sup><em>n</em></sup> corners.</>}>
          <p>For <em>n</em> = 1 the cube is a stick, and the walk visits both ends. Suppose the claim is true for <em>n</em> − 1. On the floor, where <em>x</em><sub><em>n</em></sub> = <em>s</em> · <em>x</em><sub><em>n</em>−1</sub>, going up means making <em>x</em><sub><em>n</em>−1</sub> larger. So the walk is the walk of the smaller cube and visits all 2<sup><em>n</em>−1</sup> corners of the floor. The edge that leaves the floor has the largest number, so it has to wait.</p>
          <p>The highest corner of the floor has <em>x</em><sub><em>n</em>−1</sub> = 1, which forces all numbers before it to be 0. Now edge <em>n</em> is the only one that rises, and it leads to the lid, where <em>x</em><sub><em>n</em></sub> = 1 − <em>s</em> · <em>x</em><sub><em>n</em>−1</sub>. There, going up means making <em>x</em><sub><em>n</em>−1</sub> smaller.</p>
          <p>Write <em>y</em> = 1 − <em>x</em><sub><em>n</em>−1</sub>. The limits of the smaller cube look just the same in <em>y</em> as in <em>x</em><sub><em>n</em>−1</sub>. In the new numbers the walk is at the origin and wants a larger <em>y</em>. So it is the walk of the smaller cube once more, and it visits all 2<sup><em>n</em>−1</sup> corners of the lid.</p>
        </TheoremProof>
        <DeepDive title="Why Dantzig’s rule does the same" accentColor="rose">
          <p>Dantzig’s rule compares how much height is gained for each unit of distance from the wall you leave, in the units that wall is written in. Along edge <em>i</em>, one unit of <em>x</em><sub><em>i</em></sub> changes the height by <em>s</em><sup><em>n</em>−<em>i</em></sup>. Now write the two walls for <em>x</em><sub><em>i</em></sub> in units of (<em>s</em>/2)<sup><em>i</em></sup>. Then one unit is worth <em>s</em><sup><em>n</em></sup>/2<sup><em>i</em></sup>, and the edge with the smallest number always looks best. That is how the walls in the demo are written.</p>
          <p>The rules “steepest” and “greatest gain” do not depend on units, and this cube does not fool them. Other cubes do. Robert Jeroslow bent one for the greatest gain in 1973, and most of the known rules have met theirs since.</p>
        </DeepDive>
        <Prose>
          Now shake the walls. A change in the third digit is enough to break the long walk to pieces. Daniel Spielman and Shang-Hua Teng proved this in general around 2001: near every hard problem almost all problems are easy. In 2025 Eleon Bach and Sophie Huiberts found how the number of steps depends on the size of the shake, and showed that this is as good as it can be, up to factors that hardly grow.
        </Prose>
      </DemoSection>

      <DemoSection title="Race the Rules" try="Run a hundred races, then change the number of dimensions and see who falls behind." demo={<RaceDemo />} minHeight={1100}>
        <Prose>
          On random solids the walk is short: a few steps for each dimension, among more corners than anyone could list. That is why the method has run factories for almost eighty years, bent cubes or not.
        </Prose>
        <Prose>
          Is there a rule that is never fooled? For that, every polytope would need a short way from any corner to any other. Whether it has one is the question at the end of <Link href="/convexity-and-polytopes/how-many-faces" className={LINK}>How Many Faces?</Link>, where a preprint from November 2026, with a Lean proof that others have re-checked but no referee has yet, says no. There is another way out: leave the edges and go <Link href="/convexity-and-polytopes/through-the-middle" className={LINK}>through the middle</Link>.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>On a convex polytope, a corner that beats its neighbours beats everything.</li>
          <li>The simplex method climbs from corner to corner. It is quick on almost every problem.</li>
          <li>Klee and Minty’s cube makes Dantzig’s rule visit all 2<sup><em>n</em></sup> corners. A small shake cures it.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <ModuleLink href="/optimization/linear-programming">linear programming</ModuleLink> in Optimization, for how a real problem turns into walls and a direction.
        </p>
      </SummaryCard>
    </ConvexityAndPolytopesPageLayout>
  );
}
