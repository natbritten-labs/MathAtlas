import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { SetTheoryPageLayout } from '@/components/SetTheory/SetTheoryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { DescribeASet } from '@/components/SetTheory/Membership/DescribeASet';
import { SameSet } from '@/components/SetTheory/Membership/SameSet';
import { AllTheSubsets } from '@/components/SetTheory/Membership/AllTheSubsets';

export const metadata: Metadata = {
  title: 'Sets and Membership | Set Theory | MathAtlas',
  description:
    'A set is determined by its members and nothing else. Build sets from rules and watch their members light up, type two lists and see whether they are the same set, tell ∅ from {∅}, and see all 2ⁿ subsets of a set laid out by size.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function SetsAndMembershipPage() {
  return (
    <SetTheoryPageLayout slug="sets-and-membership">
      <PageHeader title="Sets and Membership" theme="blue">
        <p>
          A set is a collection of things, its members, and it is nothing more than that: ask of any object “is it in?” and the answer is yes or no. Order
          does not matter, repeats do not count, and two sets with the same members are the same set, however they were described. Almost all of mathematics
          can be built on this one idea.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Describe a Set"
          theme="blue"
          description={
            <p>
              Build a rule from the menus and watch its members light up; tap any number to see the rule checked for it. Try “x is a multiple of 2”, then the
              Evens preset: two rules, one set.
            </p>
          }
        />
        <DescribeASet />
        <DeepDive title="What a set is: Cantor’s definition, extensionality, lists and rules" accentColor="blue">
          <p>
            <strong>Cantor’s description.</strong> In 1895 Georg Cantor wrote that a set is “any collection into a whole of definite, distinct objects of our
            perception or thought”, the objects being its elements. <em>Definite</em> means that for every object the question “is it a member?” has a
            yes-or-no answer, even if we cannot work it out; <em>distinct</em> means the members are told apart from one another, so listing one twice adds
            nothing. We write x ∈ A for “x is a member of A” and x ∉ A for “x is not”. The symbol comes from Giuseppe Peano, who in 1889 used a Greek epsilon
            for the Latin <em>est</em>, “is”.
          </p>
          <p>
            <strong>Extensionality.</strong> The first axiom of set theory says that a set is fixed by its members: if every member of A is a member of B and
            every member of B is a member of A, then A = B. So {'{'}x ∈ ℕ : x is even{'}'}, {'{'}x ∈ ℕ : x leaves remainder 0 on division by 2{'}'} and{' '}
            {'{'}x ∈ ℕ : x is not odd{'}'} are three descriptions of one set. The demo compares rules member by member: two rules describe the same set
            exactly when no number satisfies one and not the other.
          </p>
          <p>
            <strong>Lists and rules.</strong> A finite set can be written as a list in braces, {'{'}2, 3, 5, 7{'}'}. A rule, written in set-builder notation{' '}
            {'{'}x ∈ ℕ : x is prime{'}'} (read “the set of x in ℕ such that x is prime”), works for infinite sets too, where a list can only hint with “…”. The
            “x ∈ ℕ” part matters: a rule picks members out of a set we already have. Allowing any rule at all, with nothing to pick from, leads to Bertrand
            Russell’s 1901 paradox about the set of all sets that are not members of themselves, which is why modern set theory only lets a rule separate
            members out of an existing set. See also{' '}
            <Link href="/set-theory/axiomatic-set-theory" className={LINK}>
              Axiomatic Set Theory
            </Link>
            , and{' '}
            <Link href="/logic/predicate-logic" className={LINK}>
              Logic: predicate logic
            </Link>{' '}
            for the language of “for all” and “there exists”.
          </p>
          <p>
            <strong>History.</strong> Set theory began with Cantor’s 1874 paper showing that the real algebraic numbers can be listed one by one while the real
            numbers cannot, so that infinite collections come in different sizes. The familiar pictures of sets as overlapping regions came soon after: John Venn
            introduced his diagrams in 1880.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Same Set?"
          theme="blue"
          description={
            <p>
              Type two lists and watch repeats merge and order vanish; the verdict names a member that tells the sets apart. Then try the presets ∅ and{' '}
              {'{'}∅{'}'}, and 1 and {'{'}1{'}'}, where sets sit inside sets.
            </p>
          }
        />
        <SameSet />
        <DeepDive title="Membership and inclusion, and the empty set" accentColor="blue">
          <p>
            <strong>∈ is not ⊆.</strong> A ⊆ B (A is a <em>subset</em> of B) means every member of A is a member of B. A ∈ B means A itself is one of the
            members of B. They are different questions: 1 ∈ {'{'}1, 2{'}'}, but “1 ⊆ {'{'}1, 2{'}'}” is not even a question while 1 is treated as a plain element rather than a set; and {'{'}1{'}'} ⊆ {'{'}1, 2{'}'} but{' '}
            {'{'}1{'}'} ∉ {'{'}1, 2{'}'}. Both can hold at once: in A = {'{'}1, {'{'}1{'}'}{'}'}, the set {'{'}1{'}'} is a member (it is listed) and a subset
            (its only member, 1, is in A). Extensionality can be restated with inclusion: A = B exactly when A ⊆ B and B ⊆ A, which is how equalities between
            sets are usually proved.
          </p>
          <p>
            <strong>The empty set is a subset of every set.</strong> Proof: to show ∅ ⊆ A we must check that every member of ∅ is a member of A. There are no
            members of ∅, so there is nothing to check and the statement is true. (Put the other way: if ∅ ⊈ A, some member of ∅ would lie outside A, but ∅
            has no members.) A statement “every x in ∅ has property P” is <em>vacuously true</em>, true because there are no x to test.
          </p>
          <p>
            <strong>There is only one empty set.</strong> Suppose E and F both have no members. Then “every member of E is in F” and “every member of F is in
            E” are both vacuously true, so E = F by extensionality. That is why we may speak of <em>the</em> empty set, ∅, and why the rules “x &lt; 0 and x
            &gt; 0” and “x ≠ x” describe the same set.
          </p>
          <p>
            <strong>∅ ≠ {'{'}∅{'}'}.</strong> The empty set has no members; {'{'}∅{'}'} has exactly one, namely ∅. A box with an empty box inside is not an
            empty box. Iterating gives ∅, {'{'}∅{'}'}, {'{'}∅, {'{'}∅{'}'}{'}'}, …, sets with 0, 1, 2, … members built from nothing at all, which is how
            John von Neumann defined the natural numbers.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="All the Subsets"
          theme="blue"
          description={
            <p>
              Switch elements on and off and watch the number of subsets double with each one. Hover over or tap a subset to read its in-or-out pattern and
              shade all the subsets it contains.
            </p>
          }
        />
        <AllTheSubsets />
        <DeepDive title="Why an n-element set has 2ⁿ subsets" accentColor="blue">
          <p>
            <strong>In or out.</strong> To pick a subset of {'{'}a<sub>1</sub>, …, a<sub>n</sub>{'}'}, go through the elements one at a time and decide whether
            each is in or out. That is n independent two-way choices, so 2 × 2 × … × 2 = 2<sup>n</sup> outcomes, and different choices give different subsets
            (they differ at the first element where the choices differ). Writing 1 for in and 0 for out turns each subset into a string of n bits, and every
            string of n bits is some subset: subsets and bit strings are in one-to-one correspondence. The collection of all subsets of A is its{' '}
            <em>power set</em>, P(A).
          </p>
          <p>
            <strong>By induction.</strong> The empty set has one subset, ∅, and 2<sup>0</sup> = 1. Suppose every n-element set has 2<sup>n</sup> subsets, and add
            a new element x. Each subset of the bigger set either leaves x out, and is then one of the 2<sup>n</sup> old subsets, or contains x, and is then an
            old subset with x added. These two kinds do not overlap and there are 2<sup>n</sup> of each, so 2<sup>n+1</sup> in all. In the picture, adding an
            element makes a second copy of the whole diagram, shifted up one row.
          </p>
          <p>
            <strong>Counting by rows.</strong> The subsets with exactly k members number C(n, k), “n choose k”, the counts at the side of the diagram. Adding
            the rows counts every subset once, so C(n, 0) + C(n, 1) + … + C(n, n) = 2<sup>n</sup>: each row of Pascal’s triangle sums to a power of 2. The edges
            count something too: each of the 2<sup>n</sup> subsets has n edges, one per element, and each edge is counted from both ends, so there are n ·
            2<sup>n−1</sup> edges. See also{' '}
            <Link href="/combinatorics/combinations" className={LINK}>
              Combinatorics: combinations
            </Link>
            .
          </p>
          <p>
            <strong>It never stops.</strong> Since 2<sup>n</sup> &gt; n, a finite set always has more subsets than members. Cantor showed the same is true for
            every set, infinite ones included: no list of subsets of ℕ, indexed by the natural numbers, can contain them all, so the power set of an infinite
            set is a strictly bigger infinity. See{' '}
            <Link href="/set-theory/uncountable-sets" className={LINK}>
              Uncountable Sets
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="list-disc space-y-2 pl-5">
          <li>A set is determined by its members alone: order and repetition do not matter.</li>
          <li>A set can be listed or described by a rule, and different rules can describe the same set.</li>
          <li>x ∈ A says x is a member; A ⊆ B says every member of A is in B; and ∅ ⊆ A for every A.</li>
          <li>An n-element set has 2ⁿ subsets, because each element is either in or out.</li>
        </ul>
      </SummaryCard>
    </SetTheoryPageLayout>
  );
}
