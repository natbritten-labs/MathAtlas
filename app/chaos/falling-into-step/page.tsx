import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { ChaosPageLayout } from '@/components/Chaos/ChaosPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Chaos/shared/DemoSection';
import { AgreeingCrowdDemo } from '@/components/Chaos/Step/AgreeingCrowdDemo';
import { FirefliesDemo } from '@/components/Chaos/Step/FirefliesDemo';
import { HalfAndHalfDemo } from '@/components/Chaos/Step/HalfAndHalfDemo';

export const metadata: Metadata = {
  title: 'Falling into Step | Chaos | MathAtlas',
  description:
    'Bring a field of fireflies into time, find the moment when a crowd begins to agree, and split a ring into order and disorder.',
};

export default function FallingIntoStepPage() {
  return (
    <ChaosPageLayout slug="falling-into-step">
      <PageHeader title="Falling into Step" theme="fuchsia">
        <p>Many things that turn or beat by themselves can end in perfect step, although nobody conducts. Fireflies do it, and heart cells, and the clapping of an audience. How does order come out of a crowd in which everybody goes at a different pace?</p>
      </PageHeader>

      <DemoSection title="Fireflies" try="Tap the meadow to startle some of them. Then let them see only one step far." demo={<FirefliesDemo />} minHeight={1250}>
        <Prose>
          Along some rivers in South-East Asia, thousands of male fireflies flash together, night after night. For years visitors’ reports of this were put down to twitching eyelids or chance. In the 1960s John and Elisabeth Buck showed that it is real, and that each insect adjusts its own rhythm to the flashes that it sees.
        </Prose>
        <Prose>
          In this meadow a firefly that sees a flash moves its own next flash forward a little. That is all, and it is enough.
        </Prose>
      </DemoSection>

      <DemoSection title="When a Crowd Begins to Agree" try="Start with no pull and raise it slowly. Watch what happens as you pass 1." demo={<AgreeingCrowdDemo />} minHeight={1350}>
        <Prose>
          In 1975 Yoshiki Kuramoto found a model of this kind that can be solved exactly. Everybody has a pace of their own and leans towards the average of all. You might expect that a little pull gives a little agreement. Instead, nothing at all happens until the pull reaches a certain strength, and then a crowd forms suddenly.
        </Prose>
        <Formula>
          agreement = √(1 − critical pull / pull)
        </Formula>
        <DeepDive title="Why there is a threshold" accentColor="fuchsia">
          <p>Suppose that the agreement is <em>r</em> and the pull is <em>K</em>. Then the average drags each member with a force of at most <em>Kr</em>, so those whose own pace differs from the average by less than <em>Kr</em> can be held, and the others slip past. The held ones in turn make up the agreement.</p>
          <p>For a small <em>r</em>, the held ones are few, and the agreement that they produce is <em>K</em> / <em>K</em><sub>c</sub> times <em>r</em>. If <em>K</em> is below the critical value <em>K</em><sub>c</sub>, that is less than was assumed, and the crowd melts. If <em>K</em> is above it, the crowd grows. The critical value depends only on how many members have a pace close to the average: <em>K</em><sub>c</sub> = 2 / (π × the height of the bell at its middle).</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Half in Step, Half Not" try="Watch the teal and purple parts hold their ground. Then raise the shortfall past 0.2." demo={<HalfAndHalfDemo />} minHeight={1150}>
        <Prose>
          If all members are alike, and all are joined in the same way, you would expect them either to agree or not. In 2002 Yoshiki Kuramoto and Dorjsuren Battogtokh saw something else on a computer: part of a ring kept perfect time while the rest ran wild. Daniel Abrams and Steven Strogatz named it a chimera, after the beast put together from a lion, a goat and a snake.
        </Prose>
        <Prose>
          It took ten years before chimeras were made in the laboratory, with chemical reactions and with light, and then with metronomes on swings.
        </Prose>
        <DeepDive title="Bridges and power grids" accentColor="fuchsia">
          <p>When London’s Millennium Bridge opened in June 2000, it swayed sideways under the crowd and was closed two days later. The story is often told as one of walkers who fell into step. A study of 2021 by Igor Belykh, Mateusz Bocian, Alan Champneys, Kevin Daley, Russell Jeter, John Macdonald and Allan McRobie came to another view: people who try to keep their balance feed the swaying even when they are not in step, and falling into step can follow from it.</p>
          <p>In a power grid, being in step is a matter of life and death for the machines. All generators in one grid turn at the same frequency, and equations close to Kuramoto’s help to say how large a disturbance the grid will survive.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>Common rhythm needs no leader. Small adjustments to neighbours are enough.</li>
          <li>In Kuramoto’s model agreement does not grow gradually from zero pull. It starts at a threshold.</li>
          <li>Even a perfectly even ring of equal members can split into a part that agrees and a part that does not.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/chaos/routes-to-chaos" className={LINK}>Roads to Chaos</Link> for two rhythms that lock or fight, <Link href="/chaos/taming-chaos" className={LINK}>Taming Chaos</Link> for chaotic circuits in step, and <ModuleLink href="/diff-equations/nonlinear">Living Systems and Limit Cycles</ModuleLink> for cycles that draw their neighbours in.
        </p>
      </SummaryCard>
    </ChaosPageLayout>
  );
}
