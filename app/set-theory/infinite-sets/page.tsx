import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { SetTheoryPageLayout } from '@/components/SetTheory/SetTheoryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { HilbertsHotel } from '@/components/SetTheory/Countable/HilbertsHotel';
import { PairTheGrid } from '@/components/SetTheory/Countable/PairTheGrid';
import { CalkinWilf } from '@/components/SetTheory/Countable/CalkinWilf';

export const metadata: Metadata = {
  title: 'Countable Sets | Set Theory | MathAtlas',
  description:
    'Check new guests into Hilbert’s full hotel, watch Cantor’s pairing walk number every cell of ℕ × ℕ and turn any number back into its pair, and find any fraction’s exact place in the Calkin–Wilf list of the rationals.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function CountableSetsPage() {
  return (
    <SetTheoryPageLayout slug="infinite-sets">
      <PageHeader title="Countable Sets" theme="blue">
        <p>
          For infinite sets, “the same size” still means what it means for finite ones: the two can be paired off exactly, a bijection. With that rule, a full hotel
          has room for infinitely many more guests, the grid of pairs is no bigger than a single line, and every fraction can be put in one list. Run each pairing
          below and watch nothing get missed.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Hilbert’s Hotel"
          theme="blue"
          description={
            <p>
              Every room is taken. Bring one guest, a group, a bus with infinitely many people, or infinitely many buses, and watch everyone move at once until the
              hotel is full again; tap a room to trace its guest’s moves.
            </p>
          }
        />
        <HilbertsHotel />
        <DeepDive title="Countable sets, and a part as big as the whole" accentColor="blue">
          <p>
            <strong>Definitions.</strong> Two sets A and B have the <em>same cardinality</em> when there is a bijection A → B. Write ℕ = {'{'}0, 1, 2, …{'}'}. A set is{' '}
            <em>countably infinite</em> when it has the same cardinality as ℕ, and <em>countable</em> when it is finite or countably infinite. A bijection f : ℕ → A is a
            list a<sub>0</sub> = f(0), a<sub>1</sub> = f(1), … in which every member of A appears exactly once, so “countable” means “can be listed”. Two easy facts do a
            lot of work. Every subset of a countable set is countable: walk the list and keep only the members of the subset, renumbering as you go. And if there is a
            surjection ℕ → A, then A is countable: list f(0), f(1), … and strike out repeats, which is exactly what the fraction grid in the next demo does.
          </p>
          <p>
            <strong>Galileo’s paradox.</strong> In his <em>Two New Sciences</em> of 1638, Galileo Galilei pointed out that the perfect squares 0, 1, 4, 9, … seem far
            fewer than the numbers, since they thin out as you go, yet n ↦ n² pairs every number with its own square and every square with its own root. Galileo
            concluded that words like “equal”, “greater” and “less” do not apply to infinite collections. The hotel makes the same point: n ↦ n + 1 is a bijection from
            ℕ onto ℕ ∖ {'{'}0{'}'}, and n ↦ 2n is a bijection from ℕ onto the even numbers, a proper subset with infinitely many gaps.
          </p>
          <p>
            <strong>Dedekind’s definition.</strong> Richard Dedekind turned the paradox around and made it a definition: a set is <em>infinite</em> when it has the same
            cardinality as one of its proper subsets. A finite set never does, which is the pigeonhole principle: a map from an n-element set into a set with fewer than n
            elements must send two elements to the same place. So for a finite set, “a part is smaller than the whole” is a theorem, and for an infinite one it fails.
            (Showing that every set which is not finite has a countably infinite subset, and so satisfies Dedekind’s definition, needs a little of the axiom of choice.)
            See also{' '}
            <ModuleLink href="/proof-techniques/pigeonhole-principle" className={LINK}>
              Proof Techniques: the pigeonhole principle
            </ModuleLink>
            .
          </p>
          <p>
            <strong>The hotel.</strong> David Hilbert described the hotel in lectures in 1924, and George Gamow made it famous in his book <em>One Two Three… Infinity</em>{' '}
            (1947). Each move in the demo is a bijection. For infinitely many buses, one could send seat s of bus b to room 2<sup>b</sup>3<sup>s</sup>, which is one to one
            because factorisation into primes is unique; but then rooms such as 5, 7 and 10 are never used, and the hotel is no longer full. Cantor’s pairing function
            is one to one <em>and</em> onto, so every room is filled: that is what the empty-room count of 0 checks.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Pair the Grid with a Line"
          theme="blue"
          description={
            <p>
              Play the walk along the diagonals and watch every pair get a number; tap a cell to see the formula, or type a number, however large, to find its pair. Then
              list the integers with a zigzag, and the fractions by walking their grid and skipping repeats.
            </p>
          }
        />
        <PairTheGrid />
        <DeepDive title="Cantor’s pairing function, the Fueter–Pólya theorem, and why ℚ is countable" accentColor="blue">
          <p>
            <strong>Theorem.</strong> π(x, y) = (x + y)(x + y + 1)/2 + y is a bijection from ℕ × ℕ to ℕ. <em>Proof.</em> Write T(w) = w(w + 1)/2 for the w-th
            triangular number, so T(0) = 0 and T(w + 1) = T(w) + (w + 1). The pairs with x + y = w form diagonal w; there are w + 1 of them, one for each y from 0 to w, and
            π gives them the numbers T(w) + y, that is T(w), T(w) + 1, …, T(w) + w = T(w + 1) − 1. So the diagonals receive the consecutive blocks [T(0), T(1)), [T(1),
            T(2)), …, which do not overlap and between them cover every natural number, and inside each block different pairs get different numbers. To invert, find
            the block holding n: w is the largest whole number with T(w) ≤ n, which is ⌊(√(8n + 1) − 1)/2⌋, and then y = n − T(w) and x = w − y. The demo takes this
            square root exactly with whole-number arithmetic, which is why it can unpair a number hundreds of digits long.
          </p>
          <p>
            <strong>Only two quadratics.</strong> π is a polynomial in x and y, and so is its mirror image π(y, x). Rudolf Fueter and George Pólya proved that these are
            the only polynomials of degree two that are bijections from ℕ × ℕ to ℕ (the Fueter–Pólya theorem). Whether a polynomial of higher degree can be a bijection is, as far as is known, still an open question.
          </p>
          <p>
            <strong>Integers and fractions.</strong> The zigzag 0 ↦ 0, 2z − 1 ↦ z, 2z ↦ −z pairs ℕ with ℤ. For the positive rationals, p/q ↦ π(p − 1, q − 1) is not a
            bijection, because 1/2 and 2/4 are the same number, but it shows that the map from ℕ back to ℚ⁺ that reads off the grid is onto; striking out repeats leaves
            a genuine list. The same trick with the zigzag gives ℤ × ℤ, and so ℚ with its signs. More generally a finite product of countable sets is countable,
            and so is the set of all finite strings over a countable alphabet: every formula, every computer program, every sentence of English.
          </p>
          <p>
            <strong>Cantor, 1874.</strong> In the same paper in which he proved the real numbers cannot be listed, Georg Cantor proved that the <em>algebraic</em> numbers
            can: the roots of polynomials with integer coefficients, such as √2 or the golden ratio. Give the polynomial a<sub>n</sub>x<sup>n</sup> + … + a<sub>0</sub>{' '}
            the height n + |a<sub>n</sub>| + … + |a<sub>0</sub>|. Only finitely many polynomials have a given height, and each has at most n roots, so list the roots of
            height 1, then height 2, and so on. Since the reals are not countable, most real numbers are not algebraic: transcendental numbers exist, without
            exhibiting a single one. See also{' '}
            <Link href="/set-theory/uncountable-sets" className={LINK}>
              Uncountable Sets
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Every Fraction, Exactly Once"
          theme="blue"
          description={
            <p>
              Play the list and watch each fraction light up in the tree, while Newman’s formula and Stern’s sequence produce the same next term without it. Type any
              fraction, such as 355/113, to climb its path to the root and get its exact place in the list.
            </p>
          }
        />
        <CalkinWilf />
        <DeepDive title="Recounting the rationals, Stern’s sequence, and countable unions" accentColor="blue">
          <p>
            <strong>The tree.</strong> Neil Calkin and Herbert Wilf described this tree in their 2000 paper “Recounting the rationals”. The root is 1/1 and each a/b has
            the left child a/(a + b) and the right child (a + b)/b. <em>Theorem: every positive rational appears exactly once, in lowest terms.</em> Lowest terms: the
            root has no common factor, and any common factor of a and a + b, or of a + b and b, divides a and b, so children inherit it from their parent. Every reduced
            a/b appears, by induction on a + b: if a &lt; b then a/b is the left child of a/(b − a), and if a &gt; b it is the right child of (a − b)/b, both reduced
            with a smaller sum, so they appear, and hence so does a/b; and 1/1 is the only reduced fraction with a = b. Exactly once: a node determines its parent (left
            children are less than 1, right children greater), so by the same induction two different nodes cannot carry the same fraction. Climbing to the root is
            Euclid’s algorithm by subtraction, and the run lengths of the path are the continued fraction: 355/113 = 3 + 1/(7 + 1/16) climbs 3 steps, then 7, then 15
            to reach 1/1.
          </p>
          <p>
            <strong>Positions.</strong> Number the tree breadth first from 1, as a heap: the children of node n are nodes 2n and 2n + 1. So the binary digits of n,
            after the leading 1, spell the path from the root, 0 for left and 1 for right, and the demo converts a fraction’s path into its place exactly. A fraction
            with partial quotients summing to S sits at level S − 1, so 1/1000 is deep in the tree, at a place with about 300 digits, while large fractions with small
            partial quotients, such as ratios of Fibonacci numbers, sit near the top.
          </p>
          <p>
            <strong>Without the tree.</strong> Moritz Stern studied the sequence s(0) = 0, s(1) = 1, s(2n) = s(n), s(2n + 1) = s(n) + s(n + 1) in 1858; it runs 0, 1, 1,
            2, 1, 3, 2, 3, 1, 4, …. Calkin and Wilf showed that the n-th fraction of the list is s(n)/s(n + 1), so each denominator is the next numerator. Newman’s
            formula goes straight from one fraction x to the next: 1/(2⌊x⌋ − x + 1). <em>Why:</em> write x as a left child z &lt; 1 followed by k right steps, so x = z +
            k and ⌊x⌋ = k. The next node along the row is found by climbing those k steps and one more, crossing to the right sibling 1/(1 − z), and descending k
            steps to the left, each of which turns 1/w into 1/(w + 1); the result is 1/(k + 1 − z) = 1/(2⌊x⌋ − x + 1). At the end of a row, x = k is all right steps and
            the formula gives 1/(k + 1), the start of the next row.
          </p>
          <p>
            <strong>Countable unions.</strong> If A<sub>0</sub>, A<sub>1</sub>, A<sub>2</sub>, … are countable, so is their union: list A<sub>i</sub> as a<sub>i0</sub>, a
            <sub>i1</sub>, …, and send a<sub>ij</sub> to π(i, j), the hotel with infinitely many buses again; the map from ℕ onto the union is a surjection, and striking
            repeats gives a list. The catch is the first step: the proof <em>chooses</em> a listing of every A<sub>i</sub> at once, and each set has infinitely many
            listings. That needs a weak form of the axiom of choice, and there are models of set theory without choice in which the real line is a countable union of
            countable sets. When the listings are given explicitly, as for ℕ × ℕ and ℚ here, no choice is needed. See also{' '}
            <Link href="/set-theory/axiom-of-choice" className={LINK}>
              The Axiom of Choice
            </Link>{' '}
            and, for a countable model of a theory that proves uncountable sets exist,{' '}
            <Link href="/model-theory/lowenheim-skolem-theorems" className={LINK}>
              Model Theory: the Löwenheim–Skolem theorems
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="list-disc space-y-2 pl-5">
          <li>Two sets have the same size when there is a bijection between them, and an infinite set can be the same size as a proper part of itself.</li>
          <li>A set is countable when it can be listed: ℕ, the even numbers, ℤ, ℕ × ℕ and ℚ all can.</li>
          <li>Cantor’s pairing π(x, y) = (x + y)(x + y + 1)/2 + y walks the diagonals and numbers every pair exactly once.</li>
          <li>The Calkin–Wilf tree lists every positive fraction once, in lowest terms, and Euclid’s algorithm finds any fraction’s place.</li>
        </ul>
      </SummaryCard>
    </SetTheoryPageLayout>
  );
}
