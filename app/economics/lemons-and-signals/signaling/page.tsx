import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsPageLayout } from '@/components/Economics/EconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { DiplomaRequirement } from '@/components/Economics/LemonsAndSignals/Signaling/DiplomaRequirement';
import { PeacockGallery } from '@/components/Economics/LemonsAndSignals/Signaling/PeacockGallery';
import { WhoGains } from '@/components/Economics/LemonsAndSignals/Signaling/WhoGains';

export const metadata: Metadata = {
  title: 'Signaling | Lemons and Signals | Economics Atlas',
  description:
    'Spence’s job-market signaling and Zahavi’s handicap principle: why a costly diploma or a peacock’s tail is believed, the separating range, pooling, and who gains.',
};

export default function SignalingPage() {
  return (
    <EconomicsPageLayout moduleId="lemons-and-signals" slug="signaling">
      <PageHeader title="Signaling" theme="orange">
        <p>
          In <Link href="/economics/lemons-and-signals/market-for-lemons" className="text-module hover:underline">the market for lemons</Link>, the good cars
          had no way to stand out. Here the informed side fights back. An able worker can’t simply
          announce her ability (anyone can say that), but she can do something that would be too expensive for a less able worker
          to copy. A signal is believed because it is costly, and costlier to fake.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Diploma Requirement"
          theme="orange"
          description={
            <p>
              Employers pay the high wage to anyone with a diploma that takes the required number of years. Drag the requirement
              across the chart and watch who graduates. Find the band where only the able do, then make school cheaper for them
              and see the band stretch.
            </p>
          }
        />
        <DiplomaRequirement />
        <DeepDive title="Job-Market Signaling" accentColor="orange">
          <p>
            Michael Spence’s 1973 paper “Job Market Signaling” imagined education that adds nothing to productivity at all. It
            still pays, because it is cheaper for able workers to acquire: they find the work easier, or need fewer years. Here a
            year costs the less able $40k and the able $20k, and the wage gap is $40k.
          </p>
          <p>
            In a <em>separating equilibrium</em> the two types make different choices and employers can read type from schooling.
            The less able must not want to copy: 80 − 40e* ≤ 40, so e* ≥ 1 year. The able must want to signal: 80 − 20e* ≥ 40, so
            e* ≤ 2 years. Any requirement in between works. Formally this is a <em>perfect Bayesian equilibrium</em>: each type
            chooses its best education given the wage schedule, employers pay the expected productivity given their beliefs, and
            the beliefs follow from the strategies by Bayes’ rule wherever possible.
          </p>
          <p>
            The crucial ingredient is <em>single crossing</em>: the able type’s cost rises more slowly with education, so their
            indifference curves cross the less able type’s only once. Spence shared the 2001 Nobel Prize with Akerlof and Stiglitz.
            How much of the real return to schooling is signaling rather than learning is still debated; the extra pay for actually
            finishing a degree, beyond the years of study, the so-called sheepskin effect, is one piece of evidence that signaling
            matters.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Peacock’s Tail"
          theme="orange"
          description={
            <p>
              Seven peacocks grow the tails of a signaling equilibrium, from the weakest to the fittest. Slide how much easier
              display is for fitter birds, and then let the peahens see fitness directly.
            </p>
          }
        />
        <PeacockGallery />
        <DeepDive title="The Handicap Principle" accentColor="orange">
          <p>
            “The sight of a feather in a peacock’s tail, whenever I gaze at it, makes me sick!” Darwin wrote to Asa Gray in 1860. A
            tail that slows its owner down seemed to contradict natural selection. In 1975 the Israeli biologist Amotz Zahavi
            proposed an answer: the tail is attractive <em>because</em> it is a handicap. Only a genuinely fit bird can afford to
            carry it, so a big tail is an honest advertisement. Gazelles that leap high in front of a predator (stotting) send a
            similar message: I am too fast to be worth chasing.
          </p>
          <p>
            Biologists were sceptical for years, until Alan Grafen showed in 1990 that a formal model of honest costly signaling
            works, essentially the same mathematics Spence had used for diplomas. With a continuum of fitness levels the
            least-cost separating schedule solves a differential equation: each bird’s display grows just fast enough that the
            bird slightly below would not pay to copy it. The weakest bird has nothing to prove and does not display.
          </p>
          <p>
            Notice the waste. Every tail, every year of signaling-only school, is spent purely to be believed. If fitness could be
            seen, nobody would bother.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Who Gains From Signaling?"
          theme="orange"
          description={
            <p>
              Compare each type’s payoff when the able signal with what everyone would get if no one did. Slide the share of able
              workers up and find the point where signaling makes everyone worse off.
            </p>
          }
        />
        <WhoGains />
        <DeepDive title="Pooling and the Intuitive Criterion" accentColor="orange">
          <p>
            There is another kind of equilibrium. In a <em>pooling equilibrium</em> both types choose the same education and
            employers pay the average productivity. It can be sustained if employers believe that anyone who deviates is less
            able, because such off-path beliefs are not pinned down by Bayes’ rule. So signaling games have many equilibria, and
            it is the theory’s job to say which are plausible.
          </p>
          <p>
            In 1987 In-Koo Cho and David Kreps proposed the <em>intuitive criterion</em>. Starting from a pool, consider a level
            of education that the less able would never choose even if it earned the high wage, but that the able would choose
            if believed. A sensible employer seeing it should conclude the worker is able. That breaks every pooling equilibrium,
            and among separating equilibria leaves only the cheapest: the requirement that just deters the less able, often
            called the Riley outcome after John Riley’s 1979 paper.
          </p>
          <p>
            The surprise is in the welfare comparison. When most workers are able, the average wage is close to the high wage, and
            pooling without any schooling would leave both types better off. Yet the pool cannot survive, because each able worker
            gains by setting herself apart. Signaling can be individually rational and collectively wasteful.
          </p>
          <p>
            See also: <Link href="/game-theory/nash-equilibrium" className="text-module hover:underline">Nash Equilibrium</Link>{' '}
            in the Game Theory module and{' '}
            <Link href="/probability/bayes-theorem" className="text-module hover:underline">Bayes’ Theorem</Link> for how beliefs
            are updated.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="orange">
        <ul className="space-y-2 text-sm">
          <li>A signal is credible when it is cheaper for the type it identifies: talk is not enough.</li>
          <li>Separating equilibria exist for a range of requirements; the least-cost one survives the intuitive criterion.</li>
          <li>Signals can be pure waste socially, as with a peacock’s tail or schooling that teaches nothing.</li>
          <li>When most workers are able, everyone would prefer pooling, but no able worker can resist signaling.</li>
          <li>Spence’s diplomas and Zahavi’s handicaps are the same mathematics.</li>
        </ul>
      </SummaryCard>
    </EconomicsPageLayout>
  );
}
