import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { CosmologyPageLayout } from '@/components/Cosmology/CosmologyPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Cosmology/shared/DemoSection';
import { FitSkyDemo } from '@/components/Cosmology/Energy/FitSkyDemo';
import { HillDemo } from '@/components/Cosmology/Energy/HillDemo';
import { HowLargeDemo } from '@/components/Cosmology/Energy/HowLargeDemo';

export const metadata: Metadata = {
  title: 'Dark Energy | Cosmology | MathAtlas',
  description:
    'Fit matter and dark energy to real supernovae and the sound ruler with a live random walk, roll the universe over a hill, and see what more dark energy would do.',
};

export default function DarkEnergyPage() {
  return (
    <CosmologyPageLayout slug="dark-energy">
      <PageHeader title="Dark Energy" theme="cyan">
        <p>Throw a ball upwards and it slows down. For seventy years nobody doubted that the universe does the same, since all matter pulls on all other matter. In 1998 two teams measured how much it had slowed. It had sped up. Whatever is behind this makes up about 70% of the energy in the universe, and nobody knows what it is.</p>
      </PageHeader>

      <DemoSection title="Let the Data Choose" try="Drag the ring until the cyan curve meets the supernovae. Meanwhile a random walk does the same in the second picture." demo={<FitSkyDemo />} minHeight={1350}>
        <Prose>
          A certain kind of exploding star, a type Ia supernova, always reaches nearly the same brightness. How faint it looks tells how far its light had to travel, and its redshift tells how much space has grown in the meantime. Distant ones turned out to be fainter than they could be in a universe that has only been slowing down.
        </Prose>
        <Formula>
          ä/a = −(4πG/3)(ρ + 3p/c<sup>2</sup>) , speeding up if p &lt; −ρc<sup>2</sup>/3
        </Formula>
        <Prose>
          One team was led by Saul Perlmutter, the other by Brian Schmidt, with Adam Riess in charge of the analysis. The three shared the Nobel Prize of 2011. Each team had expected the opposite. That both found it, and that the sound ruler and the microwave background later agreed, is what convinced people.
        </Prose>
        <DeepDive title="How the random walk weighs evidence" accentColor="cyan">
          <p>For a universe with misfit χ² the data are likely in proportion to e<sup>−χ²/2</sup>. The walk proposes a step at random. A better universe is always accepted and a worse one with a probability equal to the ratio of the likelihoods. Nicholas Metropolis and colleagues published this rule in 1953. After a while the time spent in each region is proportional to how well it is supported, and no sum over all universes was ever needed. The first 1,500 steps, in which the walk is still finding its way, are thrown away.</p>
          <p>The same method is used in almost every cosmology paper, with dozens of numbers at once. <ModuleLink href="/statistics">Statistics</ModuleLink> has more on weighing evidence.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Over the Top" try="Watch the ball slow down on the way up and speed up on the other side. Then remove the dark energy." demo={<HillDemo />} minHeight={1100}>
        <Prose>
          Matter thins out as space grows. The simplest dark energy does not: each cubic metre of empty space has the same small amount of it, however much space there is. So the first billions of years belonged to matter, and the future belongs to dark energy. The change from slowing down to speeding up came about six billion years ago, not long before the Sun was born.
        </Prose>
        <Formula>
          ρ<sub>matter</sub> ∝ 1/a<sup>3</sup> , ρ<sub>Λ</sub> = constant
        </Formula>
        <DeepDive title="Where does the new energy come from?" accentColor="cyan">
          <p>If every cubic metre keeps its energy and there are more and more of them, the total grows. This looks like cheating. But in general relativity the energy of a whole expanding universe is not a well-defined thing that stays the same. What holds is a local rule: dρ/dt = −3H(ρ + p/c<sup>2</sup>). A substance under tension, with p = −ρc<sup>2</sup>, keeps its density when it is stretched. Light does the opposite. It loses energy as its waves are stretched, and that energy does not go anywhere either.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="What If There Were More?" try="Make it ten times larger, then a hundred, then a thousand." demo={<HowLargeDemo />} minHeight={1050}>
        <Prose>
          Einstein put a constant like this into his equations in 1917 to keep the universe at rest, and dropped it when the expansion was discovered. Quantum theory brings it back: empty space should have energy. But simple estimates of how much are too large by anything from 50 to 120 powers of ten, depending on what is assumed. This may be the worst prediction in physics, or a sign that the question is wrongly put.
        </Prose>
        <Prose>
          In 1987 Steven Weinberg turned the question round. If there were much more of it, no galaxies could form, and nobody would be there to ask. So people should expect to find an amount that is not much above that limit. Eleven years later it was found. Some see an explanation in this and others a way of giving up on one, because it only works if there are many regions with different amounts, and those we could never see.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li>Distant supernovae are fainter than they could be without a speeding up of the expansion.</li>
          <li>Supernovae, the sound ruler and the oldest light agree on about 30% matter and 70% dark energy in flat space.</li>
          <li>The expansion slowed down at first and began to speed up some six billion years ago.</li>
          <li>Dark energy is a name for what we measure. What it is, nobody knows.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{" "}
          <ModuleLink href="/relativity/cosmology">The Oldest Light</ModuleLink> in Relativity for a map of the misfit, <ModuleLink href="/quantum-field-theory">Quantum Field Theory</ModuleLink> for the energy of empty space, and <Link href="/cosmology/is-dark-energy-changing" className={LINK}>Is Dark Energy Changing?</Link> for the newest measurements.
        </p>
      </SummaryCard>
    </CosmologyPageLayout>
  );
}
