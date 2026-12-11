import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { SetTheoryPageLayout } from '@/components/SetTheory/SetTheoryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { PartitionsAndRelations } from '@/components/SetTheory/Equivalence/PartitionsAndRelations';
import { ClockArithmetic } from '@/components/SetTheory/Equivalence/ClockArithmetic';
import { GluingNumbers } from '@/components/SetTheory/Equivalence/GluingNumbers';

export const metadata: Metadata = {
  title: 'Equivalence Relations | Set Theory | MathAtlas',
  description:
    'Group a set into blocks and watch the matching relation grid fill in, break it and close it up again; wind the number line onto a clock and test that clock arithmetic is well defined; and build the integers, the fractions, a circle and a torus by gluing.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function EquivalenceRelationsPage() {
  return (
    <SetTheoryPageLayout slug="equivalence-relations">
      <PageHeader title="Equivalence Relations" theme="blue">
        <p>
          Sorting things into groups and saying when two things count as “the same” are one idea seen from two sides. Gluing a set along such a relation is how
          mathematics makes new objects: the hours of a clock, the integers, the fractions, a circle, a torus. Group, break and glue below, and watch both sides change
          together.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Partitions Are Equivalence Relations"
          theme="blue"
          description={
            <p>
              Move elements between the bins and watch the grid of pairs follow. Then tap grid cells to break the relation, see which property fails and why, and let
              the closure button repair it; Next partition walks through every way to split the set.
            </p>
          }
        />
        <PartitionsAndRelations />
        <DeepDive title="Why classes and blocks are the same thing, and the quotient map" accentColor="blue">
          <p>
            <strong>Definitions.</strong> A relation ~ on a set A is an <em>equivalence relation</em> if it is reflexive (a ~ a for every a), symmetric (a ~ b implies
            b ~ a) and transitive (a ~ b and b ~ c imply a ~ c). The <em>equivalence class</em> of a is [a] = {'{'}x ∈ A : x ~ a{'}'}. A <em>partition</em> of A is a
            collection of non-empty, pairwise disjoint subsets, the <em>blocks</em>, whose union is A.
          </p>
          <p>
            <strong>Theorem: the classes form a partition.</strong> Each class is non-empty, since a ∈ [a] by reflexivity, and so the classes cover A. Suppose [a] and
            [b] share an element c, so c ~ a and c ~ b. For any x ∈ [a] we have x ~ a, and a ~ c by symmetry, and c ~ b, so x ~ b by transitivity twice: x ∈ [b]. So
            [a] ⊆ [b], and the same argument with a and b swapped gives [b] ⊆ [a]. Two classes are therefore either disjoint or equal. Conversely, given a partition,
            define a ~ b when a and b lie in the same block. Every element is in exactly one block, which gives reflexivity at once, symmetry is built into the
            wording, and if a, b share a block and b, c share a block then it is the same block (the one containing b), giving transitivity. The two constructions
            undo each other: the classes of “same block” are the blocks, and “same class” is the original relation. That is why the grid and the bins always agree.
          </p>
          <p>
            <strong>The quotient.</strong> The set of classes is written A/~ and read “A modulo ~”. The <em>quotient map</em> q : A → A/~, q(a) = [a], is surjective,
            and q(a) = q(b) exactly when a ~ b. Every surjection arises like this: if f : A → B is onto, its fibres f⁻¹(b) partition A, and “same fibre” is an
            equivalence relation whose quotient matches B one to one. More generally every function f : A → B factors as A → A/~ → B, first the quotient map onto the
            classes of a ~ a′ ⇔ f(a) = f(a′), then the injection [a] ↦ f(a), which is well defined because equivalent elements have the same value. This{' '}
            <em>canonical factorisation</em> splits any function into a pure gluing followed by a pure inclusion. See also{' '}
            <Link href="/set-theory/injections-surjections-bijections" className={LINK}>
              Injective, Surjective, Bijective
            </Link>
            .
          </p>
          <p>
            <strong>The smallest equivalence containing a relation.</strong> Any intersection of equivalence relations is again one, so every relation R lies inside a
            smallest equivalence relation. On a finite set it is reached in three steps, as the demo does them: add every loop (a, a), add the mirror image of every
            pair, then add pairs forced by transitivity until none are missing. The result relates a and b exactly when a chain of R-steps, taken in either direction,
            joins them; the classes are the connected pieces of R drawn as a graph.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Clock Arithmetic"
          theme="blue"
          description={
            <p>
              Change the number of hours and wind the integers onto the clock; tap a number to light up its class. Then open the tables, pick any representatives for two
              classes, and check that the answer always lands in the same class, unlike the fraction rule in the third view.
            </p>
          }
        />
        <ClockArithmetic />
        <DeepDive title="Congruence, well-definedness, zero divisors and inverses" accentColor="blue">
          <p>
            <strong>Congruence.</strong> Fix n ≥ 1. Integers a and b are <em>congruent modulo n</em>, written a ≡ b (mod n), when n divides a − b. This is an
            equivalence relation: n divides a − a = 0; if n divides a − b it divides b − a; and if n divides a − b and b − c it divides their sum a − c. There are
            exactly n classes, [0], [1], …, [n − 1], because every integer leaves exactly one remainder in {'{'}0, …, n − 1{'}'} on division by n. The set of classes is
            written ℤ/nℤ. Carl Friedrich Gauss introduced the notation ≡ and the language of congruences in his <em>Disquisitiones Arithmeticae</em> of 1801, and with
            it turned a collection of tricks about remainders into a subject.
          </p>
          <p>
            <strong>Well-definedness is the whole point.</strong> To define [a] + [b] = [a + b] we must check that the answer does not depend on which members of the
            classes we picked. If a′ ≡ a and b′ ≡ b, say a′ = a + sn and b′ = b + tn, then a′ + b′ = (a + b) + (s + t)n ≡ a + b, and a′b′ = ab + (at + sb + stn)n ≡
            ab. So addition and multiplication pass to the classes. Without this check a “definition” on classes is not a definition at all, as the mediant shows: it
            adds tops and bottoms of fractions, and 1/2 = 2/4 while the mediants with 1/3 are 2/5 and 3/7, which differ. The mediant is a perfectly good rule on pairs
            of integers, but it does not respect the equivalence, so it is not a rule on fractions.
          </p>
          <p>
            <strong>Inverses and zero divisors.</strong> [a] has a multiplicative inverse in ℤ/nℤ exactly when a and n have no common factor: if gcd(a, n) = 1, Bézout’s
            identity gives integers x, y with ax + ny = 1, so [a][x] = [1]; if d = gcd(a, n) &gt; 1 then [a][n/d] = [0] with [n/d] ≠ [0], and a class that multiplies
            something non-zero to zero cannot have an inverse. So when n is prime every non-zero class is invertible and ℤ/nℤ is a field, while for composite n there
            are zero divisors, such as [3][4] = [0] modulo 12. See also{' '}
            <Link href="/number-theory/modular-arithmetic" className={LINK}>
              Number Theory: modular arithmetic
            </Link>{' '}
            and{' '}
            <Link href="/group-theory/products-and-quotients" className={LINK}>
              Group Theory: products and quotients
            </Link>
            , where the same gluing builds quotient groups.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Building Numbers by Gluing"
          theme="blue"
          description={
            <p>
              Pick two pairs on the lattice, add or multiply them, and slide a pair along its class: the answer moves but stays in its class. In the shapes tab, glue the
              ends of a segment into a circle, and drag a point off the edge of a square to see it come back on the other side.
            </p>
          }
        />
        <GluingNumbers />
        <DeepDive title="Constructing ℤ and ℚ, gluing spaces, and counting equivalence relations" accentColor="blue">
          <p>
            <strong>The integers.</strong> Starting from the natural numbers ℕ = {'{'}0, 1, 2, …{'}'}, think of a pair (a, b) as a name for “a minus b”. Different
            names can mean the same thing, so define (a, b) ~ (c, d) when a + d = b + c, which says a − b = c − d using only addition. This is reflexive and symmetric
            at a glance; for transitivity, if a + d = b + c and c + f = d + e, adding gives a + d + c + f = b + c + d + e, and cancelling c + d leaves a + f = b + e. Now
            define ℤ as the set of classes, with (a, b) + (c, d) = (a + c, b + d) and (a, b)·(c, d) = (ac + bd, ad + bc), the second copied from expanding (a − b)(c −
            d). Both must be checked to be well defined; for addition, if (a, b) ~ (a′, b′) then a + b′ = b + a′, and adding c + d to both sides shows (a + c, b + d) ~
            (a′ + c, b′ + d). The class of (n, 0) behaves exactly like the natural number n, and the class of (0, n) is its negative.
          </p>
          <p>
            <strong>The rationals.</strong> In the same way, a pair (p, q) of integers with q ≠ 0 names “p over q”, and (p, q) ~ (p′, q′) when pq′ = p′q. Transitivity
            uses the fact that the denominators are non-zero: from pq′ = p′q and p′q″ = p″q′, multiplying gives pq′p′q″ = p′qp″q′, and cancelling q′ (and handling p′
            = 0 separately) gives pq″ = p″q. The classes are the lines through the origin in the demo, each a single rational number, and the operations (p, q) + (r,
            s) = (ps + rq, qs) and (p, q)·(r, s) = (pr, qs) are well defined. Nothing new is assumed: ℤ is built from ℕ and ℚ from ℤ by the same move, a set of pairs
            divided by an equivalence relation. (The real numbers come next, from classes of Cauchy sequences or from Dedekind cuts.)
          </p>
          <p>
            <strong>Gluing spaces.</strong> On the real line, x ~ y when x − y is a whole number glues the line into a circle, the continuous version of the clock. On
            the unit square, gluing each point of the left edge to the matching point of the right edge makes a cylinder, and gluing the top edge to the bottom as well
            makes a torus. Gluing one pair the other way round, with a flip, gives a Klein bottle. Topologists build almost every surface this way, from a polygon with
            its edges paired. See also{' '}
            <Link href="/algebraic-topology/building-spaces" className={LINK}>
              Algebraic Topology: building spaces
            </Link>{' '}
            and{' '}
            <ModuleLink href="/topology/gluing-and-quotients" className={LINK}>
              Topology: gluing and quotients
            </ModuleLink>
            .
          </p>
          <p>
            <strong>Counting.</strong> Because equivalence relations and partitions correspond exactly, the number of equivalence relations on an n-element set is the
            number of its partitions, the <em>Bell number</em> B(n), named after the mathematician E. T. Bell: 1, 1, 2, 5, 15, 52, 203, 877, 4140 for n = 0 to 8. Pick
            out the block containing the last element together with k others from the remaining n, and partition what is left, to get B(n + 1) = Σ<sub>k</sub> C(n,
            k)·B(n − k). The demo lists partitions as <em>restricted growth strings</em>: digit i is the block of element i, blocks numbered in order of first
            appearance, so each string starts with 0 and never jumps more than one above the largest digit so far. Splitting a number into a sum of parts is a different
            problem with the same name; see also{' '}
            <Link href="/combinatorics/partitions" className={LINK}>
              Combinatorics: partitions
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="list-disc space-y-2 pl-5">
          <li>An equivalence relation is reflexive, symmetric and transitive, and it is the same thing as a partition into classes.</li>
          <li>The quotient A/~ is the set of classes, and a ↦ [a] is a surjection whose fibres are the classes.</li>
          <li>An operation on classes is well defined only if every choice of representatives gives the same class: true for clock arithmetic, false for the mediant.</li>
          <li>Gluing by an equivalence relation builds ℤ from pairs of naturals, ℚ from pairs of integers, and circles and tori from segments and squares.</li>
        </ul>
      </SummaryCard>
    </SetTheoryPageLayout>
  );
}
