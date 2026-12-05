import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsPageLayout } from '@/components/Economics/EconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { WagesToCosts } from '@/components/Economics/FirmsAndMarkets/Costs/WagesToCosts';
import { TotalCostCurve } from '@/components/Economics/FirmsAndMarkets/Costs/TotalCostCurve';
import { PerUnitCurves } from '@/components/Economics/FirmsAndMarkets/Costs/PerUnitCurves';

export const metadata: Metadata = {
  title: 'Costs | Firms and Markets | Economics Atlas',
  description:
    'Fixed, variable, total, average and marginal cost: see marginal cost mirror marginal product, read costs off the total cost curve as slopes, and watch marginal cost cut average cost at its minimum.',
};

export default function CostsPage() {
  return (
    <EconomicsPageLayout moduleId="firms-and-markets" slug="costs">
      <PageHeader title="Costs" theme="emerald">
        <p>
          A firm’s costs are its production function with price tags attached. Every decision a firm makes, from when a
          bakery should close to how a monopolist sets its price, comes down to comparing the extra revenue from
          one more unit with the extra cost of making it. This lesson builds that cost.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Costs Are Production in a Mirror"
          theme="emerald"
          description={
            <p>
              The same bakery as the Production lesson, now paying each baker a daily wage. Step through the bakers and
              compare the two charts: the tallest marginal product bar on the left is the lowest marginal cost step on the
              right. Then change the wage.
            </p>
          }
        />
        <WagesToCosts />
        <DeepDive title="Why Marginal Cost Is Shaped Like a Smile" accentColor="emerald">
          <p>
            <em>Marginal cost</em> (MC) is the extra cost of producing one more unit. If the only variable input is labour at a
            wage w, and the next worker adds MP units, then each of those units costs MC = w / MP. So marginal cost is the wage
            divided by marginal product: when marginal product rises, marginal cost falls, and when diminishing returns set in,
            marginal cost rises.
          </p>
          <p>
            The same logic gives <em>average variable cost</em>: AVC = wL/TP = w/AP, the wage divided by average product. The
            peak of average product becomes the bottom of average variable cost. Production curves that rise and then fall
            become cost curves that fall and then rise, which is why short-run cost curves are drawn U-shaped.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Total Cost Curve"
          theme="emerald"
          description={
            <p>
              From here the bakery sells by the tray rather than the loaf. Total cost is a grey band of fixed cost with
              variable cost stacked on top. Drag along the curve and compare the
              steepness of the teal tangent (marginal cost) with the green ray from the origin (average total cost). Find the
              point where the ray just grazes the curve.
            </p>
          }
        />
        <TotalCostCurve />
        <DeepDive title="Fixed, Variable and Opportunity Costs" accentColor="emerald">
          <p>
            <em>Fixed costs</em> (FC) do not change with output in the short run: the bakery’s lease, insurance, the loan on the
            ovens. <em>Variable costs</em> (VC) do: flour, electricity, wages. <em>Total cost</em> is TC = FC + VC. Here
            TC(q) = 256 + 60q − 12q² + q³ dollars a day for q trays of bread.
          </p>
          <p>
            Economists count <em>opportunity costs</em>, not just bills. If the owner could earn $200 a day working elsewhere,
            or could earn interest on the money tied up in the ovens, those forgone earnings are part of the bakery’s cost. That
            is why, later on, “zero economic profit” means the owner is doing as well as in their next-best option, not that
            the business is failing.
          </p>
          <p>
            Read the averages off this one curve as slopes. Average total cost ATC = TC/q is the slope of the ray from the
            origin to the point on the curve. Average variable cost is the slope of the ray from the fixed-cost intercept.
            Marginal cost is the slope of the tangent, the derivative dTC/dq. Where a ray is tangent to the curve, its average
            is at a minimum and equals marginal cost.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Per-Unit Cost Curves"
          theme="emerald"
          description={
            <p>
              All four per-unit curves on one chart. Drag across the chart and watch where marginal cost sits relative to the
              two U-shaped averages. Then slide the fixed cost: which curves move, and which stay put?
            </p>
          }
        />
        <PerUnitCurves />
        <DeepDive title="Marginal Cost Cuts Average Cost at Its Minimum" accentColor="emerald">
          <p>
            Divide each total by output to get per-unit costs: <em>average fixed cost</em> AFC = FC/q, average variable cost
            AVC = VC/q, and average total cost ATC = TC/q = AFC + AVC. Average fixed cost falls for ever as the fixed cost is
            spread over more trays, so the gap between ATC and AVC narrows as output grows.
          </p>
          <p>
            Whenever marginal cost is below an average, producing one more unit pulls the average down; whenever it is above,
            the average rises. So MC must cross both AVC and ATC exactly at their lowest points. For this bakery: MC bottoms out
            at 4 trays ($12), crosses AVC at its minimum at 6 trays ($24), and crosses ATC at its minimum at 8 trays ($60).
            The output that minimises ATC is called the firm’s <em>efficient scale</em>.
          </p>
          <p>
            Fixed cost does not affect marginal cost: the rent is the same whether you bake one more tray or not. That simple
            fact turns out to decide when a struggling business should keep going (see 
            <Link href="/economics/firms-and-markets/perfect-competition" className="text-module hover:underline">Perfect Competition</Link>). Jacob Viner’s 1931 paper on
            cost and supply curves made these diagrams standard. Famously, his draftsman Y. K. Wong pointed out that the
            long-run curve Viner asked for could not both pass through every short-run minimum and touch every short-run curve,
            and Viner printed the flawed diagram anyway.
          </p>
          <p>
            See also: <Link href="/optimization" className="text-module hover:underline">Optimization</Link> for minimising a
            function by setting its derivative to zero.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>Total cost is fixed cost plus variable cost; economists include opportunity costs.</li>
          <li>Marginal cost is the wage divided by marginal product, so diminishing returns make marginal cost rise.</li>
          <li>Average total cost is the slope of a ray from the origin to the total cost curve; marginal cost is the slope of the tangent.</li>
          <li>Marginal cost crosses average variable cost and average total cost at their minimums.</li>
          <li>Fixed cost shifts average total cost but leaves marginal cost and average variable cost unchanged.</li>
        </ul>
      </SummaryCard>
    </EconomicsPageLayout>
  );
}
