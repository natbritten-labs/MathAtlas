import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsPageLayout } from '@/components/Economics/EconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { CycleTriangle } from '@/components/Economics/SocialChoice/CondorcetCycles/CycleTriangle';
import { AgendaControl } from '@/components/Economics/SocialChoice/CondorcetCycles/AgendaControl';
import { CycleOdds } from '@/components/Economics/SocialChoice/CondorcetCycles/CycleOdds';

export const metadata: Metadata = {
  title: 'The Paradox of Voting | Voting and Social Choice | Economics Atlas',
  description:
    'Condorcet’s paradox: sensible voters, a majority that goes round in circles, agenda setters who choose the winner, and how often cycles happen.',
};

export default function CondorcetCyclesPage() {
  return (
    <EconomicsPageLayout moduleId="social-choice" slug="condorcet-cycles">
      <PageHeader title="The Paradox of Voting" theme="indigo">
        <p>
          Ask a group to choose between two options and majority rule works beautifully. Add a third and something strange can happen: the
          majority prefers A to B, B to C, and C to A, like rock, paper, scissors. The Marquis de Condorcet found this in 1785, and every
          voting rule since has had to live with it.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Rock, Paper, Scissors"
          theme="indigo"
          description={
            <p>
              Three voters, three perfectly reasonable rankings, and a majority that chases its own tail. Change how many voters hold each
              ranking and watch the arrows: when they all point the same way round the triangle, there is no candidate a majority prefers to
              every other.
            </p>
          }
        />
        <CycleTriangle />
        <DeepDive title="Condorcet’s Paradox" accentColor="indigo">
          <p>
            In his 1785 <em>Essay on the Application of Analysis to the Probability of Majority Decisions</em>, Nicolas de Condorcet argued
            that the right winner of an election is the candidate who beats every rival in a head-to-head majority vote, now called the{' '}
            <em>Condorcet winner</em>. He also noticed that there may be no such candidate. With voters ranking A &gt; B &gt; C, B &gt; C
            &gt; A and C &gt; A &gt; B, each pair is decided two to one, and the majority’s preferences form a cycle.
          </p>
          <p>
            Each voter is transitive: whoever prefers A to B and B to C also prefers A to C. The majority need not be. Transitivity is a
            property of a single mind, and it does not survive being added up. That is the whole paradox, and Kenneth Arrow would later show it
            is not a quirk of majority rule but a feature of every reasonable way of combining rankings.
          </p>
          <p>
            The idea was rediscovered several times: by Charles Dodgson (Lewis Carroll) in pamphlets on college elections in the 1870s, and by
            Duncan Black in the 1940s, who then traced the history back to Condorcet and his rival Jean-Charles de Borda.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Whoever Sets the Agenda"
          theme="indigo"
          description={
            <p>
              Four candidates face off two at a time, the winner staying on. Choose the order, or ask for a particular winner. Every vote is an
              honest majority decision, yet you can make any candidate win, even D, whom every single voter ranks below C.
            </p>
          }
        />
        <AgendaControl />
        <DeepDive title="Agendas and Agenda Setters" accentColor="indigo">
          <p>
            Many committees and legislatures decide by a sequence of pairwise votes: an amendment against the original bill, the winner
            against the status quo. If a Condorcet winner exists it survives any such agenda, because it beats every candidate it meets. When
            the majority cycles, the order of voting decides the result, and the candidates that can win under some agenda are exactly those
            in the <em>top cycle</em>.
          </p>
          <p>
            This gives real power to whoever writes the agenda. In this profile the cycle runs through all four candidates, so a chair can
            produce any outcome, including one that is <em>Pareto-dominated</em>: everyone prefers C to D, but if C is knocked out by B before
            D enters, D can win the final vote.
          </p>
          <p>
            Voters who see the agenda coming can vote strategically in early rounds, a possibility analysed by Robin Farquharson in 1969. The
            political scientist William Riker made the study of agenda manipulation, which he called heresthetics, a theme of his work, and
            argued in <em>Liberalism against Populism</em> (1982) that cycles undermine the idea of a single “will of the people”.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="How Often Do Cycles Happen?"
          theme="indigo"
          description={
            <p>
              Thousands of random elections stream past as tiles, glowing rose whenever the majority goes round in a circle. Slide the number
              of voters and candidates, then switch from random rankings to voters on an issue map and watch the cycles almost vanish.
            </p>
          }
        />
        <CycleOdds />
        <DeepDive title="The Odds of a Cycle" accentColor="indigo">
          <p>
            The simplest model, the <em>impartial culture</em>, has every voter pick a ranking uniformly at random. With three voters and
            three candidates, 12 of the 216 possible profiles are cycles, a chance of 1 in 18, or about 5.6%. As the electorate grows, the
            chance rises toward a limit that Georges-Théodule Guilbaud computed in 1952: ¼ − (3 ⁄ 2π) arcsin(⅓), about 8.77%. With more
            candidates it is much higher, roughly a quarter of elections with five candidates.
          </p>
          <p>
            The impartial culture is deliberately pessimistic. Real voters’ rankings are correlated: people who like a left-wing candidate
            tend to rank the next most left-wing one second. When preferences come from positions on a few issues, cycles become rare, as the
            second setting of the demo shows. Studies of real ranked ballots, from university and professional society elections to
            ranked-choice public elections, find Condorcet winners in the great majority of cases, but not in all of them.
          </p>
          <p>
            See also: <Link href="/probability/monte-carlo" className="text-module hover:underline">Monte Carlo Methods</Link> in the
            Probability module.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="indigo">
        <ul className="space-y-2 text-sm">
          <li>A Condorcet winner beats every rival head to head, but there need not be one.</li>
          <li>Individually transitive voters can produce an intransitive majority: A beats B, B beats C, C beats A.</li>
          <li>With a cycle, the order of pairwise votes decides the winner, and even a candidate everyone ranks below another can win.</li>
          <li>Under random rankings about 8.8% of large three-candidate elections have no Condorcet winner; with realistic, issue-based preferences cycles are far rarer.</li>
        </ul>
      </SummaryCard>
    </EconomicsPageLayout>
  );
}
