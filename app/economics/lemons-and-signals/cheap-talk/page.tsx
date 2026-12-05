import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsPageLayout } from '@/components/Economics/EconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { SplittingTheLine } from '@/components/Economics/LemonsAndSignals/CheapTalk/SplittingTheLine';
import { HowManyMessages } from '@/components/Economics/LemonsAndSignals/CheapTalk/HowManyMessages';
import { ShootingForEquilibrium } from '@/components/Economics/LemonsAndSignals/CheapTalk/ShootingForEquilibrium';

export const metadata: Metadata = {
  title: 'Cheap Talk | Lemons and Signals | Economics Atlas',
  description:
    'Crawford–Sobel cheap talk: a biased adviser can only credibly report which zone the truth is in, the number of zones shrinks with bias, and delegation can beat listening.',
};

export default function CheapTalkPage() {
  return (
    <EconomicsPageLayout moduleId="lemons-and-signals" slug="cheap-talk">
      <PageHeader title="Cheap Talk" theme="orange">
        <p>
          Signals worked because they were costly. What about plain words, which cost nothing and can’t be checked? If an adviser
          wants exactly what you want, you can simply believe him. If his interests are opposed, his words mean nothing. In between,
          when he wants roughly what you want but a little more, something remarkable happens: he can tell you the truth, but only
          coarsely.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Splitting the Line"
          theme="orange"
          description={
            <p>
              Press Play: the truth falls on the line, the adviser names its zone, and you act in the middle of that zone. Now slide
              his bias up and watch the zones merge, until at a quarter of the range his words are worth nothing.
            </p>
          }
        />
        <SplittingTheLine />
        <DeepDive title="Partition Equilibria" accentColor="orange">
          <p>
            In 1982 Vincent Crawford and Joel Sobel published “Strategic Information Transmission”. A sender sees a state θ
            between 0 and 1; a receiver takes an action and wants it to match θ; the sender wants it to be θ + b. Words are free
            and unverifiable, so the only question is what they come to mean in equilibrium.
          </p>
          <p>
            Their answer: every equilibrium divides the line into intervals. The sender reports only which interval the state is
            in, and the receiver responds with the interval’s midpoint, her best guess. Finer reports are not credible: within an
            interval the sender would always shade toward higher actions. A boundary between two intervals is a state where the
            sender is exactly indifferent between the two neighbouring actions, which forces each interval to be 4b longer than
            the one before. That is why the zones grow toward the top.
          </p>
          <p>
            There is always a <em>babbling</em> equilibrium, in which messages are ignored and therefore uninformative, and there
            are equilibria with every number of intervals up to a maximum. The most informative one is better for both players,
            and is the natural one to expect. The equilibrium concept is again perfect Bayesian equilibrium: the receiver’s
            beliefs after each message follow from the sender’s strategy by Bayes’ rule.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="How Many Messages?"
          theme="orange"
          description={
            <p>
              Drag across the chart. Above, the staircase of the most zones possible at each bias; below, how much you lose by
              listening, by ignoring the adviser, and by simply letting him decide.
            </p>
          }
        />
        <HowManyMessages />
        <DeepDive title="Talk or Delegate?" accentColor="orange">
          <p>
            With bias b, N intervals are possible only when 2b·N(N − 1) &lt; 1. So the number of credible messages grows roughly
            like 1/√(2b) as the bias shrinks, and drops to one, babbling, once b reaches 1/4. Your expected loss in the N-interval
            equilibrium is 1/(12N²) + b²(N² − 1)/3: the first term is the coarseness of the zones, the second the cost of their
            lopsidedness.
          </p>
          <p>
            In 2002 Wouter Dessein asked a managerial question: should a boss listen to a biased subordinate, or simply hand him
            the decision? Delegating gives up control but uses all of his information, at a cost of b². In this uniform–quadratic
            world, delegation is better whenever the bias is below 1/(2√3) ≈ 0.289, which covers every case in which talk is
            informative. Communication throws away information; delegation keeps it and accepts the bias.
          </p>
          <p>
            See also:{' '}
            <Link href="/information-theory/rate-distortion" className="text-module hover:underline">
              Rate–Distortion
            </Link>{' '}
            in the Information Theory module, where a quantizer also chops a continuous line into intervals, but for lack of
            bandwidth rather than lack of trust.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Shooting for an Equilibrium"
          theme="orange"
          description={
            <p>
              Build an equilibrium by hand. Drag the first boundary and the rest follow from the adviser’s indifference. Find a
              starting point whose last boundary lands exactly on 1, then use the buttons to check every equilibrium for this bias.
            </p>
          }
        />
        <ShootingForEquilibrium />
        <DeepDive title="The Difference Equation" accentColor="orange">
          <p>
            At a boundary aᵢ, the action for the zone below is (aᵢ₋₁ + aᵢ)/2 and for the zone above (aᵢ + aᵢ₊₁)/2. The sender, who
            wants aᵢ + b, must be indifferent between them, so aᵢ + b sits halfway between: aᵢ₊₁ = 2aᵢ − aᵢ₋₁ + 4b. This is a
            second-order difference equation; with a₀ = 0 its solutions are aᵢ = i·a₁ + 2b·i(i − 1). Requiring a<sub>N</sub> = 1 fixes
            a₁ = 1/N − 2b(N − 1), positive only for small enough N.
          </p>
          <p>
            Cheap talk theory has since been applied to central bank announcements, financial advice, lobbying, expert witnesses
            and committee deliberation. With several advisers of opposite biases more can be learned, and when talk is costly or
            lies are punishable the game turns into <Link href="/economics/lemons-and-signals/signaling" className="text-module hover:underline">signaling</Link>{' '}
            or into the disclosure game of <Link href="/economics/lemons-and-signals/market-for-lemons" className="text-module hover:underline">The Market
            for Lemons</Link>.
          </p>
          <p>
            See also: <Link href="/game-theory" className="text-module hover:underline">Game Theory</Link>.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>Costless, unverifiable words can still carry information when interests are partly aligned.</li>
          <li>Every equilibrium is a partition: the adviser says only which zone the truth lies in.</li>
          <li>Zones grow by 4b each, so a bigger bias means fewer, more lopsided zones; at b ≥ 1/4 only babbling remains.</li>
          <li>The receiver’s expected loss is 1/(12N²) + b²(N² − 1)/3 with N zones.</li>
          <li>In this model, delegating to the biased adviser beats listening to him whenever talk could be informative.</li>
        </ul>
      </SummaryCard>
    </EconomicsPageLayout>
  );
}
