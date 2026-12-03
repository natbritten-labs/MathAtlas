import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsPageLayout } from '@/components/Economics/EconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { PriceTaker } from '@/components/Economics/FirmsAndMarkets/PerfectCompetition/PriceTaker';
import { SupplyTracer } from '@/components/Economics/FirmsAndMarkets/PerfectCompetition/SupplyTracer';
import { LongRunEntry } from '@/components/Economics/FirmsAndMarkets/PerfectCompetition/LongRunEntry';

export const metadata: Metadata = {
  title: 'Perfect Competition | Firms and Markets | Economics Atlas',
  description:
    'Run a price-taking bakery: produce where price equals marginal cost, see the profit rectangle, find the shutdown and break-even prices, trace the supply curve, and watch free entry drive profit to zero.',
};

export default function PerfectCompetitionPage() {
  return (
    <EconomicsPageLayout moduleId="firms-and-markets" slug="perfect-competition">
      <PageHeader title="Perfect Competition" theme="emerald">
        <p>
          Imagine a town with dozens of bakeries selling identical white loaves. If one charges a cent more than the rest,
          its customers walk next door; it has no reason to charge less, since it can sell all it bakes at the going price.
          Each bakery is a <em>price taker</em>, and its only decision is how much to make.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Run a Price-Taking Bakery"
          theme="emerald"
          description={
            <p>
              Drag the market price up and down on the left chart. The bakery makes the output where the price line crosses
              marginal cost, and the shaded rectangle is its profit or loss. Then press “Choose the output myself” and try to
              beat it on the profit hill.
            </p>
          }
        />
        <PriceTaker />
        <DeepDive title="Price Equals Marginal Cost" accentColor="emerald">
          <p>
            <em>Perfect competition</em> is the benchmark market: many buyers and sellers, an identical product, full
            information about prices, and free entry and exit. Real markets come close in wheat, foreign currencies and many
            fresh foods; a single farmer cannot change the world price of wheat by planting more or less.
          </p>
          <p>
            A price taker’s <em>marginal revenue</em>, the extra revenue from one more unit, is just the price P. Its profit
            π(q) = Pq − TC(q) is highest where the slope of the profit hill is zero: P − MC(q) = 0. If the next tray costs less
            than it sells for, bake it; if it costs more, don’t. So the firm produces where <strong>P = MC</strong>, on the
            rising part of the marginal cost curve.
          </p>
          <p>
            At that output, profit equals (P − ATC) × q: the height of the rectangle between the price line and average total
            cost, times its width. When the price equals the minimum of ATC ($60 here), the firm just breaks even.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Shut Down or Keep Baking?"
          theme="emerald"
          description={
            <p>
              Press “Sweep the price” and watch the right chart fill in, one dot per price: the bakery’s supply curve. Look for
              the jump. Then set the price somewhere between $24 and $60 and compare the two profit readouts.
            </p>
          }
        />
        <SupplyTracer />
        <DeepDive title="The Shutdown Rule and the Supply Curve" accentColor="emerald">
          <p>
            In the short run the rent is owed whether the bakery opens or not: it is a <em>sunk cost</em> for today’s decision.
            Closing saves only the variable cost. So the bakery should open whenever revenue covers variable cost, that is,
            whenever P ≥ AVC. The <em>shutdown price</em> is the minimum of average variable cost, $24 here. Between $24 and
            the break-even price of $60 the bakery loses money either way, but loses less by baking, because every tray
            contributes something toward the rent.
          </p>
          <p>
            That makes the firm’s short-run supply curve the part of its marginal cost curve above minimum AVC, with zero
            output below it. Add up the supply curves of every firm (horizontally: total quantity at each price) and you get
            the market supply curve used in{' '}
            <Link href="/economics/supply-and-demand" className="text-module hover:underline">Supply and Demand</Link>.
          </p>
          <p>
            Seasonal businesses show the rule in action. A beach café that opens in winter at a loss may still be right to
            open if its winter takings cover staff and stock; a ski resort may stay closed in summer because they would not.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Profit Draws Entry"
          theme="emerald"
          description={
            <p>
              Forty bakeries are earning a profit. Press “Let firms enter and exit” and watch market supply shift right as
              newcomers arrive, and the typical bakery’s profit rectangle shrink. Then try a demand boom or a slump.
            </p>
          }
        />
        <LongRunEntry />
        <DeepDive title="Zero Profit in the Long Run" accentColor="emerald">
          <p>
            Profit is a signal. With free entry, positive economic profit attracts new firms; each one adds to market supply and
            pushes the price down. Losses do the reverse once leases expire. The process stops only when the price equals the
            minimum of average total cost: every firm produces at its efficient scale and earns zero economic profit, a normal
            return on the owner’s time and money.
          </p>
          <p>
            The long-run outcome has two remarkable properties. Price equals marginal cost, so every unit that buyers value above
            its cost gets made (<em>allocative efficiency</em>). And price equals minimum average cost, so goods are produced as
            cheaply as possible (<em>productive efficiency</em>). With identical firms the long-run supply curve is flat: a
            demand boom raises output and the number of firms, but not the price.
          </p>
          <p>
            Real industries look like this when entry is easy: the number of coffee carts, nail salons or food trucks in a city
            responds quickly to how profitable they are. When some inputs are scarce (good locations, skilled staff), costs rise
            as the industry grows and the long-run supply curve slopes upward instead.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>A price taker’s marginal revenue is the price, so it produces where P = MC.</li>
          <li>Profit is (P − ATC) × q; the break-even price is the minimum of average total cost.</li>
          <li>In the short run a firm keeps producing as long as P covers average variable cost; below that it shuts down.</li>
          <li>The firm’s supply curve is its marginal cost curve above minimum AVC.</li>
          <li>Free entry and exit drive long-run economic profit to zero, with price at minimum ATC.</li>
        </ul>
      </SummaryCard>
    </EconomicsPageLayout>
  );
}
