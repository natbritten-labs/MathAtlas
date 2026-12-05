import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { MacroeconomicsPageLayout } from '@/components/Macroeconomics/MacroeconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { RecessionChart } from '@/components/Macroeconomics/Cycles/RecessionChart';
import { RecessionRules } from '@/components/Macroeconomics/Cycles/RecessionRules';
import { OkunsLaw } from '@/components/Macroeconomics/Cycles/OkunsLaw';

export const metadata: Metadata = {
  title: 'Business Cycles | Macroeconomics | MathAtlas',
  description:
    'US real GDP since 1947 with NBER recessions shaded, how recessions are dated, the Sahm rule versus two negative quarters, and Okun’s law fitted on real data.',
};

export default function BusinessCyclesPage() {
  return (
    <MacroeconomicsPageLayout slug="business-cycles">
      <PageHeader title="Business Cycles" theme="blue">
        <p>
          The US economy has grown more than elevenfold in real terms since 1947, but not smoothly. Twelve times it has shrunk,
          for as little as two months and as long as eighteen. Who decides when a recession starts, and can anyone tell in
          time to do something about it?
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Eighty Years of Expansions and Recessions"
          theme="blue"
          description={
            <p>
              Real GDP against CBO’s estimate of potential output, with every recession shaded grey. Switch to growth rates or the
              output gap, and click a recession (or use the slider) to measure it.
            </p>
          }
        />
        <RecessionChart />
        <DeepDive title="How Recessions Are Dated" accentColor="blue">
          <p>
            In the United States, recessions are dated by the Business Cycle Dating Committee of the National Bureau of Economic
            Research, a private, non-profit research group, rather than by the government. The NBER’s tradition goes back to
            Wesley Mitchell and Arthur Burns, whose <em>Measuring Business Cycles</em> (1946) defined a cycle as expansions
            occurring at about the same time in many economic activities, followed by similarly general contractions.
          </p>
          <p>
            Today the committee defines a recession as “a significant decline in economic activity that is spread across the
            economy and that lasts more than a few months”, weighing depth, diffusion and duration. It looks at real personal
            income less transfers, payroll employment, household employment, real consumer spending, wholesale and retail sales,
            and industrial production, as well as GDP and GDI. It announces dates long after the fact: the December 2007 peak was
            declared in December 2008, and the June 2009 trough in September 2010.
          </p>
          <p>
            The 2020 recession shows the trade-off. It lasted only two months, February to April, far shorter than the usual
            minimum, but the decline was so deep and so widespread that the committee called it a recession anyway.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Calling a Recession in Time"
          theme="blue"
          description={
            <p>
              The NBER speaks months late, so policymakers use rules of thumb. Set the Sahm rule’s threshold and compare its record
              with the familiar two-negative-quarters rule.
            </p>
          }
        />
        <RecessionRules />
        <DeepDive title="The Sahm Rule, and Its Limits" accentColor="blue">
          <p>
            Claudia Sahm, then at the Federal Reserve Board, proposed the rule in 2019 as a trigger for automatic stimulus
            payments: when the three-month average unemployment rate rises 0.5 points above its lowest level of the previous
            twelve months, the economy is almost certainly in recession. Rising unemployment tends to feed on itself, as laid-off
            workers spend less and more firms cut jobs, so a small rise is an unusually good signal.
          </p>
          <p>
            In August 2024 the July jobs report, with unemployment at 4.3%, triggered the rule. No recession followed (as of late 2026), and Sahm
            herself argued that the rise came largely from a surge of new entrants to the labour force, including immigrants,
            rather than from layoffs. Rules that worked through a dozen recessions can still fail, because a dozen is a small
            sample.
          </p>
          <p>
            The two-quarter rule is simpler but less reliable. It depends on GDP figures that are revised for years: in the
            current data it misses the 1960 and 2001 recessions entirely and flags a fall in 1947 that the NBER never dated.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Okun’s Law"
          theme="blue"
          description={
            <p>
              Faster growth, falling unemployment: every year since 1949 as a dot. Choose the years to fit and click any dot to
              compare it with the line.
            </p>
          }
        />
        <OkunsLaw />
        <DeepDive title="A Rule of Thumb, Not a Law" accentColor="blue">
          <p>
            Arthur Okun, later chair of President Johnson’s Council of Economic Advisers, noticed in 1962 that each percentage
            point by which output fell short of its potential came with roughly a third of a point more unemployment. The
            relation holds because firms hoard some labour in downturns, hours fall as well as heads, and some people leave the
            labour force rather than look for work.
          </p>
          <p>
            Fitting changes on growth, as here, gives two numbers: the slope, and the growth rate at which unemployment holds
            steady, roughly the economy’s trend growth. Laurence Ball, Daniel Leigh and Prakash Loungani (2017) found the law
            remarkably stable across countries and over time, with slopes from about −0.3 to −0.5 in the US. The pandemic was the
            great exception, because lockdowns cut jobs far more than they cut output.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="space-y-2 text-sm">
          <li>US recessions are dated by the NBER, by depth, breadth and duration across many indicators, months after the fact.</li>
          <li>Since 1948 the US has had twelve recessions, averaging about ten months, between expansions averaging about five years.</li>
          <li>The Sahm rule spots recessions within a few months from unemployment alone, but it misfired in 2024.</li>
          <li>Two negative quarters of GDP is a folk rule that misses some recessions.</li>
          <li>Okun’s law: each point of growth above trend lowers unemployment by roughly 0.4 points.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/cycles-and-chaos/multiplier-accelerator" className="text-module hover:underline">
            The Multiplier and the Accelerator
          </Link>{' '}
          for an economy that cycles on its own, and{' '}
          <Link href="/statistics/regression" className="text-module hover:underline">
            Regression
          </Link>{' '}
          for how the Okun line is fitted.
        </p>
      </SummaryCard>
    </MacroeconomicsPageLayout>
  );
}
