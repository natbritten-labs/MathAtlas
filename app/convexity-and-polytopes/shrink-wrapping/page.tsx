import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ConvexityAndPolytopesPageLayout } from '@/components/ConvexityAndPolytopes/ConvexityAndPolytopesPageLayout';
import { DemoSection, LINK, Prose } from '@/components/ConvexityAndPolytopes/shared/DemoSection';
import { CornerLawDemo } from '@/components/ConvexityAndPolytopes/ShrinkWrap/CornerLawDemo';
import { HullInSpaceDemo } from '@/components/ConvexityAndPolytopes/ShrinkWrap/HullInSpaceDemo';
import { ThrowPointsDemo } from '@/components/ConvexityAndPolytopes/ShrinkWrap/ThrowPointsDemo';

export const metadata: Metadata = {
  title: 'Shrink-Wrap | Convexity and Polytopes | MathAtlas',
  description:
    'Compute convex hulls live: wrap thousands of points with three methods, build a hull in space one point at a time, and measure how its number of corners grows.',
};

export default function ShrinkWrappingPage() {
  return (
    <ConvexityAndPolytopesPageLayout slug="shrink-wrapping">
      <PageHeader title="Shrink-Wrap" theme="rose">
        <p>Knock nails into a board, stretch a rubber band round all of them, and let go. The shape it snaps to is called the <em>convex hull</em>. A computer has no rubber band. How does it find the outline of ten thousand points without comparing everything with everything?</p>
      </PageHeader>

      <DemoSection title="Three Ways to Wrap" try="Run all three methods and compare the number of tests. Then choose the disc and 10,000 points." demo={<ThrowPointsDemo />} minHeight={1150}>
        <Prose>
          All three methods ask the same question again and again: going from here to there and on to that point, do I turn left or right? They differ only in whom they ask about. Wrapping a string asks about everybody at every corner. Sweeping asks about each point a few times at most. The third method forgets whole crowds at a stroke.
        </Prose>
        <TheoremProof kind="Theorem" accent="rose" statement="Once n points are sorted from one side to the other, sweeping finds the upper half of the hull with fewer than 2n tests.">
          <p>Each test ends in one of two ways. Either the last corner is thrown out, or the chain bends the right way and the new point is added. A point is thrown out at most once, because it never comes back. And each point is added once. So there are fewer than <em>n</em> tests of the first kind and at most <em>n</em> of the second.</p>
          <p>A point that is thrown out lies under the line between two others, so it cannot be a corner of the hull. And a chain that always bends the same way has no dents. So what is left at the end is the upper half of the hull.</p>
        </TheoremProof>
        <Prose>
          The sorting takes longer than the sweeping, about <em>n</em> log <em>n</em> steps. No method that works by such comparisons can beat that in the worst case. If it could, it would also sort numbers faster than sorting allows: put each number <em>x</em> at the point (<em>x</em>, <em>x</em><sup>2</sup>) and read the hull in order.
        </Prose>
      </DemoSection>

      <DemoSection title="In Space" try="Press play and watch the orange faces go. Then throw 2,000 points." demo={<HullInSpaceDemo />} minHeight={950}>
        <Prose>
          In space there is no left or right turn to follow, but there is something just as good: from a point outside a solid you can see some of its faces and not the others. The faces that the new point sees must go. They leave a hole with a rim, and joining the point to the rim closes it.
        </Prose>
        <Prose>
          Most points never do anything, because the solid has swallowed them before their turn comes. The same steps work in any dimension. The regular shapes in <Link href="/convexity-and-polytopes/the-six-regular-shapes" className={LINK}>The Six Regular Shapes</Link> are wrapped by the same program.
        </Prose>
      </DemoSection>

      <DemoSection title="How Many Corners?" try="Let it run for a while and see the dots settle on the lines. Pick each cloud in turn." demo={<CornerLawDemo />} minHeight={850}>
        <Prose>
          Throw ten times as many points, and how many more corners will the hull have? It depends on where you throw them. In 1963 Alfréd Rényi and Rolf Sulanke worked out the laws. In a polygon with <em>r</em> sides the average grows like the logarithm of <em>n</em>, and in a disc like its cube root.
        </Prose>
        <Formula>
          in a polygon with <em>r</em> sides: about (2<em>r</em>/3) ln <em>n</em>; in a disc: about 3.383 <em>n</em><sup>1/3</sup>
        </Formula>
        <DeepDive title="Where the cube root comes from" accentColor="rose">
          <p>Cut a thin slice of height <em>h</em> off a disc of radius 1. The slice is about √<em>h</em> long, so its area is about <em>h</em><sup>3/2</sup>. A slice is likely to be empty when it should hold about one point of the <em>n</em>, that is when <em>h</em><sup>3/2</sup> is about 1/<em>n</em>. So <em>h</em> is about <em>n</em><sup>−2/3</sup>, and the slice is about <em>n</em><sup>−1/3</sup> long.</p>
          <p>The hull runs round the disc in steps of about that length, so there are about <em>n</em><sup>1/3</sup> of them. This argument finds the power but not the 3.383, which needs a real calculation. It is also only a sketch, with no control of how far off “about” can be. Rényi and Sulanke supplied that.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>The convex hull is the smallest shape with no dents that holds all the points.</li>
          <li>One question, left or right, is enough to find it in the plane. In space the question is which faces a point can see.</li>
          <li>Most points are never corners: among a million in a square, only about 37 are.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/convexity-and-polytopes/no-dents" className={LINK}>Shapes with No Dents</Link> for what “no dents” means, and <ModuleLink href="/algorithms/merge-sort-and-quicksort">fast sorting</ModuleLink> in Algorithms for the step that takes the most time.
        </p>
      </SummaryCard>
    </ConvexityAndPolytopesPageLayout>
  );
}
