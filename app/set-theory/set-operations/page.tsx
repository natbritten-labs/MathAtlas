import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { SetTheoryPageLayout } from '@/components/SetTheory/SetTheoryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ShadeIt } from '@/components/SetTheory/Operations/ShadeIt';
import { CheckALaw } from '@/components/SetTheory/Operations/CheckALaw';
import { BitStrings } from '@/components/SetTheory/Operations/BitStrings';

export const metadata: Metadata = {
  title: 'Set Operations | Set Theory | MathAtlas',
  description:
    'Union, intersection, difference, symmetric difference and complement. Type an expression and watch its Venn regions shade, tap regions to get the shortest expression back, check De Morgan’s and the distributive laws region by region, and see sets stored as bit strings with OR, AND and XOR.',
};

const LINK = 'text-primary underline underline-offset-2';

const TRUTH_ROWS = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
  const p = (i & 4) !== 0;
  const q = (i & 2) !== 0;
  const r = (i & 1) !== 0;
  return [p, q, r, q || r, p && (q || r), p && q, p && r, (p && q) || (p && r)];
});

export default function SetOperationsPage() {
  return (
    <SetTheoryPageLayout slug="set-operations">
      <PageHeader title="Set Operations" theme="blue">
        <p>
          Sets combine the way numbers do: join them (union), keep what they share (intersection), take one away from another (difference), or keep what
          belongs to exactly one (symmetric difference). Draw the sets as overlapping circles and every combination is just some of the regions shaded in,
          which turns the laws of set algebra into something you can check by looking.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Shade It"
          theme="blue"
          description={
            <p>
              Type an expression, or build it with the buttons, and watch its regions shade in with the numbers that land there. Then tap regions to shade or
              clear them and see the shortest expression for what you have shaded.
            </p>
          }
        />
        <ShadeIt />
        <DeepDive title="Set operations are logic in disguise" accentColor="blue">
          <p>
            <strong>Definitions.</strong> Each operation is defined by what it says about a single element x. Union: x ∈ A ∪ B when x ∈ A <em>or</em> x ∈ B.
            Intersection: x ∈ A ∩ B when x ∈ A <em>and</em> x ∈ B. Difference: x ∈ A ∖ B when x ∈ A and x ∉ B. Symmetric difference: x ∈ A △ B when x is in
            exactly one of them, the “exclusive or”. Complement, relative to a universe U: x ∈ A′ when x ∈ U and x ∉ A. So every set identity is a statement
            of propositional logic about the sentences “x ∈ A”, “x ∈ B”, “x ∈ C”, and the laws of sets are the laws of logic. See also{' '}
            <Link href="/logic/propositional-logic" className={LINK}>
              Logic: propositional logic
            </Link>
            .
          </p>
          <p>
            <strong>Proof by chasing an element.</strong> Two sets are equal exactly when they have the same members, so to prove A ∩ (B ∪ C) = (A ∩ B) ∪ (A ∩
            C) take any x and follow it. If x is in the left side, then x ∈ A, and x ∈ B or x ∈ C. In the first case x ∈ A ∩ B, in the second x ∈ A ∩ C;
            either way x is in the right side. Conversely, if x ∈ A ∩ B or x ∈ A ∩ C, then x ∈ A in both cases, and x ∈ B or x ∈ C, so x is in the left side.
            Each side is contained in the other, so they are equal.
          </p>
          <p>
            <strong>Proof by truth table.</strong> Write p, q, r for “x ∈ A”, “x ∈ B”, “x ∈ C”. The law becomes p ∧ (q ∨ r) ⇔ (p ∧ q) ∨ (p ∧ r), and the
            eight rows below check every case. The eight rows are the eight regions of the three-circle diagram: a row says which sets x is in, which is
            exactly what a region records. That is why shading regions is a proof, not just an illustration.
          </p>
          <div className="overflow-x-auto">
            <table className="mx-auto text-center font-mono text-xs">
              <thead>
                <tr className="text-muted-foreground">
                  {['p', 'q', 'r', 'q ∨ r', 'p ∧ (q ∨ r)', 'p ∧ q', 'p ∧ r', '(p ∧ q) ∨ (p ∧ r)'].map((h) => (
                    <th key={h} className="px-2 py-1 font-normal">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {TRUTH_ROWS.map((row, i) => (
                  <tr key={i}>
                    {row.map((v, j) => (
                      <td key={j} className={`px-2 py-0.5 ${j === 4 || j === 7 ? 'font-bold' : ''}`}>
                        {v ? 'T' : 'F'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Check a Law"
          theme="blue"
          description={
            <p>
              Pick a law, or type two expressions of your own, and press Play to build each side one operation at a time. Try the ones listed as not laws to
              see the regions that disagree and the one-element example that breaks them.
            </p>
          }
        />
        <CheckALaw />
        <DeepDive title="De Morgan’s laws, and why complement needs a universe" accentColor="blue">
          <p>
            <strong>Why regions settle everything.</strong> Every element of the universe lies in exactly one region of the diagram, and whether it belongs to
            a combination of A, B and C depends only on its region. So if two expressions shade the same regions, they contain the same elements for every
            choice of sets. If they shade different regions, put a single element x in a region where they disagree and make each set either {'{'}x{'}'} or ∅
            accordingly: one side contains x and the other does not. That one-element counterexample is a complete proof that the identity fails.
          </p>
          <p>
            <strong>De Morgan’s laws.</strong> (A ∪ B)′ = A′ ∩ B′ and (A ∩ B)′ = A′ ∪ B′. Proof of the first: x ∈ (A ∪ B)′ means x ∈ U and not (x ∈ A or x ∈
            B), which means x ∈ U, x ∉ A and x ∉ B, which means x ∈ A′ ∩ B′. The second follows from the first: apply it to A′ and B′, use A′′ = A, and take
            complements of both sides. The same argument works for any number of sets, even infinitely many: the complement of a union is the intersection
            of the complements, and the other way round. In words, “not (this or that)” is “neither this nor that”.
          </p>
          <p>
            <strong>Complement is always relative.</strong> A′ means U ∖ A for a universe U fixed in advance: the complement of the even numbers is the odd
            numbers inside ℕ, but something quite different inside ℤ or ℝ. Why not take the complement in “everything”? Because there is no set of everything.
            If V were a set containing every set, we could form R = {'{'}x ∈ V : x ∉ x{'}'}, and then R ∈ R exactly when R ∉ R, a contradiction. This is
            Russell’s paradox, and avoiding it is one reason set theory has axioms; see{' '}
            <Link href="/set-theory/axiomatic-set-theory" className={LINK}>
              Axiomatic Set Theory
            </Link>
            . Difference needs no universe: A ∖ B makes sense for any two sets.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Sets as Bit Strings"
          theme="blue"
          description={
            <p>
              Tap bits to put elements into A and B, choose an operation, and read the result as bits, as a number and as a set. Switch on Three sets to watch
              the counts add up the inclusion–exclusion way.
            </p>
          }
        />
        <BitStrings />
        <DeepDive title="Boolean algebra, Venn diagrams and bitsets" accentColor="blue">
          <p>
            <strong>Boole and De Morgan.</strong> George Boole’s <em>An Investigation of the Laws of Thought</em> (1854) treated logic as algebra, with
            symbols for classes of things combined by rules much like those of arithmetic. Augustus De Morgan, Boole’s contemporary and correspondent, stated
            the laws that carry his name in the 1840s, though versions in words are much older. The structure they found, a set of objects with “or”, “and”
            and “not” obeying the commutative, associative, distributive, absorption and complement laws, is now called a <em>Boolean algebra</em>. The
            subsets of any set form one. Conversely, Marshall Stone proved in 1936 that every Boolean algebra is the same, up to renaming, as an algebra of
            sets, so the laws you can check with Venn diagrams are all the laws there are. Switching circuits, with switches in parallel and in series, obey
            the same algebra.
          </p>
          <p>
            <strong>Why 2, 4, 8 regions, and not 16 with four circles.</strong> Each element is in or out of each of k sets, which gives 2<sup>k</sup>{' '}
            membership patterns, and a Venn diagram must have a region for every pattern. Two circles give 4 and three give 8. Four circles cannot give 16:
            two circles cross in at most two points, and counting with Euler’s formula shows that k circles cut the plane into at most k² − k + 2 regions,
            which is 14 for k = 4. John Venn, who introduced the diagrams in 1880, drew four sets with ellipses instead, which can cross four times.
          </p>
          <p>
            <strong>Bitsets.</strong> Number the elements of the universe 0, 1, 2, … and a set becomes a row of bits, one per element: a whole subset of a
            64-element universe fits in a single 64-bit word. Union, intersection, difference, symmetric difference and complement become OR, AND, AND NOT,
            XOR and NOT, each done for all the elements at once by one machine instruction, and counting the members is a population count. Programmers use
            this everywhere: permission flags, the bitset types in C++ and Java, and chess programs that store the 64 squares of the board as one number.
            Counting the bits of a union also previews inclusion–exclusion; see{' '}
            <Link href="/combinatorics/inclusion-exclusion" className={LINK}>
              Combinatorics: inclusion–exclusion
            </Link>
            .
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="blue">
        <ul className="list-disc space-y-2 pl-5">
          <li>Union, intersection, difference and complement are “or”, “and”, “and not” and “not” applied to membership.</li>
          <li>With k sets a Venn diagram has 2<sup>k</sup> regions, and every expression is a choice of regions.</li>
          <li>Two expressions are equal for all sets exactly when they shade the same regions; one bad region gives a counterexample.</li>
          <li>As bit strings, set operations become OR, AND, AND NOT, XOR and NOT, which is how computers store sets.</li>
        </ul>
      </SummaryCard>
    </SetTheoryPageLayout>
  );
}
