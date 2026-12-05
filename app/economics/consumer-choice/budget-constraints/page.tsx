import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsPageLayout } from '@/components/Economics/EconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { DragTheBudgetLine } from '@/components/Economics/ConsumerChoice/Budget/DragTheBudgetLine';
import { FillTheBasket } from '@/components/Economics/ConsumerChoice/Budget/FillTheBasket';
import { ShiftsTiltsAndKinks } from '@/components/Economics/ConsumerChoice/Budget/ShiftsTiltsAndKinks';

export const metadata: Metadata = {
  title: 'Budget Constraints | Consumer Choice | Economics Atlas',
  description:
    'Interactive budget lines: what a budget can buy, how prices tilt the line and income shifts it, opportunity cost, and the kinks made by gift cards, discounts and rations.',
};

export default function BudgetConstraintsPage() {
  return (
    <EconomicsPageLayout moduleId="consumer-choice" slug="budget-constraints">
      <PageHeader title="Budget Constraints" theme="violet">
        <p>
          Every choice a buyer makes starts with what they can afford. Give someone $60 a month for coffee and books, and
          before we know anything about their tastes we can draw every combination within reach. That picture, the budget
          set, is the stage on which the rest of this module plays out.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Drag the Budget Line"
          theme="violet"
          description={
            <p>
              Drag the coffee end of the line to change the price of coffee, the books end to change the price of books, or
              grab the middle of the line to change income. Watch which changes tilt the line and which slide it.
            </p>
          }
        />
        <DragTheBudgetLine />
        <DeepDive title="The Budget Line and Opportunity Cost" accentColor="violet">
          <p>
            With income <em>I</em> and prices <em>p</em>
            <sub>x</sub> and <em>p</em>
            <sub>y</sub>, the bundles that cost exactly <em>I</em> satisfy
          </p>
          <p className="text-center font-mono">
            p<sub>x</sub>·x + p<sub>y</sub>·y = I
          </p>
          <p>
            This is the <em>budget line</em>. It meets the axes at <em>I</em>/<em>p</em>
            <sub>x</sub> (spend everything on coffee) and <em>I</em>/<em>p</em>
            <sub>y</sub> (everything on books), and its slope is −<em>p</em>
            <sub>x</sub>/<em>p</em>
            <sub>y</sub>. The slope is the market&apos;s exchange rate between the goods: with coffee at $3 and books at
            $6, each extra cup means giving up half a book. Economists call what you give up the{' '}
            <em>opportunity cost</em>; in a two-good world it is measured in the other good, not in dollars.
          </p>
          <p>
            Two consequences are worth remembering. Changing income moves the line parallel to itself, because the price
            ratio is unchanged. Changing one price pivots the line around the intercept of the other good, because a
            buyer who spends everything on books does not care what coffee costs.
          </p>
          <p>
            The model is deliberately simple: one period, no saving or borrowing, prices that do not depend on how much
            you buy. Each of those can be relaxed (the last demo bends the line), and the logic carries over.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Fill the Basket"
          theme="violet"
          description={
            <p>
              Click on the chart to put bundles of whole cups and books in the basket, or use the sliders. Each is priced
              at the till. Then change a price or your income and watch the same bundles change colour.
            </p>
          }
        />
        <FillTheBasket />
        <DeepDive title="Bundles and the Budget Set" accentColor="violet">
          <p>
            A <em>bundle</em> is a list of quantities, one for each good: (8 cups, 4 books). Consumer theory compares
            bundles, not individual items, because what matters is the whole of what you end up with.
          </p>
          <p>
            The <em>budget set</em> is every bundle with cost at most income: <em>p</em>
            <sub>x</sub>·x + <em>p</em>
            <sub>y</sub>·y ≤ I, with x and y not negative. Its outer edge is the budget line. When more is always better,
            nobody chooses a bundle strictly inside the set, since some of the leftover money could buy something more.
            That is why the rest of the module focuses on the line itself.
          </p>
          <p>
            The dot grid shows that in real shops quantities come in whole units, so the true budget set is a cloud of
            points rather than a solid triangle. Economists usually smooth it into the triangle; for goods bought in large
            numbers the difference is negligible.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Shifts, Tilts and Kinks"
          theme="violet"
          description={
            <p>
              Pick something that happens to the buyer: a pay rise, a price change, inflation, a gift card, a loyalty
              discount, a ration. Watch the budget set morph from before to after and compare the affordable areas.
            </p>
          }
        />
        <ShiftsTiltsAndKinks />
        <DeepDive title="Real Budgets Are Not Always Straight" accentColor="violet">
          <p>
            <strong>Inflation.</strong> Doubling every price and income leaves p<sub>x</sub>·x + p<sub>y</sub>·y = I
            unchanged after dividing by two. Only <em>relative</em> prices and <em>real</em> income matter: the absence of
            &quot;money illusion&quot; is built into the model.
          </p>
          <p>
            <strong>In-kind transfers.</strong> A voucher that can only be spent on one good, like a book token or a food
            stamp, does shift the budget out, but the coffee end stays put, because the voucher can&apos;t buy coffee. So it is as
            good as the same sum in cash only for a buyer who would spend at least that much on the good anyway. For someone
            who wanted fewer books than the card covers, the card is worth less than its face value in cash. This
            comparison is at the heart of debates about cash versus in-kind welfare programs.
          </p>
          <p>
            <strong>Quantity discounts.</strong> When later units are cheaper, the line gets flatter past the threshold and
            the budget set is no longer <em>convex</em>: you can find two affordable bundles whose average is not
            affordable. Non-convex budgets can produce jumps in behaviour, such as a buyer switching from a few cups to
            many when a small price change makes the discount worth chasing.
          </p>
          <p>
            <strong>Rationing.</strong> A quantity limit adds a second constraint alongside the budget. Wartime rationing
            of sugar or petrol worked this way, and so do purchase limits during shortages.
          </p>
        </DeepDive>
      </section>

      <p className="mt-10 text-sm text-muted-foreground">
        See also:{' '}
        <Link href="/economics/supply-and-demand" className="text-module hover:underline">
          Supply and Demand
        </Link>{' '}
        for where the prices on these axes come from.
      </p>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>The budget line p<sub>x</sub>·x + p<sub>y</sub>·y = I is every bundle that spends exactly the budget.</li>
          <li>Its slope, −p<sub>x</sub>/p<sub>y</sub>, is the opportunity cost of x measured in units of y.</li>
          <li>Income shifts the line parallel; a price change pivots it about the other good&apos;s intercept.</li>
          <li>Scaling every price and income together changes nothing: only relative prices and real income matter.</li>
          <li>Gift cards, discounts and rations bend or cut the line, and can make the budget set non-convex.</li>
        </ul>
      </SummaryCard>
    </EconomicsPageLayout>
  );
}
