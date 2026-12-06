import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { AuctionsAndMarketDesignPageLayout } from '@/components/AuctionsAndMarketDesign/AuctionsAndMarketDesignPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ProposalStepper } from '@/components/AuctionsAndMarketDesign/Matching/ProposalStepper';
import { StableLattice } from '@/components/AuctionsAndMarketDesign/Matching/StableLattice';
import { WhoCanLie } from '@/components/AuctionsAndMarketDesign/Matching/WhoCanLie';

export const metadata: Metadata = {
  title: 'Stable Matching | Auctions and Market Design | MathAtlas',
  description:
    'Deferred acceptance proposal by proposal with hospitals that have several posts, the lattice of every stable matching from one side’s best to the other’s, and a search showing who can gain by lying.',
};

export default function StableMatchingPage() {
  return (
    <AuctionsAndMarketDesignPageLayout slug="stable-matching">
      <PageHeader title="Stable Matching" theme="amber">
        <p>
          Some markets have no prices at all. Doctors and hospitals, students and schools, have to choose each other, and a
          matching only survives if no doctor and hospital would both rather walk away together. Gale and Shapley showed in 1962
          that such a stable matching always exists, and gave a procedure that finds one. Market design starts from there: which
          stable matching do you pick, and will people tell you the truth about what they want?
        </p>
        <p>
          The <Link href="/game-theory/matching" className="text-module hover:underline">Matching lesson in Game Theory</Link>{' '}
          steps through the one-to-one algorithm. Here the hospitals have several posts, you can build matchings yourself, and
          the question of honesty is computed rather than asserted.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Deferred Acceptance, Proposal by Proposal"
          theme="amber"
          description={
            <p>
              Press Next proposal and follow the gold row: a doctor applies, the hospital holds her or turns her down, and
              sometimes bumps a doctor it already held. Click a hospital in a doctor’s list to move it up and watch the run
              change, or deal new rankings.
            </p>
          }
        />
        <ProposalStepper />
        <DeepDive title="Gale, Shapley and a Resident Match That Was Already Running" accentColor="amber">
          <p>
            David Gale and Lloyd Shapley published “College Admissions and the Stability of Marriage” in the{' '}
            <em>American Mathematical Monthly</em> in 1962. Their proof is the algorithm: each round the free applicants apply to
            the best option that has not yet rejected them, each school holds the best applicants up to its capacity and rejects
            the rest, and since every rejection moves someone strictly down a finite list, the process stops. At the end no
            applicant and school can block, because the applicant would have applied there first and been rejected only for
            someone the school prefers.
          </p>
          <p>
            Alvin Roth showed in 1984 (Journal of Political Economy) that American hospitals had been using an equivalent algorithm since 1952,
            when what was then the National Intern Matching Program ended years of chaotic early offers. It produced the
            hospital-optimal stable matching. By the 1990s the market had changed: more
            couples needed two posts in the same city, and students worried the old hospital-proposing design worked against
            them. Roth and Elliott Peranson redesigned it (American Economic Review, 1999) as an applicant-proposing algorithm that
            accommodates couples; it has been used since 1998. Roth and Shapley shared the 2012 Nobel Prize “for the theory of
            stable allocations and the practice of market design”. Gale had died in 2008.
          </p>
          <p>
            With capacities the procedure is unchanged: a hospital with two posts holds its two best applicants. A many-to-one
            market can be turned into a one-to-one market by splitting each hospital into one copy per post, which is why the
            theory carries over.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Every Stable Matching"
          theme="amber"
          description={
            <p>
              Click cells to pair five proposers with five receivers. Rose cells are blocking pairs. The plot shows every stable
              matching of the market: load the two labelled gold points and compare who does well in each.
            </p>
          }
        />
        <StableLattice />
        <DeepDive title="The Lattice and the Opposition of Interests" accentColor="amber">
          <p>
            A market usually has several stable matchings, and they are not equally good for everyone. Gale and Shapley proved that
            the matching their algorithm finds is the best stable matching for every proposer at once. Donald Knuth’s 1976 lectures
            <em>Mariages stables</em> spread the observation, usually credited to John Conway, that the stable matchings form a
            distributive lattice: for any two stable matchings, giving every proposer the better of her two partners is again a
            stable matching, and it is the worse one for every receiver.
          </p>
          <p>
            So the two sides’ interests are opposed along the lattice: the proposer-optimal matching is receiver-pessimal and vice
            versa. Which side proposes is therefore a real choice. The 1990s debate over the resident match was exactly this
            choice, though Roth and Peranson found that in the real market very few applicants would have been affected: the set of
            stable matchings was almost a single point.
          </p>
          <p>
            Two further facts hold in every stable matching. The same people are unmatched in all of them, and with capacities each
            hospital that does not fill all its posts gets exactly the same doctors in every one (the “rural hospital theorem”).
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Who Can Gain by Lying?"
          theme="amber"
          description={
            <p>
              For each person the demo tries every ranking they could submit and reports the best partner a lie can get them.
              Start with the classic example, click Ivy, then deal four-a-side markets and count the gains on each side.
            </p>
          }
        />
        <WhoCanLie />
        <DeepDive title="Strategy-Proof for One Side Only" accentColor="amber">
          <p>
            Lester Dubins and David Freedman (1981) and Roth (1982) proved that in proposer-proposing deferred acceptance, no
            proposer, and no group of proposers, can do better by misreporting. Roth also proved that no stable mechanism is
            strategy-proof for both sides: the receivers can sometimes gain by rejecting a proposal they would really accept, often
            just by shortening their list, which sets off a chain of new proposals that reaches them with someone better.
          </p>
          <p>
            This is a cousin of the{' '}
            <Link href="/social-choice" className="text-module hover:underline">
              Gibbard–Satterthwaite theorem
            </Link>{' '}
            in voting: a rule that always produces a sensible outcome can be manipulated by somebody. What rescues deferred
            acceptance in practice is that in large markets the gains from manipulation shrink. Immorlica and Mahdian (2005) and
            Kojima and Pathak (2009) showed that as markets grow, the fraction of participants who could profit from a lie goes
            to zero, which is why designers run the side that matters most as the proposers and trust the other side to be
            honest too.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="amber">
        <ul className="space-y-2 text-sm">
          <li>Deferred acceptance always ends in a stable matching, with or without capacities: nothing is final until no one is rejected.</li>
          <li>Stable matchings form a lattice. The proposing side gets its best stable matching, the receiving side its worst.</li>
          <li>Proposers can never gain by lying; receivers sometimes can, though in large markets rarely.</li>
          <li>Roth and Shapley’s 2012 Nobel Prize recognised both the theory and its use in real clearinghouses such as the US resident match.</li>
        </ul>
      </SummaryCard>
    </AuctionsAndMarketDesignPageLayout>
  );
}
