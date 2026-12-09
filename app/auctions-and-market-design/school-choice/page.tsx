import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import { AuctionsAndMarketDesignPageLayout } from '@/components/AuctionsAndMarketDesign/AuctionsAndMarketDesignPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { BostonVersusDA } from '@/components/AuctionsAndMarketDesign/SchoolChoice/BostonVersusDA';
import { FamilyStrategy } from '@/components/AuctionsAndMarketDesign/SchoolChoice/FamilyStrategy';
import { CitySimulation } from '@/components/AuctionsAndMarketDesign/SchoolChoice/CitySimulation';

export const metadata: Metadata = {
  title: 'School Choice | Auctions and Market Design | MathAtlas',
  description:
    'The Boston mechanism against deferred acceptance: step both through the same city, play a family choosing which schools to list, and simulate the trade-offs behind the New York and Boston school-choice reforms.',
};

export default function SchoolChoicePage() {
  return (
    <AuctionsAndMarketDesignPageLayout slug="school-choice">
      <PageHeader title="School Choice" theme="amber">
        <p>
          Many cities let families rank public schools, and an algorithm turns the rankings, the schools’ priorities and a lottery
          into places. The algorithm matters more than it looks. One widely used design quietly punished families who wrote down
          what they really wanted; replacing it with deferred acceptance became one of market design’s best-known successes.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Boston Against Deferred Acceptance"
          theme="amber"
          description={
            <p>
              Six children, three schools, two seats each, and everyone reports truthfully. Step Boston round by round and deferred
              acceptance proposal by proposal, then compare: a seat outlined in rose went to a child with lower priority than
              someone who wanted it.
            </p>
          }
        />
        <BostonVersusDA />
        <DeepDive title="How the Boston Mechanism Works, and Why It Can Be Gamed" accentColor="amber">
          <p>
            In the Boston mechanism, also called immediate acceptance, every child first applies to her first choice, and each
            school admits applicants in priority order until it is full. Those admissions are final. Children who were turned away
            then apply to their second choice, but only to the seats still left, and so on. Boston Public Schools used it until
            2005, and many other districts used something like it.
          </p>
          <p>
            Atila Abdulkadiroğlu and Tayfun Sönmez (American Economic Review, 2003) pointed out the flaw. A child who ranks a
            popular school first and loses may find her true second choice already full of children who ranked it first, even if
            she has higher priority there. So it pays to rank a school you can get, not the school you want. The outcome can leave
            justified envy: a child who prefers a school, and has priority over someone placed there, but did not get it.
          </p>
          <p>
            Student-proposing deferred acceptance never makes a placement final until the end, so applying to an ambitious school
            first costs nothing, priorities are respected, and truthful ranking is a dominant strategy for every family.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="You Are the Family"
          theme="amber"
          description={
            <p>
              Your real ranking is North, East, South, West. Click schools to change the ranking you submit, and read the two rows:
              what each of the 24 possible rankings would get you under Boston and under deferred acceptance. Then deal other
              cities.
            </p>
          }
        />
        <FamilyStrategy />
        <DeepDive title="Boston’s Reform, 2005" accentColor="amber">
          <p>
            Boston families knew the game. A parents’ group, the West Zone Parent Group, told members in 2003 to “find a school you like
            that is undersubscribed and put it as a top choice”, or to rank a popular school first with a less popular “safe” second choice
            (quoted in Abdulkadiroğlu, Pathak, Roth and Sönmez, NBER working paper 11965, 2006). Families who did not know the advice, often those with
            the least time and information, were the ones who lost out.
          </p>
          <p>
            Asked for advice by the superintendent, Abdulkadiroğlu, Parag Pathak, Alvin Roth and Sönmez analysed the system. In a
            memo of May 25, 2005, Superintendent Thomas Payzant wrote that “a strategy-proof algorithm levels the playing field by
            diminishing the harm done to parents who do not strategize or do not strategize well.” On July 20, 2005, the Boston
            School Committee voted unanimously to adopt student-proposing deferred acceptance, first used in 2006 (Abdulkadiroğlu,
            Pathak, Roth and Sönmez, “Changing the Boston School Choice Mechanism”, NBER working paper 11965, 2006).
          </p>
          <p>
            The point is the same one the{' '}
            <ModuleLink href="/social-choice">
              Gibbard–Satterthwaite theorem
            </ModuleLink>{' '}
            makes about voting: when a rule rewards misreporting, the people who play it well win at the expense of those who do
            not. Strategy-proofness takes that skill out of the outcome.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="A Whole City"
          theme="amber"
          description={
            <p>
              Six schools and up to 120 families. Raise how much families agree on the best school, shorten the lists they may
              submit, and compare Boston (orange), deferred acceptance (sky) and top trading cycles (violet) on the same
              applications.
            </p>
          }
        />
        <CitySimulation />
        <DeepDive title="New York, 2003, and the Third Mechanism" accentColor="amber">
          <p>
            New York City’s high-school admissions had been a congested mess: students could list five schools, schools made
            offers in rounds, and many students ended up placed administratively. Abdulkadiroğlu, Pathak and Roth helped design a
            deferred-acceptance clearinghouse, first used for students entering in autumn 2004. In “The New York City High School
            Match” (American Economic Review Papers and Proceedings, 2005) they report that about 30,000 students had been assigned
            to a school nowhere on their list the year before, and only about 3,000 in the first year of the new match, a tenth as
            many.
          </p>
          <p>
            Deferred acceptance is not the only strategy-proof option. Top trading cycles, adapted to schools by Abdulkadiroğlu and
            Sönmez in 2003 from Shapley and Scarf’s 1974 housing market, lets students trade the priorities they hold: each student
            points to her favourite school, each school to its top-priority student, and every cycle swaps. It is Pareto efficient,
            which deferred acceptance is not, but it can violate priorities, leaving justified envy. Boston’s committee chose
            deferred acceptance partly because letting students trade priorities was seen as hard to justify. The trade-off is a theorem: no mechanism is
            both stable and efficient for students.
          </p>
          <p>
            Boston’s apparent advantage, more students getting their stated first choice, is partly an illusion: the statistic
            counts reported first choices, and under Boston reports are strategic.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>The Boston mechanism makes admissions final round by round, so ranking a popular school first can cost a family its safe choice.</li>
          <li>Under student-proposing deferred acceptance, ranking schools truthfully is always best and priorities are respected.</li>
          <li>Top trading cycles is strategy-proof and efficient but not stable: no mechanism has all three.</li>
          <li>New York (2003) and Boston (decided 2005, used from 2006) adopted deferred acceptance after work by Abdulkadiroğlu, Pathak, Roth and Sönmez.</li>
        </ul>
      </SummaryCard>
    </AuctionsAndMarketDesignPageLayout>
  );
}
