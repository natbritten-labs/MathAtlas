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
  title: 'Demand | Supply and Demand | Economics Atlas',
  description:
    'Build a demand curve one buyer at a time, add individual demand curves into a market curve, and tell a movement along the curve from a shift of the curve.',
};

export default function DemandPage() {
  return (
    <EconomicsPageLayout moduleId="supply-and-demand" slug="demand">
      <PageHeader title="Demand" theme="amber">
        <p>
          Everyone who might buy a cup of coffee this morning has a price above which they would rather not. Line those
          people up from keenest to least keen and you have drawn a demand curve. This lesson builds one, adds several
          together, and sorts out what moves along it from what moves it.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="A Curve Made of People"
          theme="amber"
          description={
            <p>
              Each bar is one buyer’s willingness to pay. Drag the price line and see who buys. Then add buyers ten or a hundred
              at a time and watch the staircase smooth into a curve.
            </p>
          }
        />
        <Staircase side="demand" />
        <DeepDive title="Willingness to Pay and the Law of Demand" accentColor="amber">
          <p>
            A buyer’s <em>willingness to pay</em> (or <em>reservation price</em>) is the most they would pay for one more
            unit. It measures how much they value it in money: someone who would pay $5 for a cup but not $5.01 values it at
            $5.
          </p>
          <p>
            The <em>quantity demanded</em> at a price is the amount buyers want at that price, and the <em>demand curve</em>{' '}
            (or <em>demand schedule</em>, as a table) lists it for every price. Read from left to right, the curve says how
            much the next buyer would pay: the height of the curve at quantity Q is the willingness to pay of the Q-th
            keenest buyer, the <em>marginal buyer</em>.
          </p>
          <p>
            The <em>law of demand</em> says that, other things equal, quantity demanded falls as the price rises. The
            staircase makes it nearly automatic: a lower price can only add buyers whose values lie between the old price
            and the new one. For a single person buying many units there are two further reasons, studied in{' '}
            <Link href="/economics/consumer-choice" className="text-module hover:underline">
              Consumer Choice
            </Link>
            : the <em>substitution effect</em> (the good is now cheap compared with alternatives) and the{' '}
            <em>income effect</em> (the same money now buys more).
          </p>
          <p>
            Economists draw price on the vertical axis, a convention from Alfred Marshall’s <em>Principles of Economics</em>{' '}
            (1890), even though quantity is usually thought of as depending on price. Reading the curve “sideways” gives
            quantity demanded at a price; reading it “upwards” gives the marginal buyer’s value at a quantity. Both readings
            are used throughout this module.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Adding Up Buyers"
          theme="amber"
          description={
            <p>
              Three regulars each have their own demand for coffee. At every price, add how many cups each wants: the stacked bar
              on the price line is the market quantity. Change each person’s top price, or send one out of town.
            </p>
          }
        />
        <AddingUp side="demand" />
        <DeepDive title="Market Demand Is a Horizontal Sum" accentColor="amber">
          <p>
            <em>Market demand</em> at a price is the sum of every buyer’s quantity demanded at that price. Graphically that
            is a <em>horizontal</em> sum: fix a height (a price) and add the widths. Adding vertically would make no sense:
            it would add prices, not quantities.
          </p>
          <p>
            Because buyers enter at different prices, the market curve is kinked: above the highest top price nobody buys, just
            below it only the keenest buyer does, and each time another buyer’s top price is passed the curve gets flatter. With thousands of
            buyers the kinks blur into a smooth curve, which is the picture in the first demo seen from further away.
          </p>
          <p>
            One consequence: the more buyers there are, the flatter (in the sense of a bigger quantity response to the same
            price change) market demand tends to be. A small price cut that tempts one more person from each of a thousand
            neighbourhoods adds up.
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
              Pick a piece of news. If only the price of coffee changes, the point slides along the curve. If anything else
              changes what buyers want, the whole curve moves.
            </p>
          }
        />
        <ShiftOrMove side="demand" />
        <DeepDive title="The Determinants of Demand" accentColor="amber">
          <p>
            A demand curve answers one question: how much would buyers want at each price, <em>holding everything else
            fixed</em>? A change in the good’s own price is therefore a <em>movement along</em> the curve, a change in{' '}
            <em>quantity demanded</em>. A change in anything else that matters to buyers is a <em>shift</em> of the curve, a
            change in <em>demand</em>. Getting this vocabulary right avoids a classic muddle: “the price rose, so demand
            fell, so the price fell” confuses the two.
          </p>
          <p>The usual list of things that shift demand:</p>
          <ul className="list-disc space-y-1 pl-6">
            <li>
              <strong>Income.</strong> For a <em>normal good</em> demand rises with income; for an <em>inferior good</em> (bus
              travel in many cities, store-brand instant coffee) it falls as people trade up.
            </li>
            <li>
              <strong>Prices of related goods.</strong> A <em>substitute</em> (tea for coffee) getting dearer raises demand;
              a <em>complement</em> (milk, for latte drinkers) getting dearer lowers it.
            </li>
            <li>
              <strong>Tastes and information</strong>, from fashions to health studies.
            </li>
            <li>
              <strong>Expectations</strong> about future prices or incomes: expected price rises bring purchases forward.
            </li>
            <li>
              <strong>The number of buyers</strong>, as the second demo showed.
            </li>
          </ul>
          <p>
            Separating shifts from movements is also the central problem of measuring demand from data. Observed prices and
            quantities are equilibrium points where demand meets supply, and both curves move over time. In 1928 Philip
            Wright, studying butter and flaxseed, introduced what is now called the <em>instrumental variable</em>: find
            something that shifts only supply (such as the weather), and the points it traces out lie along the demand curve.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>A demand curve lines buyers up by willingness to pay; its height at a quantity is the marginal buyer’s value.</li>
          <li>The law of demand: other things equal, a lower price means a larger quantity demanded.</li>
          <li>Market demand is the horizontal sum of individual demands, kinked where each buyer enters.</li>
          <li>A change in the good’s own price moves along the curve; changes in income, related prices, tastes, expectations or the number of buyers shift it.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/economics/consumer-choice" className="text-module hover:underline">
            Consumer Choice
          </Link>{' '}
          for how a single buyer’s demand comes out of a budget and preferences.
        </p>
      </SummaryCard>
    </EconomicsPageLayout>
  );
}
