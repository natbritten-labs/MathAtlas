import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { ChaosPageLayout } from '@/components/Chaos/ChaosPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Chaos/shared/DemoSection';
import { FindTheRulesDemo } from '@/components/Chaos/Learning/FindTheRulesDemo';
import { LearnCircuitDemo } from '@/components/Chaos/Learning/LearnCircuitDemo';
import { LearnStormDemo } from '@/components/Chaos/Learning/LearnStormDemo';

export const metadata: Metadata = {
  title: 'Machines That Learn Chaos | Chaos | MathAtlas',
  description:
    'Teach a small network to foretell Lorenz’s equations and a real circuit, then have the equations themselves read out of noisy data.',
};

export default function MachinesThatLearnChaosPage() {
  return (
    <ChaosPageLayout slug="machines-that-learn-chaos">
      <PageHeader title="Machines That Learn Chaos" theme="fuchsia">
        <p>Can a machine foretell a chaotic system if it has only watched it, without being told the laws? It can, for a while, and much better than was expected. All the training in this lesson happens in your browser.</p>
      </PageHeader>

      <DemoSection title="A Network That Dreams of Storms" try="Try 15 nodes, then 300, and move through the twelve moments." demo={<LearnStormDemo />} minHeight={1300}>
        <Prose>
          Take a few hundred nodes and link them at random. Play the recording into them, and their activity ripples like water in a bucket when someone taps it. The ripples hold a memory of what has just been heard. Now fit one thing only: how to read the next value of the recording off the ripples. Then stop the recording and feed the network with its own answers.
        </Prose>
        <Formula>
          next guess = weights × (activity of the nodes, and its squares)
        </Formula>
        <Prose>
          Herbert Jaeger and Harald Haas showed in 2004 how well this works. In 2018 Jaideep Pathak, Edward Ott and others followed a much larger chaotic system, a model of a flickering flame front, for about eight Lyapunov times. The network did not beat chaos. It had learnt the rule so well that its first error was tiny.
        </Prose>
      </DemoSection>

      <DemoSection title="The Same with a Real Circuit" try="Compare 15 nodes with 300. Look at the shapes as well as the lines." demo={<LearnCircuitDemo />} minHeight={1300}>
        <Prose>
          Equations on a computer are clean. Here the same network listens to voltages that somebody measured on a real circuit with one transistor. It is a harder test, and it shows why one good forecast proves little. Move through the twelve moments: some are easy, and some go wrong almost at once.
        </Prose>
        <DeepDive title="From circuits to the weather" accentColor="fuchsia">
          <p>Weather services now use learnt models beside those built on physics. The European centre for medium-range forecasts has run its own, AIFS, since 2025, and its ensemble version with 51 members since 1 July 2025. NOAA in the United States followed in December 2025. They learn from decades of analysed weather and are fast and accurate.</p>
          <p>Do they obey the butterfly? In 2023 Tobias Selz and George Craig found that one such model did not: tiny errors in it grew too slowly, so it would mislead anyone who used it to ask how long forecasts can last. Skill in forecasting and a faithful picture of chaos are different things.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Reading Out the Equations" try="Add noise until an orange term appears. Then give it a longer recording." demo={<FindTheRulesDemo />} minHeight={1200}>
        <Prose>
          A network that foretells well does not tell you why. So ask for something else: a short formula. List the terms that might appear in the law, and look for the fewest that explain the recording. Steven Brunton, Joshua Proctor and Nathan Kutz published this method in 2016, and it recovers Lorenz’s three equations from a noisy cloud of points.
        </Prose>
        <DeepDive title="Where the trick is hidden" accentColor="fuchsia">
          <p>The list matters. If the true law needs a term that is not on it, the method cannot find the law, and it may offer a wrong one that fits. It also needs the right quantities to have been measured. Nobody would find Lorenz’s equations from x alone in this way without first rebuilding the other two.</p>
          <p>That is why such methods work best together with somebody who knows the subject. The machine tries out the combinations, and a person decides what belongs on the list.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>A simple network can learn a chaotic rule from a recording and follow it for several Lyapunov times.</li>
          <li>When its forecast fails, it can still have the right climate: the same shape, visited in the same way.</li>
          <li>Short equations can be read out of data, if the right terms are on the list and the noise is small enough.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/chaos/hidden-in-the-data" className={LINK}>Hidden in the Data</Link> for the circuit’s hidden shape, <Link href="/chaos/forecasting-the-weather" className={LINK}>Fifty Tomorrows</Link> for forecasts built on physics, and <ModuleLink href="/reinforcement-learning">Reinforcement Learning</ModuleLink> for machines that learn by trying.
        </p>
      </SummaryCard>
    </ChaosPageLayout>
  );
}
