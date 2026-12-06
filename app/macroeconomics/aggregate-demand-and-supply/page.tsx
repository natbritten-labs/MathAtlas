import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { MacroeconomicsPageLayout } from '@/components/Macroeconomics/MacroeconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ADASModel } from '@/components/Macroeconomics/ADAS/ADASModel';
import { AdjustmentPath } from '@/components/Macroeconomics/ADAS/AdjustmentPath';
import { ShockDecoder } from '@/components/Macroeconomics/ADAS/ShockDecoder';

export const metadata: Metadata = {
  title: 'Aggregate Demand and Supply | Macroeconomics | MathAtlas',
  description:
    'The AD–AS model with demand and supply shocks, how an economy adjusts over the years with and without a policy response, and a decoder that classifies sixty years of US data by shock signature.',
};

export default function AggregateDemandAndSupplyPage() {
  return (
    <MacroeconomicsPageLayout slug="aggregate-demand-and-supply">
      <PageHeader title="Aggregate Demand and Supply" theme="blue">
        <p>
          Recessions come in two kinds. In some, people stop spending, and output and inflation fall together. In others, an oil
          embargo or a pandemic makes production costlier, and output falls while prices rise. The aggregate demand and
          aggregate supply diagram tells them apart, and shows why the second kind is so much harder for a central bank.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Diagram"
          theme="blue"
          description={
            <p>
              The whole economy on one chart: aggregate demand in sky blue, short-run supply in orange, long-run supply at
              potential output. Shift them and find the new equilibrium.
            </p>
          }
        />
        <ADASModel />
        <DeepDive title="Why the Curves Slope" accentColor="blue">
          <p>
            Aggregate demand slopes down for different reasons from a market demand curve. A higher price level shrinks the real
            value of money and wealth, and a central bank following a rule such as Taylor’s raises real interest rates when
            prices rise, which cuts spending. In modern treatments the AD curve is often drawn with inflation on the vertical axis,
            and its slope comes almost entirely from the central bank.
          </p>
          <p>
            Short-run supply slopes up because some prices and wages are sticky: set in contracts or menus at levels based on
            what people expected. When demand rises, firms produce more and raise prices only partly. In the long run all
            prices adjust, and output is set by labour, capital and technology, so long-run supply is vertical at potential. The
            gap between short run and long run is the whole subject of stabilisation policy.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="After the Shock"
          theme="blue"
          description={
            <p>
              Follow the economy year by year after a cost shock or a demand slump. Leave it alone, or let the central bank hold
              output or prices steady, and compare the costs.
            </p>
          }
        />
        <AdjustmentPath />
        <DeepDive title="The Divine Coincidence and Its Limits" accentColor="blue">
          <p>
            After a demand shock, stabilising inflation and stabilising output are the same task: push demand back and both
            return to normal. Olivier Blanchard and Jordi Galí named this the divine coincidence (Journal of Money, Credit and
            Banking, 2007), and showed that it fails when there are real frictions, such as wages that adjust slowly to supply
            shocks.
          </p>
          <p>
            After a supply shock the central bank faces a genuine trade-off. Accommodating it, as many argue the Fed did after
            1973, protects jobs but risks embedding inflation in expectations. Fighting it costs output. Modern central banks
            often say they will “look through” a temporary supply shock as long as expectations stay anchored, which is
            exactly what the Fed and others said in 2021, before inflation proved more persistent than they expected.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Decoding History"
          theme="blue"
          description={
            <p>
              Each dot is a year since 1961: the change in the output gap against the change in core inflation. Demand shocks
              land in the top-right and bottom-left; supply shocks in the other two corners. Click a year.
            </p>
          }
        />
        <ShockDecoder />
        <DeepDive title="Demand or Supply? A Harder Question Than It Looks" accentColor="blue">
          <p>
            Separating demand from supply shocks is a central problem in empirical macroeconomics. Olivier Blanchard and Danny
            Quah (American Economic Review, 1989) proposed one answer: assume demand shocks have no permanent effect on output,
            and use that to pull the two apart in a vector autoregression. Adam Shapiro of the San Francisco Fed (2022) used the
            sign idea in this demo, item by item across the PCE basket, and estimated that supply factors explained about half of
            the rise in inflation in 2021–22.
          </p>
          <p>
            The simple signature used here is a first pass. Inflation responds slowly, so some years show last year’s shock;
            policy reacts within the year; and potential output is itself an estimate, revised as new data arrive.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="space-y-2 text-sm">
          <li>AD slopes down, short-run AS slopes up because prices are sticky, long-run AS is vertical at potential output.</li>
          <li>Demand shocks move output and prices the same way; supply shocks move them in opposite directions.</li>
          <li>After a demand shock, stabilising output also stabilises prices; after a supply shock, policy must choose.</li>
          <li>Real years can be sorted by signature, though lags and revisions blur the picture.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/supply-and-demand" className="text-module hover:underline">
            Supply and Demand
          </Link>{' '}
          for single markets, and{' '}
          <Link href="/macroeconomics/fiscal-policy" className="text-module hover:underline">
            Fiscal Policy
          </Link>{' '}
          for shifting demand with government budgets.
        </p>
      </SummaryCard>
    </MacroeconomicsPageLayout>
  );
}
