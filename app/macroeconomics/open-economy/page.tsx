import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { MacroeconomicsPageLayout } from '@/components/Macroeconomics/MacroeconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ExchangeRates } from '@/components/Macroeconomics/Open/ExchangeRates';
import { CarryTrade } from '@/components/Macroeconomics/Open/CarryTrade';
import { Trinity } from '@/components/Macroeconomics/Open/Trinity';

export const metadata: Metadata = {
  title: 'The Open Economy | Macroeconomics | MathAtlas',
  description:
    'Fifty years of exchange rates with the events that moved them, uncovered interest parity and the carry trade simulated, and Mundell’s impossible trinity of pegs, capital flows and monetary policy.',
};

export default function OpenEconomyPage() {
  return (
    <MacroeconomicsPageLayout slug="open-economy">
      <PageHeader title="The Open Economy" theme="blue">
        <p>
          On 15 August 1971 Richard Nixon closed the “gold window”, ending the promise to swap dollars held by foreign governments
          for gold at $35 an ounce. The Bretton Woods system of fixed exchange rates collapsed within two years, and the world has
          lived with floating currencies, and the trade-offs they bring, ever since.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Fifty Years of Exchange Rates"
          theme="blue"
          description={
            <p>
              The dollar against the yen, the pound and the yuan, and against a broad basket. Measure any span and read the events
              that moved it.
            </p>
          }
        />
        <ExchangeRates />
        <DeepDive title="What Moves a Currency" accentColor="blue">
          <p>
            Over decades, exchange rates drift toward purchasing power parity: a currency whose prices rise faster tends to lose
            value. Over months, they move with interest rates, risk appetite and news, and are famously hard to predict. Richard
            Meese and Kenneth Rogoff (Journal of International Economics, 1983) showed that a random walk forecast exchange rates
            better than the economic models of the day, and the finding has proved hard to overturn.
          </p>
          <p>
            The dollar is special. Most international trade and debt is priced in dollars, and in a crisis investors everywhere
            want them. So the dollar tends to rise in global panics, even those that start in the US, as in 2008. The Fed
            lends dollars to other central banks through swap lines, used heavily in 2008 and March 2020.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Interest Parity and the Carry Trade"
          theme="blue"
          description={
            <p>
              Borrow where rates are low, invest where they are high. Theory says the currency move should cancel the gain. Set how
              far parity holds and how often crashes come, and run thirty traders for ten years.
            </p>
          }
        />
        <CarryTrade />
        <DeepDive title="The Forward Premium Puzzle" accentColor="blue">
          <p>
            Uncovered interest parity says that if Australian rates are 6% and Japanese rates 0.5%, the Australian dollar should be
            expected to fall about 5.5% a year against the yen. Covered parity, which uses forward contracts, holds closely; the
            uncovered version does not. Eugene Fama (Journal of Monetary Economics, 1984) found that high-interest currencies, if
            anything, tended to rise.
          </p>
          <p>
            Craig Burnside, Martin Eichenbaum, Sergio Rebelo and others, and Markus Brunnermeier, Stefan Nagel and Lasse Pedersen
            (2008), argued that carry profits are compensation for crash risk: high-yield currencies collapse in global panics,
            just when investors can least afford losses. In August 2024 a rise in Japanese rates helped trigger a rapid unwinding of
            yen carry trades and a one-day fall of 12% in Japan’s Nikkei index on 5 August.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Impossible Trinity"
          theme="blue"
          description={
            <p>
              A fixed exchange rate, free capital flows, an independent monetary policy: choose two. The anchor country raises its
              rates; see which corner gives way.
            </p>
          }
        />
        <Trinity />
        <DeepDive title="Mundell, Fleming and the Trilemma" accentColor="blue">
          <p>
            Robert Mundell and Marcus Fleming worked out in the early 1960s how monetary and fiscal policy behave in an open
            economy. With capital free to move, interest rates cannot stray from the anchor’s without the exchange rate moving.
            Mundell won the Nobel prize in 1999 and was an intellectual father of the euro, whose members gave up their own
            monetary policy entirely.
          </p>
          <p>
            Hélène Rey (2013) argued that the trilemma is really a dilemma: a global financial cycle driven by US monetary policy
            moves capital flows and asset prices everywhere, so even floating countries feel the Fed unless they restrict capital.
            Maurice Obstfeld, Jay Shambaugh and Alan Taylor (2005) found that the trilemma does hold in a century and a half of data:
            pegging countries with open capital markets follow the anchor’s rates.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="space-y-2 text-sm">
          <li>Since 1971 the major currencies float; the yen doubled after the 1985 Plaza Accord and the pound broke from the ERM in 1992.</li>
          <li>Uncovered interest parity predicts that high-yield currencies fall by the interest gap; on average they have not.</li>
          <li>Carry trades earn steady returns punctuated by crashes, compensation for risk that arrives in panics.</li>
          <li>A country can have only two of a fixed rate, free capital flows and its own monetary policy.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/macroeconomics/central-banks" className="text-module hover:underline">
            Central Banks and Interest Rates
          </Link>{' '}
          for what the anchor’s central bank is doing, and{' '}
          <Link href="/supply-and-demand" className="text-module hover:underline">
            Supply and Demand
          </Link>{' '}
          for the market forces behind any price, including a currency’s.
        </p>
      </SummaryCard>
    </MacroeconomicsPageLayout>
  );
}
