import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { GroupTheoryPageLayout } from '@/components/GroupTheory/GroupTheoryPageLayout';
import { CosetPainter } from '@/components/GroupTheory/Subgroups/CosetPainter';
import { LagrangeVisual } from '@/components/GroupTheory/Subgroups/LagrangeVisual';
import { SubgroupHighlighter } from '@/components/GroupTheory/Subgroups/SubgroupHighlighter';
import { Closing, Drawer, Fact, LessonLink, Opening, Part, Prose } from '@/components/GroupTheory/shared/Lesson';

export default function SubgroupsAndCosetsPage() {
  return (
    <GroupTheoryPageLayout slug="subgroups-and-cosets">
      <Opening title="Subgroups and Cosets">
        Inside most groups there are smaller ones. Shift a subgroup by any element and it lands exactly on itself or clear of itself, never half on. That one observation controls the sizes of subgroups more tightly than you might expect.
      </Opening>

      <Part title="Every Subgroup at Once" intro="The numbers at the side count elements. A line means that the lower subgroup lies inside the upper one. Tap one to light its elements up in the diagram." demo={<SubgroupHighlighter />} minHeight={1000}>
        <Fact kind="Definition">
          A <strong>subgroup</strong> is a subset that is a group under the same rule. It must contain <em>e</em>, and the products and inverses of everything in it.
        </Fact>
        <Prose>
          Compare Z<sub>12</sub>, which has one subgroup for each number that divides 12, with S<sub>4</sub>, which has thirty. Q<sub>8</sub> is odd in another way: every subgroup of it is a square here, although the group is not abelian.
        </Prose>
      </Part>

      <Part title="Left and Right" intro="Multiply the whole subgroup by g on one side or the other. Each picture is cut into equal pieces. Tap a dot to choose g, and drag to turn both." demo={<CosetPainter />} minHeight={1000}>
        <Fact kind="Definition">
          For a subgroup <em>H</em> and an element <em>g</em>, the <strong>left coset</strong> <em>gH</em> is the set of all products <em>gh</em> with <em>h</em> in <em>H</em>. The <strong>right coset</strong> <em>Hg</em> is the set of all <em>hg</em>.
        </Fact>
        <Prose>
          Arrows in a Cayley diagram multiply on the right. So if the subgroup is made by some of the arrows, its left cosets are copies of one another that hold together in the picture, while its right cosets may be scattered.
        </Prose>
      </Part>

      <Part title="Lagrange’s Theorem, Put to the Test" intro="Tap dots to build any set that contains e. The second picture lists its shifted copies. The third reports on every possible set, all of them tested." demo={<LagrangeVisual />} minHeight={1100}>
        <Fact name="Lagrange">The number of elements in a subgroup divides the number of elements in the group.</Fact>
        <Drawer title="The proof is in the second picture">
          <p>
            Suppose two left cosets share an element: <em>ah</em> = <em>bk</em>, with <em>h</em> and <em>k</em> in <em>H</em>. Then <em>a</em> = <em>b</em>(<em>kh</em><sup>−1</sup>) lies in <em>bH</em>, and so does everything in <em>aH</em>. By the same argument <em>bH</em> lies in <em>aH</em>, so they are equal. Two
            cosets are the same or have nothing in common.
          </p>
          <p>
            Every element <em>g</em> is in the coset <em>gH</em>, and every coset has as many elements as <em>H</em>, because multiplying by <em>g</em> can be undone. So the group is cut into equal pieces.
          </p>
          <p>
            Joseph-Louis Lagrange proved a special case in 1771, about how many different values a formula takes when its variables are rearranged. Groups had not been defined, and the general statement came decades later.
          </p>
        </Drawer>
        <Prose>
          The theorem runs in one direction only. A<sub>4</sub> has twelve elements and no subgroup of six. <LessonLink slug="sylow-theorems">Sylow Theorems</LessonLink> says which sizes are guaranteed.
        </Prose>
      </Part>

      <Closing
        points={[
          'The subgroups of a group, joined by which contains which, form its subgroup lattice.',
          'The cosets of a subgroup cut the group into pieces of equal size.',
          'So the order of a subgroup divides the order of the group, and so does the order of any element.',
          'Left and right cosets can cut a group in different ways. When they agree, the subgroup is normal.',
        ]}
      >
        <ModuleLink href="/galois-theory/fundamental-theorem">The Fundamental Theorem of Galois Theory</ModuleLink>, where a subgroup lattice is matched with a lattice of fields, and <ModuleLink href="/set-theory/equivalence-relations">Equivalence Relations</ModuleLink>.
      </Closing>
    </GroupTheoryPageLayout>
  );
}
