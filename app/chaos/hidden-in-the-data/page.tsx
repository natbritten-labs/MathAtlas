import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { ChaosPageLayout } from '@/components/Chaos/ChaosPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Chaos/shared/DemoSection';
import { ChaosOrNoiseDemo } from '@/components/Chaos/Data/ChaosOrNoiseDemo';
import { OneWireDemo } from '@/components/Chaos/Data/OneWireDemo';
import { PartingDemo } from '@/components/Chaos/Data/PartingDemo';

export const metadata: Metadata = {
  title: 'Hidden in the Data | Chaos | MathAtlas',
  description:
    'Rebuild a real chaotic circuit from a single wire, tell chaos from noise, and measure how chaotic it is from the recording alone.',
};

export default function HiddenInTheDataPage() {
  return (
    <ChaosPageLayout slug="hidden-in-the-data">
      <PageHeader title="Hidden in the Data" theme="fuchsia">
        <p>Usually nobody hands you the equations. You have a jagged line from an instrument, and you want to know whether there is a rule behind it. A line like that can hold far more than it seems to.</p>
      </PageHeader>

      <DemoSection title="One Wire Is Enough" try="Slide the delay from the shortest to the longest and watch the purple shape open and fold." demo={<OneWireDemo />} minHeight={1400}>
        <Prose>
          This little circuit, built round one transistor, never repeats itself. Three of its signals together draw a shape in space. Now cut two of the wires. Take the one that is left, and plot its reading now, its reading a moment later, and its reading a moment after that. The shape comes back, bent but whole.
        </Prose>
        <Prose>
          It works because the parts of the circuit act on one another. Whatever the other two signals do leaves a trace in this one a moment later.
        </Prose>
        <Formula>
          one point = (reading now, reading after τ, reading after 2τ)
        </Formula>
        <DeepDive title="Why it works" accentColor="fuchsia">
          <p>In 1981 Floris Takens proved this: if a system moves on a smooth shape of <em>d</em> dimensions, then for almost every rule and almost every signal, 2<em>d</em> + 1 delayed readings of that one signal rebuild the shape without tearing it and without letting it cross itself.</p>
          <p>The number comes from a theorem of Hassler Whitney from the 1930s. Two sheets of dimension <em>d</em> have no need to meet in a space of more than 2<em>d</em> dimensions, just as two threads in a room easily miss each other. Takens showed that delayed readings leave enough freedom for the same argument. Often fewer readings are enough, as here. In 1991 Tim Sauer, James Yorke and Martin Casdagli extended the result to fractal shapes.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Chaos or Noise?" try="Compare the two upper lines, then the clouds beneath them. Then choose Pure noise." demo={<ChaosOrNoiseDemo />} minHeight={1350}>
        <Prose>
          Chaos and noise can look the same, and they can have the same average, the same spread and the same mixture of rhythms. To tell them apart, make disguises: take the readings and put them in a new order by chance, but keep the rhythms. If the recording can be foretold and its disguises cannot, its order means something.
        </Prose>
        <Prose>
          The care is needed. In the 1980s people announced chaos in heartbeats, brain waves, the climate and share prices, and many of these claims did not survive tests of this kind. Noise that passes through a filter can look convincingly like a strange attractor.
        </Prose>
      </DemoSection>

      <DemoSection title="How Chaotic Is It?" try="Step through a few pairs of twins, then move the two marks to a straight part of the blue curve." demo={<PartingDemo />} minHeight={1250}>
        <Prose>
          To measure how chaotic something is, you would like to start it twice from nearly the same place. With a heart or a planet you cannot. But a long recording holds moments that are nearly alike, and each such pair is an experiment that nature has already done for you.
        </Prose>
        <DeepDive title="What can go wrong" accentColor="fuchsia">
          <p>A recording that is too short has no real twins in it. Noise makes the first few steps look like a violent parting, because it blurs exactly the small distances that matter. And twins that are close only because they are neighbours in time tell you nothing, so those are left out here.</p>
          <p>In the end every distance stops growing, because the shape has only a certain size. The exponent is the slope in between, and when there is no straight stretch in between, there is no number to report.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>One signal and its own past can rebuild the shape of a whole system.</li>
          <li>To tell a rule from chance, compare the recording with disguises that share its averages and rhythms.</li>
          <li>Nearly equal moments in one long recording show how fast errors grow, without any equations.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/chaos/machines-that-learn-chaos" className={LINK}>Machines That Learn Chaos</Link>, where the same circuit teaches a small network, <Link href="/chaos/how-chaotic-is-it" className={LINK}>How Chaotic Is It?</Link> for the exponent itself, and <ModuleLink href="/cycles-and-chaos/chaotic-markets">Chaotic Markets</ModuleLink> for the search in economics.
        </p>
      </SummaryCard>
    </ChaosPageLayout>
  );
}
