'use client';

import { SimpleGroupsPageLayout } from '@/components/SimpleGroups/SimpleGroupsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { MathieuShuffle } from '@/components/SimpleGroups/MathieuShuffle';
import { SporadicFamilyGraph } from '@/components/SimpleGroups/SporadicFamilyGraph';

export default function SporadicGroupsPage() {
  return (
    <SimpleGroupsPageLayout slug="sporadic-groups">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The 26 Exceptions
        </h2>
        <p className="text-foreground/80">
          Twenty-six finite simple groups belong to no family at all. They range from M₁₁, with 7,920
          elements, to the Monster, with about 8 × 10⁵³, and nobody knows why there are exactly 26. The
          first of them can be dealt from a deck of twelve cards.
        </p>
      </section>

      {/* Demo 1: the Mathieu shuffle */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Mathieu Shuffle
        </h2>
        <p className="text-foreground/80 mb-4">
          Two shuffles of a twelve-card deck: reverse it, or deal it Monge&apos;s way. Shuffle as much as
          you like and count how many orderings you can reach, then search them all. Finally, pin down where
          up to six cards should land and see how many orderings do it.
        </p>
        <MathieuShuffle />
        <DeepDive title="The Mongean Shuffle and M₁₂" accentColor="amber">
          <p>
            In the <strong>Mongean shuffle</strong> you take cards off the top of the deck one at a time
            and place them alternately on top of and underneath a new pile, the second card going on top of
            the first. Starting from 1 2 3 … 12 it gives 12 10 8 6 4 2 1 3 5 7 9 11. Gaspard Monge analysed
            this kind of shuffle in 1773. Diaconis, Graham and Kantor, in &quot;The mathematics of perfect
            shuffles&quot; (<em>Advances in Applied Mathematics</em> 4, 1983, §5), call it the
            &quot;up&quot; shuffle and note that on 12 cards it and the reversal generate the Mathieu
            group M₁₂.
          </p>
          <p>
            The demo checks this rather than quoting it. A breadth-first search applies both shuffles to
            every ordering found so far until nothing new appears, and it stops at exactly 95,040 orderings
            out of 12! = 479,001,600. Each reachable ordering is one element of the group, because a
            shuffle sequence is determined by where it sends the sorted deck. The bars show how many
            orderings are first reached after each number of shuffles.
          </p>
          <p>
            M₁₂ is <strong>sharply 5-transitive</strong>: for any five cards and any five positions there
            is exactly one element sending those cards to those positions. That forces the order: 12
            choices for the first card&apos;s position, 11 for the second, then 10, 9 and 8, so |M₁₂| =
            12 · 11 · 10 · 9 · 8 = 95,040. Pin fewer cards and the count is 95,040 divided by the choices
            used up; pin a sixth and there is usually no way at all. Jordan proved in 1872 that apart from
            symmetric and alternating groups, only M₁₁ and M₁₂ are sharply 4- or 5-transitive. Fixing one
            card leaves M₁₁, of order 7,920.
          </p>
        </DeepDive>
        <DeepDive title="Mathieu&apos;s Groups and the 90-Year Gap" accentColor="amber">
          <p>
            <strong>Émile Mathieu</strong> found M₁₁ and M₁₂ in 1861 and M₂₂, M₂₃ and M₂₄ in 1873, while
            looking for highly transitive permutation groups. They are the symmetry groups of remarkable
            designs: M₁₂ preserves the Steiner system S(5, 6, 12), 132 six-card hands such that any five
            cards lie in exactly one of them, and M₂₄ preserves S(5, 8, 24) and the binary Golay code.
          </p>
          <p>
            Then nothing, for nearly 90 years. Zvonimir Janko found J₁, of order 175,560, in 1965, and 20
            more sporadic groups followed by 1976. None of them comes from a parameter that can be turned up;
            each had to be found separately, usually by predicting what a group with a given centralizer of
            an involution would have to look like and then proving it exists.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: the family graph */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Monster&apos;s Family
        </h2>
        <p className="text-foreground/80 mb-4">
          Tap a group to see its exact order, who found it, and its path up to the Monster. Switch the
          view to regroup the graph by generation, and set the height to size to feel the jump from
          M₁₁ to the Monster.
        </p>
        <SporadicFamilyGraph />
        <DeepDive title="Reading the Graph" accentColor="amber">
          <p>
            Each ball is one sporadic group, sized by the logarithm of its order. A line joins a group
            to a larger one when the smaller is a <strong>subquotient</strong> of the larger (a quotient
            of one of its subgroups) and no other sporadic group sits between them. Every line comes
            from a maximal subgroup or a centralizer listed in the <em>ATLAS of Finite Groups</em>;
            open &quot;Why these lines?&quot; under a selected group to see which.
          </p>
          <p>
            Robert Griess sorted the twenty groups involved in the Monster into three generations. The
            first is the five Mathieu groups, all inside M₂₄. The second is the seven groups tied to
            the Leech lattice: Co₁, Co₂, Co₃, HS, McL, Suz and J₂. The third is the Monster itself and
            seven groups found inside it as centralizers and normalizers of its elements: B, Fi₂₄′,
            Fi₂₃, Fi₂₂, Th, HN and He.
          </p>
          <p>
            The six <strong>pariahs</strong>, J₁, J₃, J₄, O&apos;N, Ru and Ly, are not subquotients of
            the Monster. They are not all strangers to the family, though: O&apos;N contains M₁₁, J₄
            contains M₂₄, and Ly contains a triple cover of McL. Switch on &quot;Show what the pariahs
            contain&quot; to see those links.
          </p>
        </DeepDive>
        <DeepDive title="Conway, the Leech Lattice, and the Monster" accentColor="amber">
          <p>
            In 1968, <strong>John Conway</strong> discovered three new sporadic groups — Co₁, Co₂, and
            Co₃ — as automorphisms of the <strong>Leech lattice</strong>, a remarkable 24-dimensional
            lattice that achieves the densest sphere packing in 24 dimensions (proved optimal in 2016). The Leech lattice
            has extraordinary symmetry: its automorphism group Co₀ has order approximately 8.3 × 10¹⁸,
            and the quotient by its center gives the simple group Co₁. Several other sporadic groups
            (including the Mathieu groups and the McLaughlin, Higman-Sims, and Suzuki groups) appear as
            subgroups or subquotients of Co₁.
          </p>
          <p>
            The <strong>Monster group M</strong> is the largest sporadic group, with order approximately
            8.08 × 10⁵³ — a number with 54 digits. Predicted independently by Bernd Fischer and Robert
            Griess in 1973, it was explicitly constructed by Griess in 1982 as the automorphism group
            of a 196,884-dimensional commutative non-associative algebra (now called the{' '}
            <strong>Griess algebra</strong>). The smallest faithful representation of the Monster lives
            in 196,883 dimensions, making direct computation with the Monster extremely challenging.
          </p>
          <p>
            The Monster&apos;s order is 2⁴⁶ · 3²⁰ · 5⁹ · 7⁶ · 11² · 13³ · 17 · 19 · 23 · 29 · 31 ·
            41 · 47 · 59 · 71 — a product involving 15 distinct primes. Despite its enormity, the
            Monster has only 194 conjugacy classes, giving its character table (a 194 × 194 matrix)
            a compact description relative to the group&apos;s size. The Monster contains 20 of the
            other sporadic groups as subquotients, earning the collective name{' '}
            <strong>the Happy Family</strong>. Robert Griess coined this term, along with &quot;pariahs&quot;
            for the six sporadics that live outside the Monster&apos;s shadow.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Reversing and Monge-shuffling 12 cards reaches exactly 95,040 orderings: the Mathieu group M₁₂.</li>
          <li>M₁₂ is sharply 5-transitive, which forces its order to be 12 · 11 · 10 · 9 · 8.</li>
          <li>The Monster, about 8 × 10⁵³ elements, involves 19 other sporadics; the six pariahs stand outside it.</li>
        </ul>
      </section>
    </SimpleGroupsPageLayout>
  );
}
