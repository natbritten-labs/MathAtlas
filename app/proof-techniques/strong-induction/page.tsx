import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ProofTechniquesPageLayout } from '@/components/ProofTechniques/ProofTechniquesPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { ZeckendorfDemo } from '@/components/ProofTechniques/StrongInduction/ZeckendorfDemo';
import { TrominoTiling } from '@/components/ProofTechniques/StrongInduction/TrominoTiling';
import { StructuralTree } from '@/components/ProofTechniques/StrongInduction/StructuralTree';

export const metadata: Metadata = {
  title: 'Strong and Structural Induction | Proof Techniques | MathAtlas',
  description:
    'Zeckendorf representations computed for numbers of any size with the strong-induction proof run on them, Golomb’s tromino tilings built by the recursive proof on a board you choose, and structural induction on binary trees and bracket strings you build.',
};

const LINK = 'text-module hover:underline';

export default function StrongInductionPage() {
  return (
    <ProofTechniquesPageLayout slug="strong-induction">
      <PageHeader title="Strong and Structural Induction" theme="teal">
        <p>
          Ordinary induction passes truth from k to k + 1. <strong>Strong induction</strong> lets the step use every earlier case at once: to prove P(n), assume P(m) for
          every m &lt; n. That fits problems where a number breaks into pieces that are smaller but not one smaller. <strong>Structural induction</strong> does the same for
          objects built by rules, such as trees, bracket strings and formulas: prove the claim for the simplest objects, and show each rule preserves it. Each demo below runs
          a proof of this kind as a program, because a recursive program and an inductive proof have the same shape.
        </p>
      </PageHeader>

      <section className="space-y-4">
        <SectionHeader
          title="Zeckendorf Representations"
          theme="teal"
          description={
            <p>
              Every positive whole number is a sum of Fibonacci numbers 1, 2, 3, 5, 8, 13, …, using no two that are neighbours in the sequence, and in only one way. Type any
              number, even hundreds of digits long. The page runs the strong-induction proof on it, and lists every way of writing it as a sum of distinct Fibonacci numbers,
              so you can see the uniqueness.
            </p>
          }
        />
        <ClientOnly minHeight={720}>
          <ZeckendorfDemo />
        </ClientOnly>
        <TheoremProof
          kind="Theorem"
          name="Zeckendorf"
          statement={
            <>
              Every whole number n ≥ 1 is a sum of distinct Fibonacci numbers F<sub>j</sub> (j ≥ 2), no two with consecutive indices, and this representation is unique.
            </>
          }
        >
          <p>
            <em>Existence</em>, by strong induction on n. Suppose every m with 1 ≤ m &lt; n has such a representation. Let F<sub>j</sub> be the largest Fibonacci number with
            F<sub>j</sub> ≤ n. If n = F<sub>j</sub> we are done. Otherwise let m = n − F<sub>j</sub>, so 1 ≤ m &lt; n. Since n &lt; F<sub>j+1</sub>,
          </p>
          <Formula>
            m = n − F<sub>j</sub> &lt; F<sub>j+1</sub> − F<sub>j</sub> = F<sub>j−1</sub>,
          </Formula>
          <p>
            so the representation of m, which exists by hypothesis, uses only Fibonacci numbers below F<sub>j−1</sub>, that is indices at most j − 2. Adding F<sub>j</sub>{' '}
            gives a representation of n with no two consecutive indices.
          </p>
          <p>
            <em>Uniqueness.</em> First a lemma, by induction on j: any sum of distinct, non-consecutive F<sub>i</sub> with largest index j is less than F<sub>j+1</sub>. For
            j = 2 and j = 3 the sum is at most F<sub>j</sub> &lt; F<sub>j+1</sub>. For larger j the rest of the sum has largest index at most j − 2, so it is less than F
            <sub>j−1</sub>, and the total is less than F<sub>j</sub> + F<sub>j−1</sub> = F<sub>j+1</sub>. Now suppose two different representations give the same n. Remove
            the terms they share; they still have equal sums, and at least one side is non-empty. Say the largest remaining term is F<sub>j</sub>, on the first side. Every
            term on the second side is a different Fibonacci number below F<sub>j</sub>, so its largest index is at most j − 1 and by the lemma its sum is less than F
            <sub>j</sub>, which is at most the first side’s sum. The sums differ, a contradiction.
          </p>
        </TheoremProof>
        <DeepDive title="Strong induction is no stronger" accentColor="teal">
          <p>
            Strong induction proves nothing ordinary induction cannot. To prove P(n) for all n by strong induction is to prove Q(n) by ordinary induction, where Q(n) says
            “P(m) holds for every m ≤ n”. The strong hypothesis is just the ordinary hypothesis for Q. So the two differ in convenience, not power: strong induction saves
            writing the conjunction out.
          </p>
          <p>
            Strong induction often needs no separate base case, because for the least n the hypothesis “P(m) for all smaller m” is vacuous and the step must prove P(n)
            outright. In the Zeckendorf proof, n = 1 is F<sub>2</sub> itself, handled by the case n = F<sub>j</sub>. Where a step reaches back a fixed distance, as in
            proofs about Fibonacci numbers that use both F<sub>k−1</sub> and F<sub>k−2</sub>, it needs as many base cases as it reaches back.
          </p>
          <p>
            The theorem is named after Édouard Zeckendorf, a Belgian amateur mathematician who published it in 1972, though he is reported to have had a proof by 1939. Gerrit
            Lekkerkerker had published it in 1952, in Dutch in the journal <em>Simon Stevin</em>. The representation gives a number system: writing 1 for each Fibonacci number
            used gives words with no two adjacent 1s, which is how the boxes above are drawn. For more on Fibonacci numbers see{' '}
            <ModuleLink href="/number-theory">Number Theory</ModuleLink>.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Tromino Tilings"
          theme="teal"
          description={
            <p>
              Can a 2ⁿ × 2ⁿ board with one square removed always be covered by L-shaped pieces of three squares? Click a square to remove it, then run the proof one level at
              a time. Each level is one inductive step, and the tiling is what the proof builds.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <TrominoTiling />
        </ClientOnly>
        <DeepDive title="Golomb’s theorem, and recursion as induction" accentColor="teal">
          <p>
            Solomon Golomb proved the theorem in “Checker boards and polyominoes” (<em>American Mathematical Monthly</em> 61, 1954), the article that brought the word
            polyomino into print. The proof is by induction on n. For n = 1 the board is 2 × 2 minus a square, which is a tromino. For the step, cut a 2ⁿ × 2ⁿ board into four
            quarters; the missing square lies in one of them. Place a tromino at the centre covering one square of each of the other three quarters. Now each quarter is a 2
            <sup>n−1</sup> × 2<sup>n−1</sup> board with one square missing, and the hypothesis tiles it.
          </p>
          <p>
            Read as an algorithm, this proof is a recursive procedure: to tile a board, place the centre tromino and tile the four quarters. The base case is where the
            recursion stops, and the inductive step is the recursive call. Proving that a recursive program is correct is an induction on the size of its input, with the
            claim for smaller inputs justifying each recursive call; see <ModuleLink href="/algorithms/recurrences">Algorithms: Recurrences</ModuleLink> for counting how
            much work such programs do.
          </p>
          <p>
            Other sizes need more care. An n × n board missing one square has n² − 1 squares, which is a multiple of 3 exactly when 3 does not divide n, so that is
            necessary. I-Ping Chu and Richard Johnsonbaugh (<em>Mathematics Magazine</em>, 1986) extended Golomb’s theorem to square boards whose side is not a power of 2,
            where the quarters no longer split evenly and a different induction is needed. The condition is not sufficient on its own: on a 5 × 5 board a search over all
            25 positions of the missing square finds only 9 from which the rest can be tiled.
          </p>
        </DeepDive>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Structural Induction on Trees"
          theme="teal"
          description={
            <p>
              A full binary tree is a single leaf, or a node with two full binary trees below it. Build one by clicking: leaves grow, nodes are pruned. The count of leaves
              always exceeds the count of internal nodes by one. Switch to inspecting and click a node to see the inductive step computed on its subtree.
            </p>
          }
        />
        <ClientOnly minHeight={760}>
          <StructuralTree />
        </ClientOnly>
        <TheoremProof kind="Theorem" statement={<>Every full binary tree has exactly one more leaf than it has internal nodes.</>}>
          <p>
            By structural induction on the tree t. <em>Base case:</em> t is a single leaf, with 1 leaf and 0 internal nodes, and 1 = 0 + 1.
          </p>
          <p>
            <em>Inductive step:</em> t is a node with subtrees t<sub>1</sub> and t<sub>2</sub>, and the claim holds for both: leaves(t<sub>i</sub>) = internal(t<sub>i</sub>) +
            1. The leaves of t are the leaves of t<sub>1</sub> and t<sub>2</sub>, and its internal nodes are theirs plus the root, so
          </p>
          <Formula>
            leaves(t) = internal(t<sub>1</sub>) + 1 + internal(t<sub>2</sub>) + 1 = internal(t) + 1.
          </Formula>
          <p>Every full binary tree is built from leaves by finitely many such steps, so the claim holds for all of them.</p>
        </TheoremProof>
        <DeepDive title="Induction on anything built by rules" accentColor="teal">
          <p>
            Structural induction works for any set defined by base objects and construction rules: show the base objects have the property, and that each rule produces an
            object with the property from parts that have it. It is ordinary strong induction on the number of construction steps, since each part is built in fewer steps
            than the whole. The term was popularised in computer science by Rod Burstall’s 1969 paper “Proving properties of programs by structural induction”, and it is
            how properties of formulas are proved in logic: for example, that every propositional formula has as many left brackets as right; see{' '}
            <ModuleLink href="/logic/propositional-logic">Logic: Propositional Logic</ModuleLink>.
          </p>
          <p>
            The bracket strings are the same trees written in a line: a leaf is the empty string, and a node with subtrees t<sub>1</sub> and t<sub>2</sub> is “(” + t
            <sub>1</sub> + “)” + t<sub>2</sub>. Structural induction shows each string is balanced, with one pair per internal node, and the parser shows that every balanced
            string comes from exactly one tree. So both are counted by the Catalan numbers; see{' '}
            <ModuleLink href="/combinatorics/catalan-numbers">Combinatorics: Catalan Numbers</ModuleLink> and{' '}
            <Link href="/proof-techniques/counting-two-ways" className={LINK}>
              Counting Two Ways
            </Link>{' '}
            for the bijections.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>Strong induction assumes P(m) for every m &lt; n to prove P(n). It is equivalent to ordinary induction, and often more convenient.</li>
          <li>Zeckendorf’s theorem: the greedy choice of the largest Fibonacci number is the strong-induction step, and it leaves no room for a neighbouring Fibonacci number.</li>
          <li>Golomb’s tromino tiling is an inductive proof that doubles as a recursive algorithm; the base case is where the recursion stops.</li>
          <li>Structural induction proves a property of everything built by rules, by checking the base objects and each rule.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">
          See also:{' '}
          <Link href="/proof-techniques/mathematical-induction" className={LINK}>
            Mathematical Induction
          </Link>{' '}
          for the basic form,{' '}
          <Link href="/proof-techniques/well-ordering-principle" className={LINK}>
            The Well-Ordering Principle
          </Link>{' '}
          for the same idea as a least counterexample, and <ModuleLink href="/combinatorics">Combinatorics</ModuleLink> for more objects defined by recursion.
        </p>
      </SummaryCard>
    </ProofTechniquesPageLayout>
  );
}
