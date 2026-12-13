import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ProofTechniquesPageLayout } from '@/components/ProofTechniques/ProofTechniquesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, Theorem, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { CantorDiagonal } from '@/components/ProofTechniques/DiagonalArguments/CantorDiagonal';
import { PowerSetDiagonal } from '@/components/ProofTechniques/DiagonalArguments/PowerSetDiagonal';
import { HaltingTable } from '@/components/ProofTechniques/DiagonalArguments/HaltingTable';

export const metadata: Metadata = {
  title: 'Diagonal Arguments | Proof Techniques | MathAtlas',
  description:
    'Cantor’s diagonal on a list you edit, with the 0.4999… = 0.5 trap; Cantor’s theorem on a finite set checked over every map; Russell’s paradox; and Turing’s halting problem as one diagonal argument.',
};

const LINK = 'text-module hover:underline';

export default function DiagonalArgumentsPage() {
  return (
    <ProofTechniquesPageLayout slug="diagonal-arguments">
      <PageHeader title="Diagonal Arguments" theme="teal">
        <p>
          Lay out a table: rows are the things in some list, columns are questions, and each cell answers question j about row i. Now build a new row by going down the diagonal and
          answering the opposite of row i at question i. The new row disagrees with every row somewhere, so it is not in the table. That single move proves that the real numbers cannot
          be listed, that every set has more subsets than elements, that naive set theory is inconsistent, and that no program can decide whether programs halt.
        </p>
      </PageHeader>

      <Theorem kind="Template">
        Suppose a list r₁, r₂, r₃, … contains every object of some kind. Define d by making d differ from r<sub>n</sub> at place n, for every n. Then d is an object of that kind not on
        the list, a contradiction.
      </Theorem>

      <section className="space-y-4">
        <SectionHeader
          title="Cantor’s Diagonal"
          theme="teal"
          description={
            <p>
              Here is a list of expansions; click any digit to change it. The yellow cells are the diagonal, and the amber row D changes each of them by a fixed rule. Press “Add D to the
              list” and a new D appears. The 0.4999… list shows why the rule for decimals has to avoid the digits 0 and 9.
            </p>
          }
        />
        <ClientOnly minHeight={620}>
          <CantorDiagonal />
        </ClientOnly>
        <TheoremProof name="Cantor, 1891" statement={<>The set of infinite sequences of 0s and 1s cannot be listed as s₁, s₂, s₃, … .</>}>
          <p>
            Suppose s₁, s₂, s₃, … is a list of such sequences, and write s<sub>n</sub>(m) for the m-th term of s<sub>n</sub>. Define a sequence d by
          </p>
          <Formula>
            d(n) = 1 − s<sub>n</sub>(n) for every n ≥ 1.
          </Formula>
          <p>
            Then d is a sequence of 0s and 1s, and for each n it differs from s<sub>n</sub> at the n-th term, so d ≠ s<sub>n</sub>. Hence d is not on the list. Since the list was
            arbitrary, no list contains every sequence.
          </p>
        </TheoremProof>
        <DeepDive title="1874, 1891, and the trouble with decimals" accentColor="teal">
          <p>
            Georg Cantor first proved that the real numbers cannot be listed in 1874, in a paper whose stated subject was that the algebraic numbers can be listed. That proof used nested
            intervals, not a diagonal. The diagonal argument came in 1891, in “Über eine elementare Frage der Mannigfaltigkeitslehre” (Jahresbericht der Deutschen
            Mathematiker-Vereinigung). Cantor worked with sequences of two letters, m and w, rather than digits, and in the same paper he applied the idea to show that the functions from
            a set to {'{'}0, 1{'}'} always outnumber its elements: Cantor’s theorem, run in “More Subsets than Elements” on this page.
          </p>
          <p>
            To apply the argument to real numbers, list them by decimal expansions. The danger is that one number can have two expansions, 0.4999… = 0.5000…, so a D that differs from
            every row digit by digit might still equal one of them as a number. The demo’s rule takes care of this: D uses only the digits 4 and 5, and a number with two expansions has one
            ending in 0s and one ending in 9s. With the rule 9 − d you can build a list where D lands exactly on a listed number in disguise, and the proof fails. In binary the same thing
            happens with 0.0111… = 0.1000…, which is why the binary version is stated for sequences.
          </p>
          <p>
            For the consequences, the countable and uncountable infinities and the continuum hypothesis, see{' '}
            <ModuleLink href="/set-theory/uncountable-sets">Set Theory: Uncountable Sets</ModuleLink>.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="More Subsets than Elements"
          theme="teal"
          description={
            <p>
              Define a function f from a small set A to its subsets by clicking the grid: row x lists the members of f(x). The amber row is D = {'{'}x : x ∉ f(x){'}'}, the diagonal
              flipped. Try to put D into the image with the buttons, and watch it move. Read the same grid as sets and their members and it becomes Russell’s paradox.
            </p>
          }
        />
        <ClientOnly minHeight={640}>
          <PowerSetDiagonal />
        </ClientOnly>
        <TheoremProof name="Cantor’s theorem" statement={<>For every set A, no function f : A → 𝒫(A) is onto. So 𝒫(A) is strictly larger than A.</>}>
          <p>Let f : A → 𝒫(A) be any function, and let</p>
          <Formula>D = {'{'}x ∈ A : x ∉ f(x){'}'}.</Formula>
          <p>
            D is a subset of A. Suppose D = f(a) for some a ∈ A. If a ∈ D, then by the definition of D, a ∉ f(a) = D. If a ∉ D, then a ∉ f(a), so by definition a ∈ D. Both cases are
            impossible, so D is not f(a) for any a, and f is not onto. Since x ↦ {'{'}x{'}'} is one-to-one from A into 𝒫(A), 𝒫(A) is at least as large as A, and so strictly larger.
          </p>
        </TheoremProof>
        <DeepDive title="Russell’s paradox, and one theorem behind them all" accentColor="teal">
          <p>
            Take A to be “all sets” and f(x) = x. Then D is Russell’s set R = {'{'}x : x ∉ x{'}'}, and asking whether R ∈ R gives R ∈ R exactly when R ∉ R. Bertrand Russell found the
            contradiction in 1901 and wrote to Gottlob Frege about it in June 1902, as the second volume of Frege’s Grundgesetze der Arithmetik went to press; Frege’s system allowed
            any property to define a set, and it was inconsistent. The cure in Zermelo’s 1908 axioms is that a property only carves a subset out of a set that already exists, so R is
            never formed. See <ModuleLink href="/set-theory/axiomatic-set-theory">Set Theory: Axiomatic Set Theory</ModuleLink>.
          </p>
          <p>
            The finite check in the demo is honest but limited: for |A| = 4 it confirms all 65,536 maps, and for |A| = 5 all 33,554,432, but the proof covers every set, infinite ones
            included, by one line of reasoning. Applied repeatedly it gives an endless ladder of infinities, ℕ, 𝒫(ℕ), 𝒫(𝒫(ℕ)), … . In 1969 F. William Lawvere showed that the
            arguments of Cantor, Russell, Gödel and Tarski are instances of a single fixed-point theorem in category theory (“Diagonal arguments and cartesian closed
            categories”), and Turing’s halting argument fits the same pattern.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="The Halting Problem"
          theme="teal"
          description={
            <p>
              Rows are six small programs, columns are inputs, and each cell is what a would-be halting decider claims: H for halts, L for loops. Change any claim. The amber program D
              does the opposite of the table on the diagonal, so it is not any program in the table. Then ask the decider about D itself.
            </p>
          }
        />
        <ClientOnly minHeight={680}>
          <HaltingTable />
        </ClientOnly>
        <TheoremProof name="Turing, 1936" statement={<>There is no program H that, given any program P and input x, always stops and correctly answers whether P halts on x.</>}>
          <p>Suppose such an H exists. Build the program D which, on input P (a program), runs H on the pair (P, P) and then:</p>
          <Formula>if H says “P halts on P”, loop forever; if H says “P loops on P”, halt.</Formula>
          <p>
            D is a program, so we may run it on itself. If D halts on D, then H said “D loops on D”, so H was wrong. If D loops on D, then H said “D halts on D”, so H was wrong again.
            Either way H gives a wrong answer on the input (D, D), contradicting the assumption. So no such H exists.
          </p>
        </TheoremProof>
        <DeepDive title="Turing’s paper, and diagonals in complexity" accentColor="teal">
          <p>
            Alan Turing’s “On Computable Numbers, with an Application to the Entscheidungsproblem” (Proceedings of the London Mathematical Society, 1936) defined his machines and showed
            that no machine can decide, for every machine, a property of its behaviour. His own formulation asked whether a machine is “circle-free”, printing infinitely many digits; the
            name “halting problem” and the version above came later. Alonzo Church reached the same negative answer to Hilbert’s Entscheidungsproblem the same year with the λ-calculus.
            The table in the demo is exactly Cantor’s, with programs as rows and the diagonal flipped; the program D plays the part of the missing sequence. Kurt Gödel’s 1931
            incompleteness proof builds a sentence that says of itself that it is unprovable, another diagonal construction; see{' '}
            <ModuleLink href="/logic/incompleteness">Logic: Gödel &amp; Incompleteness</ModuleLink>.
          </p>
          <p>
            Program P₅ in the table halts exactly when it finds an even number from its starting point on that is not a sum of two primes. A halting decider would settle Goldbach’s
            conjecture by answering one question about it, which is one way to see that such a decider would be too good to exist.
          </p>
          <p>
            Diagonalisation also proves that more time lets machines decide strictly more (the time hierarchy theorem of Hartmanis and Stearns, 1965); see{' '}
            <ModuleLink href="/p-versus-np/what-is-a-computation">P versus NP: What Is a Computation?</ModuleLink>, where the diagonal is run on Turing machines, and{' '}
            <ModuleLink href="/computational-complexity/p-versus-np">Computational Complexity: P versus NP</ModuleLink>. But it cannot settle P versus NP on its own: in 1975 Baker,
            Gill and Solovay built oracles relative to which P = NP and others relative to which P ≠ NP, and diagonal arguments work equally well relative to any oracle. See{' '}
            <ModuleLink href="/p-versus-np/the-barriers">P versus NP: The Barriers</ModuleLink>.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>A diagonal argument builds an object that differs from the n-th item of a list at place n, so it is on no list: the list was never complete.</li>
          <li>Cantor’s 1891 diagonal shows the binary sequences, and so the real numbers, cannot be listed; for decimals the new digits must avoid 0 and 9.</li>
          <li>Cantor’s theorem: no map from A onto its subsets exists, because {'{'}x : x ∉ f(x){'}'} is always missed. With A the collection of all sets, it is Russell’s paradox.</li>
          <li>Turing’s halting theorem is the same table with programs as rows: a halting decider would build a program that does the opposite of its own prediction.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/proof-techniques/proof-by-contradiction" className={LINK}>
            Proof by Contradiction
          </Link>{' '}
          for the shape these proofs share, <ModuleLink href="/set-theory">Set Theory</ModuleLink> for sizes of infinity, <ModuleLink href="/logic">Logic</ModuleLink> for Gödel’s
          theorem, and <ModuleLink href="/computational-complexity">Computational Complexity</ModuleLink> and <ModuleLink href="/p-versus-np">P versus NP</ModuleLink> for diagonals in
          the theory of computation.
        </p>
      </SummaryCard>
    </ProofTechniquesPageLayout>
  );
}
