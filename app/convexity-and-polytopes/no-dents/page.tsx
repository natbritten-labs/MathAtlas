import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ConvexityAndPolytopesPageLayout } from '@/components/ConvexityAndPolytopes/ConvexityAndPolytopesPageLayout';
import { DemoSection, LINK, Prose } from '@/components/ConvexityAndPolytopes/shared/DemoSection';
import { LampDemo } from '@/components/ConvexityAndPolytopes/NoDents/LampDemo';
import { PocketsDemo } from '@/components/ConvexityAndPolytopes/NoDents/PocketsDemo';
import { SeparateDemo } from '@/components/ConvexityAndPolytopes/NoDents/SeparateDemo';

export const metadata: Metadata = {
  title: 'Shapes with No Dents | Convexity and Polytopes | MathAtlas',
  description:
    'Light a room with one lamp, flip the pockets of a crumpled shape until none are left, and part two shapes with a straight line: what convexity means and why it matters.',
};

export default function NoDentsPage() {
  return (
    <ConvexityAndPolytopesPageLayout slug="no-dents">
      <PageHeader title="Shapes with No Dents" theme="rose">
        <p>Stand anywhere in a round room and you can see all of it. In an L-shaped room you cannot. That difference has a name, convexity, and it decides more than you would think: which shapes can be stiff, which problems a computer can solve quickly, and how many regular shapes there are.</p>
      </PageHeader>

      <DemoSection title="One Lamp" try="Take the lamp into the teal region, then out again. Then draw a room of your own." demo={<LampDemo />} minHeight={950}>
        <Prose>
          A shape is <em>convex</em> if the straight line between any two of its points stays inside it. No dents, no holes, nothing to hide behind. In such a room a lamp lights everything from anywhere. In a room with dents there may still be some good places. Sometimes there are none, and then you need a second lamp.
        </Prose>
        <TheoremProof kind="Theorem" name="M. A. Krasnoselsky, 1946" accent="rose" statement="In a room with straight walls in the plane, if for any three walls there is a place from which a lamp lights all three completely, then there is one place from which a lamp lights the whole room.">
          <p>For each wall, take the half of the plane on its inner side. A lamp that lights the whole wall must be in that half. Any three of these halves have a point in common by assumption, and half-planes have no dents. By Helly’s theorem, which is in the lesson <Link href="/convexity-and-polytopes/three-theorems-about-crowds" className={LINK}>Everything Balances Somewhere</Link>, all of them have a point in common.</p>
          <p>(Halves of a plane go on for ever, and Helly’s theorem holds for finitely many of them all the same.) From a point on the inner side of every wall, a straight path can cross any wall only outwards. So on such a path you can leave the room but never enter it. Hence the point is in the room, and no straight path from it comes to a second stretch of room behind a wall: it sees everything.</p>
        </TheoremProof>
      </DemoSection>

      <DemoSection title="Turn the Dents Over" try="Turn over one dent at a time and watch the area. Then draw something crumpled and press play." demo={<PocketsDemo />} minHeight={900}>
        <Prose>
          In 1935 Paul Erdős asked what happens if you keep turning the dents of a shape inside out. Does it ever stop? Béla Nagy gave the answer in 1939, and others have mended his proof since: after finitely many turns there is always a shape with no dents. How many turns it takes is another matter. Even a shape with four sides can be made to need as many as you like.
        </Prose>
        <Prose>
          The area grows and the way round stays the same, so a dent is a waste of fence. This is a first hint of a much larger fact, that of all shapes with the same way round the disc has the most area. <Link href="/convexity-and-polytopes/adding-shapes" className={LINK}>Adding Shapes</Link> proves something stronger.
        </Prose>
      </DemoSection>

      <DemoSection title="A Line Between" try="Move the shapes round each other. Then choose the one with a dent and put the triangle inside it." demo={<SeparateDemo />} minHeight={850}>
        <Prose>
          Two shapes without dents that do not overlap can always be told apart by a straight line. It sounds obvious, and in many dimensions it is one of the most useful facts there are. It lets a machine say “no” with a reason: if a point is not in a convex set, there is a flat wall that proves it.
        </Prose>
        <TheoremProof kind="Theorem" name="separation" accent="rose" statement="If two convex shapes A and B are closed, bounded and have no point in common, there is a straight line with A strictly on one side and B strictly on the other.">
          <p>Let <em>a</em> in A and <em>b</em> in B be as close together as possible. They exist because the shapes are closed and bounded. Take the line through the middle of <em>ab</em>, square to it. We show that all of A lies beyond the parallel line through <em>a</em>.</p>
          <p>If some point <em>c</em> of A lay on the side of that line towards <em>b</em>, then the whole stretch from <em>a</em> to <em>c</em> would be in A, because A has no dents. It would leave <em>a</em> at less than a right angle to the direction of <em>b</em>, and so its first points would be nearer to <em>b</em> than <em>a</em> is. But nothing in A is nearer. The same goes for B.</p>
        </TheoremProof>
        <Prose>
          The widest street between two crowds of points is also how a classic machine learns to tell two kinds of thing apart. The <ModuleLink href="/optimization/convex-sets">convex sets</ModuleLink> lesson in Optimization goes on from here.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>A shape is convex if every two of its points can see each other.</li>
          <li>Turning dents over one by one always ends with a convex shape, with the same way round and more area.</li>
          <li>Two convex shapes that do not touch can be parted by a straight line, and the shortest way between them shows where.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/convexity-and-polytopes/shrink-wrapping" className={LINK}>Shrink-Wrap</Link> for the smallest convex shape round anything, and <ModuleLink href="/optimization/convex-optimization">convex optimization</ModuleLink> for what a machine gains from it.
        </p>
      </SummaryCard>
    </ConvexityAndPolytopesPageLayout>
  );
}
