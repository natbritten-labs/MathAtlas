import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import { ComplexityPageLayout } from '@/components/Complexity/ComplexityPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { KSatLadder } from '@/components/Complexity/ETH/KSatLadder';
import { Sparsification } from '@/components/Complexity/ETH/Sparsification';
import { ConsequenceChain } from '@/components/Complexity/ETH/ConsequenceChain';

export const metadata: Metadata = {
  title: 'The Exponential Time Hypothesis | Computational Complexity | MathAtlas',
  description:
    'Impagliazzo and Paturi’s bet that 3-SAT needs truly exponential time. The k-SAT ladder and the strong hypothesis SETH, the sparsification lemma run live, and the tight lower bounds that follow for colouring, cliques and planar graphs.',
};

export default function ExponentialTimeHypothesisPage() {
  return (
    <ComplexityPageLayout slug="the-exponential-time-hypothesis">
      <PageHeader title="The Exponential Time Hypothesis" theme="fuchsia">
        <p>
          P ≠ NP says 3-SAT has no polynomial-time algorithm. Russell Impagliazzo and Ramamohan Paturi made a sharper
          bet in 1999: no algorithm for 3-SAT runs in subexponential time — not 2<sup>√n</sup>, not 2<sup>n/log n</sup>. Some 2<sup>δn</sup>{' '}
          with δ &gt; 0 is unavoidable. It was never proved, but it shaped the field for 25 years. Lean proofs of October 2026,
          re-checked independently and not yet refereed, say that it is false. This lesson explains the hypothesis and what was built on it.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="The k-SAT Ladder"
          theme="fuchsia"
          description={
            <p>
              Sweep across the chart to compare the best algorithms for each clause width k, then switch between the ETH
              and SETH worlds to see what each hypothesis would forbid.
            </p>
          }
        />
        <KSatLadder />
        <DeepDive title="ETH and SETH, Precisely" accentColor="fuchsia">
          <p>
            For each k, let s<sub>k</sub> be the infimum of all δ such that k-SAT on n variables can be solved in time 2<sup>δn</sup>{' '}
            times a polynomial. Brute force shows s<sub>k</sub> ≤ 1, and 2-SAT is in P, so s₂ = 0. The Exponential Time
            Hypothesis, formulated by Impagliazzo and Paturi (1999; journal version 2001), is the statement s₃ &gt; 0:
            equivalently, 3-SAT cannot be solved in time 2<sup>o(n)</sup>. The Strong Exponential Time Hypothesis, from the same
            paper and named later (for example by Calabro, Impagliazzo and Paturi in 2009), says that s<sub>k</sub> tends to 1:
            for every ε &gt; 0 there is a k such that k-SAT cannot be solved in time 2<sup>(1−ε)n</sup>. SETH implies ETH.
          </p>
          <p>
            What is proved about the sequence is modest. It is nondecreasing, and Impagliazzo and Paturi showed that if
            ETH holds, s<sub>k</sub> increases infinitely often — wider clauses really do get harder. The algorithms on the
            chart are upper bounds: Schöning’s random walk gives (2 − 2/k)ⁿ, and PPSZ does a little better, about
            1.307ⁿ for 3-SAT. Both save a fraction of the exponent that shrinks like 1/k. That pattern is the evidence
            behind SETH; it is not a proof, and some researchers doubt SETH while believing ETH.
          </p>
          <p>
            Why call it a hypothesis rather than try to prove it? ETH implies P ≠ NP — a 2<sup>o(n)</sup> lower bound rules
            out polynomial time in particular — so proving ETH is at least as hard as the most famous open problem in
            the field. Its value is as a precise quantitative assumption: from it follow lower bounds that match the
            best algorithms surprisingly often, as the last demo shows. Daniel Lokshtanov, Dániel Marx and Saket
            Saurabh surveyed the method in “Lower bounds based on the Exponential Time Hypothesis” (2011).
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Sparsification"
          theme="fuchsia"
          description={
            <p>
              Press Step to branch on the highlighted sunflower, or Play to grow the whole tree. Then lower the
              thresholds: the leaves get sparser, but there are more of them.
            </p>
          }
        />
        <Sparsification />
        <DeepDive title="The Sparsification Lemma" accentColor="fuchsia">
          <p>
            Impagliazzo, Paturi and Francis Zane proved in 2001 that for every k and every ε &gt; 0, a k-CNF formula
            on n variables can be written as the OR of at most 2<sup>εn</sup> k-CNF formulas, each with at most c(k, ε)·n
            clauses, and these can be listed in time 2<sup>εn</sup> times a polynomial. The engine is the one in the demo: find
            many clauses sharing a common part, the heart, and branch. Either the heart is true, and all those clauses
            collapse into one shorter clause, or it is false, and each clause shrinks to its petal. Both branches only
            add consequences, so no solution is lost and none is invented. The idea echoes the Erdős–Rado sunflower
            lemma (1960): any family of more than k!·(p − 1)<sup>k</sup> sets of size k contains p sets with a common core and
            otherwise disjoint petals.
          </p>
          <p>
            Why it matters: reductions from 3-SAT usually build an instance whose size grows with the number of clauses
            m, not the number of variables n, and m can be as large as n³. A 2<sup>o(N)</sup> algorithm for the target would
            then only give 2<sup>o(m)</sup> for 3-SAT, which says nothing about n. After sparsification m = O(n), so ETH can be
            stated equivalently in m: 3-SAT has no 2<sup>o(m)</sup> algorithm. Any reduction of size O(n + m) then carries the
            2<sup>o(·)</sup> lower bound across. The same lemma shows that ETH for k-SAT, for any fixed k ≥ 3, are all
            equivalent statements.
          </p>
          <p>
            The demo’s version is small-scale: it uses two thresholds, θ₁ for one-literal petals and θ₂ for
            two-literal petals, and only removes subsumed clauses. The real lemma chooses thresholds that grow quickly
            with the petal size, which is what makes the number of leaves 2<sup>εn</sup> for large n. At n = 12 that guarantee
            has not kicked in, but the invariant — the original solutions are exactly the union of the leaves’ — is
            checked live on every run.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="What ETH Rules Out"
          theme="fuchsia"
          description={
            <p>
              Click a problem to follow the chain of reductions from 3-SAT and compare the lower bound it inherits with
              the best known algorithm. Then press “If ETH were false”.
            </p>
          }
        />
        <ConsequenceChain />
        <DeepDive title="Tight Lower Bounds" accentColor="fuchsia">
          <p>
            Under ETH, 3-Colouring, Independent Set, Vertex Cover, Clique, Hamiltonian Cycle and Dominating Set on N
            vertices have no 2<sup>o(N)</sup> algorithm, and Subset Sum on n numbers has no 2<sup>o(n)</sup> algorithm. The best known
            algorithms are exponential too — 3-Colouring in O(1.3289ᴺ) (Beigel and Eppstein, 2005), Subset Sum in
            2<sup>n/2</sup> by meet in the middle (Horowitz and Sahni, 1974) — so the bounds match up to the base of the
            exponential. Without ETH we cannot even rule out 2<sup>√N</sup> for any of them.
          </p>
          <p>
            Planar graphs show the “square-root phenomenon”. Reducing to a planar problem replaces every crossing with
            a gadget, and a drawing can have quadratically many crossings, so the lower bound weakens to 2<sup>o(√N)</sup>. And
            that is exactly right: the planar separator theorem of Richard Lipton and Robert Tarjan (1979, with
            applications in 1980) splits a planar graph with a separator of O(√N) vertices, giving 2<sup>O(√N)</sup>{' '}
            algorithms. For parameterized problems the same reasoning gives finer answers: Jianer Chen, Xiuzhen Huang,
            Iyad Kanj and Ge Xia showed in 2006 that, under ETH, k-Clique has no f(k)·n<sup>o(k)</sup> algorithm, while
            Nešetřil and Poljak’s 1985 method finds one in n<sup>ωk/3</sup>, using fast matrix multiplication.
          </p>
          <p>
            In October 2026 two AI labs posted refutations of ETH: OpenAI (“The Exponential Time Hypothesis is
            False”) and Anthropic (“A 2<sup>o(n)</sup> Time Algorithm for 3-SAT”, written by Claude). Both describe
            deterministic algorithms that count the satisfying assignments of k-CNF formulas in time roughly
            2<sup>O(n·log log n/√log n)</sup>, and both come with Lean proofs, which Totó Busnello and Carlos Toledo have each re-run and compared with the hypothesis. Noam
            Mazor and Rafael Pass followed in November with a refutation of their own. None of these papers is
            refereed yet. If they stand, ETH and SETH are both false and every derived lower bound above loses its
            foundation, though not one of the algorithms changes. The definitions and reductions in this lesson hold either way. See also:{' '}
            <ModuleLink href="/computational-complexity/a-claimed-refutation" className="text-module underline">
              The Case Against ETH
            </ModuleLink>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>ETH says 3-SAT needs time 2<sup>δn</sup> for some δ &gt; 0; SETH says k-SAT’s exponent tends to 1 as k grows.</li>
          <li>Both are hypotheses, never proved. Lean proofs of October 2026, re-checked independently but not yet refereed, say that both are false.</li>
          <li>Sparsification lets ETH count clauses instead of variables, so linear-size reductions transfer it.</li>
          <li>If ETH held, many classic exponential algorithms would be optimal up to the base; planar problems would sit at 2<sup>Θ(√N)</sup>.</li>
        </ul>
      </SummaryCard>
    </ComplexityPageLayout>
  );
}
