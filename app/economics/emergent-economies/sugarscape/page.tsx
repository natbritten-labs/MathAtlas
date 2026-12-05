import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsPageLayout } from '@/components/Economics/EconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { SugarMountains } from '@/components/Economics/EmergentEconomies/Sugarscape/SugarMountains';
import { SkewedWealth } from '@/components/Economics/EmergentEconomies/Sugarscape/SkewedWealth';
import { SugarAndSpice } from '@/components/Economics/EmergentEconomies/Sugarscape/SugarAndSpice';

export const metadata: Metadata = {
  title: 'Sugarscape | Emergent Economies | Economics Atlas',
  description:
    'Epstein and Axtell’s Sugarscape: foragers on two sugar mountains grow a society with a carrying capacity, a skewed wealth distribution, and trade in sugar and spice at prices nobody sets.',
};

export default function SugarscapePage() {
  return (
    <EconomicsPageLayout moduleId="emergent-economies" slug="sugarscape">
      <PageHeader title="Sugarscape" theme="cyan">
        <p>
          In 1996 Joshua Epstein and Robert Axtell set out to grow a society on a computer. Their world was a grid with two
          mountains of sugar. Their people were a few hundred dots with three numbers each: how far they can see, how fast
          they burn sugar, and how much they start with. Each dot follows one rule: look around, move to the best spot you can
          see, eat. From that came migration, a population limit, deep inequality and, once a second good was added, markets.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Two Sugar Mountains"
          theme="cyan"
          description={
            <p>
              Press Play and watch four hundred foragers climb the peaks. Keep an eye on the population chart: how many does the
              landscape carry? Switch the colours between vision and metabolism to see who survives, then raise the growback
              rate and reset.
            </p>
          }
        />
        <SugarMountains />
        <DeepDive title="Growing Artificial Societies" accentColor="cyan">
          <p>
            Epstein and Axtell’s book, <em>Growing Artificial Societies: Social Science from the Bottom Up</em>, came out of
            the Brookings Institution in 1996. The standard Sugarscape is a 50 by 50 wrap-around grid whose cells hold up to four
            units of sugar, arranged in two terraced mountains. Each agent has a vision of 1 to 6 cells, a metabolism of 1 to 4
            units per step and a starting store of 5 to 25 units. The movement rule: look along the four grid directions as far
            as you can see, move to the unoccupied cell with the most sugar (the nearest, if several tie), and harvest it all.
            Sugar grows back by one unit per step.
          </p>
          <p>
            The population falls to the landscape’s <em>carrying capacity</em>, which depends on how fast sugar regrows and on
            the agents’ traits. No one evolves here, since no one is born in this version, but the survivors are not a random
            sample: agents with large appetites and short sight starve first, so average metabolism falls and average vision
            rises. Selection happens without anyone selecting.
          </p>
          <p>
            Epstein later summarised the philosophy as <em>generative social science</em>: to explain a social pattern, show
            how a population of simple, autonomous agents could grow it. “If you didn’t grow it, you didn’t explain it.”
          </p>
          <p>
            See also: <Link href="/game-theory/evolutionary" className="text-module hover:underline">Evolutionary Game Theory</Link>,
            where strategies spread or die out according to how well they do.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="A Skewed Distribution"
          theme="cyan"
          description={
            <p>
              Now agents also die of old age, and each death brings a newcomer somewhere random. Press Play and watch the
              histogram of sugar holdings grow a long right tail. Where do the gold and white dots, the richest, end up? Then
              try longer lifespans, and turn births and deaths off to compare.
            </p>
          }
        />
        <SkewedWealth />
        <DeepDive title="Where Inequality Comes From in Sugarscape" accentColor="cyan">
          <p>
            Everyone starts with between 5 and 25 units of sugar, a Gini coefficient of only about 0.2. With ageing and
            replacement, Epstein and Axtell found that the wealth distribution becomes strongly skewed, with a few very rich
            agents and many poor ones, qualitatively like real wealth distributions. Here the Gini coefficient rises to around
            0.4 to 0.55, and tends to be higher for longer lifespans.
          </p>
          <p>
            The ingredients are all differences of circumstance and endowment: being born near a peak or in the desert, being
            born with good vision and a small appetite, and living long enough to compound an early advantage. Longer lifespans
            give the fortunate more time to pile up sugar, so the tail lengthens. Unlike the yard-sale model, wealth here is
            created by the land and destroyed by eating, and there is no exchange at all, yet inequality appears anyway.
          </p>
          <p>
            Like every model on this page, this is not a claim about why any particular society is unequal. It is an existence
            proof: very simple, very local behaviour on an uneven landscape is enough to produce a skewed distribution. Real
            explanations must add institutions, inheritance, markets and policy, and agent-based models are one way to test how
            much each matters.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Sugar, Spice and Trade"
          theme="cyan"
          description={
            <p>
              Spice mountains now rise on the other diagonal and every agent needs both goods. Two copies of the same world run at
              once, identical except that in one, neighbours may trade. Press Play and watch the cyan links of trades, the cloud
              of prices, and the two population lines; switch views to see the world without trade.
            </p>
          }
        />
        <SugarAndSpice />
        <DeepDive title="Markets Without an Auctioneer" accentColor="cyan">
          <p>
            Each agent values sugar and spice according to how long each would last: an agent with lots of spice relative to
            its spice needs, and little sugar, will give up a lot of spice for one unit of sugar. That willingness is its{' '}
            <em>marginal rate of substitution</em> (MRS). When two neighbours have different MRSs, both can gain by trading.
            Epstein and Axtell’s rule: bargain to the geometric mean of the two MRSs, trade one unit at a time, and stop when a
            further trade would make either worse off or would reverse who values sugar more.
          </p>
          <p>
            Textbook general equilibrium imagines an auctioneer who announces a single price that clears every market at once.
            Sugarscape has no auctioneer and no single price, only pairs of neighbours haggling. Even so, prices drift toward a
            common level, as the cloud shows, but they never collapse onto one number, because agents trade only with whoever is
            next to them and keep moving and eating. Epstein and Axtell found the same: markets that come close to equilibrium
            but keep a persistent spread of prices.
          </p>
          <p>
            Trade also raises the carrying capacity. Agents no longer have to shuttle between a sugar mountain and a spice
            mountain; they can stay where one good is plentiful and swap for the other, so more of them survive. The book also
            found that trade tends to increase inequality, and this version agrees: with trade, the wealth Gini coefficient runs
            a few points higher.
          </p>
          <p>
            The approach has travelled far. Axtell, Epstein and archaeologists built an “Artificial Anasazi” model that
            reproduced much of the population history of Long House Valley in Arizona from 800 to 1350, and agent-based models
            are now used for epidemics, traffic and housing markets.
          </p>
          <p>
            See also: <Link href="/economics/supply-and-demand/equilibrium" className="text-module hover:underline">Market Equilibrium</Link>{' '}
            in the Supply and Demand module, for the price an auctioneer would call.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li>Agents following one local rule (look, move to the best spot, eat) produce migration and a stable population limit.</li>
          <li>Survivors are more frugal and further-sighted than the starting population: selection without a selector.</li>
          <li>With ageing and replacement, equal-ish starts grow into a strongly skewed wealth distribution.</li>
          <li>Bilateral trade between neighbours produces prices that cluster near a common level without anyone setting them.</li>
          <li>Trade lets the same landscape support more people, while widening inequality a little.</li>
        </ul>
      </SummaryCard>
    </EconomicsPageLayout>
  );
}
