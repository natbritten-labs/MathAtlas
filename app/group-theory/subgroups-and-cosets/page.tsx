'use client';

import { GroupTheoryPageLayout } from '@/components/GroupTheory/GroupTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { SubgroupHighlighter } from '@/components/GroupTheory/SubgroupsAndCosets/SubgroupHighlighter';
import { CosetPainter } from '@/components/GroupTheory/SubgroupsAndCosets/CosetPainter';
import { LagrangeVisual } from '@/components/GroupTheory/SubgroupsAndCosets/LagrangeVisual';

export default function SubgroupsAndCosetsPage() {
  return (
    <GroupTheoryPageLayout slug="subgroups-and-cosets">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Subgroups & Cosets
        </h2>
        <p className="text-foreground/80">
          Inside most groups live smaller groups. Shift copies of one around and
          they tile the whole group in equal pieces.
        </p>
      </section>

      {/* Demo 1: Subgroup Highlighter */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Subgroup Highlighter
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose a group and a subgroup, and watch its elements light up on the
          Cayley diagram.
        </p>
        <SubgroupHighlighter />
        <DeepDive title="Subgroups & Cosets" accentColor="teal">
          <p>
            Within every group live smaller groups -- <strong>subgroups</strong>. The rotations
            inside a dihedral group form a subgroup. The even permutations inside S<sub>n</sub> form the
            alternating group A<sub>n</sub>. Subgroups partition the group into equal-size pieces called
            <strong> cosets</strong>, leading to Lagrange&apos;s beautiful theorem.
          </p>
        </DeepDive>
        <DeepDive title="Subgroup Highlighter" accentColor="teal">
          <p>
            Select a subgroup and watch it light up on the Cayley diagram. Notice how
            subgroup elements cluster together.
          </p>
          <p>
            <strong>Key insight:</strong> A subgroup is a subset that is itself a group
            under the same operation. It must contain the identity, be closed under
            multiplication, and contain all inverses.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Coset Painter */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Coset Coloring
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose a group and a subgroup to color each of its cosets. Every
          element gets exactly one color, and every color covers the same number
          of elements.
        </p>
        <CosetPainter />
        <DeepDive title="Coset Coloring" accentColor="teal">
          <p>
            Color each coset a different color on the Cayley diagram. The cosets form a
            perfect partition -- every element belongs to exactly one coset, and all
            cosets have the same size.
          </p>
          <p>
            <strong>Key insight:</strong> Left cosets gH = {'{ gh : h in H }'}. They
            partition G into |G|/|H| pieces, each of size |H|. This is why subgroup
            order always divides group order.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Lagrange */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Lagrange&apos;s Theorem
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose a group and compare each subgroup&apos;s order with the
          group&apos;s order. Every subgroup order divides it.
        </p>
        <LagrangeVisual />
        <DeepDive title="Lagrange&apos;s Theorem" accentColor="teal">
          <p>
            For any finite group G and subgroup H, |H| divides |G|. Explore different
            groups and see that every subgroup order is a divisor of the group order.
          </p>
          <p>
            <strong>Key insight:</strong> Lagrange&apos;s theorem is a powerful constraint.
            A group of order 12 can only have subgroups of order 1, 2, 3, 4, 6, or 12.
            The converse is false: not every divisor need correspond to a subgroup.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-teal-50 to-cyan-50 dark:from-teal-900/20 dark:to-cyan-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>
            <strong>Subgroups</strong> -- smaller groups living inside larger ones
          </li>
          <li>
            <strong>Cosets</strong> -- translates of a subgroup that partition the group into equal-size pieces
          </li>
          <li>
            <strong>Lagrange&apos;s theorem</strong> -- |H| always divides |G|
          </li>
          <li>
            <strong>Index</strong> -- [G:H] = |G|/|H| = number of cosets
          </li>
        </ul>
      </section>
    </GroupTheoryPageLayout>
  );
}
