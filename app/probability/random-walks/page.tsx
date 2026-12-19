import React from 'react';
import Link from 'next/link';
import { ProbabilityPageLayout } from '@/components/Probability/ProbabilityPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { GamblersRuinDemo } from '@/components/Probability/RandomWalks/GamblersRuinDemo';
import { PolyaDemo } from '@/components/Probability/RandomWalks/PolyaDemo';
import { ArcsineDemo } from '@/components/Probability/RandomWalks/ArcsineDemo';

const LINK = 'text-module hover:underline';

export default function RandomWalksPage() {
  return (
    <ProbabilityPageLayout slug="random-walks">
      <PageHeader title="Random Walks" theme="amber">
        <p>
          Take a step left or right, at random, again and again. That is a random walk, the simplest model of anything that drifts by chance: a gambler&rsquo;s
          fortune, a molecule in a gas, a share price. Three questions about it have surprising answers. Will the gambler go broke? Will the walker ever come home? And
          in a fair game, how often does the lead change hands?
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Gambler’s Ruin"
          theme="amber"
          description={
            <p>
              Start with some chips and bet one at a time until you reach a target or go broke. Choose the game and watch a dozen gamblers try, then compare the exact
              odds with two thousand of them.
            </p>
          }
        />
        <ClientOnly minHeight={600}>
          <GamblersRuinDemo />
        </ClientOnly>
        <Formula>P(reach N from k) = (1 − rᵏ) / (1 − rᴺ), &nbsp; r = (1 − p)/p</Formula>
        <DeepDive title="An old problem, and why casinos win" accentColor="amber">
          <p>
            Pascal posed a version of the problem to Fermat in 1656, and Christiaan Huygens included it in his 1657 book on games of chance, the first printed text on
            probability. The formula shows how decisive a small edge is. On European roulette a bet on red wins with probability 18/37, a disadvantage of under 3%. Yet
            a gambler with 100 chips trying to double them by betting one at a time succeeds with probability under half a percent. Each bet is nearly fair; a long sequence of
            them is not.
          </p>
          <p>
            In a fair game the answer is k/N, your share of the money on the table. Against a casino with effectively unlimited money, that share is 0: a gambler who
            keeps playing a fair game against an infinitely rich opponent is ruined with probability 1.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Will the Walker Come Home?"
          theme="amber"
          description={
            <p>
              A walker on a line, on a grid of streets, or in three-dimensional space, steps one unit in a random direction each time. What is the chance it ever comes
              back to where it started?
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <PolyaDemo />
        </ClientOnly>
        <Theorem kind="Theorem" name="Pólya, 1921" accent="amber">
          The simple random walk on the integer lattice in one or two dimensions returns to its starting point with probability 1. In three or more dimensions it
          returns with probability less than 1; in three dimensions the probability is about 0.3405.
        </Theorem>
        <DeepDive title="Why dimension matters" accentColor="amber">
          <p>
            After 2n steps, a walker is back at the start with probability roughly proportional to 1/n<sup>d/2</sup>. The expected number of returns is the sum of
            these, and it is infinite when d/2 ≤ 1 but finite when d = 3. An infinite expected number of visits forces a return with certainty; a finite one leaves a
            positive chance of escaping. George Pólya proved this in 1921, reportedly after repeatedly running into the same couple on walks in a park.
          </p>
          <p>
            Shizuo Kakutani is often quoted as putting it this way: a drunk man will find his way home, but a drunk bird may get lost for ever.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Arcsine Law"
          theme="amber"
          description={
            <p>
              Two players toss a fair coin, a point each time. Track who is ahead. The intuitive answer is that each should lead about half the time. It is the least
              likely outcome.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <ArcsineDemo />
        </ClientOnly>
        <Theorem kind="Theorem" name="arcsine law" accent="amber">
          Let T be the share of time that a fair ±1 walk of length 2n spends above zero. As n → ∞, P(T ≤ x) → (2/π) arcsin √x for every x in [0, 1].
        </Theorem>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The density of this limit is highest at 0 and 1 and lowest at ½. Once one player gets ahead, returning to a tie takes a long time, so leads are long-lived.
          Paul Lévy found the law for Brownian motion in 1939; Kai Lai Chung and William Feller gave the exact version for coin tossing in 1949. It is a warning
          against reading skill into a long winning streak in a fair game, and the reason a fair game is not a game that evens out, as{' '}
          <Link href="/probability/independence" className={LINK}>
            Independence
          </Link>{' '}
          discusses.
        </p>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>In a fair game you reach N before 0 with probability k/N; with even a small edge against you, the chance falls off sharply with the number of bets.</li>
          <li>Walks in one and two dimensions return home with probability 1; in three dimensions only about 34% of the time.</li>
          <li>In a fair coin-tossing game the share of time one player leads is usually close to 0 or 1, not ½: the arcsine law.</li>
          <li>Each answer is computed exactly here and matched by simulation.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/probability/markov-chains" className={LINK}>
            Markov Chains
          </Link>
          , where a random walk is one example of a chain, and{' '}
          <Link href="/probability/law-of-large-numbers" className={LINK}>
            The Law of Large Numbers
          </Link>{' '}
          for what averaging does to the steps.
        </p>
      </SummaryCard>
    </ProbabilityPageLayout>
  );
}
