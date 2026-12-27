import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { ChaosPageLayout } from '@/components/Chaos/ChaosPageLayout';
import { DemoSection, LINK, Prose } from '@/components/Chaos/shared/DemoSection';
import { AssimilateDemo } from '@/components/Chaos/Weather/AssimilateDemo';
import { FiftyTomorrowsDemo } from '@/components/Chaos/Weather/FiftyTomorrowsDemo';
import { FlapDemo } from '@/components/Chaos/Weather/FlapDemo';
import { RealForecastsDemo } from '@/components/Chaos/Weather/RealForecastsDemo';

export const metadata: Metadata = {
  title: 'Fifty Tomorrows | Chaos | MathAtlas',
  description:
    'Run fifty forecasts at once, place weather stations to keep them on track, judge a year of real forecasts, and flap a butterfly’s wings over a whole planet.',
};

export default function FiftyTomorrowsPage() {
  return (
    <ChaosPageLayout slug="forecasting-the-weather">
      <PageHeader title="Fifty Tomorrows" theme="fuchsia">
        <p>Weather forecasters have lived with chaos longer than anyone. They have not beaten it. They have learnt to run the future many times over, to correct it with fresh readings four times a day, and to say how sure they are.</p>
      </PageHeader>

      <DemoSection title="Fifty Forecasts at Once" try="Look at day 8 and guess. Then show what happened, and try other dates." demo={<FiftyTomorrowsDemo />} minHeight={1500}>
        <Prose>
          No one knows the present weather exactly. So take fifty versions of it, all of which agree with the measurements within their errors, and let each run on. If the fifty stay together, the forecast is safe. If they scatter, it is not. Counting them gives a chance: when 35 of 50 runs bring rain, say 70%.
        </Prose>
        <Prose>
          The American and European weather centres began to do this in December 1992, and today it is done several times a day. The European Centre runs 50 disturbed forecasts and one that is not. A forecast of 70% is a good one if it rains on about 70 of 100 such days, and that can be checked.
        </Prose>
      </DemoSection>

      <DemoSection title="Staying on Track" try="Switch between 14 stations on one side and 14 spread out. Then find the smallest network that still works." demo={<AssimilateDemo />} minHeight={1300}>
        <Prose>
          A model left alone loses the real weather within weeks. Fresh readings bring it back, but they cover only some places, and each has an error of its own. The fifty runs also settle how much to trust them. Where the runs disagree, a reading counts for much. Where they agree, it counts for little. And if two places have been rising and falling together in the runs, a reading at one corrects the other as well.
        </Prose>
        <Formula>
          new estimate = forecast + K × (reading − forecast), &nbsp; K = (spread of the runs)² / ((spread)² + (error of a reading)²)
        </Formula>
        <DeepDive title="Where the filter comes from" accentColor="fuchsia">
          <p>Rudolf Kálmán published the rule in 1960 for linear systems, and it soon steered spacecraft. For the weather, with millions of numbers, the table of all spreads and links would be far too large to store. Geir Evensen proposed in 1994 to read them off from an ensemble of runs. A small ensemble also shows false links between distant places by pure luck, so the pull of each station is cut off beyond a certain distance. Weather centres use this method, or a relative that fits a whole stretch of time at once, or a mixture of both.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="A Year of Real Forecasts" try="Slide from one day ahead to seven. Then look for a day that nobody saw coming." demo={<RealForecastsDemo />} minHeight={1500}>
        <Prose>
          These are real forecasts of the noon temperature in London. Two of the three models solve the equations of moving air. The third, AIFS, has been trained on past weather and knows no equation. In this record all three stay well ahead of the guess that nothing will change, even a week in advance.
        </Prose>
        <Prose>
          Learned models have caught up with physical ones within a few years, and they are far cheaper to run. The European Centre has run an ensemble of them alongside its physical one since July 2025. They do not remove chaos. A test published in 2023 found that one early learned model did not show the butterfly effect at all: when its start was changed by a tiny amount, the change failed to grow as it must in real air. Later models have been trained as ensembles, partly to repair this.
        </Prose>
      </DemoSection>

      <DemoSection title="Flap Your Wings" try="Tap a map to disturb the air there. Then compare the storm with the butterfly." demo={<FlapDemo />} minHeight={1250}>
        <Prose>
          “Does the flap of a butterfly’s wings in Brazil set off a tornado in Texas?” This was the title of a talk that Lorenz gave in December 1972. The convener, Philip Merilees, had made it up when Lorenz sent none. Lorenz’s own answer was careful. If one flap can bring on a tornado, it can as well prevent one, and so can every other flap.
        </Prose>
        <Prose>
          The energy of a storm comes from the Sun, not from the insect. What the flap changes is which storms come, where and when. In this model a flap a million times weaker takes about two months to matter instead of a week or two, and then it matters just as much. Whether a real butterfly ever does is not certain. Its puff may be rubbed out by the stickiness of air before it can spread.
        </Prose>
        <DeepDive title="How far ahead could anyone see?" accentColor="fuchsia">
          <p>Useful forecasts of daily weather now reach about ten days. A study in 2019 estimated that starts ten times better would add up to five more, and that about two weeks is the end. In 2025 two researchers searched backwards for the best possible start for a learned model, and with it the model stayed useful beyond 30 days. The start had been chosen with knowledge of what came later, so it is no forecast. It may mean that the limit lies further out than thought, or that the learned model lacks part of the real chaos.</p>
          <p>Averages are another matter. Whether next winter will be milder than usual can sometimes be foretold months ahead, because the sea changes slowly. That side of the story is in <Link href="/chaos/what-stays-predictable" className={LINK}>What Stays Predictable</Link>.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>Many runs from slightly different starts show how much of a forecast can be trusted on a given day.</li>
          <li>Models are kept near the truth by steady corrections, weighed by how unsure both sides are.</li>
          <li>A tiny disturbance does not power a storm. It changes which weather comes.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <ModuleLink href="/diff-equations/lorenz">The Lorenz Equations</ModuleLink> in Differential Equations, and <Link href="/chaos/machines-that-learn-chaos" className={LINK}>Machines That Learn Chaos</Link> for a small learned model that you can train here.
        </p>
      </SummaryCard>
    </ChaosPageLayout>
  );
}
