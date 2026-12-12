import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import { ComplexityPageLayout } from '@/components/Complexity/ComplexityPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { WhereTheBoundBites } from '@/components/Complexity/Claim/WhereTheBoundBites';
import { WhatWouldFall } from '@/components/Complexity/Claim/WhatWouldFall';
import { WhatLeanChecks } from '@/components/Complexity/Claim/WhatLeanChecks';

export const metadata: Metadata = {
  title: 'A Claimed Refutation | Computational Complexity | MathAtlas',
  description:
    'In October 2026 OpenAI and Anthropic each posted a Lean-formalized algorithm said to count 3-SAT solutions in subexponential time, refuting the Exponential Time Hypothesis. What the bounds say, where they beat 1.307ⁿ, what would follow, and what Lean does and does not check.',
};

export default function AClaimedRefutationPage() {
  return (
    <ComplexityPageLayout slug="a-claimed-refutation">
      <PageHeader title="A Claimed Refutation" theme="fuchsia">
        <p>
          On 26 October 2026, OpenAI and Anthropic posted papers hours apart, each written by an AI model, each
          claiming that 3-SAT can be solved in 2<sup>o(n)</sup> time, which would make the Exponential Time Hypothesis
          false. Both came with Lean proofs. As of 21 November 2026, neither has been independently verified. This
          lesson is about what is claimed, what it would mean, and how to tell.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Where the Bound Bites"
          theme="fuchsia"
          description={
            <p>
              Every 3-SAT bound drawn as its exponent per variable. Pick a claimed bound and slide the hidden
              constant to see where it finally drops below brute force and the best known algorithm.
            </p>
          }
        />
        <WhereTheBoundBites />
        <DeepDive title="What Exactly Is Claimed" accentColor="fuchsia">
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
          title="What Would Fall"
          theme="fuchsia"
          description={
            <p>
              Ten statements from this module. Switch to “If the claims are correct” and watch them regroup: what is
              refuted, what loses its foundation, and what doesn’t move.
            </p>
          }
        />
        <WhatWouldFall />
        <DeepDive title="Consequences, Real and Imagined" accentColor="fuchsia">
          <p>
            If ETH is false, so is the Strong ETH, and every lower bound proved from them loses its justification
            (see{' '}
            <ModuleLink href="/computational-complexity/the-exponential-time-hypothesis" className="text-module underline">
              The Exponential Time Hypothesis
            </ModuleLink>{' '}
            and{' '}
            <ModuleLink href="/computational-complexity/fine-grained-complexity" className="text-module underline">
              Fine-Grained Complexity
            </ModuleLink>
            ). Some of those bounds become outright false: 3-Colouring on N vertices can be written as a 3-CNF with 3N
            variables, so it too would have a subexponential algorithm. Others, such as the quadratic lower bound for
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
            a language in the class E<sup>NP</sup>. A faster algorithm would then be, at the same time, a new proof of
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
              A machine-checked proof is a chain of five links. Walk along it for each claim, and read the actual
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
            Russell Impagliazzo and Ramamohan Paturi, who proposed ETH in 1999, and Ryan Williams are leading an
            independent working group, set up for OpenAI’s claim; by 19 November its review covered both. They stress that their involvement is not an endorsement.
            Williams has said that some parts of the proof look routine but “two or three” look alien, and that if the
            claims hold, a decade of conditional results will need revisiting. Anthropic’s condensed account of its
            key idea concerns contracting tensor networks on complete graphs, recursively shrinking the exponent of
            the contraction cost. Whether the two algorithms are related is not yet known.
          </p>
          <p>
            Two independent claims of the same bound, within hours, both with machine-checked proofs, is unusual
            evidence. It is still not peer review. This page will be updated as the review reports.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>Two AI-written papers claim a deterministic 2<sup>O(n log log n / √log n)</sup> algorithm counting k-SAT solutions.</li>
          <li>If correct, ETH and SETH are false; P versus NP and practical SAT solving are unchanged.</li>
          <li>The bounds beat the best known 1.307ⁿ only for astronomically large n: the result is about limits.</li>
          <li>Lean certifies proof against statement; the statement’s meaning and the result’s significance are under human review.</li>
        </ul>
      </SummaryCard>
    </ComplexityPageLayout>
  );
}
