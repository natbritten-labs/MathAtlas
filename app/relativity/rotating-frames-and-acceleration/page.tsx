import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { RelativityPageLayout } from '@/components/Relativity/RelativityPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Relativity/shared/DemoSection';
import { RindlerDemo } from '@/components/Relativity/Acceleration/RindlerDemo';
import { BellSpaceshipsDemo } from '@/components/Relativity/Acceleration/BellSpaceshipsDemo';
import { SpinningRingDemo } from '@/components/Relativity/Acceleration/SpinningRingDemo';

export const metadata: Metadata = {
  title: 'Acceleration and Rotation | Relativity | MathAtlas',
  description:
    'Drop a ball from a rocket and watch it freeze at a horizon, find out whether the string between two equal spaceships snaps, and race light both ways round a turning ring.',
};

export default function AccelerationAndRotationPage() {
  return (
    <RelativityPageLayout slug="rotating-frames-and-acceleration">
      <PageHeader title="Acceleration and Rotation" theme="amber">
        <p>
          Special relativity handles rockets and roundabouts perfectly well. It only stops treating everyone alike: a push can be felt, a turn can be measured. And the inside of a rocket starts to look strangely like gravity.
        </p>
      </PageHeader>

      <DemoSection title="The Horizon Behind Every Rocket" try="Let go of the ball and compare the two views. Then switch to two clocks and drag the lower one down." demo={<RindlerDemo />} minHeight={950}>
        <Prose>
          A rocket that pushes for ever never reaches the speed of light, but it outruns some light all the same: anything that sets out from beyond the red line. The line lies c²/a behind the crew, always at the same distance by their own rulers. The
          harder they push, the closer it gets. Wolfgang Rindler gave horizons their name in 1956, and the coordinates used in such a rocket are called after him.
        </Prose>
        <TheoremProof
          kind="Theorem"
          name="Clocks in a rocket"
          accent="amber"
          statement={<>In a rocket that keeps its shape, a clock at distance ρ from the horizon runs at a rate proportional to ρ, and everything there must be pushed with a = c²/ρ.</>}
        >
          <p>
            Keeping its shape means that every part follows a hyperbola x² − t² = ρ² with the same centre, for a boost moves each point along its own hyperbola and leaves all distances between them alone. Write x = ρ cosh η, t = ρ sinh η.
          </p>
          <p>
            Points with equal η are simultaneous for the crew. The proper time along one hyperbola is ρ dη, so clocks at different heights tick in the ratio of their ρ. Setting τ = ρη and differentiating twice gives an acceleration of size 1/ρ.
          </p>
        </TheoremProof>
      </DemoSection>

      <DemoSection title="Bell’s Two Spaceships" try="Start with equal engines and watch the stretch. Then turn the front engine down." demo={<BellSpaceshipsDemo />} minHeight={1150}>
        <Prose>
          Edmond Dewan and Michael Beran set this puzzle in 1959, and John Bell made it famous. He tried it on colleagues at CERN, and by his account a clear majority said that the string would hold. It does not. Equal engines keep the gap constant for the
          ground, while the string’s own natural length, seen from the ground, shrinks.
        </Prose>
        <Prose>
          From the rear ship the reason sounds different: the two ships do not start at the same moments any more, and the one in front is always ahead of schedule. One snapped string, two accounts of why, as with every effect in relativity.
        </Prose>
      </DemoSection>

      <DemoSection title="A Box That Knows It Is Turning" try="Race the light, then set the clocks hand to hand and look at the gap." demo={<SpinningRingDemo />} minHeight={1000}>
        <Formula>
          Δt = 4AΩ / c²
        </Formula>
        <Prose>
          Georges Sagnac saw the effect in 1913 with mirrors on a turntable, and took it as evidence for the ether. It is what relativity predicts as well: the difference depends on the enclosed area A and the rate of turn Ω, and on nothing about the ether.
          Ring lasers use it to steer aircraft. One of them, set in rock at Wettzell in Bavaria, follows the turning of the Earth.
        </Prose>
        <DeepDive title="How long is the rim of a spinning disc?" accentColor="amber">
          <p>
            Paul Ehrenfest asked this in 1909. Rulers laid along the moving rim are contracted, so more of them fit: riders count γ · 2πR. The spokes lie across the motion and are not contracted: R. So the ratio of circumference to diameter is larger
            than π.
          </p>
          <p>
            A rigid disc could not be brought into rotation without tearing, which settles the paradox. What stayed with Einstein was the other half: for people who ride along, geometry is not Euclid’s. Shapes with too much rim for their radius
            belong to <ModuleLink href="/hyperbolic-geometry">Hyperbolic Geometry</ModuleLink>. By 1912 he was asking a friend, Marcel Grossmann, about the mathematics of curved spaces.
          </p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>Steady acceleration a comes with a horizon c²/a behind, from which no light ever arrives.</li>
          <li>In an accelerating cabin the lower clock runs slower and is pushed harder.</li>
          <li>A string between two ships with equal engines snaps: contraction has consequences.</li>
          <li>Rotation can be detected from inside, and clocks on a turning rim cannot all be set to one time.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/relativity/equivalence-principle" className={LINK}>
            The Equivalence Principle
          </Link>
          , where the cabin turns into a model of gravity, and <ModuleLink href="/classical-mechanics">Classical Mechanics</ModuleLink> for turning frames at everyday speeds.
        </p>
      </SummaryCard>
    </RelativityPageLayout>
  );
}
