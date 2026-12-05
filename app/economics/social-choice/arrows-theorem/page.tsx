import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsPageLayout } from '@/components/Economics/EconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { DropALoser } from '@/components/Economics/SocialChoice/ArrowsTheorem/DropALoser';
import { ArrowLab } from '@/components/Economics/SocialChoice/ArrowsTheorem/ArrowLab';
import { PivotalVoter } from '@/components/Economics/SocialChoice/ArrowsTheorem/PivotalVoter';

export const metadata: Metadata = {
  title: 'Arrow’s Impossibility Theorem | Voting and Social Choice | Economics Atlas',
  description:
    'Design a rule for combining rankings and watch it break one of Arrow’s conditions: independence of irrelevant alternatives, unanimity, transitivity or non-dictatorship.',
};

export default function ArrowsTheoremPage() {
  return (
    <EconomicsPageLayout moduleId="social-choice" slug="arrows-theorem">
      <PageHeader title="Arrow’s Impossibility Theorem" theme="indigo">
        <p>
          In 1951 Kenneth Arrow asked what a fair way of turning individual rankings into a ranking for society would look like, wrote down a
          few conditions that seem impossible to object to, and proved that with three or more alternatives no rule satisfies them all except
          a dictatorship. On this page you get to try to beat him.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Strike a Loser"
          theme="indigo"
          description={
            <p>
              Count the ballots, then strike one losing candidate from every ballot and count again. Nobody changes their mind about the
              others, so surely the winner stays the same? Try the presets and see which rules let an irrelevant candidate decide the result.
            </p>
          }
        />
        <DropALoser />
        <DeepDive title="Independence of Irrelevant Alternatives" accentColor="indigo">
          <p>
            Arrow’s condition of <em>independence of irrelevant alternatives</em> (IIA) says that whether society ranks X above Y should depend
            only on how each voter ranks X against Y. Where voters put some third candidate Z, and whether Z is on the ballot at all, should not
            matter. Striking a loser is the most dramatic such change, since it moves no voter’s opinion of the remaining pair.
          </p>
          <p>
            Borda’s count fails IIA in a vivid way. With three voters ranking A &gt; B &gt; C and two ranking B &gt; C &gt; A, Borda elects B
            with 7 points to A’s 6, but strike C and A wins the head-to-head vote 3 to 2. C, who finished last, decided between A and B. Borda
            is said to have replied to criticism that his scheme was “intended only for honest men”.
          </p>
          <p>
            Condorcet methods respect a Condorcet winner, so striking losers never matters when there is one. But when the majority cycles,
            even they must break the cycle somehow, and then a loser can matter again.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Arrow Lab"
          theme="indigo"
          description={
            <p>
              Build a rule for three voters and three candidates: decide each pair by its own method, score positions, or count head-to-head
              wins. The lab checks it on all 216 possible profiles and flags every condition that breaks, with a counterexample to inspect.
              Try to get four green checks.
            </p>
          }
        />
        <ArrowLab />
        <DeepDive title="Arrow’s Theorem" accentColor="indigo">
          <p>
            A <em>social welfare function</em> takes every voter’s ranking of the alternatives and returns a ranking for society. Arrow asked
            for four things. It should work for every possible combination of rankings (<em>unrestricted domain</em>) and always produce a
            complete, transitive ranking. If every voter prefers X to Y, so should society (<em>weak Pareto</em>, or unanimity). Society’s
            ranking of X and Y should depend only on voters’ rankings of X and Y (<em>IIA</em>). And no single voter should be a{' '}
            <em>dictator</em> whose strict preferences society always follows.
          </p>
          <p>
            <strong>Arrow’s theorem</strong> (1951): with at least three alternatives and at least two voters, every social welfare function
            satisfying unrestricted domain, transitivity, weak Pareto and IIA is a dictatorship. With only two alternatives majority rule
            satisfies everything, which is why the trouble starts at three.
          </p>
          <p>
            The lab shows the trade-offs. Deciding each pair separately builds in IIA, and majority rule then breaks transitivity, Condorcet’s
            cycle. Scoring rules always give a ranking, so they break IIA. Requiring unanimity for any strict preference keeps IIA and Pareto but
            leaves indifference that is not transitive. The only rules that pass the first three conditions copy one voter on every pair.
          </p>
          <p>
            The theorem shapes what reform can achieve. Escapes involve giving something up: restricting the possible preferences (with
            single-peaked preferences majority rule is transitive, as Duncan Black showed in 1948), asking voters for more than a ranking (scores
            or grades), or accepting a winner without a full social ranking, which runs into the theorem of 
            <Link href="/economics/social-choice/strategic-voting" className="text-module hover:underline">
              Strategic Voting
            </Link>
            .
            Arrow received the Nobel memorial prize in economics in 1972.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Pivotal Voter"
          theme="indigo"
          description={
            <p>
              Here is the heart of a proof. Every voter starts with B at the bottom; lift B to the top of one ballot at a time and watch where
              society puts it. Under a rule that satisfies Arrow’s conditions, B must leap from last to first at one voter. Under Borda it
              lingers in the middle.
            </p>
          }
        />
        <PivotalVoter />
        <DeepDive title="Geanakoplos’s Proof" accentColor="indigo">
          <p>
            John Geanakoplos published three short proofs of Arrow’s theorem in 2005. The first goes like this. Suppose a rule satisfies
            unanimity, IIA and transitivity, and fix a candidate B.
          </p>
          <p>
            <strong>Extremal lemma.</strong> If every voter puts B at the very top or very bottom, society must too. Otherwise society would put
            some X above B above some Y; every voter could move Y above X without changing how anyone compares B with X or with Y, so IIA keeps
            X above B above Y and transitivity gives X above Y, while unanimity demands Y above X.
          </p>
          <p>
            <strong>The pivotal voter.</strong> Lift B from bottom to top one voter at a time. Society starts with B last and ends with B first
            (unanimity), and by the lemma it never puts B in between, so there is a first voter whose move sends B from bottom to top. Two more
            short arguments show that this voter alone decides society’s ranking of every pair not involving B, and then, by repeating with
            another candidate, of every pair: a dictator.
          </p>
          <p>
            See also: <Link href="/logic" className="text-module hover:underline">Logic</Link> for more on how impossibility results are proved.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="indigo">
        <ul className="space-y-2 text-sm">
          <li>IIA says society’s verdict on X versus Y should depend only on voters’ views of X versus Y; plurality and Borda both violate it.</li>
          <li>Arrow’s theorem: with three or more alternatives, a ranking rule satisfying unanimity, IIA and transitivity on every profile must be a dictatorship.</li>
          <li>Every alternative breaks something: majority rule cycles, scoring rules depend on irrelevant candidates.</li>
          <li>The pivotal-voter argument shows how unanimity, IIA and transitivity together hand all the power to one person.</li>
        </ul>
      </SummaryCard>
    </EconomicsPageLayout>
  );
}
