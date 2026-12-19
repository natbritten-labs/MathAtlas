import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import { EmergentEconomiesPageLayout } from '@/components/EmergentEconomies/EmergentEconomiesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { CoinArena } from '@/components/EmergentEconomies/YardSale/CoinArena';
import { OligarchyAndTax } from '@/components/EmergentEconomies/YardSale/OligarchyAndTax';
import { FanOfFortunes } from '@/components/EmergentEconomies/YardSale/FanOfFortunes';

export const metadata: Metadata = {
  title: 'Wealth from Coin Flips | Emergent Economies | MathAtlas',
  description:
    'The yard-sale model of wealth exchange: perfectly fair bets concentrate wealth toward oligarchy. Watch it happen, see why multiplicative bets favour no one, and stabilise it with redistribution.',
};

export default function YardSalePage() {
  return (
    <EmergentEconomiesPageLayout slug="the-yard-sale">
      <PageHeader title="Wealth from Coin Flips" theme="cyan">
        <p>
          Put a room of people together, give them all the same money, and let them trade. In every trade one side gets a
          slightly better deal, decided by a fair coin. Nobody is more skilled, nobody cheats, and the expected gain from every
          single trade is zero. Physicists studying this toy economy found that it does not stay equal, or even settle at a
          moderate inequality: wealth drains toward one person. This is the <em>yard-sale model</em>.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Coins in the Arena"
          theme="cyan"
          description={
            <p>
              Sixty traders start with $100 each. Press Play and watch coins fly between them, slowly at first, then switch to
              Very fast. Keep an eye on the Lorenz curve and the Gini coefficient. Then switch the rule to pooling and splitting
              at random, reset, and compare.
            </p>
          }
        />
        <CoinArena />
        <DeepDive title="The Yard-Sale Model and the Boltzmann Economy" accentColor="cyan">
          <p>
            Picture a yard sale. When you buy something, you might overpay a little or get a bargain, and the amount at stake is
            limited by whichever of you has less: nobody can lose more than they have. The model reduces each trade to that: two
            random agents bet a fraction <em>f</em> of the poorer one’s wealth on a fair coin. Anirban Chakraborti studied this
            rule in 2002 and found that wealth condenses into a single agent; Brian Hayes gave it the name “yard-sale model” in
            an <em>American Scientist</em> column the same year.
          </p>
          <p>
            Compare a different rule: the pair pools its money and splits it at a uniformly random point. Victor Drăgulescu and
            Victor Yakovenko showed in 2000 that this economy relaxes to an exponential, or Boltzmann–Gibbs, distribution, the
            same law that describes how energy is shared among molecules of a gas. It is unequal (its Gini coefficient is ½)
            but stable. The difference is the cap on the stake. Under the yard-sale rule the poor can only ever win back small
            amounts, and that asymmetry, not any unfairness in the coin, is what drives the collapse.
          </p>
          <p>
            The <em>Lorenz curve</em> plots the share of all wealth held by the poorest x% of people; perfect equality is the
            diagonal. The <em>Gini coefficient</em> is twice the area between the curve and the diagonal: 0 for equality, 1 when
            one person has everything. Real wealth Gini coefficients are high, roughly 0.6 to 0.9 for most countries.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Toward Oligarchy, and Back"
          theme="cyan"
          description={
            <p>
              A thousand traders on fast-forward, their wealth shown on a log scale from a cent to $100,000. Run it with no tax
              and watch the Gini line climb with no sign of stopping. Then slide the wealth tax to 1% or 2% and watch it level
              off. Finally give the richer trader a small edge in each bet.
            </p>
          }
        />
        <OligarchyAndTax />
        <DeepDive title="Condensation, Redistribution and the Affine Wealth Model" accentColor="cyan">
          <p>
            From 2014 the mathematician Bruce Boghosian and colleagues analysed the yard-sale model with the tools of kinetic
            theory. They proved that without intervention it has no stable distribution short of oligarchy: in the long run, an
            ever smaller fraction of agents holds an ever larger fraction of the wealth, approaching one agent with everything.
          </p>
          <p>
            A small redistribution changes that. If in every period each agent’s wealth moves a fraction χ of the way toward the
            mean, a flat wealth tax returned as an equal dividend, the economy settles at a steady distribution whose inequality
            depends on the balance between χ and the stake <em>f</em>. Adding a <em>wealth-attained advantage</em>, a coin
            tilted slightly toward whoever is richer, pushes the other way, and if it outweighs the redistribution, a finite
            share of all wealth again condenses into a single agent. With these ingredients, Boghosian’s group’s{' '}
            <em>affine wealth model</em> reproduces the measured wealth distributions of the United States and of European
            countries strikingly closely, as described in a 2019 <em>Scientific American</em> article.
          </p>
          <p>
            What the model does and does not show: it is a deliberate caricature. Real economies produce new wealth, people earn
            wages, assets earn returns, and wealth is inherited and taxed in complicated ways. The model does not claim that
            real fortunes are just luck. What it does show is that extreme concentration needs no differences in talent or
            effort and no unfair trades: fair, voluntary exchange with stakes proportional to what people have is enough. So
            unequal outcomes alone are not evidence of unequal merit, and keeping a market economy from drifting toward
            oligarchy may require something to push back.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Why Fair Bets Make You Poorer"
          theme="cyan"
          description={
            <p>
              This is the bet the poorer trader faces every time: win or lose a fixed share of what you have, on a fair coin.
              Press Play to flip it 300 times for two hundred people. Watch the average line stay flat while the typical
              fortune sinks, and try bigger stakes.
            </p>
          }
        />
        <FanOfFortunes />
        <DeepDive title="Multiplicative Bets, Averages and Typical Outcomes" accentColor="cyan">
          <p>
            Win 20% and then lose 20% and you have 1.2 × 0.8 = 0.96 of what you started with. In general a win and a loss
            multiply your wealth by 1 − f², which is less than 1 for any stake. Because the coin is fair, about half of anyone’s
            flips are wins, so the typical fortune after n flips is (1 − f²)<sup>n/2</sup>, shrinking exponentially. Yet the
            expected value of every flip is exactly zero, so the average across many people stays at $100. Both are true at
            once: the average is held up by a few extremely lucky paths, whose fortunes grow enormous but whose numbers dwindle.
          </p>
          <p>
            This gap between the average over many people and the typical experience of one person over time is the subject of
            what the physicist Ole Peters calls <em>ergodicity economics</em>. It is also why the Kelly criterion (John Kelly,
            1956) tells a gambler with a genuine edge to stake only a fraction of their bankroll: maximising the expected value
            of each bet can still lead almost surely to ruin when stakes compound.
          </p>
          <p>
            In the yard sale, the poorer trader in each pair faces exactly this multiplicative bet, while the richer one risks
            only a small part of its wealth. Over many trades the poor drift down, and the same arithmetic that sinks the
            typical fortune sends wealth to the few.
          </p>
          <p>
            See also: <ModuleLink href="/probability/random-walks">Random Walks</ModuleLink> and the{' '}
            <ModuleLink href="/probability/law-of-large-numbers">Law of Large Numbers</ModuleLink> in
            the Probability module, and <ModuleLink href="/finance/how-much-to-bet">How Much to Bet</ModuleLink> for the Kelly criterion.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="cyan">
        <ul className="space-y-2 text-sm">
          <li>In the yard-sale model every trade is a fair bet of part of the poorer trader’s wealth, yet wealth condenses toward oligarchy.</li>
          <li>The cause is the asymmetry of stakes: a loss is taken from a larger pile than a win is added to, so the typical fortune shrinks.</li>
          <li>The average can stay constant while almost everyone ends up below it.</li>
          <li>Random reshuffling gives a stable exponential distribution instead; the details of exchange matter.</li>
          <li>A small redistribution stabilises inequality at a steady level; an advantage for the rich pushes it back toward concentration.</li>
          <li>The model shows that luck and fair exchange can be enough for extreme inequality, not that real wealth is only luck.</li>
        </ul>
      </SummaryCard>
    </EmergentEconomiesPageLayout>
  );
}
