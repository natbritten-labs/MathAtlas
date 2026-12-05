import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { MacroeconomicsPageLayout } from '@/components/Macroeconomics/MacroeconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { NominalVsReal } from '@/components/Macroeconomics/RealNominal/NominalVsReal';
import { BuildABasket } from '@/components/Macroeconomics/RealNominal/BuildABasket';
import { SubstitutionBias } from '@/components/Macroeconomics/RealNominal/SubstitutionBias';

export const metadata: Metadata = {
  title: 'Real and Nominal | Macroeconomics | MathAtlas',
  description:
    'Real versus nominal GDP and the GDP deflator, a CPI basket built from real BLS item prices, and the substitution bias that chain-weighted indexes correct.',
};

export default function RealAndNominalPage() {
  return (
    <MacroeconomicsPageLayout slug="real-and-nominal">
      <PageHeader title="Real and Nominal" theme="blue">
        <p>
          US GDP was about $540 billion in 1960 and over $30 trillion in 2025, fifty-seven times as much. But a dollar in 2025
          buys far less than a dollar did in 1960, so most of that growth is just higher prices. Separating the two, real
          output from the price level, needs a price index, and building a good one is harder than it looks.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Nominal and Real GDP"
          theme="blue"
          description={
            <p>
              The white line is GDP in the dollars of each year; the teal line is real GDP, the same output valued at the prices
              of a single base year. Click the chart or slide the base year and watch the lines cross there.
            </p>
          }
        />
        <NominalVsReal />
        <DeepDive title="Deflators and Chain-Weighting" accentColor="blue">
          <p>
            Real GDP values every year’s output at the same prices. The GDP deflator is the ratio of nominal to real GDP, times
            100: a price index for everything produced. Nominal growth is, to a close approximation, real growth plus inflation.
          </p>
          <p>
            Which prices? Until 1996 the BEA valued output at the prices of a fixed base year. That causes trouble when relative
            prices change a lot: computers, whose prices fell by double digits a year, got a huge weight at old prices and made
            growth look faster the further the base year receded. Since 1996 real GDP has been <em>chain-weighted</em>: growth
            from each year to the next is measured with a Fisher index using both years’ prices, and the growth rates are
            chained together. The result is published in “chained 2017 dollars”, which match nominal dollars only in 2017.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Build Your Own CPI"
          theme="blue"
          description={
            <p>
              The Consumer Price Index prices a fixed basket of what households buy. Set your own shares for eleven real CPI items
              and see whether the official figure describes your inflation. Try the presets.
            </p>
          }
        />
        <BuildABasket />
        <DeepDive title="How the BLS Builds the CPI" accentColor="blue">
          <p>
            Every month Bureau of Labor Statistics staff collect around 80,000 prices of goods and services in some 75 urban areas,
            and survey tenants for rents. Prices are grouped into about 200 item categories, averaged within each, and combined
            using weights from the Consumer Expenditure Survey: how much households actually spend on each item. Shelter, the
            largest, is about a third of the index. Weights have been updated every year since 2023.
          </p>
          <p>
            Formally the CPI is close to a Laspeyres index: it measures the cost of buying a reference-period basket at today’s
            prices, relative to its cost in the base period. That is what the demo does, and why a household whose spending
            differs from the average, a student paying tuition or a retiree with large medical bills, can face very different
            inflation. The BLS publishes an experimental index for older Americans, the R-CPI-E, for exactly this reason.
          </p>
          <p>
            Quality is the hardest problem. A $500 laptop today is far better than a $500 laptop in 2000, so some of what looks
            like a stable price is really a price fall. The BLS uses hedonic regressions, estimating how much each feature is
            worth, to adjust for quality change in items such as computers, televisions and apparel.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Substitution Bias"
          theme="blue"
          description={
            <p>
              When beef gets dearer, people buy more chicken. Set how fast beef’s price rises and how readily shoppers switch, and
              compare a fixed basket, a current basket and a chained index with the true cost of living.
            </p>
          }
        />
        <SubstitutionBias />
        <DeepDive title="The Boskin Commission and the Chained CPI" accentColor="blue">
          <p>
            In 1996 a Senate commission led by Michael Boskin concluded that the CPI overstated the rise in the cost of living by
            about 1.1 percentage points a year, from substitution between and within items, from new outlets such as discount
            stores, and from quality change and new goods. The stakes were large, because Social Security benefits and tax
            brackets are indexed to the CPI.
          </p>
          <p>
            The BLS responded with geometric means within item categories (1999), which allow for substitution between, say,
            brands of apples, and a Chained CPI-U (C-CPI-U, since 2002) that updates its weights monthly using a formula close to
            the Fisher index in the demo. The chained index has run about a quarter of a point a year below the regular CPI. Since
            2018 federal tax brackets have been indexed to it.
          </p>
          <p>
            The Federal Reserve prefers a different measure again: the PCE price index from the BEA, which is chain-weighted,
            covers spending on people’s behalf (such as employer-paid health insurance) and gives housing a smaller weight. It has
            averaged roughly 0.3 to 0.5 points a year below the CPI. The Fed’s 2% inflation target is defined in terms of PCE
            inflation.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="space-y-2 text-sm">
          <li>Nominal values use each year’s prices; real values use one set of prices, so they measure quantities.</li>
          <li>The GDP deflator is nominal over real GDP; nominal growth ≈ real growth + inflation.</li>
          <li>The CPI prices a fixed basket, weighted by what households spend; your own inflation depends on your basket.</li>
          <li>Fixed baskets ignore substitution and overstate the rise in the cost of living; chained indexes correct most of it.</li>
          <li>US real GDP has been chain-weighted since 1996, and the Fed targets 2% inflation in the chained PCE index.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/macroeconomics/inflation" className="text-module hover:underline">
            Inflation
          </Link>{' '}
          for why the price level rises, and{' '}
          <Link href="/consumer-choice" className="text-module hover:underline">
            Consumer Choice
          </Link>{' '}
          for the indifference curves behind the true cost of living.
        </p>
      </SummaryCard>
    </MacroeconomicsPageLayout>
  );
}
