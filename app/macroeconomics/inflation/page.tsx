import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { MacroeconomicsPageLayout } from '@/components/Macroeconomics/MacroeconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { QuantityTheory } from '@/components/Macroeconomics/Inflation/QuantityTheory';
import { Velocity } from '@/components/Macroeconomics/Inflation/Velocity';
import { Hyperinflation } from '@/components/Macroeconomics/Inflation/Hyperinflation';

export const metadata: Metadata = {
  title: 'Inflation and Hyperinflation | Macroeconomics | MathAtlas',
  description:
    'The quantity theory of money on US data since 1960, the velocity of money and why it broke down, and Cagan’s model of hyperinflation with the Hanke–Krus table of history’s worst episodes.',
};

export default function InflationPage() {
  return (
    <MacroeconomicsPageLayout slug="inflation">
      <PageHeader title="Inflation and Hyperinflation" theme="blue">
        <p>
          “Inflation is always and everywhere a monetary phenomenon,” Milton Friedman wrote in 1963. In Hungary in July 1946
          prices doubled every fifteen hours. In the United States in the 2010s, the Fed multiplied the monetary base and inflation
          stayed below 2%. Both facts are true. This lesson works out when money drives prices and when it doesn’t.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="MV = PY"
          theme="blue"
          description={
            <p>
              Money times velocity equals prices times real output. Pick any years and see how the four terms grew; then compare
              money growth with inflation across every window since 1960.
            </p>
          }
        />
        <QuantityTheory />
        <DeepDive title="An Identity and a Theory" accentColor="blue">
          <p>
            The equation of exchange, set out by Irving Fisher in The Purchasing Power of Money (1911), is true by definition:
            velocity is just nominal GDP divided by the money stock, the number of times a dollar changes hands a year in buying
            final output. In growth rates, money growth plus velocity growth equals inflation plus real growth.
          </p>
          <p>
            The quantity theory adds two claims: velocity is stable, and real output is set by real things (workers, capital,
            technology) rather than by money. Then extra money growth must show up as inflation. Over long spans and across
            countries this works well; Robert Lucas’s Nobel lecture (1996) showed money growth and inflation lining up along a
            45-degree line in data for over a hundred countries. Over a few years, in a low-inflation country, it works badly,
            because velocity moves.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="When Velocity Broke"
          theme="blue"
          description={
            <p>
              Velocity against the interest rate on Treasury bills, quarter by quarter since 1959. Fit the relationship over
              different spans and watch it hold, then fail.
            </p>
          }
        />
        <Velocity />
        <DeepDive title="Monetarism’s Rise and Fall" accentColor="blue">
          <p>
            In October 1979 Paul Volcker’s Fed announced it would target the growth of bank reserves and money rather than
            interest rates. Rates swung wildly, reaching 19% in 1981, and inflation fell from over 13% to under 4% by 1983. But
            deregulation in the early 1980s allowed interest on checking accounts and money market deposit accounts, and the
            link between money and spending loosened. The Fed quietly dropped money targets in 1982.
          </p>
          <p>
            In July 1993 Alan Greenspan told Congress that the Fed had downgraded M2 as a guide to policy. In 2000 Congress
            stopped requiring the Fed to set money growth ranges at all. After 2008, with interest rates near zero, holding money
            cost almost nothing, and velocity fell to record lows. In 2020–21, M2 grew 27% in a year, and the inflation that
            followed revived interest in money. Economists still disagree over how much the money growth itself mattered.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Hyperinflation"
          theme="blue"
          description={
            <p>
              Phillip Cagan’s 1956 model: a government prints money, people expect inflation and hold less of it, and prices rise
              faster still. Find the point where it runs away, then stop the press.
            </p>
          }
        />
        <Hyperinflation />
        <DeepDive title="Cagan, Sargent and How Hyperinflations End" accentColor="blue">
          <p>
            Cagan’s study, “The Monetary Dynamics of Hyperinflation” in Friedman’s Studies in the Quantity Theory of Money
            (1956), defined hyperinflation as prices rising more than 50% a month and examined seven episodes in Europe after the
            two world wars. He estimated how strongly people cut their real money holdings as expected inflation rose and found
            that governments in hyperinflation printed money faster than the rate that maximised their real revenue.
          </p>
          <p>
            Thomas Sargent’s “The Ends of Four Big Inflations” (1982) argued that the Austrian, Hungarian, Polish and German
            hyperinflations of the 1920s stopped abruptly, without long recessions, once governments changed regime: balancing
            budgets, creating independent central banks and pledging not to print money for deficits. The cause was fiscal, and
            the cure was credible. Zimbabwe’s hyperinflation ended in 2009 when it abandoned its currency for the US dollar and
            South African rand.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="space-y-2 text-sm">
          <li>MV = PY always holds; the quantity theory adds that velocity is stable, so extra money becomes inflation.</li>
          <li>Over long spans money growth and inflation line up; over a few years velocity moves with interest rates and more.</li>
          <li>M2 velocity tracked interest rates until about 1990, then broke away, and money targets were abandoned.</li>
          <li>Hyperinflations are fiscal: governments print to pay bills, and expectations make inflation feed on itself.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/macroeconomics/real-and-nominal" className="text-module hover:underline">
            Real and Nominal
          </Link>{' '}
          for how inflation is measured, and{' '}
          <Link href="/macroeconomics/debt-and-deficits" className="text-module hover:underline">
            Debt and Deficits
          </Link>{' '}
          for the government budget behind it.
        </p>
      </SummaryCard>
    </MacroeconomicsPageLayout>
  );
}
