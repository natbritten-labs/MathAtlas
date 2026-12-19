import React from 'react';
import Link from 'next/link';
import { ProbabilityPageLayout } from '@/components/Probability/ProbabilityPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { LongRunDemo } from '@/components/Probability/Expectation/LongRunDemo';
import { HatCheckDemo } from '@/components/Probability/Expectation/HatCheckDemo';
import { CouponDemo } from '@/components/Probability/Expectation/CouponDemo';
import { StPetersburgDemo } from '@/components/Probability/Expectation/StPetersburgDemo';

const LINK = 'text-module hover:underline';

export default function ExpectationPage() {
  return (
    <ProbabilityPageLayout slug="random-variables-and-expectation">
      <PageHeader title="Random Variables and Expectation" theme="amber">
        <p>
          A random variable is a number that depends on chance: the payout of a bet, the number of matches when hats are handed back at random, the packets needed to
          complete a set. Its expected value is the average you would get over many repeats. One fact makes expectations easy to compute even when everything else is
          hard: the expectation of a sum is the sum of the expectations, whether or not the parts are independent.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Long-Run Average"
          theme="amber"
          description={
            <p>
              Choose a game and play it many times. The average winnings per play close in on the expected value, the payouts weighted by their probabilities.
            </p>
          }
        />
        <ClientOnly minHeight={580}>
          <LongRunDemo />
        </ClientOnly>
        <Theorem kind="Definition" name="expected value" accent="amber">
          For a random variable X taking values x with probabilities P(X = x), the expected value is E[X] = Σ x · P(X = x).
        </Theorem>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Linearity: the Hat Check"
          theme="amber"
          description={
            <p>
              n people check their hats, and the hats are handed back in a random order. How many people get their own hat back, on average? Try 2 people and 40.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <HatCheckDemo />
        </ClientOnly>
        <Theorem kind="Theorem" name="linearity of expectation" accent="amber">
          For any random variables X and Y, E[X + Y] = E[X] + E[Y], whether or not they are independent.
        </Theorem>
        <DeepDive title="Indicators and the 1/e" accentColor="amber">
          <p>
            Let Iₖ be 1 if person k gets their own hat and 0 otherwise. The number of matches is I₁ + I₂ + … + Iₙ, and each Iₖ has expectation 1/n, so the total has
            expectation n · 1/n = 1. The indicators are not independent (if all but one match, the last must match too), but linearity does not care.
          </p>
          <p>
            The chance that nobody gets their own hat is 1 − 1/1! + 1/2! − 1/3! + … ± 1/n!, which tends to 1/e ≈ 0.368 very quickly; with 8 people it already agrees to four
            decimal places. Pierre Rémond de Montmort posed this “problème des rencontres” in 1708, and the solution appeared in the 1713 edition of his book along with
            Nicolaus Bernoulli’s.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Coupon Collector"
          theme="amber"
          description={
            <p>
              Each cereal packet holds one of n equally likely cards. How many packets until you have them all? Collect sets and watch how long the last few take.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <CouponDemo />
        </ClientOnly>
        <Formula>E[packets] = n/n + n/(n − 1) + … + n/1 = n (1 + ½ + ⅓ + … + 1/n) ≈ n ln n</Formula>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The stages are the waits for the first new card, the second, and so on. With k cards held, a packet brings a new one with chance (n − k)/n, so that stage
          takes n/(n − k) packets on average. Linearity adds them up. For 50 cards it is about 225 packets, and the final card alone takes 50 on average.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The St Petersburg Game"
          theme="amber"
          description={
            <p>
              A coin is tossed until it lands heads. If that happens on toss k, you win 2ᵏ. How much would you pay to play? The expected payout is infinite, but nobody
              would pay much. Play and see what the average really does.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <StPetersburgDemo />
        </ClientOnly>
        <DeepDive title="Bernoulli’s answers" accentColor="amber">
          <p>
            Nicolaus Bernoulli posed the game in a letter to Montmort in September 1713. His cousin Daniel Bernoulli published his resolution in the proceedings of the
            St Petersburg Academy in 1738, which gave the paradox its name. Daniel argued that a sum of money is worth less to you the more you already have, and proposed
            measuring it by its logarithm. The expected logarithm of wealth after playing is finite, and so is the price that makes playing worthwhile.
          </p>
          <p>
            Another answer is that no bank can pay out unlimited sums. If the most it can pay is 2ᴺ, the expected payout is only about N + 1. And the expectation is a
            long-run average that the game never reaches: the average of n plays grows roughly like log₂ n, because the rare enormous payouts that make the expectation
            infinite almost never arrive. The question of what decisions should maximise is taken up in{' '}
            <ModuleLink href="/game-theory">Game Theory</ModuleLink>.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>The expected value Σ x · P(x) is the long-run average of a random variable.</li>
          <li>E[X + Y] = E[X] + E[Y] always, even for dependent variables.</li>
          <li>Hats handed back at random: on average exactly one match, and nobody matches with chance close to 1/e.</li>
          <li>Collecting n coupons takes n(1 + ½ + … + 1/n) ≈ n ln n packets on average.</li>
          <li>The St Petersburg game has infinite expectation, yet averages of real plays grow only like log₂ n.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/probability/variance-and-spread" className={LINK}>
            Variance and Spread
          </Link>{' '}
          for how far a random variable strays from its expectation, and{' '}
          <Link href="/probability/law-of-large-numbers" className={LINK}>
            The Law of Large Numbers
          </Link>{' '}
          for why the long-run average settles.
        </p>
      </SummaryCard>
    </ProbabilityPageLayout>
  );
}
