import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsPageLayout } from '@/components/Economics/EconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { TradeMap } from '@/components/Economics/EconomicGeography/Gravity/TradeMap';
import { PullApart } from '@/components/Economics/EconomicGeography/Gravity/PullApart';
import { FitTheGravity } from '@/components/Economics/EconomicGeography/Gravity/FitTheGravity';

export const metadata: Metadata = {
  title: 'The Gravity of Trade | Economic Geography | Economics Atlas',
  description:
    'The gravity model of trade: a world map of predicted trade flows, two economies pulled apart, and how least squares recovers the distance elasticity from a scatter of country pairs.',
};

export default function GravityOfTradePage() {
  return (
    <EconomicsPageLayout moduleId="economic-geography" slug="gravity-of-trade">
      <PageHeader title="The Gravity of Trade" theme="teal">
        <p>
          Newton’s law of gravitation says that the pull between two bodies grows with their masses and falls with the distance
          between them. Swap planets for countries and mass for economic size, and you have one of the most reliable rules in all
          of economics: how much two countries trade with each other.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="A Map of Pull"
          theme="teal"
          description={
            <p>
              Each glowing dot is an economy, sized by GDP; each arc is the trade the gravity equation predicts between two of
              them. Click a country to see where its trade should go. Then slide the distance elasticity from zero upward and
              watch trade shift from the giants to the neighbours.
            </p>
          }
        />
        <TradeMap />
        <DeepDive title="Tinbergen’s Equation" accentColor="teal">
          <p>
            In <em>Shaping the World Economy</em> (1962) the Dutch economist Jan Tinbergen, who later shared the first Nobel
            Memorial Prize in Economic Sciences in 1969, proposed that exports from one country to another are proportional to
            the product of their GDPs and inversely related to the distance between them. Pentti Pöyhönen published a similar
            equation in 1963. Written out, trade = G × GDP₁ × GDP₂ / distance<sup>θ</sup>, where θ is the distance elasticity: the
            percentage fall in trade for a one per cent increase in distance.
          </p>
          <p>
            Hundreds of studies have estimated θ. A meta-analysis by Anne-Célia Disdier and Keith Head (2008) found that estimates
            centre a little below 1 and, puzzlingly, have not fallen over more than a century, despite container ships, jet
            freight and the internet. Distance stands in for much more than freight: time, information, language, contacts and
            trust all fade with it.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Pull Two Economies Apart"
          theme="teal"
          description={
            <p>
              Drag the second economy away from the first and watch the stream of ships thin out; grow either economy and watch it
              thicken. On the right, the same relationship on log–log axes is a straight line. Try different values of θ.
            </p>
          }
        />
        <PullApart />
        <DeepDive title="Why Gravity?" accentColor="teal">
          <p>
            The equation began as an empirical regularity without a theory. Why should trade be proportional to both GDPs? A
            simple case: if every country spends its income on goods from everywhere in proportion to the producers’ sizes, then
            country i buys a share GDPⱼ/GDP<sub>world</sub> of its spending from country j, so trade is GDPᵢ × GDPⱼ / GDP<sub>world</sub>. Trade costs
            that rise with distance then bend this down.
          </p>
          <p>
            James Anderson gave the first formal derivation in 1979, and Anderson and Eric van Wincoop’s “Gravity with Gravitas”
            (2003) showed that what matters is not just the distance between two countries but how remote each is from everyone
            else, which they called multilateral resistance. Two remote countries, like Australia and New Zealand, trade more with
            each other than their distance alone would suggest, because they have few nearby alternatives.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Measuring θ"
          theme="teal"
          description={
            <p>
              Every pair of countries becomes a point: distance along the bottom, trade relative to their sizes up the side. Set
              the true θ and the amount of noise, and see how well a straight-line fit recovers it. Hover over points to see the
              pairs.
            </p>
          }
        />
        <FitTheGravity />
        <DeepDive title="Borders, Languages and Puzzles" accentColor="teal">
          <p>
            Taking logs turns the gravity equation into a linear regression, log trade = c + β log(GDP₁ × GDP₂) − θ log distance,
            and extra terms can measure anything else that helps or hinders trade: a shared border, a common language, a colonial
            tie, a currency union or a trade agreement. That flexibility is why gravity regressions are the workhorse of
            empirical trade policy.
          </p>
          <p>
            The most famous result is John McCallum’s border puzzle (1995). Using 1988 data, he found that Canadian provinces
            traded about twenty times more with each other than with US states of similar size and distance. Accounting properly
            for multilateral resistance, Anderson and van Wincoop roughly halved the estimate, but borders still matter far more
            than tariffs alone can explain.
          </p>
          <p>
            See also:{' '}
            <Link href="/economics/economic-geography/core-and-periphery" className="text-module hover:underline">
              Core and Periphery
            </Link>{' '}
            for what falling transport costs do to where industry locates.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Trade between two countries is roughly proportional to the product of their GDPs and falls with distance.</li>
          <li>The distance elasticity θ is the percentage fall in trade per one per cent increase in distance; estimates centre near 1.</li>
          <li>On log–log axes the gravity equation is a straight line, so it can be fitted by least squares.</li>
          <li>Distance stands for more than freight: time, information, language and trust all decline with it.</li>
          <li>Borders cut trade far more than tariffs alone would suggest, as McCallum’s border puzzle showed.</li>
        </ul>
      </SummaryCard>
    </EconomicsPageLayout>
  );
}
