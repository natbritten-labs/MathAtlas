import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsPageLayout } from '@/components/Economics/EconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { HireBakers } from '@/components/Economics/FirmsAndMarkets/Production/HireBakers';
import { ProductCurves } from '@/components/Economics/FirmsAndMarkets/Production/ProductCurves';
import { MoreOvens } from '@/components/Economics/FirmsAndMarkets/Production/MoreOvens';

export const metadata: Metadata = {
  title: 'Production | Firms and Markets | Economics Atlas',
  description:
    'Hire bakers into a two-oven bakery and watch marginal product rise and then fall: total, marginal and average product, diminishing returns, the short run and the long run, and returns to scale.',
};

export default function ProductionPage() {
  return (
    <EconomicsPageLayout moduleId="firms-and-markets" slug="production">
      <PageHeader title="Production" theme="emerald">
        <p>
          Before a firm can decide what to charge, it has to know what it can make. A bakery turns flour, ovens and
          people into bread, and the way its output responds to one more baker shapes everything that follows: its
          costs, its supply, and the prices you pay.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Hire One Baker at a Time"
          theme="emerald"
          description={
            <p>
              The bakery has two ovens and no staff. Hire bakers one by one and watch the bars: each records how many extra
              loaves that baker adds. The first few bars climb. Keep hiring and see what happens once the ovens are busy.
            </p>
          }
        />
        <HireBakers />
        <DeepDive title="Total, Marginal and Average Product" accentColor="emerald">
          <p>
            A <em>production function</em> says how much output a firm gets from its inputs. Here the inputs are labour (the
            bakers) and capital (the two ovens), and output is loaves per day. With the ovens fixed, output depends on the
            number of bakers L alone; that is the <em>total product</em>, TP(L).
          </p>
          <p>
            The <em>marginal product</em> of labour is the extra output from one more worker: MP = TP(L) − TP(L − 1). The{' '}
            <em>average product</em> is output per worker, AP = TP(L)/L. In this bakery, TP(L) = 6L² − 0.5L³, so the fourth
            and fifth bakers each add 23.5 loaves while the eighth adds only 5.5 and the ninth actually subtracts 6.5.
          </p>
          <p>
            Early hires are more productive than the first because people can <em>specialise</em>: one mixes, one shapes, one
            loads the ovens, and nobody wastes time switching tasks. Adam Smith opened <em>The Wealth of Nations</em> (1776)
            with a pin factory where ten specialised workers made 48,000 pins a day between them, while one worker doing every
            step alone could hardly make twenty.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Slopes on the Total Product Curve"
          theme="emerald"
          description={
            <p>
              Treat labour as continuous and the bars become curves. Drag along the total product curve: the green tangent’s
              slope is the marginal product, and the amber ray from the origin has slope equal to the average product. Find
              where the ray touches the curve.
            </p>
          }
        />
        <ProductCurves />
        <DeepDive title="Diminishing Marginal Returns" accentColor="emerald">
          <p>
            The <em>law of diminishing marginal returns</em> says that if you keep adding one input while holding the others
            fixed, eventually each addition yields less extra output than the one before. It is not a claim that later workers
            are lazier; every baker here is identical. It is the fixed ovens: more hands share the same equipment, and they
            begin to queue and get in each other’s way.
          </p>
          <p>
            Two geometric facts hold for any production function. Marginal product is the slope of total product, so MP is
            largest where TP is steepest (its inflection point, L = 4 here) and zero where TP peaks (L = 8). And marginal
            product crosses average product at the peak of average product (L = 6), for the same reason a test score above
            your running average raises it: while MP &gt; AP, each hire pulls the average up; once MP &lt; AP it pulls it down.
          </p>
          <p>
            The textbook splits the curve into three <em>stages</em>. In stage 1 average product is still rising, so the
            fixed ovens are under-used. In stage 3 marginal product is negative and the firm could make more by sending
            someone home. A sensible firm operates in stage 2, where AP is falling but MP is still positive. The idea is
            older than economics as a discipline: Anne-Robert-Jacques Turgot described diminishing returns to farmland in
            the 1760s, and in 1815 David Ricardo, Thomas Malthus and Edward West each built a theory of land rent on it.
          </p>
          <p>
            See also: <Link href="/differential-calculus" className="text-module hover:underline">Differential Calculus</Link>{' '}
            for derivatives as slopes of tangent lines.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="More Ovens: The Short Run and the Long Run"
          theme="emerald"
          description={
            <p>
              Change the number of ovens and the total product curve moves. Then press “Double ovens and bakers” and compare
              the output before and after.
            </p>
          }
        />
        <MoreOvens />
        <DeepDive title="Returns to Scale" accentColor="emerald">
          <p>
            Economists define the <em>short run</em> as any period in which at least one input is fixed, and the{' '}
            <em>long run</em> as a period long enough to change all of them. It is not a fixed number of months: a food truck
            can double its capacity in a week, while a semiconductor plant takes years to build.
          </p>
          <p>
            Diminishing returns are a short-run idea: they come from holding something fixed. In the long run the question is
            different: what happens if you scale every input together? If doubling all inputs doubles output, the firm has{' '}
            <em>constant returns to scale</em>, as this bakery does once every oven is busy: twice the ovens and twice the
            bakers make exactly twice the bread. If output more than doubles, it has <em>increasing returns</em>, common
            where big machines or networks are cheaper per unit, like power stations or software platforms. If output less
            than doubles, the firm has <em>decreasing returns</em>, often blamed on the difficulty of managing a very large
            organisation.
          </p>
          <p>
            The two ideas are independent. A firm can face sharply diminishing returns to labour in the short run and still have
            constant or increasing returns to scale in the long run. Confusing them is one of the most common slips in economics.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>Total product is output from a given input; marginal product is the extra output from one more unit of it.</li>
          <li>With some inputs fixed, marginal product eventually falls: the law of diminishing marginal returns.</li>
          <li>Marginal product is the slope of total product and crosses average product at its peak.</li>
          <li>The short run has a fixed input; in the long run every input can change, and returns to scale describe what happens when all grow together.</li>
        </ul>
      </SummaryCard>
    </EconomicsPageLayout>
  );
}
