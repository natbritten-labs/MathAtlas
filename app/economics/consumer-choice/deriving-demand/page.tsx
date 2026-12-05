import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsPageLayout } from '@/components/Economics/EconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { TraceTheDemandCurve } from '@/components/Economics/ConsumerChoice/DerivingDemand/TraceTheDemandCurve';
import { AddUpTheMarket } from '@/components/Economics/ConsumerChoice/DerivingDemand/AddUpTheMarket';
import { WhatMovesTheCurve } from '@/components/Economics/ConsumerChoice/DerivingDemand/WhatMovesTheCurve';

export const metadata: Metadata = {
  title: 'From Choices to Demand | Consumer Choice | Economics Atlas',
  description:
    'Watch an individual demand curve draw itself from the best bundle as the price changes, add buyers horizontally into market demand, and separate movements along demand from shifts.',
};

export default function DerivingDemandPage() {
  return (
    <EconomicsPageLayout moduleId="consumer-choice" slug="deriving-demand">
      <PageHeader title="From Choices to Demand" theme="violet">
        <p>
          A demand curve is usually drawn as a given: a downward-sloping line on a price chart. Here it is built from
          scratch. Change the price of coffee, let the buyer choose their best bundle again, and record the quantity. Do it
          at every price and the demand curve appears; do it for every buyer and you have a market.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Trace the Demand Curve"
          theme="violet"
          description={
            <p>
              Press Sweep the price down, or drag the price slider yourself. Above, the budget line pivots and the best
              bundle moves; below, each price is plotted against the cups chosen at it. Try coffee and tea for a demand
              curve with a jump.
            </p>
          }
        />
        <TraceTheDemandCurve />
        <DeepDive title="The Individual Demand Curve" accentColor="violet">
          <p>
            Holding income, the other price and tastes fixed, the best bundles at different prices of coffee form the{' '}
            <em>price-consumption path</em>. Reading off just the coffee quantity at each price gives the buyer&apos;s{' '}
            <em>individual demand curve</em>. Economists draw it with price on the vertical axis, a convention from Alfred
            Marshall&apos;s <em>Principles of Economics</em> (1890), even though price is the thing being varied.
          </p>
          <p>
            Each kind of taste leaves its signature. Cobb-Douglas buyers spend a fixed amount on coffee, so the curve is a
            hyperbola, price × quantity = constant, with price elasticity exactly −1. Complements respond to the price of
            the pair. Perfect substitutes give an all-or-nothing curve. Quasilinear buyers have a curve that does not
            depend on income, which makes it equal to their marginal willingness to pay, cup by cup.
          </p>
          <p>
            The <em>law of demand</em>, that demand curves slope down, is not a theorem: a 
            <Link href="/economics/consumer-choice/income-and-substitution" className="text-module hover:underline">Giffen good</Link> breaks it. What is a theorem is that compensated demand slopes down, and that ordinary demand does too for
            every normal good.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Add Up the Market"
          theme="violet"
          description={
            <p>
              Three buyers, three demand curves. Move the price and watch each buyer&apos;s quantity stack up into the
              market total. Switch buyers off, change their budgets, and replace Cleo with a crowd of tea drinkers to see
              the jump smooth out.
            </p>
          }
        />
        <AddUpTheMarket />
        <DeepDive title="Horizontal Summation" accentColor="violet">
          <p>
            Market demand at a price is the total quantity all buyers want at that price: Q(p) = x<sub>1</sub>(p) + x
            <sub>2</sub>(p) + … . On the chart that is a <em>horizontal</em> sum, adding quantities across at each height,
            never adding prices. Where a buyer enters or leaves the market, the total curve has a kink or a jump.
          </p>
          <p>
            With many buyers, each switching at a different price, the individual jumps average into a smooth curve. This
            is one reason smooth market demand is a reasonable model even if individual purchases are lumpy: you buy one
            car or none, but a city of buyers responds gradually.
          </p>
          <p>
            Market demand depends on the distribution of income, not just its total: move money from Ana to Cleo and the
            market curve changes shape. Only under special conditions (identical, homothetic tastes, or quasilinear ones)
            does a market behave like a single &quot;representative&quot; buyer.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="What Moves the Curve"
          theme="violet"
          description={
            <p>
              Move the coffee price and the point slides along the curve. Move income or the price of the other good and
              the whole curve shifts away from the dashed starting curve. Switch between tea, books and croissants and see
              the other good&apos;s price push in opposite directions.
            </p>
          }
        />
        <WhatMovesTheCurve />
        <DeepDive title="Shifts, Movements and Elasticities" accentColor="violet">
          <p>
            A change in a good&apos;s own price moves along the demand curve: a change in <em>quantity demanded</em>.
            Anything else that changes what the buyer chooses at each price shifts the curve: a change in{' '}
            <em>demand</em>. Income, the prices of related goods, tastes and the number of buyers are the usual
            shifters.
          </p>
          <p>
            Goods are <em>substitutes</em> when a rise in one&apos;s price raises demand for the other, and{' '}
            <em>complements</em> when it lowers it. With CES tastes the answer hinges on one parameter, the{' '}
            <em>elasticity of substitution</em> σ: above 1 the goods are gross substitutes, below 1 gross complements, and at
            exactly 1 (Cobb-Douglas) the other price has no effect at all.
          </p>
          <p>
            Three elasticities summarize a demand curve locally: own-price elasticity (percent change in quantity per
            percent change in own price), income elasticity, and cross-price elasticity. Because a buyer&apos;s demands do
            not change when all prices and income scale together, the three add up to zero, a check you can make on the
            readouts.
          </p>
        </DeepDive>
      </section>

      <p className="mt-10 text-sm text-muted-foreground">
        See also:{' '}
        <Link href="/economics/supply-and-demand" className="text-module hover:underline">
          Supply and Demand
        </Link>{' '}
        for what market demand meets on the other side, and{' '}
        <Link href="/economics/firms-and-markets" className="text-module hover:underline">
          Firms and Markets
        </Link>{' '}
        for how sellers respond to the demand curve they face.
      </p>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>Re-solving the buyer&apos;s problem at every price traces the individual demand curve.</li>
          <li>Different tastes leave different signatures: hyperbolas, all-or-nothing steps, income-free curves.</li>
          <li>Market demand is the horizontal sum of individual demands; many lumpy buyers make a smooth curve.</li>
          <li>Own price moves you along the curve; income, related prices and tastes shift it.</li>
          <li>The elasticity of substitution decides whether another good is a substitute or a complement.</li>
        </ul>
      </SummaryCard>
    </EconomicsPageLayout>
  );
}
