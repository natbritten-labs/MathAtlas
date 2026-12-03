import React from 'react';
import type { Metadata } from 'next';
import { EconomicsPageLayout } from '@/components/Economics/EconomicsPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { DistrictPainter } from '@/components/Economics/SocialChoice/Gerrymandering/DistrictPainter';
import { SeatsVotesCurve } from '@/components/Economics/SocialChoice/Gerrymandering/SeatsVotesCurve';
import { PlanEnsemble } from '@/components/Economics/SocialChoice/Gerrymandering/PlanEnsemble';

export const metadata: Metadata = {
  title: 'Drawing the Districts | Voting and Social Choice | Economics Atlas',
  description:
    'Paint districts on fixed voters and swing the seats by packing and cracking, read seats–votes curves and the efficiency gap, and compare a map with thousands of neutral ones.',
};

export default function GerrymanderingPage() {
  return (
    <EconomicsPageLayout moduleId="social-choice" slug="gerrymandering">
      <PageHeader title="Drawing the Districts" theme="indigo">
        <p>
          When a legislature is elected from districts, someone has to draw the lines, and where they fall can matter as much as how people
          vote. Here the voters never move. Only the lines do, and party A’s seats swing from none to three.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Paint the Map"
          theme="indigo"
          description={
            <p>
              A hundred voters, 44 for party A and 56 for party B, in five districts of twenty. Load each preset, then paint your own map:
              can you give party A three seats? None? Each district must stay in one piece with exactly twenty voters.
            </p>
          }
        />
        <DistrictPainter />
        <DeepDive title="Packing, Cracking and the Gerrymander" accentColor="indigo">
          <p>
            In 1812 Massachusetts governor Elbridge Gerry signed a districting plan that drew one Boston-area district into a long, twisting
            shape. A cartoon in the <em>Boston Gazette</em> gave it claws and wings and named it the “Gerry-mander”, and the word stuck.
          </p>
          <p>
            Every gerrymander uses two moves. <em>Packing</em> concentrates the other side’s voters into a few districts they win by huge
            margins, wasting their surplus votes. <em>Cracking</em> spreads them thinly across many districts they narrowly lose. The map
            drawn for B cracks A’s town across all five districts; the map drawn for A packs B’s rural voters into two districts.
          </p>
          <p>
            Both major American parties have drawn partisan maps when they controlled redistricting. In <em>Rucho v. Common Cause</em> (2019)
            the US Supreme Court, hearing a Republican map from North Carolina and a Democratic one from Maryland together, held that federal
            courts cannot decide partisan gerrymandering claims. They remain a matter for state courts, state constitutions and, in a growing
            number of states, independent redistricting commissions.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Seats–Votes Curve"
          theme="indigo"
          description={
            <p>
              Slide party A’s statewide vote up and down, shifting every district by the same amount, and count the seats. Compare each map’s
              curve with the dashed line of proportional representation, and read off what each party needs to win a majority of seats.
            </p>
          }
        />
        <SeatsVotesCurve />
        <DeepDive title="Measuring a Gerrymander" accentColor="indigo">
          <p>
            Winner-take-all districts are not proportional even when drawn fairly: a party with 55% of the vote usually wins well over 55% of
            the seats. So unfairness is better measured by <em>symmetry</em>: would party B, with the vote share party A has now, win as many
            seats as A does? Andrew Gelman and Gary King developed this approach using seats–votes curves estimated by uniform swing. At an even
            50–50 vote, a symmetric map gives each party half the seats.
          </p>
          <p>
            The <em>efficiency gap</em>, proposed by Nicholas Stephanopoulos and Eric McGhee in 2015, counts wasted votes, every vote for a loser
            and every vote for a winner beyond half the district, and takes the difference between the parties as a share of all votes. It
            featured in <em>Gill v. Whitford</em> (2018), a challenge to Wisconsin’s map that the Supreme Court sent back on standing grounds.
            With equal turnout, a zero gap corresponds to a seat margin twice the vote margin, so the measure builds in a winner’s bonus of its
            own.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="A Thousand Neutral Maps"
          theme="indigo"
          description={
            <p>
              A random walk wanders through legal maps of the same voters, never looking at party, and builds a histogram of the seats party A
              would win. The triangles mark the four preset maps. Which ones would a party-blind process be likely to draw?
            </p>
          }
        />
        <PlanEnsemble />
        <DeepDive title="Ensembles of Maps" accentColor="indigo">
          <p>
            Asking whether a map is fair invites the question: compared with what? Geography matters. When one party’s voters cluster in cities,
            even neutral lines pack them, so proportional results are not the natural baseline; Jowei Chen and Jonathan Rodden documented this
            kind of unintentional gerrymandering in 2013. Here party A’s voters cluster in a town, and the most common neutral result is two
            seats, close to but not exactly its 2.2 proportional share.
          </p>
          <p>
            The modern answer is to generate a large <em>ensemble</em> of maps that follow the same legal rules, contiguity, equal population,
            compactness, and see where the enacted map falls. This demo uses the ReCom (recombination) Markov chain introduced by Daryl DeFord,
            Moon Duchin and Justin Solomon in 2019: merge two neighbouring districts, draw a random spanning tree of the merged region, and cut
            it into two equal halves. Ensemble analyses by researchers such as Jonathan Mattingly and Moon Duchin have been presented as
            evidence in state and federal redistricting cases.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="indigo">
        <ul className="space-y-2 text-sm">
          <li>With the voters fixed, district lines alone can swing party A from three seats to none.</li>
          <li>Gerrymanders pack opponents into a few landslides and crack them across many narrow losses.</li>
          <li>Seats–votes curves and partisan symmetry ask whether each party would get the same seats for the same votes; the efficiency gap counts wasted votes.</li>
          <li>Ensembles of randomly drawn legal maps show what a party-blind process would produce, accounting for where voters live.</li>
        </ul>
      </SummaryCard>
    </EconomicsPageLayout>
  );
}
