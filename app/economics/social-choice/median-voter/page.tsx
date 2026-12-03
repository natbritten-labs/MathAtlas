import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { EconomicsPageLayout } from '@/components/Economics/EconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { DownsianRace } from '@/components/Economics/SocialChoice/MedianVoter/DownsianRace';
import { MedianLines } from '@/components/Economics/SocialChoice/MedianVoter/MedianLines';
import { WinSetChaos } from '@/components/Economics/SocialChoice/MedianVoter/WinSetChaos';

export const metadata: Metadata = {
  title: 'The Median Voter | Voting and Social Choice | Economics Atlas',
  description:
    'Candidates converge on the median voter along a left–right line, but in two dimensions median lines, the yolk and McKelvey’s chaos theorem show any position can be beaten.',
};

export default function MedianVoterPage() {
  return (
    <EconomicsPageLayout moduleId="social-choice" slug="median-voter">
      <PageHeader title="The Median Voter" theme="indigo">
        <p>
          If politics happened on a single left–right line, majority rule would be tame: the voter in the middle would get their way, and
          candidates would race toward them. Add a second issue and the calm disappears. This page follows that story from one dimension to
          two, from stability to chaos.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Race to the Middle"
          theme="indigo"
          description={
            <p>
              Two candidates take turns moving to whatever spot wins them the most votes. Run the race with each shape of electorate and watch
              where they end up. Then add a third candidate.
            </p>
          }
        />
        <DownsianRace />
        <DeepDive title="Hotelling, Black and Downs" accentColor="indigo">
          <p>
            In 1929 Harold Hotelling imagined two shops choosing where to stand along a street, and noticed that both would crowd into the
            middle. He suggested the same logic explained why American parties seemed so alike. Duncan Black made it precise in 1948. If every
            voter’s preferences are <em>single-peaked</em> along a line (each has a favourite point and likes positions less the further they
            are from it), the ideal point of the <em>median voter</em> beats every other position in a majority vote, and the majority relation
            has no cycles.
          </p>
          <p>
            Anthony Downs built a theory of party competition on this in <em>An Economic Theory of Democracy</em> (1957): two office-seeking
            parties converge on the median voter. Notice that it is the median, not the average, that matters: in the lopsided electorate the
            candidates settle off-centre.
          </p>
          <p>
            Real candidates do not converge completely. Primaries, activists and donors pull them outward, uncertain voters may abstain rather
            than vote for a distant candidate, and with three or more candidates there is often no stable arrangement at all, as the demo shows:
            the squeezed candidate always has an incentive to leapfrog.
          </p>
          <p>
            See also: <Link href="/economics/economic-geography" className="text-module hover:underline">Economic Geography</Link> for
            Hotelling’s competition between firms.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="A Median in Every Direction"
          theme="indigo"
          description={
            <p>
              With two issues, every direction has its own median line splitting the voters in half. Watch the bright line sweep round, then
              drag the voters and see the median lines wrap a small golden circle, the yolk. Try the symmetric preset, where every line meets at
              one point.
            </p>
          }
        />
        <MedianLines />
        <DeepDive title="Plott’s Symmetry and the Yolk" accentColor="indigo">
          <p>
            In two or more dimensions, a policy that beats every other by majority must be a median in every direction at once. Charles Plott
            showed in 1967 that this requires an extraordinary symmetry: the voters other than the one at the centre must pair off, each pair
            lying on opposite sides of the centre along a line through it. Move any voter slightly and the condition fails.
          </p>
          <p>
            When the median lines do not meet, they still tend to crowd together. The smallest circle touching every median line is called the{' '}
            <em>yolk</em>, studied by Richard McKelvey, Scott Feld, Bernard Grofman and others in the 1980s. A policy closer to the yolk’s
            centre than another by more than the yolk’s diameter beats it, so in a large, diverse electorate, where the yolk is small, majority
            rule is pulled toward the centre even without a Condorcet winner.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="McKelvey’s Chaos"
          theme="indigo"
          description={
            <p>
              The blue petals are the policies a majority prefers to the pink status quo. Click inside them to pass a new policy and see that
              the petals never disappear. Then drag the gold star somewhere far away and let an agenda setter walk there by a chain of majority
              votes.
            </p>
          }
        />
        <WinSetChaos />
        <DeepDive title="Chaos and Stability" accentColor="indigo">
          <p>
            Each voter prefers any policy inside the circle centred on their ideal point and passing through the status quo. The policies
            preferred by a majority, the <em>win set</em>, are where at least three of the five circles overlap: the petals. Without Plott’s
            symmetry, every policy has a non-empty win set.
          </p>
          <p>
            Richard McKelvey proved in 1976 that the consequences are drastic. When there is no Condorcet point, majority cycles reach across
            the whole space: from any policy, a sequence of majority votes can lead to any other, however extreme. An agenda setter who
            controls which proposals come up can steer the outcome anywhere.
          </p>
          <p>
            Yet legislatures do not lurch around wildly. Gordon Tullock asked “why so much stability?” in 1981, and one influential answer,
            developed by Kenneth Shepsle and Barry Weingast, is institutional: committees, rules that take one issue at a time, and limits on
            amendments restore a kind of one-dimensional voting in which a median can win, a <em>structure-induced equilibrium</em>.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="indigo">
        <ul className="space-y-2 text-sm">
          <li>With single-peaked preferences on a line, the median voter’s favourite beats every alternative (Black).</li>
          <li>Two vote-seeking candidates converge on the median voter (Hotelling, Downs); with three there may be no resting point.</li>
          <li>In two dimensions a majority winner needs a median in every direction, which requires Plott’s fragile symmetry.</li>
          <li>Otherwise every policy can be beaten, and a chain of majority votes can reach anywhere (McKelvey); institutions supply the stability we see.</li>
        </ul>
      </SummaryCard>
    </EconomicsPageLayout>
  );
}
