import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ChaosPageLayout } from '@/components/Chaos/ChaosPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Chaos/shared/DemoSection';
import { FlowSculptorDemo } from '@/components/Chaos/Shape/FlowSculptorDemo';
import { NeverCrossDemo } from '@/components/Chaos/Shape/NeverCrossDemo';
import { ThirdDimensionDemo } from '@/components/Chaos/Shape/ThirdDimensionDemo';

export const metadata: Metadata = {
  title: 'The Shape of Motion | Chaos | MathAtlas',
  description:
    'Build flows from whirlpools and springs, draw a path that may not cross itself, and see why continuous chaos needs three dimensions.',
};

export default function TheShapeOfMotionPage() {
  return (
    <ChaosPageLayout slug="the-shape-of-motion">
      <PageHeader title="The Shape of Motion" theme="fuchsia">
        <p>Most equations of motion cannot be solved with a formula. In the 1880s Henri Poincaré decided to ask a different question. Never mind where exactly the planet or the pendulum is. What does the whole picture of its possible motions look like?</p>
      </PageHeader>

      <DemoSection title="Build a Flow" try="Drag the rings. Add a drain and a crossroads, and watch the points of rest appear, meet and vanish." demo={<FlowSculptorDemo />} minHeight={1000}>
        <Prose>
          Take a point of the plane to stand for a state: a position and a speed, or so many rabbits and so many foxes. The law of motion puts an arrow at every point, and following the arrows is living through time. What matters most are the points where the arrow is zero. There the system can rest, and what the paths do near them decides the character of everything else.
        </Prose>
        <DeepDive title="Why the sum never changes" accentColor="fuchsia">
          <p>Walk along a closed curve and keep an eye on the arrow. When you are back at the start, the arrow is too, so it has turned a whole number of times. Now deform the curve a little. A whole number cannot change a little, so it does not change at all, unless the curve passes over a point where there is no arrow. Shrink the curve until it only surrounds the points of rest one by one, and you get the sum of their numbers.</p>
          <p>Poincaré proved this in the 1880s, together with a version for closed surfaces. On a sphere the sum is always 2, so there must be a point without wind somewhere on Earth at any moment.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Paths That Never Cross" try="Drag on from the yellow point. Try to keep going for ever without winding inwards or into a ring." demo={<NeverCrossDemo />} minHeight={850}>
        <Prose>
          Two paths of a flow can never cross, and a path can never cross itself, because at the crossing the law would have to give two directions at once. On a flat sheet this is a severe restriction. Each turn walls off part of the sheet for good. Nor can you slip back out between two turns that lie side by side, because the arrows there point the other way. Those walls leave a path very little freedom, and none for chaos. Poincaré saw this in the 1880s, and Ivar Bendixson completed the proof in 1901.
        </Prose>
        <TheoremProof
          accent="fuchsia"
          name="Poincaré and Bendixson"
          statement="Let a path of a smooth flow in the plane stay within a bounded region. Then the set that it approaches either contains a point of rest, or it is a single closed loop."
        >
          <p>Suppose the path keeps coming back near a point q where the arrow is not zero. Put a short stick through q, across the flow. The path hits the stick again and again, always in the same direction.</p>
          <p>Take two hits in a row. The piece of path between them, together with the piece of stick between the two hits, makes a closed fence. The path cannot cross itself, and it can cross that part of the stick in one direction only. So it can never get back to the other side, and the third hit must lie beyond the second. The hits march along the stick in order.</p>
          <p>Hits in order on a short stick can only approach one point, and that point is q. So the stick contains just one point of the limiting set. Follow the flow from q: its path must return to the stick, since it lies in the limiting set too, and the only place for it to return to is q. So the path through q is a closed loop, unless it runs into a point of rest.</p>
        </TheoremProof>
      </DemoSection>

      <DemoSection title="The Way Out Is Up" try="Turn the sheet around the axis and look at what it catches. Then switch to the second picture." demo={<ThirdDimensionDemo />} minHeight={1000}>
        <Prose>
          In space a path can pass over another one without touching it. That is all that chaos needs. Otto Rössler designed these equations in 1976 to be about as simple as a chaotic flow can be. The path spirals outwards in a nearly flat sheet, is lifted up, folded over and set down inside.
        </Prose>
        <Prose>
          The standing sheet is an idea of Poincaré’s. Instead of following the path all the way, note only where it goes through. A tangle of curves becomes a string of dots, and a flow in space becomes a rule that takes one dot to the next. Here the dots lie almost on a line, so the rule is nearly a rule for a single number, and its graph is a hump. That hump is the link to <ModuleLink href="/fractals/bifurcation">the logistic map</ModuleLink>.
        </Prose>
        <DeepDive title="What about systems that are not flows?" accentColor="fuchsia">
          <p>The theorem speaks about smooth flows in the plane, where time runs without gaps. A rule that jumps from one state to the next has no path between the two, and nothing to cross. So maps can be chaotic in two dimensions, and even in one. A pendulum that is pushed in a rhythm has only an angle and a speed, but the phase of the push is a third variable, so it can be chaotic as well. A flow on a doughnut escapes the theorem in another way: fences there need not separate anything.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>The state of a system is a point, its law is an arrow at every point, and its history is a path that never crosses another.</li>
          <li>Around any loop, the turns of the arrow count the points of rest inside, with −1 for every crossroads.</li>
          <li>In a flat phase plane a bounded path ends up near points of rest or in a loop. Chaos in a flow needs at least three dimensions.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <ModuleLink href="/diff-equations/phase-portraits">Phase Portraits</ModuleLink> in Differential Equations, <ModuleLink href="/classical-mechanics/phase-space">Phase Space</ModuleLink> in Classical Mechanics, and <Link href="/chaos/stretch-and-fold" className={LINK}>Stretch and Fold</Link> for what happens on the sheet.
        </p>
      </SummaryCard>
    </ChaosPageLayout>
  );
}
