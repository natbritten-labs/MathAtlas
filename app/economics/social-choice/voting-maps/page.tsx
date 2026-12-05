import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { EconomicsPageLayout } from '@/components/Economics/EconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { YeeMap } from '@/components/Economics/SocialChoice/VotingMaps/YeeMap';
import { YeeGallery } from '@/components/Economics/SocialChoice/VotingMaps/YeeGallery';
import { OneElectorate } from '@/components/Economics/SocialChoice/VotingMaps/OneElectorate';

export const metadata: Metadata = {
  title: 'Voting Rules Drawn as Maps | Voting and Social Choice | Economics Atlas',
  description:
    'Yee diagrams: colour every possible electorate by its winner and watch plurality, runoff, instant runoff, Borda, approval and Condorcet voting disagree.',
};

export default function VotingMapsPage() {
  return (
    <EconomicsPageLayout moduleId="social-choice" slug="voting-maps">
      <PageHeader title="Voting Rules Drawn as Maps" theme="indigo">
        <p>
          Imagine voters spread over a map of political opinion, each preferring the candidates closest to them. Now colour every point of
          the map by who would win an election held among voters clustered there. Each voting rule paints a different picture, and the
          pictures show at a glance where rules go wrong: spoilers, squeezed centrists, and islands of territory that make no sense.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Paint a Voting Rule"
          theme="indigo"
          description={
            <p>
              Drag the candidates. The map recomputes, coarse to fine, as you go. Start with the spoiler layout under plurality, where B and C
              stand close together, then switch to the Condorcet rule and watch A’s territory shrink back. Hover anywhere to see the cloud of
              voters behind that pixel.
            </p>
          }
        />
        <YeeMap />
        <DeepDive title="Yee Diagrams" accentColor="indigo">
          <p>
            In 2005 the computer scientist Ka-Ping Yee drew pictures like these to compare voting methods. The model is the{' '}
            <em>spatial model</em> of voting: voters and candidates are points in a space of issues, and each voter ranks candidates by
            distance. An electorate is a normal (bell-shaped) cloud of voters, and each pixel of the map is a separate election held by the
            cloud centred there.
          </p>
          <p>
            For a symmetric cloud, a majority prefers whichever of two candidates is nearer the cloud’s centre, because the line halfway
            between them splits the cloud with more than half on the nearer side. So the Condorcet map is simply each candidate’s
            neighbourhood, a <em>Voronoi diagram</em> with straight borders. Any rule whose map differs from it is, somewhere, electing a
            candidate that a majority would vote against head to head.
          </p>
          <p>
            Plurality looks only at first choices. Two similar candidates split their supporters, and a rival on the other side wins
            electorates that prefer either of them: the region in the gap is the spoiler effect made visible.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Six Rules Side by Side"
          theme="indigo"
          description={
            <p>
              The same candidates on six maps at once. Bright colour marks electorates where a rule elects someone other than the Condorcet
              winner. Start with the centre squeeze, then add candidates and drag them anywhere; find a layout where the maps disagree most.
            </p>
          }
        />
        <YeeGallery />
        <DeepDive title="Spoilers and the Centre Squeeze" accentColor="indigo">
          <p>
            A <em>spoiler</em> is a losing candidate whose presence changes who wins. Ralph Nader in Florida in 2000 and Ross Perot in 1992 are
            the usual American examples, though how much either changed the result is still argued.
          </p>
          <p>
            Runoffs and instant runoff fix the simplest spoilers by transferring votes from eliminated candidates, but they create a new
            problem. A centrist who is many voters’ second choice but few voters’ first choice is eliminated early: the{' '}
            <em>centre squeeze</em>. In the 2009 mayoral election in Burlington, Vermont, instant runoff eliminated the Democrat, Andy Montroll,
            although ballot data showed he would have beaten each rival head to head; the Progressive, Bob Kiss, won. In Alaska’s 2022 special
            congressional election, analysts found that the Republican Nick Begich was the Condorcet winner, but he was eliminated first and the
            Democrat Mary Peltola won. In the gallery the squeeze shows up as the centrist’s shrunken territory on the runoff maps.
          </p>
          <p>
            Borda and approval lean the other way: they reward breadth of support, so a centrist can win even where a majority prefers a rival.
            No rule’s map matches the Condorcet map everywhere except the Condorcet rule itself, and that rule has its own troubles when there
            is a cycle.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="One Electorate, Six Counts"
          theme="indigo"
          description={
            <p>
              Here is a single electorate, every voter a dot coloured by first choice. Drag the white ring to move the voters, or move the
              candidates, and read how each rule counts the very same ballots. The starting position elects three different candidates.
            </p>
          }
        />
        <OneElectorate />
        <DeepDive title="How the Rules Count" accentColor="indigo">
          <p>
            <strong>Plurality</strong> (first past the post) counts only first choices; it elects the UK House of Commons and most US offices.{' '}
            <strong>Two-round runoff</strong>, as in French presidential elections, holds a second vote between the top two.{' '}
            <strong>Instant runoff</strong> (ranked-choice voting) simulates repeated runoffs from one ranked ballot; it has elected the
            Australian House of Representatives since 1918 and is used in Ireland’s presidential elections, Maine and Alaska.
          </p>
          <p>
            <strong>Borda’s count</strong>, proposed by Jean-Charles de Borda to the French Academy of Sciences in 1770, gives points by
            position. <strong>Approval voting</strong> lets voters tick every candidate they find acceptable; Fargo and St. Louis adopted
            versions of it, and several scientific societies use it. Here each simulated voter approves every candidate nearer than their
            average distance. <strong>Condorcet methods</strong> elect the candidate who beats all others head to head when there is one; the
            version here, Copeland’s method, counts head-to-head wins and uses Borda points to break ties.
          </p>
          <p>
            None of these is simply right. Each satisfies some appealing principles and violates others, and 
            <Link href="/economics/social-choice/arrows-theorem" className="text-module hover:underline">
              Arrow’s Impossibility Theorem
            </Link> 
            shows why that is unavoidable.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="indigo">
        <ul className="space-y-2 text-sm">
          <li>A Yee diagram colours every electorate by its winner, turning a voting rule into a map.</li>
          <li>With voters ranking candidates by distance, the Condorcet map is each candidate’s neighbourhood, with straight borders.</li>
          <li>Plurality suffers spoilers: similar candidates split the vote and hand victory to a rival.</li>
          <li>Runoff rules can squeeze out a centrist with few first choices; Borda and approval tend to favour centrists.</li>
          <li>The same ballots can elect different candidates under different rules.</li>
        </ul>
      </SummaryCard>
    </EconomicsPageLayout>
  );
}
