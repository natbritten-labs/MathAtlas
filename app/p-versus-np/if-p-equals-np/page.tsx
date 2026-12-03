import React from 'react';
import type { Metadata } from 'next';
import { PvsNPPageLayout } from '@/components/PvsNP/PvsNPPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { TheProofFinder } from '@/components/PvsNP/IfEqual/TheProofFinder';
import { UniversalSearch } from '@/components/PvsNP/IfEqual/UniversalSearch';
import { SmallestExplanation } from '@/components/PvsNP/IfEqual/SmallestExplanation';
import { GasarchPolls } from '@/components/PvsNP/IfEqual/GasarchPolls';

export const metadata: Metadata = {
  title: 'If P Equals NP | P versus NP | MathAtlas',
  description:
    'Suppose P = NP were proved tomorrow. Check a proof and search for one in a small formal system, run Levin’s universal search over a dozen solvers, find where n to the hundredth power finally beats 2 to the n, and compute the simplest rule that fits a set of examples.',
};

export default function IfPEqualsNPPage() {
  return (
    <PvsNPPageLayout slug="if-p-equals-np">
      <PageHeader title="If P Equals NP" theme="indigo">
        <p>
          Suppose someone proved P = NP tomorrow, with an algorithm you could run. What would actually change? Perhaps
          everything: any proof that can be checked could be found. Or perhaps nothing you would notice, because
          “polynomial” is not the same as “fast”. Most researchers believe P ≠ NP, so everything on this page is a
          hypothetical, not a prediction.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The Proof Finder"
          theme="indigo"
          description={
            <p>
              Pick a theorem and watch the searcher try every proof until one works, then watch the checker verify it
              line by line. Tap a symbol in the proof to corrupt it and see where the checker stops.
            </p>
          }
        />
        <TheProofFinder />
        <DeepDive title="Gödel’s Letter, and the Problem about All the Others" accentColor="indigo">
          <p>
            In a formal system a proof is a list of lines, each following from earlier ones by a fixed rule. Checking
            one takes no insight: redo each step and compare. Finding one is the part mathematicians are for. The
            question “does this statement have a proof at most n symbols long?” is in NP for any reasonable system,
            because a proof that short is a certificate that can be checked in time polynomial in n. If P = NP, that
            question has a polynomial-time algorithm, and with it a way to construct the proof.
          </p>
          <p>
            Kurt Gödel asked exactly this in a letter to John von Neumann dated 20 March 1956, fifteen years before
            the question was formally posed. He asked how many steps a machine needs to decide whether a formula has a proof
            of length n, and remarked that if the number grew only like n or n<sup>2</sup>, then, in a common English
            translation, “the mental work of a mathematician concerning Yes-or-No questions could be completely
            replaced by a machine”. Von Neumann was dying and the letter went unanswered. It became widely known only
            in the late 1980s.
          </p>
          <p>
            This is the sense in which P versus NP is sometimes called the problem about all the others. The Clay
            Mathematics Institute lists it beside six other Millennium problems, and each of those is a statement
            whose proof, if it has one short enough to write down, could in principle be found by such an algorithm.
          </p>
          <p>
            Two caveats carry most of the weight. The algorithm finds only proofs of feasible length; a theorem whose
            shortest proof is astronomically long stays out of reach. And it helps only if it is practical, which a
            proof of P = NP need not deliver. The next demo is about that. The demo above is a toy on purpose: a
            puzzle system with four rules, a page 24 symbols wide and proofs of at most 12 steps. Its exponential
            curve is what one search strategy does on small cases, not a theorem about proof search.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Universal Search and Galactic Algorithms"
          theme="indigo"
          description={
            <p>
              Slide the backtracking solver later in the list and watch the cost of running every program at once
              double with each place. Then set the exponent of a polynomial and see where it finally beats an
              exponential.
            </p>
          }
        />
        <UniversalSearch />
        <DeepDive title="The Fastest Algorithm We Cannot Use" accentColor="indigo">
          <p>
            Leonid Levin’s 1973 paper, the one that introduced NP-completeness independently of Stephen Cook,
            also contained universal search. List every program. Run them all, giving the i-th a share 2<sup>−i</sup>{' '}
            of the time, and check whatever any of them prints. If some program finds satisfying assignments in time
            T, this procedure finds them in about 2<sup>i</sup> · T plus the cost of checking. So it is optimal, up
            to a constant factor, for any problem whose solutions can be checked quickly, and in particular: if
            P = NP, then universal search already finds satisfying assignments in polynomial time whenever one exists.
            We may possess the fastest algorithm without knowing how fast it is. It is also useless, because the
            constant is 2 to the length of the best program.
          </p>
          <p>
            A proof of P = NP could disappoint in other ways. It might be non-constructive, showing that an
            algorithm exists without exhibiting it. There is a precedent: the theory of graph minors developed by
            Neil Robertson and Paul Seymour proves that polynomial-time algorithms exist for certain graph problems
            without always saying what they are. Or the proof might give an algorithm whose exponent is in the
            hundreds. Donald Knuth has said that he suspects P = NP for this sort of reason, and that it would have
            no practical consequence.
          </p>
          <p>
            The reverse also holds. A proof of P ≠ NP would not make hard instances common. Modern SAT solvers
            routinely dispatch industrial formulas with millions of variables, even though satisfiability is
            NP-complete, because the instances that arise in practice are far from the worst case. The asymptotic
            question and the practical question are different questions.
          </p>
          <p>
            The list of twelve strategies in the demo is a stand-in. A real enumeration runs through every program
            text in order of length, almost all of them rubbish, and a useful solver appears only after about 2 to
            the power of its length in bits. See also: Searching Smarter in the Computational Complexity module for
            the solvers themselves.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Smallest Explanation"
          theme="indigo"
          description={
            <p>
              Tap inputs to reveal their labels and watch the smallest formula that fits them change. Draw examples
              one at a time until it snaps to the hidden rule, then try parity.
            </p>
          }
        />
        <SmallestExplanation />
        <DeepDive title="Occam’s Razor, Circuit Minimisation, and What Researchers Believe" accentColor="indigo">
          <p>
            That short explanations generalise is a theorem as well as a habit. Anselm Blumer, Andrzej Ehrenfeucht,
            David Haussler and Manfred Warmuth proved in 1987 that a hypothesis which is consistent with enough
            random examples, and which is short compared with the number of examples, is probably close to the truth
            on new ones. Finding a short consistent hypothesis is a search problem in NP. So if P = NP, anything
            learnable at all in this sense would be learnable efficiently.
          </p>
          <p>
            The question behind the demo, whether a given truth table has a circuit of at most s gates, is the
            minimum circuit size problem. It is in NP, since a small circuit can be checked against the table.
            Whether it is NP-complete has been open for decades, and it sits at the centre of current research on
            meta-complexity, the complexity of questions about complexity. See also: The State of Play.
          </p>
          <p>
            What do researchers expect? William Gasarch polled theorists three times. The share answering that
            P ≠ NP was 61% in 2002, 83% in 2012 and 88% in 2019.
          </p>
          <GasarchPolls />
          <p>
            A poll measures belief, and none of these numbers is evidence about the answer. The board in the demo sorts the usual claims about P = NP by what
            they need: a few are theorems, most depend on the algorithm being practical, and some would not follow
            at all.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="indigo">
        <ul className="space-y-2 text-sm">
          <li>
            If P = NP, any proof short enough to check could be found in polynomial time, as Gödel saw in 1956.
          </li>
          <li>
            Levin’s universal search is optimal up to a constant factor for every problem with checkable answers,
            and the constant makes it useless.
          </li>
          <li>
            Polynomial does not mean fast: n<sup>100</sup> beats 2<sup>n</sup> only beyond n ≈ 996, where neither can
            ever finish.
          </li>
          <li>
            Finding the simplest rule that fits the data is an NP search, so P = NP with a practical algorithm would
            automate much of learning.
          </li>
        </ul>
      </SummaryCard>
    </PvsNPPageLayout>
  );
}
