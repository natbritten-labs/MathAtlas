import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsPageLayout } from '@/components/Economics/EconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { SlideAlongTheLine } from '@/components/Economics/ConsumerChoice/OptimalChoice/SlideAlongTheLine';
import { UtilityHill } from '@/components/Economics/ConsumerChoice/shared/UtilityHill';
import { CornersAndKinks } from '@/components/Economics/ConsumerChoice/OptimalChoice/CornersAndKinks';

export const metadata: Metadata = {
  title: 'The Best Affordable Bundle | Consumer Choice | Economics Atlas',
  description:
    'Find the best affordable bundle: slide along the budget line to the tangency where MRS equals the price ratio, climb the budget fence on a 3D utility hill, and meet corner and kink solutions.',
};

export default function OptimalChoicePage() {
  return (
    <EconomicsPageLayout moduleId="consumer-choice" slug="optimal-choice">
      <PageHeader title="The Best Affordable Bundle" theme="violet">
        <p>
          Put the budget line and the indifference map on one chart and the buyer&apos;s problem becomes geometry: reach
          the highest indifference curve without leaving the budget set. The answer is a point where what you are willing
          to trade matches what the market lets you trade.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Slide Along the Line"
          theme="violet"
          description={
            <p>
              Drag the bundle along the budget line and watch the utility graph below rise and fall. Compare the two
              exchange rates in the corner: your MRS and the price ratio. Then press Climb to the top.
            </p>
          }
        />
        <SlideAlongTheLine />
        <DeepDive title="Tangency: MRS Equals the Price Ratio" accentColor="violet">
          <p>
            Suppose at your current bundle the MRS is 2: you would give up 2 books for one more cup. If the price ratio is
            0.5, the shop charges only half a book for that cup. Spend $3 less on books and $3 more on coffee, and you have
            paid half a book for a cup you valued at two books: you are strictly better off. Whenever MRS and price ratio differ, some swap
            along the line helps. At the best interior bundle they must be equal:
          </p>
          <p className="text-center font-mono">
            MRS = MU<sub>x</sub>/MU<sub>y</sub> = p<sub>x</sub>/p<sub>y</sub>
          </p>
          <p>
            Rearranged, MU<sub>x</sub>/p<sub>x</sub> = MU<sub>y</sub>/p<sub>y</sub>: the last dollar spent on each good
            buys the same extra utility, the <em>equal marginal principle</em>. For Cobb-Douglas tastes the tangency
            condition and the budget together give the famous result that the buyer spends the fixed share <em>a</em> of
            income on x: x* = aI/p<sub>x</sub> and y* = (1 − a)I/p<sub>y</sub>.
          </p>
          <p>
            The best bundle as a function of prices and income is called <em>Marshallian demand</em>, after Alfred
            Marshall; the utility it delivers, as a function of prices and income, is the <em>indirect utility function</em>.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Fence on the Hill"
          theme="violet"
          description={
            <p>
              A purple fence stands on the budget line, reaching up to the utility hill. The gold ball marks the highest
              point of its top edge. Orbit the view to see the pink contour through the ball touch the line on the floor,
              then change prices and income.
            </p>
          }
        />
        <UtilityHill mode="budget" />
        <DeepDive title="Lagrange Multipliers" accentColor="violet">
          <p>
            Maximizing U(x, y) subject to p<sub>x</sub>x + p<sub>y</sub>y = I is the textbook use of the method of Lagrange
            multipliers. At the optimum the gradient of U, which points straight uphill and is perpendicular to the
            contour, must be parallel to the gradient of the budget, (p<sub>x</sub>, p<sub>y</sub>), which is
            perpendicular to the budget line:
          </p>
          <p className="text-center font-mono">∇U = λ·(p<sub>x</sub>, p<sub>y</sub>)</p>
          <p>
            Dividing the two components gives back MRS = p<sub>x</sub>/p<sub>y</sub>. The multiplier λ has a meaning of
            its own: it is the <em>marginal utility of income</em>, how much utility one more dollar of budget would buy.
          </p>
          <p>
            Along the fence, utility rises, peaks and falls because convex preferences make utility single-peaked along
            any straight line. That is why the tangency condition picks out one bundle rather than several.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Corners and Kinks"
          theme="violet"
          description={
            <p>
              Switch the kind of taste and move the prices. For coffee and tea, push the coffee price past the tea price
              and watch the choice jump. For coffee and milk, see that prices never change the mix. For everything else,
              lower income until the tangency disappears.
            </p>
          }
        />
        <CornersAndKinks />
        <DeepDive title="When Tangency Fails" accentColor="violet">
          <p>
            The tangency rule assumes the best bundle has some of both goods and that the indifference curve is smooth
            there. Drop either assumption and the rule changes.
          </p>
          <p>
            <strong>Corner solutions.</strong> With perfect substitutes the MRS is a constant a/b. If a/p<sub>x</sub> &gt;
            b/p<sub>y</sub>, every dollar does more good on x, so the buyer spends everything on x. The general condition
            at a corner with y = 0 is MU<sub>x</sub>/p<sub>x</sub> ≥ MU<sub>y</sub>/p<sub>y</sub>: the skipped good is
            not worth its price even for the first unit. Corners are everywhere in real life: most people buy zero of most
            goods in the shop.
          </p>
          <p>
            <strong>Kinks.</strong> With perfect complements the best bundle sits at the corner of an L, where the MRS is
            undefined. The buyer simply buys the goods in their fixed ratio: x = I/(ap<sub>x</sub> + bp<sub>y</sub>) pairs.
          </p>
          <p>
            These conditions are the two-good case of the Karush-Kuhn-Tucker conditions, which extend Lagrange multipliers
            to inequality constraints such as x ≥ 0.
          </p>
        </DeepDive>
      </section>

      <p className="mt-10 text-sm text-muted-foreground">
        See also:{' '}
        <Link href="/optimization/constrained-optimization" className="text-module hover:underline">
          Constrained Optimization
        </Link>{' '}
        and{' '}
        <Link href="/vector-calculus/gradients-and-optimization" className="text-module hover:underline">
          Gradients and Optimization
        </Link>{' '}
        for Lagrange multipliers and the KKT conditions in general.
      </p>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>The best affordable bundle is on the highest indifference curve that touches the budget set.</li>
          <li>At an interior best bundle MRS = p<sub>x</sub>/p<sub>y</sub>: equal utility per dollar on every good.</li>
          <li>Cobb-Douglas buyers spend fixed shares of income: x* = aI/p<sub>x</sub>.</li>
          <li>This is a Lagrange multiplier problem; the multiplier is the marginal utility of income.</li>
          <li>Substitutes usually give corner solutions and complements give kinks, where the tangency rule does not apply.</li>
        </ul>
      </SummaryCard>
    </EconomicsPageLayout>
  );
}
