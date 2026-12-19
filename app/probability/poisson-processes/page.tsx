import React from 'react';
import Link from 'next/link';
import { ProbabilityPageLayout } from '@/components/Probability/ProbabilityPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { ArrivalsDemo } from '@/components/Probability/PoissonProcesses/ArrivalsDemo';
import { BusesDemo } from '@/components/Probability/PoissonProcesses/BusesDemo';
import { HorseKicksDemo } from '@/components/Probability/PoissonProcesses/HorseKicksDemo';

const LINK = 'text-module hover:underline';

export default function PoissonProcessesPage() {
  return (
    <ProbabilityPageLayout slug="poisson-processes">
      <PageHeader title="Poisson Processes" theme="amber">
        <p>
          Phone calls to a help line, clicks of a Geiger counter, meteors in the night sky: events that happen at a steady average rate, but at moments nobody can
          predict, each independent of the last. That is a Poisson process. One assumption, that the future does not depend on the past, fixes everything else: how many
          events fall in an hour, how long the gaps are, and why you always seem to wait longer than you should.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Arrivals at Random"
          theme="amber"
          description={
            <p>
              Two hundred hours of simulated arrivals. Count them minute by minute, or measure the gaps between them, and compare with the exact distributions. Then
              suppose you have already been waiting a while.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <ArrivalsDemo />
        </ClientOnly>
        <Theorem kind="Definition" name="Poisson process with rate λ" accent="amber">
          Events occur at random times such that the numbers of events in disjoint time intervals are independent, and the number in any interval of length t has the
          Poisson distribution with mean λt. Equivalently, the gaps between events are independent and exponential with mean 1/λ.
        </Theorem>
        <Formula>P(gap &gt; s + t | gap &gt; s) = e<sup>−λ(s+t)</sup> / e<sup>−λs</sup> = e<sup>−λt</sup> = P(gap &gt; t)</Formula>
        <p className="text-sm leading-relaxed text-muted-foreground">
          That is memorylessness. A process with no memory cannot become &ldquo;due&rdquo;: a quiet spell makes the next event no closer, the same lesson as the
          gambler&rsquo;s fallacy in{' '}
          <Link href="/probability/independence" className={LINK}>
            Independence
          </Link>
          .
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Why the Bus Is Always Late"
          theme="amber"
          description={
            <p>
              Buses come every ten minutes on average. Turn up at a random time: how long do you expect to wait? Try a perfect timetable, buses that run in pairs, and
              buses that arrive at random.
            </p>
          }
        />
        <ClientOnly minHeight={520}>
          <BusesDemo />
        </ClientOnly>
        <Formula>expected wait = E[H²] / (2 E[H]) = ½ E[H] + ½ Var(H) / E[H]</Formula>
        <DeepDive title="The inspection paradox" accentColor="amber">
          <p>
            A passenger arriving at a random moment is not a random sample of gaps. A gap twice as long is twice as likely to contain them, so the gaps passengers see
            are longer on average than the gaps the timetable lists. The extra term Var(H)/E[H] is zero only when every gap is the same. William Feller called this
            the waiting-time paradox in his textbook on probability.
          </p>
          <p>
            The same bias turns up widely. Ask people how full their flight was and you get a higher figure than the airline&rsquo;s average, because full flights
            carry more passengers to ask. Ask students the size of their class and the answer exceeds the average class size. Sample light bulbs that are burning
            right now and they will be longer-lived than a typical bulb.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Deaths by Horse Kick"
          theme="amber"
          description={
            <p>
              The most famous Poisson data set: soldiers of the Prussian cavalry killed by horse kicks, counted for each army corps in each year from 1875 to 1894.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <HorseKicksDemo />
        </ClientOnly>
        <DeepDive title="The law of small numbers" accentColor="amber">
          <p>
            Ladislaus Bortkiewicz published the table in 1898, in a short book titled <em>Das Gesetz der kleinen Zahlen</em>, the law of small numbers. His point was
            that rare events, each with many independent chances to happen, follow the Poisson distribution, whatever their cause. The horse kicks were one of several
            examples, alongside child suicides and industrial accidents, but they are the ones that made it into textbooks.
          </p>
          <p>
            A Poisson fit is not proof that nothing systematic is going on. It shows that the year-to-year and corps-to-corps differences are no bigger than chance
            alone would produce, so there is nothing for an explanation to explain.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>In a Poisson process with rate λ, counts in an interval of length t are Poisson with mean λt, and gaps are exponential with mean 1/λ.</li>
          <li>The exponential gap is memoryless: time already waited says nothing about the time still to wait.</li>
          <li>A random arrival lands in a long gap more often than a short one, so the expected wait is E[H²]/(2E[H]), at least half the mean gap.</li>
          <li>For random buses the expected wait is the full mean gap, and the gap you land in is twice the average.</li>
          <li>Bortkiewicz&rsquo;s horse kicks fit the Poisson distribution closely: rare independent events look like this whatever causes them.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/probability/distributions" className={LINK}>
            Distributions
          </Link>{' '}
          for the binomial-to-Poisson limit, and{' '}
          <Link href="/probability/markov-chains" className={LINK}>
            Markov Chains
          </Link>{' '}
          for other processes that forget their past.
        </p>
      </SummaryCard>
    </ProbabilityPageLayout>
  );
}
