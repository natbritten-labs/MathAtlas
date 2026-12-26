import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ConvexityAndPolytopesPageLayout } from '@/components/ConvexityAndPolytopes/ConvexityAndPolytopesPageLayout';
import { DemoSection, LINK, Prose } from '@/components/ConvexityAndPolytopes/shared/DemoSection';
import { CentrePointDemo } from '@/components/ConvexityAndPolytopes/Crowds/CentrePointDemo';
import { HamSandwichDemo } from '@/components/ConvexityAndPolytopes/Crowds/HamSandwichDemo';
import { HellyDemo } from '@/components/ConvexityAndPolytopes/Crowds/HellyDemo';
import { RadonDemo } from '@/components/ConvexityAndPolytopes/Crowds/RadonDemo';

export const metadata: Metadata = {
  title: 'Everything Balances Somewhere | Convexity and Polytopes | MathAtlas',
  description:
    'Helly’s, Radon’s and Carathéodory’s theorems as challenges, with Tverberg’s partitions, ham sandwich cuts and centre points, all live.',
};

export default function ThreeTheoremsAboutCrowdsPage() {
  return (
    <ConvexityAndPolytopesPageLayout slug="three-theorems-about-crowds">
      <PageHeader title="Everything Balances Somewhere" theme="rose">
        <p>Here are four things to try to beat. Each time you may move the pieces wherever you like, and each time something will be there that you cannot get rid of: a shared point, a crossing, a fair cut, a middle.</p>
      </PageHeader>

      <DemoSection title="Every Three, So All" try="Press “Pull some apart” and see who is to blame. Then try to let every three share a point but not all five." demo={<HellyDemo />} minHeight={900}>
        <Prose>
          Eduard Helly found this in 1913. Before he could publish it he was wounded in the war and spent years as a prisoner in Siberia. It appeared in 1923. It says that a crowd of convex shapes in the plane can only fail to share a point because three of them already fail.
        </Prose>
        <TheoremProof kind="Theorem" name="Helly" accent="rose" statement="Take finitely many convex shapes in the plane, at least three. If every three of them have a point in common, then all of them have a point in common.">
          <p>Begin with four shapes A, B, C and D. By assumption there is a point <em>a</em> in B, C and D, a point <em>b</em> in A, C and D, and in the same way <em>c</em> and <em>d</em>. Each letter names the shape that the point may miss.</p>
          <p>By Radon’s theorem, just below, the four points can be split into two groups whose hulls share a point <em>p</em>. Say that the groups are <em>a</em>, <em>b</em> and <em>c</em>, <em>d</em>. Both <em>a</em> and <em>b</em> lie in C and in D, so the line between them does too, and with it <em>p</em>. Both <em>c</em> and <em>d</em> lie in A and in B, so <em>p</em> is there as well. Other splits work the same way.</p>
          <p>For five shapes or more, replace the last two by what they have in common. That is again convex, and by the case of four any three of the new, shorter list still share a point. Go on until three shapes are left.</p>
        </TheoremProof>
        <Prose>
          In space the number is four instead of three, and in <em>n</em> dimensions it is <em>n</em> + 1.
        </Prose>
      </DemoSection>

      <DemoSection title="Split a Handful" try="Drag the points of the four-point version until one jumps to a new group. Then try thirteen." demo={<RadonDemo />} minHeight={850}>
        <Prose>
          Any four points in the plane fall into two groups that reach into each other. That is all there is to Radon’s theorem of 1921: either two sticks cross, or one point is inside the triangle of the rest. In 1966 Helge Tverberg proved the version for more groups. Seven points give three groups, ten give four, and in general 3<em>r</em> − 2 points give <em>r</em>. He said that he found the proof in a cold hotel room in Manchester, when he woke up too early and could not sleep.
        </Prose>
        <DeepDive title="Radon’s theorem in a few lines" accentColor="rose">
          <p>Let the points be <em>p</em><sub>1</sub>, …, <em>p</em><sub>4</sub>. Look for numbers <em>c</em><sub>1</sub>, …, <em>c</em><sub>4</sub>, not all zero, with <em>c</em><sub>1</sub><em>p</em><sub>1</sub> + … + <em>c</em><sub>4</sub><em>p</em><sub>4</sub> = 0 and <em>c</em><sub>1</sub> + … + <em>c</em><sub>4</sub> = 0. These are three equations for four unknowns, because each point has two coordinates, so there is a solution that is not zero.</p>
          <p>Put the points with positive numbers in one group and the rest in the other. Move the second group to the other side of the equation and divide by the sum of the positive numbers, which is the same on both sides. Now a weighted average of the first group equals a weighted average of the second. That point is in both hulls.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="One Fair Cut" try="Turn the line until the blue crowd is halved as well. Then move the crowds and do it again." demo={<HamSandwichDemo />} minHeight={1100}>
        <Prose>
          Two people share a sandwich, and one straight cut must halve both the bread and the ham. It always can, wherever the ham has slipped to. Turn a line that always halves the bread. After half a turn it is the same line with its sides swapped, so if there was too much ham on one side at first, there is too much on the other at last. In between it was fair.
        </Prose>
        <Prose>
          In space one flat cut can halve three things, and in <em>n</em> dimensions one cut can halve <em>n</em>. But then turning a single line is not enough, and the proof needs a theorem of Karol Borsuk and Stanisław Ulam about maps of a sphere. The <ModuleLink href="/topology/fixed-points">fixed points</ModuleLink> lesson in Topology shows ideas of the same kind.
        </Prose>
      </DemoSection>

      <DemoSection title="The Middle of a Crowd" try="Look for a point that no line can push to the edge. Then compare the average, with a few points far away." demo={<CentrePointDemo />} minHeight={950}>
        <Prose>
          What is the middle of a crowd? For numbers in a row it is the median: half are above and half below. In the plane no point need be that good. Three camps at the corners of a triangle spoil it. But a third is always possible.
        </Prose>
        <TheoremProof kind="Theorem" name="centre point" accent="rose" statement="For any n points in the plane there is a place such that every closed half-plane holding it contains at least n/3 of the points.">
          <p>Look at all half-planes that contain more than 2<em>n</em>/3 of the points, and for each take the hull of the points in it. Any three of these hulls have a point in common: each misses fewer than <em>n</em>/3 of the <em>n</em> points, so together they miss fewer than <em>n</em>, and some point is in all three.</p>
          <p>There are finitely many such hulls. By Helly’s theorem one place lies in all of them. If a closed half-plane round this place held fewer than <em>n</em>/3 of the points, the rest of the plane would hold more than 2<em>n</em>/3, and the hull of those would miss the place. That is a contradiction.</p>
        </TheoremProof>
        <Prose>
          The red triangle is the third theorem of the family, by Constantin Carathéodory (1907): if a point is in the hull of a crowd, then three members of the crowd are enough to hold it. In space it takes four.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>In the plane, convex shapes share a point as soon as every three of them do.</li>
          <li>Any 3<em>r</em> − 2 points split into <em>r</em> groups whose hulls meet, and three points of a crowd hold any point of its hull.</li>
          <li>One line halves two crowds, and every crowd has a place that no line cuts off with fewer than a third.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/convexity-and-polytopes/no-dents" className={LINK}>Shapes with No Dents</Link> for the lamp that needs Helly’s theorem, and <ModuleLink href="/game-theory/nash-equilibrium">Nash equilibrium</ModuleLink> in Game Theory for a balance point of another kind.
        </p>
      </SummaryCard>
    </ConvexityAndPolytopesPageLayout>
  );
}
