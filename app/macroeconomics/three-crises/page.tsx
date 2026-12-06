import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { MacroeconomicsPageLayout } from '@/components/Macroeconomics/MacroeconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { SameAxes } from '@/components/Macroeconomics/Crises/SameAxes';
import { RecoveryScorecard } from '@/components/Macroeconomics/Crises/RecoveryScorecard';
import { DebtDeflation } from '@/components/Macroeconomics/Crises/DebtDeflation';

export const metadata: Metadata = {
  title: 'Three Crises | Macroeconomics | MathAtlas',
  description:
    'The Great Depression, the Great Recession and the pandemic recession on the same axes from each peak, a recovery scorecard with the 1930s unemployment debate, and Irving Fisher’s debt deflation.',
};

export default function ThreeCrisesPage() {
  return (
    <MacroeconomicsPageLayout slug="three-crises">
      <PageHeader title="Three Crises" theme="blue">
        <p>
          Three times in a century the US economy fell off a cliff: after August 1929, after December 2007 and in March 2020.
          The causes were different, the policy responses were very different, and so were the recoveries. Putting them on the
          same axes, measured from each peak, shows what policymakers learned and at what cost.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="On the Same Axes"
          theme="blue"
          description={
            <p>
              Industrial production, jobs, prices or unemployment, month by month from each business-cycle peak. Add the
              smaller recessions of 1937, 1973 and 1981 for comparison.
            </p>
          }
        />
        <SameAxes />
        <DeepDive title="What Made the Depression Great" accentColor="blue">
          <p>
            From 1929 to 1933 industrial production halved, real GDP fell by about a quarter and consumer prices by about a
            quarter. About 9,000 banks failed. Milton Friedman and Anna Schwartz’s Monetary History of the United States (1963)
            blamed the Federal Reserve for letting the money supply fall by a third as banks failed. Ben Bernanke (American
            Economic Review, 1983) added that bank failures destroyed the information and relationships needed to lend, so credit
            dried up even for sound borrowers. Barry Eichengreen’s Golden Fetters (1992) showed that countries recovered in the
            order in which they left the gold standard; the US left in 1933, and output began to recover at once.
          </p>
          <p>
            In 2008 the Fed under Bernanke, a scholar of the Depression, cut rates to zero, lent to banks and markets on an
            enormous scale and began quantitative easing, and Congress passed stimulus. In 2020 the response was faster and larger
            still. Bernanke shared the 2022 Nobel prize with Douglas Diamond and Philip Dybvig for research on banks and crises.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Recovery Scorecard"
          theme="blue"
          description={
            <p>
              How deep did each downturn go, and how long until output or jobs regained their peak? And how high was unemployment
              in the 1930s, really?
            </p>
          }
        />
        <RecoveryScorecard />
        <DeepDive title="Why Some Recoveries Are Slow" accentColor="blue">
          <p>
            Carmen Reinhart and Kenneth Rogoff’s This Time Is Different (2009) found that recessions following banking crises are
            deeper and recoveries much slower than ordinary ones, because households and banks spend years repairing their balance
            sheets. Atif Mian and Amir Sufi’s House of Debt (2014) traced the weak recovery after 2008 to the collapse in spending
            by indebted homeowners.
          </p>
          <p>
            The pandemic was different: a deliberate shutdown of a healthy economy, with household incomes propped up by transfers.
            Payroll jobs regained their February 2020 level by June 2022. The 1937–38 relapse is a warning in the other direction:
            the Fed doubled reserve requirements and the government tightened its budget while the recovery was still young, and
            industrial production fell by about a third.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Debt Deflation"
          theme="blue"
          description={
            <p>
              Irving Fisher’s explanation of the Depression: when prices fall, debts fixed in dollars grow heavier. Set the price
              trend and watch a borrower fall further behind while repaying.
            </p>
          }
        />
        <DebtDeflation />
        <DeepDive title="Fisher’s Nine Steps" accentColor="blue">
          <p>
            Irving Fisher had been America’s most famous economist and lost his fortune in the crash. In “The Debt-Deflation Theory
            of Great Depressions” (Econometrica, 1933) he described a chain: over-indebtedness leads to distress selling, which
            shrinks bank deposits and the money supply, which lowers prices, which raises the real burden of debts, which causes more
            distress selling. The cure, he argued, was to stop the fall in prices, by reflation if necessary.
          </p>
          <p>
            This is why central banks fear deflation more than mild inflation, and why the Fed’s 2% target leaves room above zero.
            Japan spent much of 1998–2013 with falling prices, and the European Central Bank fought deflation in 2014–16. Hyman
            Minsky extended Fisher’s ideas into a theory of how stability breeds the borrowing that causes instability.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="space-y-2 text-sm">
          <li>1929–33 halved industrial production and brought deflation; no postwar downturn comes close.</li>
          <li>Recessions after banking crises are deep and slow; the pandemic recession was the sharpest and the briefest.</li>
          <li>How you count relief workers changes 1936 unemployment from about 17% to about 10%.</li>
          <li>Falling prices raise the real burden of debts, so deflation can feed on itself.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/bubbles-and-panics" className="text-module hover:underline">
            Bubbles and Panics
          </Link>{' '}
          for bank runs and manias, and{' '}
          <Link href="/macroeconomics/business-cycles" className="text-module hover:underline">
            Business Cycles
          </Link>{' '}
          for how recessions are dated.
        </p>
      </SummaryCard>
    </MacroeconomicsPageLayout>
  );
}
