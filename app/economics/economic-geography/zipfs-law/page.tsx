import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsPageLayout } from '@/components/Economics/EconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { CitiesGrowAtRandom } from '@/components/Economics/EconomicGeography/Zipf/CitiesGrowAtRandom';
import { GrowthRules } from '@/components/Economics/EconomicGeography/Zipf/GrowthRules';
import { RealCities } from '@/components/Economics/EconomicGeography/Zipf/RealCities';

export const metadata: Metadata = {
  title: 'Zipf’s Law of Cities | Economic Geography | Economics Atlas',
  description:
    'Zipf’s law for city sizes: towns growing at random straighten into a power law on a rank–size plot, why proportional growth with a floor is the key, and the largest US cities against the rule.',
};

export default function ZipfsLawPage() {
  return (
    <EconomicsPageLayout moduleId="economic-geography" slug="zipfs-law">
      <PageHeader title="Zipf’s Law of Cities" theme="teal">
        <p>
          Rank a country’s cities by population and something odd appears: the second is roughly half the size of the first, the
          third roughly a third, the tenth a tenth. Nobody planned it, and countries with very different histories show the same
          pattern. One of the best explanations is that it is what pure chance produces.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Cities Grow at Random"
          theme="teal"
          description={
            <p>
              Five hundred towns start out the same size. Every year each one grows or shrinks by a random percentage, drawn from
              the same lottery for all. Start the clock and watch the map and the rank–size plot. How long before the points line
              up, and what is the slope?
            </p>
          }
        />
        <CitiesGrowAtRandom />
        <DeepDive title="Rank, Size and Power Laws" accentColor="teal">
          <p>
            Felix Auerbach noticed in 1913 that city sizes and ranks follow a simple rule, and George Kingsley Zipf made it famous
            in <em>Human Behavior and the Principle of Least Effort</em> (1949), alongside his law for word frequencies: the most
            common word in a language is used about twice as often as the second, three times as often as the third.
          </p>
          <p>
            Zipf’s law says that size is proportional to 1/rank. Equivalently, the number of cities bigger than s is proportional to
            1/s, a power law with exponent ζ = 1. Take logs of both rank and size and a power law becomes a straight line, with
            slope −1/ζ, which is why rank–size plots are drawn on log–log axes. A gentler slope means a more even spread of city
            sizes; a steeper one means a dominant capital.
          </p>
          <p>
            In 1999 Xavier Gabaix showed why random growth produces exactly this. If every city’s growth rate is drawn from the
            same distribution whatever its size, which is Gibrat’s law, and something stops cities from shrinking indefinitely
            relative to the average, the distribution settles into a power law with ζ = 1/(1 − floor), very close to 1 when the
            floor is low. Zipf’s law becomes the fingerprint of a growth process that does not care how big a city already is.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Which Kind of Randomness?"
          theme="teal"
          description={
            <p>
              Not every random process gives Zipf’s law. Run three imaginary countries side by side: in one, towns gain or lose
              about the same number of people; in another they grow by random percentages; in the third, by random percentages
              with a floor. Compare the shapes and watch which one settles down.
            </p>
          }
        />
        <GrowthRules />
        <DeepDive title="Gibrat, Lognormals and the Floor" accentColor="teal">
          <p>
            Robert Gibrat proposed in 1931 that the growth rate of a firm is independent of its size. Applied to cities, it means a
            town of a thousand and a city of a million face the same odds of growing by 2% this year. Multiplying many independent
            random factors gives a lognormal distribution, by the central limit theorem applied to logarithms, and its spread
            keeps widening for ever: a few lucky cities run away with almost everyone.
          </p>
          <p>
            Additive randomness is very different. If every town gains or loses about the same number of people, sizes bunch
            around the average with a thin tail, and there are no metropolises. The floor is what turns Gibrat’s ever-widening
            lognormal into a stable power law: cities that do badly bounce off it rather than vanishing, and that steady supply of
            small cities balances the runaway growth at the top.
          </p>
          <p>
            Real cities are not exactly any of these. Jan Eeckhout (2004) found that when every incorporated place in the United
            States is counted, down to the smallest villages, the distribution looks lognormal, as pure Gibrat growth predicts;
            Zipf’s law describes the upper tail.
          </p>
          <p>
            See also:{' '}
            <Link href="/economics/emergent-economies/the-yard-sale" className="text-module hover:underline">
              Wealth from Coin Flips
            </Link>{' '}
            for inequality from proportional randomness, and{' '}
            <Link href="/probability/random-walks" className="text-module hover:underline">
              Random Walks
            </Link>{' '}
            in the Probability module.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="America’s Largest Cities"
          theme="teal"
          description={
            <p>
              Real data: the twenty most populous US cities at the 2020 Census. Predict each one from New York alone using 1/rank,
              then switch to the best-fitting power law. Click a city to compare it with the rule.
            </p>
          }
        />
        <RealCities />
        <DeepDive title="How Well Does It Fit?" accentColor="teal">
          <p>
            For the largest US metropolitan areas, Gabaix (1999) estimated ζ very close to 1; estimates for other countries vary
            more widely, but often lie near 1. Fits are sensitive to how cities are defined: city limits are political boundaries, drawn
            and redrawn by annexation, so economists prefer metropolitan areas built from commuting patterns.
          </p>
          <p>
            Fitting the exponent is subtler than it looks. Regressing log rank on log size is biased in small samples, because
            ranks are not independent observations. Gabaix and Rustam Ibragimov (2011) showed that subtracting one half from each
            rank removes most of the bias, the correction used throughout this lesson.
          </p>
          <p>
            Countries whose largest city is far above the line, such as those with a dominant capital, are said to have a primate
            city; the opposite pattern, several cities of similar size at the top, is common in federations. Both are departures
            from the rule worth explaining, which is part of what makes Zipf’s law useful.
          </p>
          <p>
            See also:{' '}
            <Link href="/fractals" className="text-module hover:underline">
              Fractals
            </Link>{' '}
            for other power laws and the self-similarity they imply.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Zipf’s law: a city’s population is roughly proportional to 1/rank, a power law with exponent close to 1.</li>
          <li>On log–log axes a power law is a straight line, which is how rank–size plots reveal it.</li>
          <li>Gibrat’s law, growth rates independent of size, produces a widening lognormal on its own.</li>
          <li>Proportional growth with a lower floor settles into a power law (Gabaix 1999); additive growth does not.</li>
          <li>Real fits depend on how cities are defined, and are best for the upper tail of metropolitan areas.</li>
        </ul>
      </SummaryCard>
    </EconomicsPageLayout>
  );
}
