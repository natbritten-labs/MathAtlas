import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsPageLayout } from '@/components/Economics/EconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { Staircase } from '@/components/Economics/SupplyAndDemand/shared/Staircase';
import { AddingUp } from '@/components/Economics/SupplyAndDemand/shared/AddingUp';
import { ShiftOrMove } from '@/components/Economics/SupplyAndDemand/shared/ShiftOrMove';

export const metadata: Metadata = {
  title: 'Supply | Supply and Demand | Economics Atlas',
  description:
    'Build a supply curve from the cost of each extra unit, add individual sellers into market supply, and learn what shifts supply.',
};

export default function SupplyPage() {
  return (
    <EconomicsPageLayout moduleId="supply-and-demand" slug="supply">
      <PageHeader title="Supply" theme="amber">
        <p>
          Every cup of coffee costs something to make: beans, milk, a paper cup and a minute of a barista’s time. Some cups
          are cheap to make and some are dear. Line them up from cheapest to dearest and you have drawn a supply curve, the
          mirror image of demand.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="A Curve Made of Costs"
          theme="amber"
          description={
            <p>
              Each bar is the cost of one more cup at some café. Drag the price line: every cup that costs less than the price
              is worth selling. Add more cups and watch the staircase rise into a smooth supply curve.
            </p>
          }
        />
        <Staircase side="supply" />
        <DeepDive title="Marginal Cost and the Law of Supply" accentColor="amber">
          <p>
            A seller’s <em>reservation price</em> for a unit is the least they would accept to sell it. For a producer it is
            the extra cost of making that unit, the <em>marginal cost</em>; for someone selling a used bike or a spare
            concert ticket, it is how much they value keeping it. Either way, a unit is offered when the price is at least
            its reservation price.
          </p>
          <p>
            The <em>quantity supplied</em> at a price is how much sellers want to sell at that price, and the{' '}
            <em>supply curve</em> lists it for every price. Read upwards, its height at quantity Q is the cost of the Q-th
            cheapest unit: the supply curve is a marginal cost curve.
          </p>
          <p>
            The <em>law of supply</em>, that quantity supplied rises with price, follows from rising marginal cost. In the
            short run a café with one machine and two baristas can make more cups only by paying overtime, queueing customers
            longer and running the machine flat out; each extra cup costs more than the one before. Farms are the classic
            case: more output means cultivating worse land, or cultivating the same land harder. David Ricardo built his
            theory of rent on exactly this observation in 1817.
          </p>
          <p>
            Why each firm’s marginal cost behaves as it does, and how firms decide how much to produce, is the subject of{' '}
            <Link href="/economics/firms-and-markets" className="text-module hover:underline">
              Firms and Markets
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Adding Up Sellers"
          theme="amber"
          description={
            <p>
              Three cafés each have their own supply curve. At every price, add the cups each will brew: that sum is market
              supply. Move a café’s lowest price or close it down and see the market curve change.
            </p>
          }
        />
        <AddingUp side="supply" />
        <DeepDive title="Market Supply and Entry" accentColor="amber">
          <p>
            Like demand, <em>market supply</em> is a horizontal sum: at each price, add the quantities every seller offers.
            Each seller joins at the price that just covers its cheapest unit, so the market curve kinks and flattens as
            sellers come in.
          </p>
          <p>
            Over a longer horizon the list of sellers is not fixed. When prices are high enough to earn more than owners
            could elsewhere, new cafés open; when they are too low, some close. This <em>entry and exit</em> is why supply is
            usually more elastic in the long run than in the short run, which matters for 
            <Link href="/economics/supply-and-demand/price-controls" className="text-module hover:underline">rent control</Link> and 
            <Link href="/economics/supply-and-demand/taxes-and-subsidies" className="text-module hover:underline">taxes</Link>.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Shift or Move Along?"
          theme="amber"
          description={
            <p>
              The same game for sellers. A change in the price of coffee slides the point along the supply curve. A change in
              costs, technology or the number of cafés moves the curve itself.
            </p>
          }
        />
        <ShiftOrMove side="supply" />
        <DeepDive title="The Determinants of Supply" accentColor="amber">
          <p>
            As with demand, a change in the good’s own price is a movement along the curve, a change in{' '}
            <em>quantity supplied</em>. Everything else that changes sellers’ costs or options shifts the curve, a change in{' '}
            <em>supply</em>:
          </p>
          <ul className="list-disc space-y-1 pl-6">
            <li>
              <strong>Input prices</strong>: beans, milk, rent and wages. Dearer inputs shift supply left (up).
            </li>
            <li>
              <strong>Technology</strong>: anything that makes each unit cheaper to produce shifts supply right (down).
            </li>
            <li>
              <strong>Prices of other things the seller could make</strong>: if the same counter can sell bubble tea, a boom in
              bubble tea pulls resources away from coffee.
            </li>
            <li>
              <strong>Taxes, subsidies and regulation</strong>: a per-unit tax shifts supply up by exactly the tax.
            </li>
            <li>
              <strong>Expectations</strong>: sellers who can store their product hold it back if they expect higher prices.
            </li>
            <li>
              <strong>The number of sellers</strong>.
            </li>
            <li>
              <strong>Nature</strong>: weather and disease matter enormously for farm products. Brazil grows more than a third of the
              world’s coffee, so a frost there moves the world price.
            </li>
          </ul>
          <p>
            A shift can be described in two equivalent ways: sideways (more is offered at every price) or vertically (each
            quantity is now offered at a lower price). The 50¢ tax scenario shows the vertical description is often the
            natural one: every cup now needs to fetch 50¢ more to be worth selling.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>A supply curve lines up units from cheapest to dearest; its height at a quantity is the marginal cost of that unit.</li>
          <li>The law of supply: other things equal, a higher price means a larger quantity supplied, because marginal cost rises.</li>
          <li>Market supply is the horizontal sum over sellers, and gets more elastic over time as sellers enter and exit.</li>
          <li>Input prices, technology, other outputs, taxes, expectations, nature and the number of sellers shift supply.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/economics/firms-and-markets" className="text-module hover:underline">
            Firms and Markets
          </Link>{' '}
          for where a firm’s marginal cost curve comes from.
        </p>
      </SummaryCard>
    </EconomicsPageLayout>
  );
}
