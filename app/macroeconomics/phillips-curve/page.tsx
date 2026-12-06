import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { MacroeconomicsPageLayout } from '@/components/Macroeconomics/MacroeconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { PhillipsScatter } from '@/components/Macroeconomics/Phillips/PhillipsScatter';
import { Accelerationist } from '@/components/Macroeconomics/Phillips/Accelerationist';
import { ExpectationsFit } from '@/components/Macroeconomics/Phillips/ExpectationsFit';

export const metadata: Metadata = {
  title: 'The Phillips Curve | Macroeconomics | MathAtlas',
  description:
    'US unemployment against inflation since 1949, era by era; Friedman and Phelps’s accelerationist argument simulated; and the expectations-augmented Phillips curve fitted live to find how expectations are formed.',
};

export default function PhillipsCurvePage() {
  return (
    <MacroeconomicsPageLayout slug="phillips-curve">
      <PageHeader title="The Phillips Curve" theme="blue">
        <p>
          Is there a trade-off between unemployment and inflation? In 1958 the New Zealand economist A. W. (Bill) Phillips
          plotted almost a century of British data and found that wages rose fastest when unemployment was low. For a decade
          policymakers treated the curve as a menu. Then it fell apart, and the way it fell apart changed macroeconomics.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Seventy-Five Years of Points"
          theme="blue"
          description={
            <p>
              Every year since 1949, unemployment against inflation, coloured by decade. Choose an era and fit a straight line
              through it.
            </p>
          }
        />
        <PhillipsScatter />
        <DeepDive title="From Phillips to Samuelson and Solow" accentColor="blue">
          <p>
            Phillips’s paper, “The Relation between Unemployment and the Rate of Change of Money Wage Rates in the United
            Kingdom, 1861–1957” (Economica, 1958), fitted a curve to wage inflation. Two years later Paul Samuelson and Robert
            Solow redrew it for the US with price inflation (American Economic Review, 1960), estimating that price stability would
            need unemployment of 5–6%, and that 3% unemployment would cost about 4–5% inflation a year. They were careful to
            say the menu might shift. Others were less careful.
          </p>
          <p>
            Through the 1960s unemployment fell from 6.7% to 3.5% and inflation rose from about 1% to about 6%, and the points
            marched up the curve. In the 1970s they left it altogether: 1975 brought unemployment of 8.5% with inflation still
            between 7% and 9%, depending on the measure. Phillips himself, who also built the hydraulic computer in Cycles and Chaos, had died in 1975.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Accelerationist Argument"
          theme="blue"
          description={
            <p>
              Hold unemployment below its natural rate and watch what happens to inflation when people learn from experience. Then
              anchor their expectations and try again.
            </p>
          }
        />
        <Accelerationist />
        <DeepDive title="Friedman, Phelps and the Natural Rate" accentColor="blue">
          <p>
            Edmund Phelps (Economica, 1967) and Milton Friedman, in his presidential address to the American Economic Association
            in December 1967 (published 1968), argued that the trade-off exists only while inflation surprises people. Workers and
            firms care about real wages; once they expect inflation they build it into wage deals, and unemployment returns to a
            natural rate set by real things such as how quickly jobs and workers are matched.
          </p>
          <p>
            So the curve shifts up with expected inflation: π = πᵉ − κ(u − u*). If expectations simply follow last year’s
            inflation, keeping unemployment below u* makes inflation accelerate year after year. The natural rate is sometimes
            called the NAIRU, the non-accelerating-inflation rate of unemployment. Both men later won the Nobel prize, Friedman in
            1976 and Phelps in 2006, partly for this.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Finding the Curve Again"
          theme="blue"
          description={
            <p>
              Subtract expected inflation from actual inflation, plot the surprise against the unemployment gap, and let the data
              choose how much weight people put on last year’s inflation.
            </p>
          }
        />
        <ExpectationsFit />
        <DeepDive title="Is the Phillips Curve Dead?" accentColor="blue">
          <p>
            From the 1990s inflation barely responded to anything. Unemployment hit 10% in 2009 and inflation stayed positive;
            it fell to 3.5% in 2019 and inflation stayed below 2%. Olivier Blanchard (2016) and others concluded that
            expectations had become anchored at the Fed’s target, and that the curve had also flattened.
          </p>
          <p>
            Then 2021–22 brought the highest inflation in forty years, with unemployment low and job vacancies at records. Ben
            Bernanke and Blanchard (2023) attributed most of the initial surge to energy and food prices and supply shortages,
            with tight labour markets mattering more as it persisted. Several economists argue the curve is steeper when the
            labour market is very tight, so the trade-off may be nonlinear, flat most of the time and steep at the extremes.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="space-y-2 text-sm">
          <li>In the 1960s US data traced a downward-sloping Phillips curve; in the 1970s it vanished into stagflation.</li>
          <li>Friedman and Phelps: the trade-off is temporary, because expected inflation shifts the curve.</li>
          <li>With backward-looking expectations, holding unemployment below its natural rate makes inflation accelerate.</li>
          <li>Since the 1990s the data prefer expectations anchored near 2%, and the curve has been very flat: big swings in unemployment barely moved inflation.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/cycles-and-chaos" className="text-module hover:underline">
            Cycles and Chaos
          </Link>{' '}
          for Phillips’s hydraulic computer, and{' '}
          <Link href="/macroeconomics/expectations-and-credibility" className="text-module hover:underline">
            Expectations and Credibility
          </Link>{' '}
          for how a central bank anchors expectations.
        </p>
      </SummaryCard>
    </MacroeconomicsPageLayout>
  );
}
