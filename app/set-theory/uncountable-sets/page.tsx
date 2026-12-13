import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { SetTheoryPageLayout } from '@/components/SetTheory/SetTheoryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { DiagonaliseAnyList } from '@/components/SetTheory/Uncountable/DiagonaliseAnyList';
import { NoSetMapsOntoSubsets } from '@/components/SetTheory/Uncountable/NoSetMapsOntoSubsets';
import { AsManyPoints } from '@/components/SetTheory/Uncountable/AsManyPoints';

export const metadata: Metadata = {
  title: 'Uncountable Sets | Set Theory | MathAtlas',
  description:
    'Run Cantor’s diagonal on any list of sequences and watch it build one the list missed, see why no set maps onto its own subsets, and stretch an interval over the whole real line.',
};

const LINK = 'text-primary underline underline-offset-2';
const L = '{';
const R = '}';

export default function UncountableSetsPage() {
  return (
    <SetTheoryPageLayout slug="uncountable-sets">
      <PageHeader title="Uncountable Sets" theme="blue">
        <p>
          Some infinite sets cannot be listed. Hand over any list of infinite sequences and one simple move, changing the n-th digit of the n-th row, builds a
          sequence the list has missed. The same move shows that every set has more subsets than elements, so there is no largest infinity.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Diagonalise Any List"
          theme="blue"
          description={
            <p>
              Pick a list, or edit any digit to make your own, and press Play: the diagonal builds a new row that differs from every row. Add it to the list and run
              again; the list never catches up.
            </p>
          }
        />
        <DiagonaliseAnyList />
        <DeepDive title="The diagonal argument, and the trouble with 0.999…" accentColor="blue">
          <p>
            <strong>Theorem.</strong> The set of infinite binary sequences is uncountable. <em>Proof.</em> Suppose s<sub>1</sub>, s<sub>2</sub>, s<sub>3</sub>, … is
            any list of binary sequences, and write s<sub>n</sub>(k) for the k-th digit of the n-th. Define a new sequence t by t(n) = 1 − s<sub>n</sub>(n): it
            reads the diagonal and changes every digit. For each n, t and s<sub>n</sub> disagree at digit n, so t ≠ s<sub>n</sub>. So t appears nowhere in the list, the
            list was not complete, and since the list was arbitrary, no list is complete. Notice what the proof does <em>not</em> say: it does not claim the list is
            badly made. It takes the list as given, whatever it is, and produces a counterexample from it. Adding t to the list only produces a new list, which has
            its own diagonal.
          </p>
          <p>
            <strong>Decimals.</strong> To show the real numbers in (0, 1) are uncountable, run the same move on their decimal expansions. There is one trap: some
            numbers have two expansions, 0.4999… = 0.5000…, so a new expansion that differs from row n in one digit might still be the same <em>number</em> as row n.
            The fix used in the demo is to write only 4s and 5s (5 in place of any digit other than 5, and 4 in place of a 5). A number has two decimal expansions
            only if one of them ends in endless 0s and the other in endless 9s, so an expansion made of 4s and 5s is the only expansion of its number; it differs
            from row n’s expansion, so it is a different number from row n’s, whichever expansion row n was written in.
          </p>
          <p>
            <strong>History.</strong> Georg Cantor’s first proof that the real numbers cannot be listed, published in 1874, did not use a diagonal: given a list, it
            builds nested intervals that avoid the listed numbers one after another, and a point common to all of them is missing from the list. The diagonal
            argument came in 1891, in a short paper titled “Über eine elementare Frage der Mannigfaltigkeitslehre” (On an elementary question of the theory of
            manifolds). Its virtue is that it uses nothing about the real numbers at all: only sequences and the ability to change a digit, which is why the same move
            turns up across logic and computer science.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="No Set Maps onto Its Subsets"
          theme="blue"
          description={
            <p>
              Choose f(x), a subset of A, for each element x, and watch D = {L}x ∈ A : x ∉ f(x){R} built one element at a time. Try to aim an arrow at D: D changes
              and is missed again.
            </p>
          }
        />
        <NoSetMapsOntoSubsets />
        <DeepDive title="Cantor’s theorem, the hierarchy of infinities, Russell and Turing" accentColor="blue">
          <p>
            <strong>Cantor’s theorem.</strong> For every set A, no function f : A → P(A) is onto, so |A| &lt; |P(A)|. <em>Proof.</em> Let D = {L}x ∈ A : x ∉ f(x)
            {R}, a subset of A. Suppose D = f(a) for some a ∈ A. If a ∈ D, then by the definition of D, a ∉ f(a) = D; if a ∉ D, then a ∉ f(a), so by the definition of
            D, a ∈ D. Both cases are impossible, so D is not f(a) for any a. On the other hand x ↦ {L}x{R} is one to one from A into P(A), so P(A) is at least as big
            as A, and strictly bigger. The proof is the diagonal argument in other clothes: list A down the side and across the top, mark row x, column y when y ∈
            f(x), and D is the diagonal with every mark reversed. For a finite set the theorem also follows from 2<sup>n</sup> &gt; n, but the proof counts nothing,
            so it works for infinite sets just as well.
          </p>
          <p>
            <strong>No largest infinity.</strong> Applying the theorem again and again gives |ℕ| &lt; |P(ℕ)| &lt; |P(P(ℕ))| &lt; …, an endless ladder of ever larger
            infinite sets. A binary sequence is the same thing as a subset of ℕ (digit n is 1 when n belongs), so the first demo was this theorem for A = ℕ.
          </p>
          <p>
            <strong>Russell’s paradox.</strong> If there were a set V of all sets, then every subset of V would be a member of V, so x ↦ x would map V onto P(V),
            which Cantor’s theorem forbids. Feed that map into the proof and D becomes {L}x ∈ V : x ∉ x{R}, the set of all sets that are not members of themselves:
            Russell’s paradox, which Bertrand Russell came upon while studying this very proof. See also{' '}
            <Link href="/set-theory/axiomatic-set-theory" className={LINK}>
              Axiomatic Set Theory
            </Link>
            .
          </p>
          <p>
            <strong>The halting problem.</strong> In 1936 Alan Turing proved that no program can decide, for every program and input, whether it eventually halts.
            The proof lists all programs and builds a “diagonal” program that, on input n, does the opposite of what program n does on input n; no program on the list
            can be it. See also{' '}
            <Link href="/p-versus-np/what-is-a-computation" className={LINK}>
              P versus NP: What Is a Computation?
            </Link>
            , which runs a diagonal machine, and{' '}
            <ModuleLink href="/proof-techniques/diagonal-arguments" className={LINK}>
              Proof Techniques: Diagonal Arguments
            </ModuleLink>
            , which puts Cantor, Russell and Turing side by side.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="As Many Points As…"
          theme="blue"
          description={
            <p>
              Drag a point along (0, 1) and watch its image run off along the whole line; shift 0, ½, ⅓, … one place to free a point; and flip binary digits to see
              one sequence as a subset and a point. The last tab counts every possible description.
            </p>
          }
        />
        <AsManyPoints />
        <DeepDive title="The size of the line, transcendental numbers, and numbers no one can name" accentColor="blue">
          <p>
            <strong>|ℝ| = |(0, 1)| = |P(ℕ)| = 2<sup>ℵ₀</sup>.</strong> The tangent map x ↦ tan(π(x − ½)) is a bijection from (0, 1) onto ℝ, with inverse y ↦ ½ +
            arctan(y)/π. The hotel shift 0 ↦ ½, 1/n ↦ 1/(n + 1) (and every other point fixed) is a bijection from [0, 1) onto (0, 1). To compare [0, 1) with binary
            sequences: writing a point in binary, choosing the expansion that does not end in endless 1s, is one to one from [0, 1) into the sequences; and reading a
            binary sequence as a <em>decimal</em> 0.b<sub>0</sub>b<sub>1</sub>b<sub>2</sub>… made of 0s and 1s is one to one from the sequences into [0, 1), since such
            an expansion never ends in 9s. One-to-one maps both ways are enough: the Schröder–Bernstein theorem turns them into a bijection. The cardinality of P(ℕ)
            is written 2<sup>ℵ₀</sup>, because a subset of ℕ is a function from ℕ to a 2-element set. See also{' '}
            <Link href="/set-theory/schroder-bernstein" className={LINK}>
              Schröder–Bernstein
            </Link>
            .
          </p>
          <p>
            <strong>Transcendental numbers.</strong> A real number is algebraic when it is a root of a polynomial with integer coefficients, such as √2. Cantor showed
            in 1874 that the algebraic numbers can be listed, while the reals cannot; so some real numbers are not algebraic, and in fact almost all are not. Joseph
            Liouville had already found explicit transcendental numbers in 1844, by showing that numbers which are approximated by fractions too well cannot be
            algebraic. Cantor’s argument proves existence without naming a single example.
          </p>
          <p>
            <strong>Numbers no one can name.</strong> A computer program is a finite string, so there are countably many programs; Turing’s 1936 paper defined the
            computable numbers, those whose digits some program prints one after another, and they are therefore countable. Most real numbers are not computable. More
            generally, fix any language with a finite (or countable) alphabet: there are countably many finite descriptions, each singles out at most one number, and
            so most real numbers cannot be singled out by any finite description in that language. The last tab shows what “most” means here: a list of numbers can be
            covered by intervals of total length as small as you like, so a point chosen at random from [0, 1] lands on a nameable number with probability 0. See also{' '}
            <Link href="/measure-theory/cantor-set" className={LINK}>
              Measure Theory: the Cantor set
            </Link>
            , an uncountable set that also has length 0.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="list-disc space-y-2 pl-5">
          <li>Changing the n-th digit of the n-th row builds a sequence missing from any list, so the binary sequences and the reals are uncountable.</li>
          <li>For any set A, the set D = {L}x ∈ A : x ∉ f(x){R} is missed by every f : A → P(A), so |A| &lt; |P(A)| and there is no largest infinity.</li>
          <li>The interval (0, 1), the line ℝ, the subsets of ℕ and the binary sequences all have the same size, 2<sup>ℵ₀</sup>.</li>
          <li>There are only countably many finite descriptions, so almost every real number can never be named or computed.</li>
        </ul>
      </SummaryCard>
    </SetTheoryPageLayout>
  );
}
