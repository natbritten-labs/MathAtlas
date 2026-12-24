import React from 'react';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import { PvsNPPageLayout } from '@/components/PvsNP/PvsNPPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { FiftyYears } from '@/components/PvsNP/StateOfPlay/FiftyYears';
import { WhatFollowsFromWhat } from '@/components/PvsNP/StateOfPlay/WhatFollowsFromWhat';
import { ReadingAClaimedProof } from '@/components/PvsNP/StateOfPlay/ReadingAClaimedProof';
import { CLAIMED_REFUTATION_PATH, ETH_CLAIM_STATUS, VERIFIED_ON } from '@/lib/pnp/state-of-play';

export const metadata: Metadata = {
  title: 'The State of Play | P versus NP | MathAtlas',
  description:
    'Where P versus NP stands: a timeline of what has been proved, a map of which statements follow from which, what the 2026 Lean proofs about 3-SAT, unique games and arithmetic circuits do and do not say, and an inspector that shows why a claimed proof fails.',
};

function External({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="text-module underline">
      {children}
    </a>
  );
}

export default function TheStateOfPlayPage() {
  return (
    <PvsNPPageLayout slug="the-state-of-play">
      <PageHeader title="The State of Play" theme="indigo">
        <p>
          More than fifty years after it was first asked, the question is open. Here is where it stands: what has
          actually been proved, which lines of attack are alive, what the Lean proofs of 2026 do and do not say, and how
          to tell a serious attempt from the many that arrive every year.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Fifty Years"
          theme="indigo"
          description={
            <p>
              Press Play, or drag the present back across the strip, and watch what was known by each year. Tap any mark
              for its statement, its status and its source.
            </p>
          }
        />
        <FiftyYears />
        <DeepDive title="How the Field’s Sense of the Problem Changed" accentColor="indigo">
          <p>
            In the 1970s the question was new, NP-completeness was spreading through every branch of computing, and it
            was natural to expect an answer within years. The first warning came in 1975, when Baker, Gill and Solovay
            showed that the methods of computability theory could not settle it. Opinion has hardened since: in
            William Gasarch’s polls of researchers, 61% answered P ≠ NP in 2002 and 88% in 2019. That is a measure of
            belief. Nothing on the timeline is evidence that would count as proof.
          </p>
          <p>
            The 1980s were the years of circuit complexity. Parity was shown to need exponentially large circuits of
            constant depth, and Razborov showed that Clique needs large circuits without negations. Each result
            removed a restriction from the one before, and the general case looked close. In 1994 Razborov and Rudich
            explained why it was not: the arguments shared a feature that, if cryptography is possible at all, stops
            them from reaching general circuits.
          </p>
          <p>
            Since then progress has been indirect. Williams turned faster algorithms into lower bounds; meta-complexity
            studies the hardness of deciding how hard a function is; and the strongest lower bounds proved are for
            classes far above NP. In November 2026 a neighbouring question received Lean proofs, re-checked independently and not yet refereed: arithmetic
            circuits, which only add and multiply, need more than polynomial size for the permanent (VP ≠ VNP). The lanes of the timeline fill at very different rates: “unexpected power” has grown
            steadily, while the best lower bound for general Boolean circuits is still a small multiple of n.
          </p>
          <p>
            The Clay Mathematics Institute’s rules ask that a solution be published in a qualifying outlet, that at
            least two years pass, and that it be generally accepted by the mathematics community before a prize is
            considered. An announcement, a preprint or a formal proof file does not meet them on its own (
            <External href="https://www.claymath.org/millennium-problems/rules/">Clay Mathematics Institute, rules</External>
            ).
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="What Follows from What"
          theme="indigo"
          description={
            <p>
              Assume a statement true or false and watch the consequences spread along proved implications. Try “ETH is
              false”, then “P = NP”, and compare how much each one decides.
            </p>
          }
        />
        <WhatFollowsFromWhat />
        <DeepDive title="The Case Against ETH, and What It Would Not Change" accentColor="indigo">
          <p>
            <strong>Status on {VERIFIED_ON}.</strong>{' '}
            {ETH_CLAIM_STATUS.map((fact) => (
              <React.Fragment key={fact.date + fact.source}>
                <em>{fact.date}:</em> {fact.text} (<External href={fact.source}>{fact.sourceLabel}</External>){' '}
              </React.Fragment>
            ))}
            So the status is: Lean proofs, re-checked independently, not yet refereed. The details are in{' '}
            <Link href={CLAIMED_REFUTATION_PATH} className="text-module underline">
              The Case Against ETH
            </Link>
            .
          </p>
          <p>
            If the proofs stand, ETH and SETH are false, and lower bounds that were proved by assuming
            them lose their support and must be re-examined one at a time; some researchers have already proposed
            weaker hypotheses to rebuild on (
            <External href="https://arxiv.org/abs/2611.02650">Brunner, Demaine and others, November 2026</External>). A
            preprint works out that every nondeterministic computation of t steps could then be simulated
            deterministically in time 2 to a power that is a vanishing fraction of t (
            <External href="https://arxiv.org/abs/2611.11832">Strassle and Subercaseaux, November 2026</External>): faster
            than was known, and nowhere near polynomial.
          </p>
          <p>
            What would not change: the Cook–Levin theorem and every NP-completeness proof are theorems and stand as
            they are. P versus NP is untouched, because ETH implies P ≠ NP and not the other way round; the map above
            leaves both P = NP and P ≠ NP open when ETH is assumed false. Cryptography rests on the hardness of
            different problems, on average rather than in the worst case, and at key sizes where a saving that shows
            only for astronomically large n means nothing. If the proofs stand, the episode will show that a hardness belief
            widely held for more than twenty-five years can be wrong, which is a reason for care about every other
            such belief, in both directions.
          </p>
          <p>
            The published frontier, for comparison. The fastest refereed algorithms for 3-SAT run in about 1.307<sup>n</sup>{' '}
            steps with random choices (PPSZ and its refinements, most recently by Scheder in 2021) and about 1.328
            <sup>n</sup> without (Liu, 2018). The largest published lower bound on the circuit size of an explicit
            function is 3.1n − o(n) gates (Li and Yang, 2022); a preprint by Mishra and Santhanam, revised in November
            2026 and not yet peer reviewed, claims 4n − O(log n). Between a linear lower bound and an upper bound far beyond every
            polynomial lies everything nobody knows.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Reading a Claimed Proof"
          theme="indigo"
          description={
            <p>
              Describe a proof attempt with the switches and see which known obstacle it runs into. Select a tripped
              obstacle to see the theorem behind it and a counter-example computed on the spot.
            </p>
          }
        />
        <ReadingAClaimedProof />
        <DeepDive title="Why the Bar Is So High" accentColor="indigo">
          <p>
            A proof in either direction must use a technique that does not relativise, is not natural in Razborov and
            Rudich’s sense (if it is a circuit lower bound) and does not algebrise, or else explain why those theorems
            do not apply to it. See also{' '}
            <ModuleLink href="/p-versus-np/the-barriers" className="text-module underline">
              The Barriers
            </ModuleLink>
            . Three research programmes are designed around that requirement.
          </p>
          <p>
            <strong>Lower bounds from algorithms.</strong> Williams showed in 2011 that a satisfiability algorithm for
            a class of circuits that beats exhaustive search even slightly yields a lower bound against that class,
            and used it to prove that NEXP is not contained in ACC⁰; Murray and Williams brought the hard class down to
            nondeterministic quasi-polynomial time in 2018. The method was designed to get past all three barriers. Its limit so far is
            reach: the circuits are of constant depth, and the hard problems are far above NP.
          </p>
          <p>
            <strong>Geometric complexity theory.</strong> Mulmuley and Sohoni proposed in 2001 to separate complexity
            classes by finding representation-theoretic obstructions between algebraic varieties. In a result
            published in 2018, Bürgisser, Ikenmeyer and Panova proved that the simplest kind of obstruction the
            programme had hoped for does not exist for the permanent against the determinant (
            <External href="https://doi.org/10.1090/jams/908">No occurrence obstructions in geometric complexity theory</External>
            ). The programme continues with subtler obstructions. The separation it was first aimed at, permanent against
            determinant, has had Lean proofs by a different route since November 2026, not yet refereed (see{' '}
            <ModuleLink href="/p-versus-np/circuits" className="text-module underline">
              Circuits and Lower Bounds
            </ModuleLink>
            ).
          </p>
          <p>
            <strong>Meta-complexity.</strong> Hirahara’s 2018 reduction, Liu and Pass’s 2020 characterisation of
            one-way functions and Hirahara’s 2022 proof that partial circuit minimisation is NP-hard connect the
            hardness of measuring complexity to average-case hardness and cryptography. Whether the minimum circuit
            size problem itself is NP-complete is still open. The honest summary is short: nobody knows the answer,
            most experts expect P ≠ NP, and the techniques that have worked so far are provably not enough.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="indigo">
        <ul className="space-y-2 text-sm">
          <li>P versus NP is open; the best lower bound for general Boolean circuits is linear, and no known 3-SAT algorithm is close to polynomial.</li>
          <li>Implications run one way: refuting ETH, as Lean proofs of October 2026 do if they stand, also refutes SETH and leaves both P = NP and P ≠ NP open.</li>
          <li>Three barrier theorems rule out whole families of proofs, and cheap checks such as 2-SAT rule out many more.</li>
          <li>A machine-checked proof certifies its formal statement; what that statement means is still settled by people.</li>
        </ul>
      </SummaryCard>
    </PvsNPPageLayout>
  );
}
