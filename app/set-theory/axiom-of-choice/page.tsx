import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { SetTheoryPageLayout } from '@/components/SetTheory/SetTheoryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ChoosingFromEverySet } from '@/components/SetTheory/Choice/ChoosingFromEverySet';
import { ZornAtWork } from '@/components/SetTheory/Choice/ZornAtWork';
import { FreeGroupTree } from '@/components/SetTheory/Choice/FreeGroupTree';

export const metadata: Metadata = {
  title: 'The Axiom of Choice | Set Theory | MathAtlas',
  description:
    'Choose from shoes, socks, sets of naturals and sets of reals and see when a rule is enough; grow bases, matchings and chains until nothing more fits, as Zorn’s lemma does; and watch the free group split into two copies of itself, the engine of the Banach–Tarski paradox.',
};

const LINK = 'text-primary underline underline-offset-2';
const L = '{';
const R = '}';

export default function AxiomOfChoicePage() {
  return (
    <SetTheoryPageLayout slug="axiom-of-choice">
      <PageHeader title="The Axiom of Choice" theme="blue">
        <p>
          The axiom of choice says that from any collection of non-empty sets you can pick one element from each, all at once, even when no rule says which.
          With a rule no axiom is needed; without one it is. The axiom is equivalent to Zorn’s lemma and the well-ordering theorem, it gives every vector space a
          basis, and it also gives the Banach–Tarski paradox.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Choosing from Every Set"
          theme="blue"
          description={
            <p>
              Tap one element from each set of a finite family, then try an endless row of shoes and of socks. Type sets of natural numbers and watch “take the least”
              choose from them all; then try that rule, and the midpoint, on sets of reals.
            </p>
          }
        />
        <ChoosingFromEverySet />
        <DeepDive title="The axiom, Russell’s shoes and socks, and weaker forms" accentColor="blue">
          <p>
            <strong>The axiom.</strong> For every set X of non-empty sets there is a function f, a <em>choice function</em>, with f(S) ∈ S for every S ∈ X.
            Equivalently, a product of non-empty sets is non-empty: the product ∏ S over S ∈ X is exactly the set of choice functions. Ernst Zermelo stated the
            axiom explicitly in 1904, in order to prove that every set can be well-ordered, and it became the C in ZFC.
          </p>
          <p>
            <strong>Finite families need no axiom.</strong> <em>Proof.</em> By induction on the number of sets. The empty family has the empty function as its
            choice function. If S<sub>1</sub>, …, S<sub>n+1</sub> are non-empty and f chooses from the first n, then S<sub>n+1</sub> ≠ ∅ means some x ∈
            S<sub>n+1</sub> exists, and f together with S<sub>n+1</sub> ↦ x chooses from all n + 1. Each step uses only the rule of logic that lets you name a
            witness of “there exists”, once; a proof can do that finitely many times, but not infinitely many. The number of choice functions is the product of the
            sizes, which is 0 as soon as one set is empty.
          </p>
          <p>
            <strong>Shoes and socks.</strong> Bertrand Russell, in his 1919 <em>Introduction to Mathematical Philosophy</em>, put the difference this way: among
            infinitely many pairs of boots you can choose one from each by taking all the right boots, or all the left, but among infinitely many pairs of socks no
            such principle of selection suggests itself, and choosing needs the axiom. In the same way the least element is a choice function for all non-empty sets of natural numbers, because ℕ is
            well-ordered; for the reals no definable choice function on all non-empty subsets is known, and the axioms of ZF cannot prove that one exists.
          </p>
          <p>
            <strong>Weaker forms.</strong> <em>Countable choice</em> asserts choice functions only for countable families; it is enough for most of analysis, for
            example to prove that a countable union of countable sets is countable (choose a listing of each set) or that a point is a limit of a sequence from a set
            whenever every neighbourhood meets the set. <em>Dependent choice</em> allows a sequence of choices each depending on the one before: if every element
            has some successor, there is an infinite chain x<sub>0</sub>, x<sub>1</sub>, x<sub>2</sub>, … of successors. Dependent choice implies countable choice,
            and full choice implies both.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Zorn’s Lemma at Work"
          theme="blue"
          description={
            <p>
              Press Play to grow an independent set of vectors, a matching or a chain one element at a time until nothing more fits; shuffle, or tap candidates
              yourself, to reach a different maximal one. The last tab shows why the infinite case needs Zorn’s lemma.
            </p>
          }
        />
        <ZornAtWork />
        <DeepDive title="Zorn’s lemma, well-ordering, and a basis for every vector space" accentColor="blue">
          <p>
            <strong>Zorn’s lemma.</strong> Let P be a non-empty partially ordered set in which every chain has an upper bound in P. Then P has a maximal element,
            one with nothing strictly above it. Maximal is not greatest, and maximal is not largest: the matching tab shows a maximal matching smaller than a maximum
            one. See also{' '}
            <Link href="/set-theory/orders" className={LINK}>
              Orders
            </Link>{' '}
            on maximal versus greatest elements. Max Zorn published the lemma in 1935; Kazimierz Kuratowski had proved a version in 1922.
          </p>
          <p>
            <strong>Every vector space has a basis.</strong> <em>Proof sketch.</em> Let P be the set of linearly independent subsets of a vector space V, ordered
            by ⊆; it is non-empty, since ∅ is independent. If C is a chain of independent sets, its union U is independent: a dependence c<sub>1</sub>v
            <sub>1</sub> + … + c<sub>k</sub>v<sub>k</sub> = 0 involves only finitely many vectors, each in some member of C, and as C is a chain one member
            contains them all, which is independent, so every c<sub>i</sub> = 0. So U is an upper bound, and Zorn’s lemma gives a maximal independent set B. If some
            v ∈ V were not in the span of B, then B ∪ {L}v{R} would be independent and larger, contradicting maximality; so B spans V and is a basis. For a finite
            list the demo’s step-by-step extension does the same job; for ℝ as a vector space over ℚ the steps never end, and no one can exhibit such a basis.
          </p>
          <p>
            <strong>Equivalents.</strong> Over the other axioms of ZF, the following are all equivalent to the axiom of choice. The <em>well-ordering theorem</em>:
            every set can be well-ordered. Zermelo proved it from choice in 1904: choose an element of each non-empty subset, then list the set by always taking the
            chosen element of what is left, continuing through the ordinals until nothing is left. Conversely, a well-ordering gives a choice function, the least
            element. <em>Zorn’s lemma</em> follows from choice by a similar transfinite construction (keep climbing, choosing a strict upper bound, until you cannot)
            and implies it (apply Zorn to partial choice functions ordered by extension). Also equivalent: every vector space has a basis (Andreas Blass, 1984);
            Tychonoff’s theorem that a product of compact spaces is compact (John Kelley, 1950); and the comparability of sizes, that for any two sets one injects
            into the other.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="The Engine of Banach–Tarski"
          theme="blue"
          description={
            <p>
              Each reduced word in a and b is a point of the cross, coloured by its first letter. Shift W(a⁻¹) by a and watch the left arm slide over everything that
              W(a) leaves out; do the same with b. Tap the picture or type a word to follow it.
            </p>
          }
        />
        <FreeGroupTree />
        <DeepDive title="From the free group to the paradox, and why choice is independent" accentColor="blue">
          <p>
            <strong>The paradoxical decomposition.</strong> The free group F on a and b consists of the reduced words, multiplied by writing one after the other and
            cancelling. Every word is e or starts with exactly one of a, a<sup>−1</sup>, b, b<sup>−1</sup>, so F = {L}e{R} ∪ W(a) ∪ W(a<sup>−1</sup>) ∪ W(b) ∪
            W(b<sup>−1</sup>), disjointly. <em>Claim:</em> F = W(a) ∪ a·W(a<sup>−1</sup>). If w does not start with a, then a<sup>−1</sup>w is reduced (nothing
            cancels) and starts with a<sup>−1</sup>, and w = a·(a<sup>−1</sup>w); every word starting with a is already in W(a); and the two parts are disjoint,
            since a·(a<sup>−1</sup>u) = u never starts with a when a<sup>−1</sup>u is reduced. Likewise F = W(b) ∪ b·W(b<sup>−1</sup>). So F splits into four
            pieces (and a point) from which two copies of F are reassembled by left multiplication alone.
          </p>
          <p>
            <strong>Rotations and the ball.</strong> There are two rotations of the sphere that satisfy no relation except the trivial ones, so they generate a copy
            of F inside the rotation group; rotations by arccos(1/3) about two perpendicular axes are a standard example. The group acts on the sphere, and each point
            lies in an orbit, the set of its images. Here choice enters: pick one point from each orbit, to form a set M. Every point (apart from countably many fixed
            points of rotations, which need separate handling) is g·m for exactly one g ∈ F and m ∈ M, so the pieces W(a)·M, W(a<sup>−1</sup>)·M, … split the
            sphere just as the words split F, and rotating two of the pieces rebuilds the whole sphere, as does rotating the other two. Extending to the solid ball
            along radii, and absorbing the centre, gives the Banach–Tarski theorem (Stefan Banach and Alfred Tarski, 1924), building on Felix Hausdorff’s paradox of
            1914 for the sphere: a solid ball can be cut into finitely many pieces that, moved by rotations and translations, form two balls the same size as the
            first. Raphael Robinson showed in 1947 that five pieces suffice.
          </p>
          <p>
            <strong>No volume.</strong> Rigid motions preserve volume, so the pieces cannot have one: they are sets with no volume at all, “non-measurable”, which
            exist only with the help of choice. That is why the theorem says nothing about cutting a physical ball, whose pieces would be made of finitely many atoms
            with ordinary volumes. Giuseppe Vitali built the first non-measurable set of reals in 1905, also by choosing one point from each of uncountably many
            classes. See also{' '}
            <Link href="/measure-theory/non-measurable-sets" className={LINK}>
              Measure Theory: Non-Measurable Sets
            </Link>
            , which builds the Vitali set, and{' '}
            <Link href="/group-theory/cayley-diagrams" className={LINK}>
              Group Theory: Cayley Diagrams
            </Link>
            .
          </p>
          <p>
            <strong>Independence.</strong> Kurt Gödel showed in 1938 that if ZF is consistent, so is ZF together with the axiom of choice: his constructible universe
            L satisfies it. Paul Cohen showed in 1963, by inventing forcing, that ZF together with the negation of choice is consistent too. So the axiom is
            independent of the other axioms: they can neither prove nor refute it. Mathematics today uses it routinely, and set theorists study carefully what each
            theorem needs, sometimes replacing full choice by countable or dependent choice. See also{' '}
            <Link href="/set-theory/axiomatic-set-theory" className={LINK}>
              Axiomatic Set Theory
            </Link>{' '}
            and{' '}
            <Link href="/linear-algebra/vectors-space" className={LINK}>
              Linear Algebra
            </Link>{' '}
            for bases.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="list-disc space-y-2 pl-5">
          <li>A rule such as “the left shoe” or “the least element” chooses from infinitely many sets at once; without a rule, the axiom of choice is needed.</li>
          <li>Choice is equivalent to Zorn’s lemma and the well-ordering theorem, and gives every vector space a basis that no one may be able to write down.</li>
          <li>The free group on a and b is W(a) ∪ a·W(a⁻¹) and also W(b) ∪ b·W(b⁻¹): four pieces make two copies of the whole, the engine of Banach–Tarski.</li>
          <li>Choice is independent of the other axioms (Gödel 1938, Cohen 1963); its strange consequences concern sets with no volume, not physical objects.</li>
        </ul>
      </SummaryCard>
    </SetTheoryPageLayout>
  );
}
