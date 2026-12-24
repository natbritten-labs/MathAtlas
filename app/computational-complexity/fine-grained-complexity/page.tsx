import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import type { Metadata } from 'next';
import { ComplexityPageLayout } from '@/components/Complexity/ComplexityPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { SplitAndList } from '@/components/Complexity/FineGrained/SplitAndList';
import { EditDistanceTable } from '@/components/Complexity/FineGrained/EditDistanceTable';
import { HypothesisWeb } from '@/components/Complexity/FineGrained/HypothesisWeb';
import { VERIFIED_ON } from '@/lib/pnp/state-of-play';

export const metadata: Metadata = {
  title: 'Fine-Grained Complexity | Computational Complexity | MathAtlas',
  description:
    'How a hypothesis about SAT says edit distance cannot beat n². Williams’s split-and-list reduction from SAT to Orthogonal Vectors, the quadratic edit distance table, and the web of hypotheses — SETH, 3SUM and APSP — behind conditional lower bounds for problems already in P.',
};

export default function FineGrainedComplexityPage() {
  return (
    <ComplexityPageLayout slug="fine-grained-complexity">
      <PageHeader title="Fine-Grained Complexity" theme="fuchsia">
        <p>
          Complexity theory usually asks “polynomial or not?” Fine-grained complexity asks which polynomial: is n² really
          the best possible for edit distance, or n³ for shortest paths? Assuming SETH and a few other hypotheses,
          researchers have shown that many textbook algorithms are optimal — conditionally.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Split and List"
          theme="fuchsia"
          description={
            <p>
              Hover over the grid: each cell pairs half an assignment with the other half, and it turns green exactly
              when the two clause vectors are orthogonal. Press “Check every pair” and count the green cells against the
              satisfying assignments.
            </p>
          }
        />
        <SplitAndList />
        <DeepDive title="From SAT to Orthogonal Vectors" accentColor="fuchsia">
          <p>
            In 2005 Ryan Williams found a way to turn a CNF formula into a problem about vectors. Split the n variables
            into two halves. For each of the 2<sup>n/2</sup> assignments α to the first half, write down an m-bit vector
            u<sub>α</sub> with a 1 in position j when α leaves clause j unsatisfied; do the same for the second half. A
            full assignment α ∪ β satisfies the formula exactly when no clause is missed by both halves — when
            u<sub>α</sub> · v<sub>β</sub> = 0. Satisfiability has become Orthogonal Vectors (OV): given N vectors on
            each side, is some pair orthogonal?
          </p>
          <p>
            Here N = 2<sup>n/2</sup> and the trivial algorithm checks N² = 2ⁿ pairs, no better than brute force. But an
            OV algorithm running in N<sup>2−ε</sup> time would solve SAT in about 2<sup>(1−ε/2)n</sup> time, for every
            clause width k. That is exactly what the Strong Exponential Time Hypothesis forbids. The dimension matters:
            after the sparsification lemma of Impagliazzo, Paturi and Zane, m can be taken to be O(n), so the vectors
            have dimension d = O(log N).
          </p>
          <p>
            The <strong>OV hypothesis</strong> says there is no N<sup>2−ε</sup> · poly(d) algorithm once d grows faster
            than log N. Williams’s reduction proves that SETH implies it. The converse is not known, so OV could stay
            hard even if SETH failed. The best algorithm known, by Abboud, Williams and Yu (2015), handles dimension
            d = c log N in time N<sup>2 − 1/O(log c)</sup>: a little below quadratic, but with a saving that shrinks as
            c grows, so not N<sup>2−ε</sup> for any fixed ε.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Edit Distance Table"
          theme="fuchsia"
          description={
            <p>
              Press Play and watch each cell take the best of its three neighbours, then follow the traceback to the
              alignment. Switch to random DNA, drag the length up, and see where the cell count lands on the chart.
            </p>
          }
        />
        <EditDistanceTable />
        <DeepDive title="Why n² Might Be the Truth" accentColor="fuchsia">
          <p>
            Edit distance is the fewest insertions, deletions and substitutions turning one string into another;
            Vladimir Levenshtein defined it in 1966. The table method shown here was published by Robert Wagner and
            Michael Fischer in 1974: (n + 1)(m + 1) cells, each a constant amount of work, so O(n²) time for two strings
            of length n. In 1980 William Masek and Mike Paterson used the “Four Russians” trick of precomputing small
            blocks to reach O(n²/log² n). Nothing essentially faster has been found since — only that log factor.
          </p>
          <p>
            In 2015 Arturs Backurs and Piotr Indyk explained why (STOC 2015; SIAM Journal on Computing, 2018): an
            O(n<sup>2−ε</sup>) algorithm for edit distance, for any ε &gt; 0, would refute SETH. Their reduction builds,
            from an OV instance, two strings whose edit distance reveals whether an orthogonal pair exists. The same year
            Abboud, Backurs and Vassilevska Williams, and independently Bringmann and Künnemann, proved the same for the
            longest common subsequence. The chart shows what is at stake: two 3-billion-letter genomes would need about
            9 × 10¹⁸ cells.
          </p>
          <p>
            That is why practical tools such as BLAST use heuristics, approximations, or restrictions such as a
            bounded number of edits, rather than the exact quadratic table. The lower bound says which way to look:
            exact edit distance on arbitrary long strings cannot get dramatically faster unless the Orthogonal Vectors
            hypothesis fails. SETH implies that hypothesis but is not needed for it, so the lower bound does not fall with SETH; we found no refutation of it as of {VERIFIED_ON}.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Three Hypotheses, One Web"
          theme="fuchsia"
          description={
            <p>
              Click a hypothesis to light up the problems it holds down, then click a problem for its card. Toggle
              “Assume SETH false” and watch which lower bounds disappear — and that no running time changes.
            </p>
          }
        />
        <HypothesisWeb />
        <DeepDive title="The Fine-Grained Landscape" accentColor="fuchsia">
          <p>
            Three hypotheses carry most of the field. SETH concerns k-SAT. The <strong>3SUM hypothesis</strong> says that
            deciding whether three of n integers sum to zero needs n<sup>2−o(1)</sup> time; Gajentaan and Overmars (1995)
            showed many geometric problems, such as finding three collinear points, are at least as hard. The best 3SUM
            algorithm, by Grønlund and Pettie (2014), saves only a factor of about (log n / log log n)<sup>2/3</sup>. The{' '}
            <strong>APSP hypothesis</strong> says all-pairs shortest paths with integer weights needs n<sup>3−o(1)</sup>{' '}
            time. Ryan Williams’s 2014 algorithm runs in n³ / 2<sup>Ω(√log n)</sup> — faster than n³ / logᶜ n for
            every c, yet not n<sup>3−ε</sup>. Vassilevska Williams and Williams (2010) showed that APSP, min-plus
            product, negative triangle and replacement paths are subcubically equivalent: a truly subcubic algorithm for
            one gives one for all. None of the three hypotheses is known to imply another. In October 2026 a preprint by
            Alman and Vassilevska Williams (arXiv:2610.06783), not yet peer reviewed but accompanied by a Lean formalisation, claimed algorithms running in about
            n<sup>1.9992</sup> time for 3SUM and n<sup>2.9995</sup> for APSP, which would refute both hypotheses.
          </p>
          <p>
            Virginia Vassilevska Williams’s survey for the 2018 International Congress of Mathematicians, “On some
            fine-grained questions in algorithms and complexity”, maps the field in detail. One caveat runs through all
            of it: these are worst-case statements. A conditional lower bound says no algorithm is fast on every input;
            it says nothing about the inputs that occur in practice, which may be far easier.
          </p>
          <p>
            In October 2026 two AI labs, OpenAI and Anthropic, posted algorithms, with Lean proofs, that count the solutions
            of a k-CNF formula in about 2<sup>O(n log log n / √log n)</sup>{' '}
            time. Totó Busnello and Carlos Toledo each re-ran both Lean proofs; neither paper is refereed yet. If they stand, SETH is false, along
            with ETH, and the SETH-based lower bounds lose that foundation. Most of them, though, are really proved from the OV hypothesis,
            which SETH implies but which is not known to fall with it — the toggle in the demo models this. No algorithm
            in the web gets faster either way. The shape of the saving resembles Williams’s n³ / 2
            <sup>Ω(√log n)</sup> for APSP, though that is a resemblance of form only. See also{' '}
            <ModuleLink href="/computational-complexity/a-claimed-refutation" className="text-module underline">
              The Case Against ETH
            </ModuleLink>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="fuchsia">
        <ul className="space-y-2 text-sm">
          <li>Fine-grained complexity asks which polynomial a problem needs, not just whether it is polynomial.</li>
          <li>Split and list turns SAT into Orthogonal Vectors: an orthogonal pair is a satisfying assignment.</li>
          <li>If the OV hypothesis holds, edit distance and LCS have no truly subquadratic algorithm: the table method is essentially optimal. SETH, which implies it, is contradicted by Lean proofs of October 2026 that are re-checked but not yet refereed.</li>
          <li>SETH, 3SUM and APSP each hold down their own family of problems and are not known to imply one another.</li>
        </ul>
      </SummaryCard>
    </ComplexityPageLayout>
  );
}
