import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { ChaosPageLayout } from '@/components/Chaos/ChaosPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Chaos/shared/DemoSection';
import { DrawRuleDemo } from '@/components/Chaos/Lasting/DrawRuleDemo';
import { SameClimateDemo } from '@/components/Chaos/Lasting/SameClimateDemo';
import { ShadowDemo } from '@/components/Chaos/Lasting/ShadowDemo';

export const metadata: Metadata = {
  title: 'What Stays Predictable | Chaos | MathAtlas',
  description:
    'Lose the weather and keep the climate, draw a rule and foretell its long run, and find the true path beside a wrong one.',
};

export default function WhatStaysPredictablePage() {
  return (
    <ChaosPageLayout slug="what-stays-predictable">
      <PageHeader title="What Stays Predictable" theme="fuchsia">
        <p>Chaos takes something away: the exact future of one path. It leaves a great deal. Averages, frequencies and the shape of what can happen are often easier to foretell in a chaotic system than in a calm one.</p>
      </PageHeader>

      <DemoSection title="Same Climate, Different Weather" try="Press Play and watch the two weathers disagree. Then give the second planet a stronger Sun." demo={<SameClimateDemo />} minHeight={1250}>
        <Prose>
          If nobody can forecast the weather for a day next month, how can anyone say what the climate will be like in fifty years? These are different questions. The first asks which path will be taken. The second asks how often each kind of weather comes up, and that does not depend on the start.
        </Prose>
        <Prose>
          The climate does depend on the push. Edward Lorenz called the two problems predictability of the first and of the second kind. Real climate forecasts have uncertainties of their own, about clouds, oceans and what people will do. But the butterfly is not one of the reasons to doubt them.
        </Prose>
      </DemoSection>

      <DemoSection title="Draw Your Own Rule" try="Drag the corners, and watch the white line and the blue bars move together." demo={<DrawRuleDemo />} minHeight={1250}>
        <Prose>
          Take any rule that turns a number into the next one. Instead of following one orbit, follow a whole crowd at once and ask how it is spread. For many chaotic rules the spread settles down, and then every typical orbit visits each region just as often as the settled crowd fills it.
        </Prose>
        <Formula>
          average along one orbit = average over the settled crowd
        </Formula>
        <DeepDive title="When is this true?" accentColor="fuchsia">
          <p>George Birkhoff proved in 1931 that averages along almost every orbit settle down whenever a system keeps some measure of size. When the system cannot be split into two parts that never mix, called ergodic, the average is the same for almost every start. Andrzej Lasota and James Yorke proved in 1973 that a settled spread exists for rules of straight or smooth pieces, as long as every piece is steeper than 1.</p>
          <p>“Almost every” matters. The point 0 of a rule through the origin stays at 0 for ever. Such starts exist, but one picked at random is never among them.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Right by Accident" try="Move the step slider to the end. The purple dot leaves, and the teal dot stays." demo={<ShadowDemo />} minHeight={1300}>
        <Prose>
          Nearly every computed picture of chaos on this site is wrong, strictly speaking. The computer rounds at each step, and the error soon swallows the true path. So why should we believe any of the pictures?
        </Prose>
        <Prose>
          Because of an idea called shadowing. For systems like this one, any path with small errors at each step has a true path close by, all the way along. It has another start, but it is a real orbit. Dmitri Anosov and Rufus Bowen proved this around 1970 for systems that stretch and squeeze everywhere.
        </Prose>
        <DeepDive title="Finding the shadow" accentColor="fuchsia">
          <p>The map stretches in one direction and squeezes in another. Along the squeezed direction, old errors die out, so add up the past ones, each shrunk by the time that has gone by. Along the stretched direction, add up the errors still to come, each shrunk by the time until then. Both sums are finite, and together they say how far to shift each computed point to land on a true orbit.</p>
          <p>That needs the future errors, so no one can use it to correct a forecast. And most systems, the weather among them, are not as well behaved as this map. For them a shadow may last only for a while, and pictures have to be checked in other ways.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>Which path is taken cannot be foretold for long. How often each thing happens often can.</li>
          <li>Climate is a question about the push on a system, weather is a question about its start.</li>
          <li>In the best behaved systems, a computed path is wrong about its own start but close to a true path from another one.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/chaos/forecasting-the-weather" className={LINK}>Fifty Tomorrows</Link> for the forecasts themselves, <ModuleLink href="/thermodynamics">Thermodynamics</ModuleLink> for averages over enormous crowds, and <ModuleLink href="/billiards/chaos-in-the-stadium">Chaos in the Stadium</ModuleLink> for a ball that visits everything.
        </p>
      </SummaryCard>
    </ChaosPageLayout>
  );
}
