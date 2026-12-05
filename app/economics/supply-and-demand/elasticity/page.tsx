import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsPageLayout } from '@/components/Economics/EconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ElasticityAlongLine } from '@/components/Economics/SupplyAndDemand/Elasticity/ElasticityAlongLine';
import { ElasticityCompare } from '@/components/Economics/SupplyAndDemand/Elasticity/ElasticityCompare';
import { HarvestShock } from '@/components/Economics/SupplyAndDemand/Elasticity/HarvestShock';

export const metadata: Metadata = {
  title: 'Elasticity | Supply and Demand | Economics Atlas',
  description:
    'Price elasticity of demand along a straight line, the revenue rectangle and its peak, elasticities of real goods, and why bad harvests can make farmers richer.',
};

export default function ElasticityPage() {
  return (
    <EconomicsPageLayout moduleId="supply-and-demand" slug="elasticity">
      <PageHeader title="Elasticity" theme="amber">
        <p>
          Raise the price of salt and people buy almost as much as before. Raise the price of one brand of cereal and
          shoppers reach for the box next to it. Elasticity measures that difference, in percentages, and it decides whether a
          higher price brings in more money or less.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Elasticity Along a Straight Line"
          theme="amber"
          description={
            <p>
              Drag the point along the demand for concert tickets. The violet rectangle is revenue, price times quantity; on the
              right it is plotted against the same price axis. Then raise or cut the price by 10% and see what is gained and
              lost.
            </p>
          }
        />
        <ElasticityAlongLine />
        <DeepDive title="Price Elasticity and Revenue" accentColor="amber">
          <p>
            The <em>price elasticity of demand</em> is the percentage change in quantity demanded divided by the percentage
            change in price that caused it. If a 10% rise in price cuts sales by 20%, the elasticity is −2. Because demand
            slopes down it is negative, and people often quote just its size. Demand is <em>elastic</em> when the size is
            above 1, <em>inelastic</em> when below 1, and <em>unit elastic</em> at exactly 1.
          </p>
          <p>
            For small changes, elasticity at a point is (dQ/dP) × (P/Q): the slope of the curve, read sideways, scaled by
            where you are. On a straight line the slope is constant but P/Q is not. Near the top the price is high and the
            quantity small, so any change in quantity is a big percentage; near the bottom it is the reverse. For P = a − bQ
            the elasticity works out to −P/(a − P), which is −1 exactly halfway down.
          </p>
          <p>
            <em>Total revenue</em> P × Q changes for two reasons when the price rises: each unit sold brings in more (the green
            rectangle), and fewer units are sold (the rose one). Elasticity says which wins. With elastic demand the lost
            sales dominate and revenue falls; with inelastic demand the higher price dominates and revenue rises. Revenue is
            therefore largest where demand is unit elastic, at half the choke price on a straight line. In calculus terms,
            dR/dP = Q(1 + ε), where ε is the elasticity, and this is zero when ε = −1; see{' '}
            <Link href="/differential-calculus" className="text-module hover:underline">
              Differential Calculus
            </Link>{' '}
            for the derivative and{' '}
            <Link href="/optimization" className="text-module hover:underline">
              Optimization
            </Link>{' '}
            for finding maxima.
          </p>
          <p>
            Elasticity is the economist’s favourite measure because it has no units: it is the same whether quantity is
            counted in cups or gallons and price in dollars or yen, so elasticities can be compared across goods and
            countries.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Same Price Rise, Different Goods"
          theme="amber"
          description={
            <p>
              Pick a good and change its price. Every curve starts from the same point, so the only difference is how strongly
              buyers respond, and whether total spending on the good goes up or down.
            </p>
          }
        />
        <ElasticityCompare />
        <DeepDive title="What Makes Demand Elastic" accentColor="amber">
          <p>The size of an elasticity is not arbitrary. Demand tends to be more elastic when:</p>
          <ul className="list-disc space-y-1 pl-6">
            <li>
              <strong>Close substitutes exist.</strong> One brand of cereal has dozens; salt has almost none.
            </li>
            <li>
              <strong>The market is narrowly defined.</strong> Demand for “food” is very inelastic, demand for one café’s
              coffee very elastic.
            </li>
            <li>
              <strong>The good is a luxury rather than a necessity</strong>, for that buyer.
            </li>
            <li>
              <strong>It takes a large share of the budget</strong>, so a price rise is noticed.
            </li>
            <li>
              <strong>Buyers have time to adjust.</strong> Gasoline is the textbook case: in the first year people mostly
              drive the same car the same distance, but over several years they buy more efficient cars and move.
            </li>
          </ul>
          <p>
            The <em>arc</em> or <em>midpoint elasticity</em> measures elasticity between two points by computing each
            percentage change relative to the average of its start and end values. A rise from $100 to $110 and a fall from
            $110 to $100 then count as the same 9.5% change, so the answer does not depend on direction.
          </p>
          <p>
            The curves here have <em>constant elasticity</em>, Q = A × P to the power −e, the shape most empirical studies
            estimate because its elasticity is the same at every price. Real estimates vary widely with country, period and
            method; the values in the demo are round numbers in the commonly reported ranges.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Good Harvest, Bad Year"
          theme="amber"
          description={
            <p>
              Once a harvest is in, supply is fixed: the crop must sell for whatever it fetches. Make the harvest better or worse
              and watch the price and farmers’ total revenue. Then change how elastic demand is.
            </p>
          }
        />
        <HarvestShock />
        <DeepDive title="King’s Law and the Farm Problem" accentColor="amber">
          <p>
            Around 1696 the English statistician Gregory King noticed that a small shortfall in the grain harvest raised the
            price by much more than the shortfall, so that a bad harvest could bring farmers more money in total than a good
            one. In modern terms: demand for staple food is inelastic. With a fixed harvest, the percentage change in price is
            roughly the percentage change in quantity divided by the elasticity, so an elasticity of 0.3 turns a 10% shortfall
            into a price rise of about 33%.
          </p>
          <p>
            The flip side is the <em>farm problem</em>: as technology raises yields year after year, supply keeps shifting
            right against inelastic demand, prices fall and farm incomes lag. This is one reason governments have so often
            supported farm prices, with consequences explored in{' '}
            <Link href="/economics/supply-and-demand/price-controls" className="text-module hover:underline">
              Price Ceilings and Floors
            </Link>
            .
          </p>
          <p>
            The same logic explains why oil prices swing so violently: in the short run both demand and supply of oil are very
            inelastic, so small disruptions cause large price moves. And it applies to supply too: the{' '}
            <em>price elasticity of supply</em> (percentage change in quantity supplied over percentage change in price) is
            near zero for a harvested crop or a city’s existing housing, and much larger once producers have time to plant or
            build.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>Price elasticity is the percentage change in quantity per percentage change in price; above 1 in size is elastic.</li>
          <li>Elasticity changes along a straight demand curve: elastic near the top, inelastic near the bottom.</li>
          <li>A price rise raises revenue when demand is inelastic and lowers it when demand is elastic; revenue peaks at unit elasticity.</li>
          <li>Substitutes, a large share of the budget, luxuries and time all make demand more elastic.</li>
          <li>With inelastic demand, supply shocks cause big price swings, and bad harvests can raise farm revenue.</li>
        </ul>
      </SummaryCard>
    </EconomicsPageLayout>
  );
}
