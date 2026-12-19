import React from 'react';
import Link from 'next/link';
import { ProbabilityPageLayout } from '@/components/Probability/ProbabilityPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, Theorem } from '@/components/ProofTechniques/shared/Proof';
import { WeatherDemo } from '@/components/Probability/MarkovChains/WeatherDemo';
import { OneginDemo } from '@/components/Probability/MarkovChains/OneginDemo';
import { BoardGameDemo } from '@/components/Probability/MarkovChains/BoardGameDemo';
import { PageRankDemo } from '@/components/Probability/MarkovChains/PageRankDemo';

const LINK = 'text-module hover:underline';

export default function MarkovChainsPage() {
  return (
    <ProbabilityPageLayout slug="markov-chains">
      <PageHeader title="Markov Chains" theme="amber">
        <p>
          Independence is too strong for most of the world: tomorrow&rsquo;s weather depends on today&rsquo;s, and the next letter of a word depends on the last. A
          Markov chain allows exactly one step of memory. The next state depends on the current one and on nothing earlier. That small relaxation is enough to model
          weather, text, board games and the web, and a single table of numbers, the transition matrix, answers every question about the long run.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="The Weather Machine"
          theme="amber"
          description={
            <p>
              Each row of the table gives tomorrow&rsquo;s chances given today&rsquo;s weather. Change the numbers and the starting day, and watch the forecast lose its
              memory of where it began.
            </p>
          }
        />
        <ClientOnly minHeight={700}>
          <WeatherDemo />
        </ClientOnly>
        <Formula>forecast after t days = π₀ Pᵗ, &nbsp; stationary distribution: π P = π</Formula>
        <Theorem kind="Theorem" name="convergence to equilibrium" accent="amber">
          If a finite chain can get from every state to every other (irreducible) and does not move in a fixed cycle (aperiodic), it has exactly one stationary
          distribution π, and π₀ Pᵗ → π from every starting distribution π₀. The long-run share of time in each state is also π.
        </Theorem>
        <DeepDive title="Stationary distributions are eigenvectors" accentColor="amber">
          <p>
            The equation πP = π says that π is a left eigenvector of P with eigenvalue 1. Every row of P sums to 1, so 1 is always an eigenvalue, and the
            Perron–Frobenius theorem guarantees a positive eigenvector when the chain is irreducible. How fast the forecast forgets its start depends on the next
            largest eigenvalue in size: the closer it is to 1, the longer the memory. The strict cycle has eigenvalues on the unit circle, which is why it never
            settles. See <ModuleLink href="/linear-algebra">Linear Algebra</ModuleLink> for eigenvectors.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Markov Reads Pushkin"
          theme="amber"
          description={
            <p>
              The first application of a Markov chain to data. Andrey Markov counted vowels and consonants in the first 20,000 letters of <em>Eugene Onegin</em>, to show
              that letters are not independent. Compare his counts with two simulated texts.
            </p>
          }
        />
        <ClientOnly minHeight={560}>
          <OneginDemo />
        </ClientOnly>
        <DeepDive title="Why Markov counted letters" accentColor="amber">
          <p>
            Markov introduced his chains in 1906, partly to answer the Moscow mathematician Pavel Nekrasov, who had argued that the law of large numbers required
            independence, and drew theological conclusions about free will from that. Markov showed that averages still converge for dependent sequences. In January
            1913 he presented the Onegin count to the Imperial Academy of Sciences in St Petersburg as a real example: a vowel is followed by a vowel far less often
            than independence predicts, yet the share of vowels in long stretches of text is stable.
          </p>
          <p>
            The same idea, predicting the next symbol from the previous ones, runs from Claude Shannon&rsquo;s 1948 letter and word chains in{' '}
            <ModuleLink href="/information-theory">Information Theory</ModuleLink> to the language models of <ModuleLink href="/machine-learning">Machine Learning</ModuleLink>.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="A Board Game"
          theme="amber"
          description={
            <p>
              Roll a die and move, climbing shortcuts and sliding back down slips. Your square after each turn depends only on the square before and the roll, so the game
              is a Markov chain with an absorbing state at the finish.
            </p>
          }
        />
        <ClientOnly minHeight={700}>
          <BoardGameDemo />
        </ClientOnly>
        <Formula>expected turns to finish = (I − Q)⁻¹ 1</Formula>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Here Q is the part of the transition matrix between unfinished squares. The entry of (I − Q)⁻¹ in row i and column j is the expected number of visits to
          square j starting from square i, so its row sums are expected game lengths. The finish distribution comes from multiplying by P one turn at a time.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="PageRank"
          theme="amber"
          description={
            <p>
              A surfer clicks a random link on each page and, now and then, jumps to a random page instead. Where does the surfer spend their time? Edit the links and
              find out.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <PageRankDemo />
        </ClientOnly>
        <DeepDive title="Ranking the web" accentColor="amber">
          <p>
            Sergey Brin and Larry Page described PageRank in 1998: a page is important if important pages link to it. That definition is circular, and the random surfer
            resolves it. The rank of a page is the stationary probability of the surfer&rsquo;s chain. The random jump, with probability 1 − d, makes the chain
            irreducible and aperiodic, so the stationary distribution exists, is unique, and power iteration finds it however large the web is.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>A Markov chain remembers only its current state. A transition matrix P, with rows summing to 1, describes it completely.</li>
          <li>The distribution after t steps is π₀ Pᵗ; for an irreducible, aperiodic chain it converges to the unique stationary π with πP = π.</li>
          <li>Absorbing chains answer questions like how long a game lasts, through (I − Q)⁻¹.</li>
          <li>Markov&rsquo;s count of Pushkin and Google&rsquo;s PageRank are the same mathematics a century apart.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/probability/random-walks" className={LINK}>
            Random Walks
          </Link>
          , a Markov chain on the integers, and{' '}
          <Link href="/probability/monte-carlo" className={LINK}>
            Monte Carlo Methods
          </Link>
          , where chains are used to sample.
        </p>
      </SummaryCard>
    </ProbabilityPageLayout>
  );
}
