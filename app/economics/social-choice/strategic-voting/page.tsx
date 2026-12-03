import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsPageLayout } from '@/components/Economics/EconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { BallotLab } from '@/components/Economics/SocialChoice/StrategicVoting/BallotLab';
import { ManipulabilityAtlas } from '@/components/Economics/SocialChoice/StrategicVoting/ManipulabilityAtlas';
import { DuvergerPolls } from '@/components/Economics/SocialChoice/StrategicVoting/DuvergerPolls';

export const metadata: Metadata = {
  title: 'Strategic Voting | Voting and Social Choice | Economics Atlas',
  description:
    'Find ballots where lying pays, check every profile for manipulation, meet the Gibbard–Satterthwaite theorem, and watch Duverger’s law squeeze out a third party.',
};

export default function StrategicVotingPage() {
  return (
    <EconomicsPageLayout moduleId="social-choice" slug="strategic-voting">
      <PageHeader title="Strategic Voting" theme="indigo">
        <p>
          A voting rule counts ballots, but voters choose what to write on them. If misreporting your preferences can get you a better
          result, some voters will do it, and the rule no longer measures what people want. Is there a rule where honesty is always the best
          policy? Only, it turns out, a dictatorship.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="When Lying Pays"
          theme="indigo"
          description={
            <p>
              Choose a group of like-minded voters by clicking their ballot card. The lab tries every other ballot they could cast together and
              lights up the ones that elect someone they truly prefer. Work through the presets: compromising under plurality, burying under
              Borda, compromising under instant runoff, and breaking a cycle.
            </p>
          }
        />
        <BallotLab />
        <DeepDive title="Compromising and Burying" accentColor="indigo">
          <p>
            Two tactics cover most strategic voting. <em>Compromising</em> means ranking a more electable candidate above your true favourite;
            under plurality it is the familiar advice not to “waste” a vote on a candidate who cannot win. <em>Burying</em> means ranking a
            strong rival below candidates you like even less, which pays under Borda’s count because it denies the rival points.
          </p>
          <p>
            Instant runoff resists burying, since lower rankings only count once a voter’s favourites are eliminated, but it still rewards
            compromising, as the third preset shows: voters whose favourite is eliminated in the runoff would have done better to rank their
            second choice first. Under Condorcet methods, voters can bury a sincere Condorcet winner to manufacture a cycle, and when there already
            is a cycle a group can sometimes tip it in their favour.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Checking Every Profile"
          theme="indigo"
          description={
            <p>
              Each tile is one way three, four or five voters could rank A, B and C. Rose tiles are profiles where some voter gains by lying.
              Click through the rules and compare the bars: only two rules never reward a lie, and each has an obvious flaw.
            </p>
          }
        />
        <ManipulabilityAtlas />
        <DeepDive title="The Gibbard–Satterthwaite Theorem" accentColor="indigo">
          <p>
            A rule is <em>strategy-proof</em> if no voter can ever gain by misreporting their ranking. Allan Gibbard (1973) and Mark
            Satterthwaite (1975) independently proved: <strong>every deterministic voting rule that is defined for all rankings and can elect
            at least three different candidates, and is strategy-proof, is a dictatorship.</strong> The proof is closely related to Arrow’s
            theorem; a strategy-proof rule turns out to satisfy conditions much like Arrow’s.
          </p>
          <p>
            The hypotheses mark the escape routes. With only two possible outcomes, majority rule is strategy-proof, which is why the “A or B”
            rule in the demo shows no rose tiles. With preferences restricted to be single-peaked, choosing the median voter’s favourite is
            strategy-proof. Randomised rules escape the deterministic hypothesis, though Gibbard showed in 1977 that the strategy-proof ones are
            lotteries over rules that either depend on a single voter or choose between just two candidates. And for some rules finding a successful manipulation is
            computationally hard, an idea introduced by John Bartholdi, Craig Tovey and Michael Trick in 1989.
          </p>
          <p>
            See also: <Link href="/game-theory/nash-equilibrium" className="text-module hover:underline">Nash Equilibrium</Link> in the Game
            Theory module, for voting viewed as a game.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Duverger’s Law"
          theme="indigo"
          description={
            <p>
              Six hundred voters, three candidates, plurality rule. After each poll, some supporters of the third-place candidate defect to
              whichever front-runner they prefer. Run the polls and watch the third party drain away; drag the candidates to change who starts
              in third place.
            </p>
          }
        />
        <DuvergerPolls />
        <DeepDive title="Why Plurality Makes Two Parties" accentColor="indigo">
          <p>
            The French political scientist Maurice Duverger argued in the 1950s that plurality rule in single-member districts tends to produce
            two-party systems. He named two forces: a <em>mechanical</em> effect, as third parties win far fewer seats than votes, and a{' '}
            <em>psychological</em> effect, as voters and donors abandon candidates who cannot win. The demo shows the psychological effect: no
            one changes their opinion, only their estimate of what their vote can do.
          </p>
          <p>
            The law is a tendency, not a theorem. It applies district by district, so regional parties can thrive under plurality, as in Canada,
            the United Kingdom and India. Gary Cox generalised the logic in 1997: in a district electing M members, strategic voting tends to
            leave at most M + 1 viable candidates.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="indigo">
        <ul className="space-y-2 text-sm">
          <li>Voters can compromise (rank a more electable candidate first) or bury (rank a rival low) to change the result.</li>
          <li>Gibbard–Satterthwaite: every deterministic rule with at least three possible winners is either a dictatorship or sometimes rewards lying.</li>
          <li>Two-outcome majority votes, single-peaked preferences and randomisation are the main escapes.</li>
          <li>Strategic abandonment of trailing candidates under plurality pushes elections toward two serious contenders (Duverger).</li>
        </ul>
      </SummaryCard>
    </EconomicsPageLayout>
  );
}
