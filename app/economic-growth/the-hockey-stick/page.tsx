import React from 'react';
import type { Metadata } from 'next';
import { EconomicGrowthPageLayout } from '@/components/EconomicGrowth/EconomicGrowthPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { TwoThousandYears } from '@/components/EconomicGrowth/HockeyStick/TwoThousandYears';
import { GrowthBetweenDates } from '@/components/EconomicGrowth/HockeyStick/GrowthBetweenDates';
import { RichestAndPoorest } from '@/components/EconomicGrowth/HockeyStick/RichestAndPoorest';
import { MPD_SOURCES } from '@/lib/economic-growth/data/maddison-sources';
import { MPD_BENCHMARKS } from '@/lib/economic-growth/data/maddison';

export const metadata: Metadata = {
  title: 'The Hockey Stick | Economic Growth | MathAtlas',
  description:
    'Two thousand years of income per person from the Maddison Project: flat for most of history, a sharp upward turn after 1800, and a spread between rich and poor countries that opened only in the last two centuries.',
};

export default function HockeyStickPage() {
  return (
    <EconomicGrowthPageLayout slug="the-hockey-stick">
      <PageHeader title="The Hockey Stick" theme="emerald">
        <p>
          Draw income per person over the last two thousand years and you get one of the most important pictures in economics: a long, nearly
          flat handle and then, around 1800, a blade that shoots upward. Everything else in this module is an attempt to explain that bend, and
          why some countries took it and others did not.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Two Thousand Years"
          theme="emerald"
          description={
            <p>
              Choose countries and switch between a linear and a logarithmic axis. Hover over the chart to read off each country’s income in any
              year. Where is the bend, and is it the same everywhere?
            </p>
          }
        />
        <TwoThousandYears />
        <DeepDive title="How Anyone Measures Income in 1300" accentColor="emerald">
          <p>
            Angus Maddison (1926–2010) spent decades assembling estimates of population and output for every country he could, back to year 1, in a
            common unit: international dollars of constant purchasing power. After his death a group of economic historians at the University of
            Groningen took the work on as the Maddison Project. The 2023 release, documented by Jutta Bolt and Jan Luiten van Zanden (Journal of
            Economic Surveys, 2024), is what every chart in this module uses: GDP per person in 2011 dollars.
          </p>
          <p>
            Before official statistics, historians rebuild national accounts from whatever survives. For England, Stephen Broadberry and colleagues
            combined manorial records of crops and livestock, tax returns, wage and price series and estimates of population, adding up output sector
            by sector from 1270 on. Similar reconstructions exist for Holland, Italy, Spain, Sweden, China, Japan and India. Single benchmarks, like
            the Roman-era estimates for year 1, rest on much thinner evidence, so the early dots should be read as rough orders of magnitude.
          </p>
          <p>
            Comparing incomes across centuries is harder than comparing them across countries, because the goods change. A 2011 dollar buys a
            smartphone that no amount of money could buy in 1900, and the price indexes that link the years capture new goods imperfectly. Most
            economists think this makes long-run growth, if anything, understated. Even so, the broad shape is not in doubt: income per person in
            the richest countries today is something like twenty to thirty times what it was in 1700.
          </p>
          <p className="text-sm">
            The long series shown here come from these studies, as listed by the Maddison Project:{' '}
            {Object.entries(MPD_SOURCES)
              .filter(([code]) => ['GBR', 'NLD', 'ITA', 'ESP', 'SWE', 'CHN', 'JPN', 'IND', 'USA', 'EGY'].includes(code))
              .map(([code, text]) => `${MPD_BENCHMARKS[code].name}: ${text}`)
              .join('; ')}
            . Year-1 estimates are from Walter Scheidel and Steven Friesen (2009).
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="How Fast Is Fast?"
          theme="emerald"
          description={
            <p>
              Drag the two dates to measure the average growth rate between them, and see what it means in one lifetime. Try 1300 to 1700 for
              England, then 1950 to 1990 for Japan.
            </p>
          }
        />
        <GrowthBetweenDates />
        <DeepDive title="Malthus Was Right, Until He Wasn’t" accentColor="emerald">
          <p>
            Thomas Robert Malthus published An Essay on the Principle of Population in 1798, arguing that any rise in living standards would be
            swallowed by population growth. For the centuries before him the data agree: England’s income per person in 1700 was barely double its
            level in 1300, an average of under 0.2% a year, with long stretches of decline. The Malthusian Trap lesson in this module runs the model
            that explains why.
          </p>
          <p>
            Within a generation of his essay, Britain began to grow faster, and kept doing so. Economic historians now think of the Industrial
            Revolution less as a sudden take-off than as a gradual acceleration: British growth was perhaps 0.3% a year in the eighteenth century,
            around 1% in the mid-nineteenth, and close to 2% in the twentieth (see the Industrial Revolution lesson). The novelty was not the speed
            but the persistence: growth that never stopped.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Great Spreading Out"
          theme="emerald"
          description={
            <p>
              Each dot is a country, placed by its income on a logarithmic axis and grouped by region. Slide from 1820 to 2022 and watch the
              distribution stretch. Hover over a dot to name it.
            </p>
          }
        />
        <RichestAndPoorest />
        <DeepDive title="Divergence, Big Time" accentColor="emerald">
          <p>
            Lant Pritchett’s 1997 paper “Divergence, Big Time” made the point with arithmetic. No country can have lived for long below about $250
            a year in today’s prices, or its people would not have survived. If the poorest countries today are near that floor and the richest
            are a hundred times above it, then two centuries ago, when even the richest were close to the floor, the ratio must have been far
            smaller. The dominant fact of modern economic history is not convergence but divergence.
          </p>
          <p>
            The Maddison data show the same thing directly. In 1820 the richest region, the “Western offshoots” of the United States, Canada,
            Australia and New Zealand, averaged about $2,500 per person and the poorest about $900, a ratio under three. By 2022 the gap between the
            richest and poorest countries was well over a hundredfold. Since about 2000, as the Convergence lesson shows, poorer countries have on
            average grown faster than rich ones for the first time, though that is a recent and still fragile change.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>Before about 1800, income per person grew at a small fraction of a percent a year, almost everywhere.</li>
          <li>After 1800 growth became persistent: about 1–2% a year in the leading economies, doubling income every few decades.</li>
          <li>A log scale turns steady growth into a straight line and makes small early differences visible.</li>
          <li>The vast gaps between rich and poor countries are mostly the product of the last two centuries.</li>
        </ul>
      </SummaryCard>
    </EconomicGrowthPageLayout>
  );
}
