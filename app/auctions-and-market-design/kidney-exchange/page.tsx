import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import { AuctionsAndMarketDesignPageLayout } from '@/components/AuctionsAndMarketDesign/AuctionsAndMarketDesignPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { KidneySolver } from '@/components/AuctionsAndMarketDesign/Kidney/KidneySolver';
import { CycleStudy } from '@/components/AuctionsAndMarketDesign/Kidney/CycleStudy';
import { BloodTypeBarriers } from '@/components/AuctionsAndMarketDesign/Kidney/BloodTypeBarriers';

export const metadata: Metadata = {
  title: 'Kidney Exchange | Auctions and Market Design | MathAtlas',
  description:
    'Swap donors between incompatible patient–donor pairs: an exact solver finds the most transplants from cycles and chains, simulations show what three-way swaps and altruistic donors add, and blood types show who waits.',
};

export default function KidneyExchangePage() {
  return (
    <AuctionsAndMarketDesignPageLayout slug="kidney-exchange">
      <PageHeader title="Kidney Exchange" theme="amber">
        <p>
          A patient who needs a kidney often has a relative or friend willing to donate one, but whose blood type or tissue does not
          match. Buying and selling kidneys is illegal almost everywhere. Swapping is not: two incompatible pairs whose donors suit
          each other’s patients can exchange, and longer cycles and chains can do more. Here there are no prices at all, only a
          graph and an optimisation problem.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Exchange Solver"
          theme="amber"
          description={
            <p>
              Each circle is a patient (P) with her incompatible donor (D); a gold square is an altruistic donor. An arrow means a
              donor can give to that patient. Green arrows are the best possible set of swaps. Change the pool size and the
              longest cycle, toggle the greedy choice in orange, and click pairs to remove them.
            </p>
          }
        />
        <KidneySolver />
        <DeepDive title="From Two-Way Swaps to a Graph Problem" accentColor="amber">
          <p>
            The first US paired exchange is usually dated to 2000, at Rhode Island Hospital. In “Kidney Exchange” (Quarterly Journal of
            Economics, 2004), Alvin Roth, Tayfun Sönmez and Utku Ünver proposed organising swaps systematically through a
            clearinghouse, adapting the top trading cycles algorithm, and with surgeons in New England they helped set up the New
            England Program for Kidney Exchange. Later work by the same authors moved to the formulation used here: maximise the
            number of transplants subject to how many operations can be done at once.
          </p>
          <p>
            Every operation in a cycle must happen simultaneously, so that no donor can back out after her partner has received a
            kidney. A two-way swap needs four operating rooms and surgical teams at the same time; a three-way swap needs six.
            Exchanges therefore limit cycles to two or three pairs. With that limit the problem is NP-hard (Abraham, Blum and
            Sandholm, 2007), and national programmes solve it with integer programming. For pools of this size the demo’s exact
            search is enough: for the lowest undecided pair it either leaves it out or picks a cycle or chain it leads, and it
            remembers the best answer for every set of pairs already decided.
          </p>
          <p>
            Greedy choices can waste pairs. A long cycle that looks attractive may use a pair that was the only link in two
            shorter cycles, so that fewer people are transplanted overall.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="What Longer Cycles and Chains Add"
          theme="amber"
          description={
            <p>
              Hundreds of random pools, each solved exactly three ways: pairwise swaps only (sky), cycles of up to three (violet),
              and three-way cycles plus a chain from one altruistic donor (green). Raise the number of pools to smooth the curves.
            </p>
          }
        />
        <CycleStudy />
        <DeepDive title="Altruists and Never-Ending Chains" accentColor="amber">
          <p>
            An altruistic donor wants nothing back, so she can start a chain: she gives to a patient whose donor gives to the
            next patient, and so on. Chains need not be simultaneous. If a later donor backs out, no pair has given a kidney
            without receiving one; the chain simply stops. That lets chains run far longer than cycles.
          </p>
          <p>
            Michael Rees and colleagues reported the first “non-simultaneous, extended, altruistic-donor chain” in the{' '}
            <em>New England Journal of Medicine</em> in 2009: ten transplants, begun in July 2007 by one altruistic donor and
            coordinated over eight months by two registries. In February 2012 the <em>New York Times</em> (Kevin Sack, “60 Lives,
            30 Kidneys, All Linked”) described a chain begun by a Good Samaritan, Rick Ruzzamenti, that linked 30 donors with 30
            recipients across 17 hospitals in 11 states.
          </p>
          <p>
            Pool size matters as much as design, because every extra pair gives every patient more chances of a compatible donor.
            That is the argument for national and multi-centre programmes over each hospital matching only its own patients.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Who Waits"
          theme="amber"
          description={
            <p>
              Pick a patient blood type and a level of sensitisation. The bars show how many random donors could help, who ends up
              in exchange pools, and who is still waiting after the exchange has done its best.
            </p>
          }
        />
        <BloodTypeBarriers />
        <DeepDive title="Blood Types, Sensitisation and the Numbers Today" accentColor="amber">
          <p>
            Type O patients can receive only from type O donors, while O donors can give to anyone. Pairs with an O patient are
            therefore the likeliest to be incompatible and the hardest to help, and the O donors who join pools with other
            patients are in demand from everyone. Highly sensitised patients, who have antibodies against most donors (often from
            pregnancy, transfusion or an earlier transplant), wait longest of all. Roth, Sönmez and Ünver pointed out that
            compatible pairs who join the exchange anyway, bringing an O donor, would help many others.
          </p>
          <p>
            Paired exchange is now routine in the United States. According to a Health Resources and Services Administration
            report to Congress, there were 1,236 kidney paired donation transplants in fiscal year 2023, the highest recorded, 20.1%
            of all living-donor kidney transplants and 18.6% more than the 1,042 in fiscal year 2022. HRSA notes that the count may
            not include every paired transplant. (Figures as reported for fiscal years 2022 and 2023.)
          </p>
          <p>
            Kidney exchange is a graph problem at heart; see{' '}
            <ModuleLink href="/graph-theory">
              Graph Theory
            </ModuleLink>{' '}
            for cycles, paths and matchings in general.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>Incompatible patient–donor pairs can swap donors in cycles, and altruistic donors can start chains.</li>
          <li>Choosing the swaps is an optimisation on a directed graph, NP-hard once cycles are capped at three; small pools can be solved exactly.</li>
          <li>Three-way cycles, chains and bigger pools each add transplants; greedy choices can waste them.</li>
          <li>Type O and highly sensitised patients wait longest, which is why exchanges seek out O donors and large pools.</li>
        </ul>
      </SummaryCard>
    </AuctionsAndMarketDesignPageLayout>
  );
}
