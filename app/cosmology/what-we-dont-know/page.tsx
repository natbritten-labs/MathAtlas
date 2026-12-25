import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { CosmologyPageLayout } from '@/components/Cosmology/CosmologyPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Cosmology/shared/DemoSection';
import { NeutrinosDemo } from '@/components/Cosmology/Unknowns/NeutrinosDemo';
import { TooEarlyDemo } from '@/components/Cosmology/Unknowns/TooEarlyDemo';
import { OneSkyDemo } from '@/components/Cosmology/Unknowns/OneSkyDemo';

export const metadata: Metadata = {
  title: 'What We Don’t Know | Cosmology | MathAtlas',
  description:
    'Weigh neutrinos in the laboratory and in the sky, race black holes that came too early, and find out what it means to have only one universe to look at.',
};

export default function WhatWeDontKnowPage() {
  return (
    <CosmologyPageLayout slug="what-we-dont-know">
      <PageHeader title="What We Don’t Know" theme="cyan">
        <p>The standard model of cosmology needs six numbers and explains nearly everything we see. It is also made of 95% things that nobody has identified. The loose ends below are not signs that it must be wrong. They are the places where people look, because this is where the next surprise may be hiding.</p>
      </PageHeader>

      <DemoSection title="The Lightest Thing That Counts" try="Make the lightest neutrino as light as can be, then switch to one light and two heavy." demo={<NeutrinosDemo />} minHeight={1300}>
        <Prose>
          Neutrinos are the most common particles with mass in the universe: some 340 in every cubic centimetre, left over from the first second. We know that they have mass, because they change from one kind into another on their way. But that tells us only how the three masses differ and not how large they are.
        </Prose>
        <Formula>
          each m &lt; 0.45 eV in the laboratory, m<sub>1</sub> + m<sub>2</sub> + m<sub>3</sub> &lt; 0.064 eV from the sky
        </Formula>
        <Prose>
          Cosmology can weigh them all together. Neutrinos are so fast that they do not stay in small clumps, and so they keep galaxies from clumping a little. The newest limit has come so close to the smallest value that is possible that it makes people uneasy. Taken at face value, some analyses would even prefer a mass below zero, which makes no sense. It could be luck, a small mistake somewhere, or another effect of <Link href="/cosmology/is-dark-energy-changing" className={LINK}>a dark energy that changes</Link>.
        </Prose>
      </DemoSection>

      <DemoSection title="Too Big, Too Soon" try="Feed a dead star at the limit. Then see what it takes to catch all four." demo={<TooEarlyDemo />} minHeight={1100}>
        <Prose>
          A black hole cannot eat as fast as it likes. The falling gas gets so hot that its light pushes the rest away. This sets a steady limit, and growth at the limit is exponential.
        </Prose>
        <Formula>
          M(t) = M<sub>0</sub> e<sup>t/T</sup> , T ≈ 50 million years
        </Formula>
        <Prose>
          The James Webb telescope has found black holes of many million Suns within the first half billion years, some in galaxies that hardly weigh more. Perhaps they were born heavy, from whole clouds that collapsed at once. Perhaps they ate faster than the limit in bursts, which is possible for a while. The telescope also finds more bright galaxies at early times than most had predicted. The record in 2025 was one seen 280 million years after the bang. This does not contradict the Big Bang, but it says that we do not understand well how the first stars and black holes were made.
        </Prose>
        <DeepDive title="Other loose threads" accentColor="cyan">
          <p><strong>Lithium.</strong> The nuclear reactions of <Link href="/cosmology/the-first-three-minutes" className={LINK}>the first three minutes</Link> give the right helium and the right deuterium, but three times more lithium than the oldest stars show. Stars may destroy it over time. Nobody has shown that they do so by the same factor in all of them.</p>
          <p><strong>Why there is matter at all.</strong> For every billion particles of antimatter in the young universe there must have been a billion and one of matter. The rest destroyed each other. Known physics cannot make a difference that large. <ModuleLink href="/particle-physics">Particle Physics</ModuleLink> has more on this.</p>
          <p><strong>What dark matter and dark energy are.</strong> No detector has caught a dark matter particle for certain, and dark energy is so far little more than a number.</p>
          <p><strong>What came first.</strong> The equations stop making sense at the very beginning. This says that they are incomplete there, and nothing about what happened.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Only One Sky" try="Let some hundred skies come in and compare the broadest pattern. Then try the others." demo={<OneSkyDemo />} minHeight={1200}>
        <Prose>
          Suppose all of this were settled. One limit would remain, and no telescope can move it. The laws give only the odds for the ripples in the sky, and there is a single sky to compare with them. The broadest pattern has just five numbers in it, so its strength is uncertain by more than half, whatever we do.
        </Prose>
        <Formula>
          error of the pattern l = √(2 / (2l + 1))
        </Formula>
        <Prose>
          Ours is weak in the broadest pattern. More than one spacecraft has measured it, so this is real. Is it a clue to something from before the hot beginning, or one of those things that happen? A few more oddities of this kind are known. With one universe, there may never be a way to tell.
        </Prose>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li>The sum of the neutrino masses is at least 0.06 eV. The sky puts it below 0.064 eV if dark energy is constant, and below about 0.16 eV if it may change.</li>
          <li>Black holes of many million Suns existed within half a billion years. They must have been born heavy or have eaten faster than the steady limit.</li>
          <li>There is three times less lithium in old stars than expected, and nobody knows why matter outweighed antimatter.</li>
          <li>We have only one sky. For the largest patterns that limits for ever what can be known.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{" "}
          <ModuleLink href="/statistics">Statistics</ModuleLink> for judging odd results, <ModuleLink href="/particle-physics">Particle Physics</ModuleLink> for neutrinos and antimatter, and <ModuleLink href="/black-holes">Black Holes</ModuleLink> for how they eat.
        </p>
      </SummaryCard>
    </CosmologyPageLayout>
  );
}
