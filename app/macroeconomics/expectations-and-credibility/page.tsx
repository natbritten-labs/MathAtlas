import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { MacroeconomicsPageLayout } from '@/components/Macroeconomics/MacroeconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { SacrificeRatio } from '@/components/Macroeconomics/Credibility/SacrificeRatio';
import { TimeInconsistency } from '@/components/Macroeconomics/Credibility/TimeInconsistency';
import { RunTheFed } from '@/components/Macroeconomics/Credibility/RunTheFed';

export const metadata: Metadata = {
  title: 'Expectations and Credibility | Macroeconomics | MathAtlas',
  description:
    'The sacrifice ratio of the Volcker disinflation and of 2022–25 measured on US data, Kydland and Prescott’s time-inconsistency problem, and a game in which you run the Fed while the public decides whether to believe you.',
};

export default function ExpectationsAndCredibilityPage() {
  return (
    <MacroeconomicsPageLayout slug="expectations-and-credibility">
      <PageHeader title="Expectations and Credibility" theme="blue">
        <p>
          Inflation depends on the inflation people expect. Workers ask for raises to cover it; firms set prices to keep up with
          it. So a central bank’s most valuable asset is not its control of interest rates but the public’s belief that it will
          keep inflation low. This lesson measures what that belief is worth and lets you try to earn it.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Price of Disinflation"
          theme="blue"
          description={
            <p>
              Bringing inflation down usually costs jobs. The sacrifice ratio measures how many. Compare Paul Volcker’s
              disinflation of the early 1980s with the one after 2022.
            </p>
          }
        />
        <SacrificeRatio />
        <DeepDive title="Volcker and the Soft Landing" accentColor="blue">
          <p>
            Paul Volcker became Fed chair in August 1979 with CPI inflation above 11%. On 6 October 1979 the Fed changed its
            operating procedures and let interest rates rise as far as needed. The funds rate averaged 19.1% in June 1981, and
            two recessions followed, in 1980 and 1981–82, with unemployment peaking at 10.8% in November and December 1982. By
            1983 inflation was under 4%.
          </p>
          <p>
            The 2021–22 surge peaked at 9.1% CPI inflation in June 2022. The Fed raised rates from near zero to 5.25–5.5% by July
            2023. Inflation fell back toward 3% with unemployment staying close to 4%, an outcome widely called a soft landing
            and one many forecasters had doubted. Economists point to healing supply chains and to expectations that, unlike in
            the 1970s, stayed anchored: five-year expected inflation measured from Treasury bonds stayed between about 2% and
            3.5% throughout.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Rules Rather Than Discretion"
          theme="blue"
          description={
            <p>
              A central bank that would like output a little higher is tempted to surprise people with inflation. Set its
              ambitions and see where rational expectations take it.
            </p>
          }
        />
        <TimeInconsistency />
        <DeepDive title="Kydland, Prescott, Barro and Gordon" accentColor="blue">
          <p>
            Finn Kydland and Edward Prescott’s “Rules Rather than Discretion: The Inconsistency of Optimal Plans” (Journal of
            Political Economy, 1977) showed that a policymaker who re-optimises each period can end up worse off than one who
            commits. The best plan, promising low inflation, is not the best thing to do once people have believed it. They won the
            Nobel prize in 2004.
          </p>
          <p>
            Robert Barro and David Gordon (Journal of Monetary Economics, 1983) turned this into the model in the demo. Its
            lesson shaped central banking: make the central bank independent of politicians who want booms before elections, give
            it a clear mandate, and appoint a governor more averse to inflation than society (Kenneth Rogoff, 1985). New Zealand
            adopted the first formal inflation target in 1990; the Fed adopted its explicit 2% target in January 2012.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Run the Fed"
          theme="blue"
          description={
            <p>
              Five years in office, one decision a quarter. Pick a scenario, set the rate, and step forward. The public is
              watching your record, and its trust moves expectations.
            </p>
          }
        />
        <RunTheFed />
        <DeepDive title="Why Credibility Changes the Arithmetic" accentColor="blue">
          <p>
            In the game, expected inflation is a weighted average of the 2% target and current inflation, with credibility as the
            weight. When credibility is high, a supply shock passes through prices once and fades; the central bank can “look
            through” it. When credibility is low, every shock becomes the next quarter’s expected inflation, and only a costly
            recession can break the spiral.
          </p>
          <p>
            Real central banks track expectations closely, in surveys of households (the University of Michigan), professional
            forecasters (the Philadelphia Fed) and markets (inflation-protected Treasury bonds). Ben Bernanke argued in 2007 that
            anchored expectations were the main reason the oil shocks of the 2000s did not repeat the 1970s.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="space-y-2 text-sm">
          <li>The sacrifice ratio divides the extra unemployment of a disinflation by the fall in inflation.</li>
          <li>The Volcker disinflation cost about a point-year of extra unemployment for each point of inflation removed; 2022–25 cost almost none.</li>
          <li>Discretion produces an inflation bias with no gain in output; commitment and independence avoid it.</li>
          <li>Credibility anchors expectations, so shocks fade instead of feeding on themselves.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/macroeconomics/central-banks" className="text-module hover:underline">
            Central Banks and Interest Rates
          </Link>{' '}
          for the Taylor rule, and{' '}
          <Link href="/macroeconomics/phillips-curve" className="text-module hover:underline">
            The Phillips Curve
          </Link>{' '}
          for how expectations shift the trade-off.
        </p>
      </SummaryCard>
    </MacroeconomicsPageLayout>
  );
}
