import React from 'react';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { GroupTheoryPageLayout } from '@/components/GroupTheory/GroupTheoryPageLayout';
import { HomomorphismMapper } from '@/components/GroupTheory/Homomorphisms/HomomorphismMapper';
import { IsomorphismDetector } from '@/components/GroupTheory/Homomorphisms/IsomorphismDetector';
import { KernelVisualizer } from '@/components/GroupTheory/Homomorphisms/KernelVisualizer';
import { Closing, Drawer, Fact, LessonLink, Opening, Part, Prose } from '@/components/GroupTheory/shared/Lesson';

export default function HomomorphismsPage() {
  return (
    <GroupTheoryPageLayout slug="homomorphisms">
      <Opening title="Homomorphisms">
        To compare two groups, send the elements of one to elements of the other so that products go to products. Such a map can lose information, but it cannot get anything wrong. What it loses is itself a subgroup.
      </Opening>

      <Part title="Send the Generators" intro="Decide where each generator of the first group goes. Every other dot takes the colour that this forces on it, until two paths disagree." demo={<HomomorphismMapper />} minHeight={1100}>
        <Fact kind="Definition">
          A <strong>homomorphism</strong> from <em>G</em> to <em>H</em> is a map <em>f</em> with <em>f</em>(<em>ab</em>) = <em>f</em>(<em>a</em>) <em>f</em>(<em>b</em>) for all <em>a</em> and <em>b</em>.
        </Fact>
        <Prose>
          A generator must go to an element whose order divides its own, but that is not enough. The images have to satisfy every relation that the generators do. Look for one from A<sub>4</sub> to Z<sub>2</sub> other than the one that sends everything to <em>e</em>: there is none.
        </Prose>
      </Part>

      <Part title="The Shadows of a Cube" intro="Turn a cube, but watch only its axes, or its diagonals, or the two tetrahedra hidden in its corners. Each tap on a dot makes a different one of the 24 turns." demo={<KernelVisualizer />} minHeight={1000}>
        <Fact name="the first isomorphism theorem">
          The <strong>kernel</strong> of a homomorphism, everything it sends to <em>e</em>, is a normal subgroup <em>K</em> of <em>G</em>. The image is a copy of the quotient <em>G</em>/<em>K</em>.
        </Fact>
        <Prose>
          The four diagonals show everything, so the turns of a cube are a copy of S<sub>4</sub>. The three axes miss the half-turns about the faces, and what they see is a copy of S<sub>3</sub>. That the larger group S<sub>4</sub> folds down onto S<sub>3</sub> is rare. It is the reason why a quartic
          equation can be solved by way of a cubic.
        </Prose>
        <Drawer title="Why the kernel is always normal">
          <p>If <em>k</em> is in the kernel and <em>g</em> is anything, then</p>
          <Formula>
            <em>f</em>(<em>gkg</em><sup>−1</sup>) = <em>f</em>(<em>g</em>) <em>e</em> <em>f</em>(<em>g</em>)<sup>−1</sup> = <em>e</em>,
          </Formula>
          <p>
            so <em>gkg</em><sup>−1</sup> is in the kernel too. Two elements go to the same place exactly when they lie in the same coset of the kernel, so the map loses the difference between members of a coset and nothing else. In the other direction, every normal subgroup is the kernel of the map that sends each element to its
            coset.
          </p>
        </Drawer>
      </Part>

      <Part title="The Same Group in Disguise" intro="Two tables with different entries can be the same group. If they are, some rearrangement of the second gives the first." demo={<IsomorphismDetector />} minHeight={900}>
        <Prose>
          A homomorphism that loses nothing and reaches everything is an <strong>isomorphism</strong>. Finding one settles that two groups are the same. Showing that none exists takes a different kind of evidence: a property that a matching would have to preserve, and that only one of them has.{' '}
          <LessonLink slug="the-group-zoo">The Group Zoo</LessonLink> is a list with every such duplicate removed.
        </Prose>
      </Part>

      <Closing
        points={[
          'A homomorphism is settled by where the generators go, and it exists only if their images satisfy the same relations.',
          'The kernel is what the map sends to the identity. It is always a normal subgroup.',
          'The order of the group is the order of the kernel times the order of the image.',
          'An isomorphism is a perfect match. Isomorphic groups have the same answer to every question about structure.',
        ]}
      >
        <ModuleLink href="/representation-theory/group-actions">Group Actions</ModuleLink> and representations, <ModuleLink href="/rings-and-fields/homomorphisms">Ring Homomorphisms</ModuleLink>, and <ModuleLink href="/galois-theory/solvability">Solvability</ModuleLink> for the cubic behind the quartic.
      </Closing>
    </GroupTheoryPageLayout>
  );
}
