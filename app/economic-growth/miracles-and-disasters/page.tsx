import React from 'react';
import type { Metadata } from 'next';
import { EconomicGrowthPageLayout } from '@/components/EconomicGrowth/EconomicGrowthPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { Trajectories } from '@/components/EconomicGrowth/Miracles/Trajectories';
import { Persistence } from '@/components/EconomicGrowth/Miracles/Persistence';
import { TigerAccounting } from '@/components/EconomicGrowth/Miracles/TigerAccounting';

export const metadata: Metadata = {
  title: 'Miracles and Disasters | Economic Growth | MathAtlas',
  description:
    'The East Asian miracles, China, Botswana and Ireland against Argentina, Venezuela and DR Congo; how little growth persists from decade to decade; and Alwyn Young’s accounting of the Asian tigers, all on real data.',
};

export default function MiraclesPage() {
  return (
    <EconomicGrowthPageLayout slug="miracles-and-disasters">
      <PageHeader title="Miracles and Disasters" theme="emerald">
        <p>
          In 1960 South Korea was poorer than Ghana. Argentina was richer than Italy in the early twentieth century. Since 1950 a handful of
          countries have closed most of the gap with the richest, and others have fallen far behind. Robert Lucas wrote in 1988 that once you start
          thinking about such differences, “it is hard to think about anything else”.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Paths Since 1950"
          theme="emerald"
          description={
            <p>
              Choose miracles and disasters and compare them with the United States. Pick a focus country to see its best and worst decades.
            </p>
          }
        />
        <Trajectories />
        <DeepDive title="What the Miracles Had in Common" accentColor="emerald">
          <p>
            The World Bank’s report The East Asian Miracle (1993) studied eight high performers: Japan, the four “tigers” of Hong Kong, Singapore, South
            Korea and Taiwan, and Indonesia, Malaysia and Thailand. They shared very high saving and investment, rapid expansion of schooling, macroeconomic
            stability and an orientation towards exports, which forced firms to meet world standards. They differed sharply in how much the state
            directed industry: heavily in Korea, hardly at all in Hong Kong. Economists still argue about whether industrial policy helped.
          </p>
          <p>
            China’s growth after the reforms that began in 1978, under Deng Xiaoping, is the largest escape from poverty in history: the Maddison data
            show income per person multiplying about elevenfold between 1978 and 2022. Botswana, one of the poorest countries at independence in 1966, used
            diamond revenues prudently and kept inclusive institutions, which Acemoglu, Johnson and Robinson studied as an African success story (2003).
            Ireland’s figures are inflated after 2015 by multinational accounting, a reminder that GDP can mislead.
          </p>
          <p>
            Collapses are also common. Argentina was among the ten richest countries by some measures around 1900; repeated crises, inflation and
            policy reversals left it far behind. Venezuela’s income per person fell by more than two-thirds between 2013 and 2022 in the Maddison data, one of the deepest peacetime
            collapses ever recorded. DR Congo, Madagascar and Haiti are poorer per person today than in 1960. Lant Pritchett (2000) described growth
            paths as “hills, plateaus, mountains and plains”: many countries have no steady trend at all.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Good Policy or Good Luck?"
          theme="emerald"
          description={
            <p>
              Each dot is a country, its growth in one decade against the next. Compare different pairs of decades, then switch to investment
              shares. Which persists more?
            </p>
          }
        />
        <Persistence />
        <DeepDive title="Why Growth Rates Wander" accentColor="emerald">
          <p>
            William Easterly, Michael Kremer, Lant Pritchett and Lawrence Summers asked in 1993 why growth rates are so unstable when the things that
            supposedly cause growth, such as education, investment and institutions, change slowly. Their answer was that shocks, especially changes
            in the terms of trade and wars, explain much of a country’s growth in any decade, so “good policy” and “good luck” are easily confused.
          </p>
          <p>
            Two consequences follow. First, a country that grew fast for a decade should not be expected to keep doing so; Pritchett and Summers
            (2014) called this “Asiaphoria meets regression to the mean” and warned against projecting China’s and India’s growth forward. Second,
            explanations built from the experience of one decade’s stars tend to disappoint. The scatterplot is a direct view of regression to the mean,
            which the Statistics module explains.
          </p>
        </DeepDive>
      </section>

      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Perspiration or Inspiration?"
          theme="emerald"
          description={
            <p>
              Split each economy’s growth of output per worker into capital, schooling and productivity. Compare Singapore with Hong Kong over
              1970–1990, then look at the decades since.
            </p>
          }
        />
        <TigerAccounting />
        <DeepDive title="The Tyranny of Numbers" accentColor="emerald">
          <p>
            Alwyn Young’s “The Tyranny of Numbers” (Quarterly Journal of Economics, 1995) applied growth accounting to Hong Kong, Singapore, South Korea
            and Taiwan from the 1960s to 1990. Their growth was extraordinary, but so was the growth of their inputs: participation in the workforce
            rose, schooling expanded, and investment in Singapore reached around 40% of GDP. Once those were accounted for, productivity growth was
            ordinary, and in Singapore close to zero. Paul Krugman popularised the point in “The Myth of Asia’s Miracle” (Foreign Affairs, 1994),
            comparing it to the input-driven growth of the Soviet Union.
          </p>
          <p>
            The finding was contested. Chang-Tai Hsieh (2002) measured TFP from the price side, using returns to capital and wages, and found more
            productivity growth in Singapore than the quantity data suggested. And as the Growth Accounting lesson shows, the residual depends on the
            capital share and on how capital is measured. But the larger lesson stands: mobilising resources can produce decades of very fast growth,
            which must slow once the resources are fully used.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="emerald">
        <ul className="space-y-2 text-sm">
          <li>Since 1950 a few economies, mostly in East Asia, have closed much of the gap with the United States; others have fallen far behind.</li>
          <li>Growth collapses are as common as miracles, and many countries have no steady trend.</li>
          <li>Growth in one decade predicts growth in the next only weakly, while investment rates and institutions persist.</li>
          <li>Much of the East Asian growth came from accumulating capital and schooling; TFP’s share varies a lot and is sensitive to measurement.</li>
        </ul>
      </SummaryCard>
    </EconomicGrowthPageLayout>
  );
}
