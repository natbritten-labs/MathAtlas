import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import { ComplexityPageLayout } from '@/components/Complexity/ComplexityPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { WhereTheBoundBites } from '@/components/Complexity/Claim/WhereTheBoundBites';
import { WhatWouldFall } from '@/components/Complexity/Claim/WhatWouldFall';
import { WhatLeanChecks } from '@/components/Complexity/Claim/WhatLeanChecks';
import { VERIFIED_ON } from '@/lib/pnp/state-of-play';

export const metadata: Metadata = {
  title: 'The Refutation of ETH | Computational Complexity | MathAtlas',
  description:
    'In October 2026 OpenAI and Anthropic each posted a Lean-checked algorithm that counts 3-SAT solutions in subexponential time, refuting the Exponential Time Hypothesis. What the bounds say, where they beat 1.307ⁿ, what follows, and what Lean does and does not check.',
};

export default function AClaimedRefutationPage() {
  return (
    <ComplexityPageLayout slug="a-claimed-refutation">
      <PageHeader title="The Refutation of ETH" theme="fuchsia">
        <p>
          On 26 October 2026, OpenAI and Anthropic posted papers hours apart, each written by an AI model, each
          proving that 3-SAT can be solved in 2<sup>o(n)</sup> time, which makes the Exponential Time Hypothesis
          false. Both came with Lean proofs, and readers outside the two companies have re-checked them. Other researchers have
          since found proofs of their own. As of {VERIFIED_ON} none of these papers has been refereed. This lesson is about what is
          proved, what it means, and how to tell.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Where the Bound Bites"
          theme="fuchsia"
          description={
            <p>
              Every 3-SAT bound drawn as its exponent per variable. Pick one of the new bounds and slide the hidden
              constant to see where it finally drops below brute force and the best known algorithm.
            </p>
          }
        />
        <WhereTheBoundBites />
        <DeepDive title="What Exactly Is Proved" accentColor="fuchsia">
          <p>
            Both papers give a <strong>deterministic</strong> algorithm that <strong>counts</strong> the satisfying
            assignments of a k-CNF formula, for every fixed clause width k. Counting is at least as hard as deciding
            (a formula is satisfiable when its count is positive), so a fast counter is also a fast solver.
          </p>
          <p>
            OpenAI’s manuscript, <em>The Exponential Time Hypothesis is False</em> (dated 25 October), states a running
            time of (n+m)<sup>O(1)</sup> · 2<sup>n/(log n)<sup>1/2+o(1)</sup></sup> using polynomial space; more precisely
            2<sup>O(n log log n/√log n)</sup>, improving to 2<sup>O(n/√log n)</sup> when the number of clauses m is at
            most a constant times n. Its Lean formalization proves the slightly weaker 2<sup>O(n (log log n)²/√log n)</sup>.
            Anthropic’s paper, <em>A 2<sup>o(n)</sup> Time Algorithm for 3-SAT</em>, credited to Claude, gives
            2<sup>O(n log log n/√log n)</sup> and formalizes that bound, and the statement that ETH is false, in Lean.
          </p>
          <p>
            Each of these exponents is a vanishing fraction of n, so for every δ &gt; 0 the algorithm eventually beats
            2<sup>δn</sup>. That is exactly the negation of ETH. Nothing about it makes SAT fast: the rate falls to
            zero like 1/√log n, about as slowly as a rate can fall and still refute the hypothesis.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="What Fell"
          theme="fuchsia"
          description={
            <p>
              Ten statements from this module. Switch to “After the refutation” and watch them regroup: what is
              refuted, what lost its foundation, and what didn’t move.
            </p>
          }
        />
        <WhatWouldFall />
        <DeepDive title="Consequences, Real and Imagined" accentColor="fuchsia">
          <p>
            With ETH false, so is the Strong ETH, and every lower bound proved from them loses its justification
            (see{' '}
            <ModuleLink href="/computational-complexity/the-exponential-time-hypothesis" className="text-module underline">
              The Exponential Time Hypothesis
            </ModuleLink>{' '}
            and{' '}
            <ModuleLink href="/computational-complexity/fine-grained-complexity" className="text-module underline">
              Fine-Grained Complexity
            </ModuleLink>
            ). Some of those bounds are now outright false: 3-Colouring on N vertices can be written as a 3-CNF with 3N
            variables, so it too has a subexponential algorithm. Others, such as the quadratic lower bound for
            edit distance, were really proved from the Orthogonal Vectors hypothesis, which is not known to fall.
          </p>
          <p>
            P versus NP is untouched. A running time of 2<sup>n/√log n</sup> is nowhere near polynomial, and while ETH
            implied P ≠ NP, its failure implies nothing about the converse. The theory of NP-completeness is made of
            theorems and stands as it was.
          </p>
          <p>
            One consequence is positive. Since Ryan Williams’s work in 2010–11, it has been known that SAT algorithms
            even slightly faster than brute force can be converted into circuit lower bounds, proofs that certain
            functions need large circuits. OpenAI’s manuscript uses this to derive superlinear circuit lower bounds for
            a language in the class E<sup>NP</sup>. A faster algorithm is then, at the same time, a new proof of
            hardness.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="What Lean Checks"
          theme="fuchsia"
          description={
            <p>
              A machine-checked proof is a chain of five links. Walk along it for each paper, and read the actual
              Lean statements line by line.
            </p>
          }
        />
        <WhatLeanChecks />
        <DeepDive title="How a Result Becomes Accepted" accentColor="fuchsia">
          <p>
            Lean is a proof assistant: every step of a formal proof is checked by a small trusted program, the kernel.
            If the kernel accepts, the theorem follows from the definitions, whoever or whatever wrote the proof. That
            makes formalization unusually valuable for AI-generated mathematics, where nobody may yet understand the
            argument. But the kernel only certifies that a proof proves its statement. Whether the statement captures
            ETH, and whether the machine model reflects real running time, is checked by people reading short
            definition files, and the meaning of the result is settled by the research community.
          </p>
          <p>
            Russell Impagliazzo and Ramamohan Paturi, who proposed ETH in 1999, and Ryan Williams have led an
            independent working group on both papers. Within a week of the release, outside readers reported on its blog
            that they had rebuilt both Lean proofs and that the checks passed. Williams’s own lecture notes now contain a
            self-contained proof that the strong hypothesis fails, and state that both hypotheses are false. On 27 November Noam
            Mazor and Rafael Pass posted an elementary refutation of ETH by a different route. Anthropic’s condensed account of its
            key idea concerns contracting tensor networks on complete graphs, recursively shrinking the exponent of
            the contraction cost. Whether the two algorithms are related is not yet known.
          </p>
          <p>
            Two machine-checked proofs of nearly the same bound, re-run by others and followed by new proofs that people
            wrote and can explain, is strong evidence, and the field now works on the basis that ETH is false. What is still
            missing is a refereed publication, and the working group has not issued a formal verdict. That is the position as
            of {VERIFIED_ON}.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>Two AI-written papers of October 2026 prove, in Lean, a deterministic 2<sup>O(n log log n / √log n)</sup> algorithm counting k-SAT solutions. Outside readers re-checked both proofs; neither paper is refereed yet.</li>
          <li>ETH and SETH are therefore false; P versus NP and practical SAT solving are unchanged.</li>
          <li>The bounds beat the best known 1.307ⁿ only for astronomically large n: the result is about limits.</li>
          <li>Lean certifies proof against statement; the statement’s meaning and the result’s significance are for people to judge.</li>
        </ul>
      </SummaryCard>
    </ComplexityPageLayout>
  );
}
