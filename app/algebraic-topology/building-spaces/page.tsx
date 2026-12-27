import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { AlgebraicTopologyPageLayout } from '@/components/AlgebraicTopology/AlgebraicTopologyPageLayout';
import { DemoSection, LINK, Prose } from '@/components/ConvexityAndPolytopes/shared/DemoSection';
import { AttachDiscDemo } from '@/components/AlgebraicTopology/Building/AttachDiscDemo';
import { ScaffoldDemo } from '@/components/AlgebraicTopology/Building/ScaffoldDemo';
import { SensorsDemo } from '@/components/AlgebraicTopology/Building/SensorsDemo';

export const metadata: Metadata = {
  title: 'Building Spaces | Algebraic Topology | MathAtlas',
  description:
    'Build spaces from dots, edges, triangles and discs, wind a disc several times round a circle, and count hidden things with the Euler characteristic.',
};

export default function BuildingSpacesPage() {
  return (
    <AlgebraicTopologyPageLayout slug="building-spaces">
      <PageHeader title="Building Spaces" theme="rose">
        <p>To compute with a shape you first have to tell a computer what it is. A photograph won’t do. What works is a building plan: take some dots, join these by edges, fill those with triangles, or glue this disc along that circle. What kinds of shapes can be built this way, and what can be read off the plan?</p>
      </PageHeader>

      <DemoSection title="Dots, Edges, Triangles" try="Pick two, three or four dots and add what lies between them. Load one of the ready spaces and take a triangle out." demo={<ScaffoldDemo />} minHeight={1150}>
        <Prose>
          The rule is simple. Every piece is the shape spanned by some of the dots, and whenever a piece is in the plan, so are all its sides. The result is a <em>simplicial complex</em>. The program sees nothing but the list of dots for each piece, and from that list it finds every hole.
        </Prose>
        <Prose>
          Some spaces come out surprisingly small. Seven dots are enough for a torus, and six for the projective plane, which does not fit into ordinary space at all. The six-dot plane shows a finite part in H<sub>1</sub>, a sign of the twist in it.
        </Prose>
        <DeepDive title="What the definition omits" accentColor="rose">
          <p>A finite simplicial complex is a finite set of dots with a family of non-empty subsets, which contains each single dot, and with every set also all its non-empty subsets. A set of <em>k</em> + 1 dots is a simplex of dimension <em>k</em>. To get a space, place the dots so that they are as independent as possible in a space of high dimension and take the solid shapes spanned by the sets.</p>
          <p>Many different plans give the same space. For homology that does not matter, since the answer depends only on the space. It is less obvious than it sounds, and one proves it by defining homology for all spaces at once: see <Link href="/algebraic-topology/homology" className={LINK}>Homology</Link>.</p>
          <p>Not every space has such a plan. Surfaces do, and smooth manifolds of every dimension do. But in dimension four and above there are topological manifolds which have none. Ciprian Manolescu settled the last cases, five and up, in 2013.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Glue a Disc Along Its Rim" try="Move the winding number, then slide the yellow loop. For which windings can it slip off?" demo={<AttachDiscDemo />} minHeight={1000}>
        <Prose>
          Triangles are fine for a machine, but for people there is a shorter way. Take the pieces to be discs and balls, and allow the rim of a disc to be laid down on what is there already in any way, folded or wound several times. A ball glued by its surface to a single point makes a sphere. A square whose sides are glued in pairs makes a torus from one dot, two edges and one disc.
        </Prose>
        <Prose>
          Winding the rim <em>n</em> times round a circle gives a space that ordinary space has no room for, and one with a new kind of behaviour: a loop that is not nothing, but becomes nothing after <em>n</em> rounds. More about this in <Link href="/algebraic-topology/going-round-twice" className={LINK}>Going Round Twice</Link>. Gluing the sides of polygons is taken up in <Link href="/algebraic-topology/gluing-groups" className={LINK}>Gluing Groups</Link> and in <ModuleLink href="/topology/gluing-and-quotients">Gluing and Quotients</ModuleLink>.
        </Prose>
        <DeepDive title="Spaces built from cells" accentColor="rose">
          <p>A <em>CW complex</em> is built in stages. Begin with separate points. Having built everything up to dimension <em>k</em> − 1, glue on balls of dimension <em>k</em>, each by a continuous map from its rim into what is there already. J. H. C. Whitehead introduced these spaces in 1949. If there are infinitely many cells, one asks also that a set is closed when it meets each closed cell in a closed set.</p>
          <p>If a rim is bent to another position without tearing, the glued space stays the same up to homotopy. So only the class of the gluing map matters. For a disc on a circle that is the winding number, and for a disc on any space it is a loop. For a ball on a sphere of lower dimension it is an element of a <Link href="/algebraic-topology/homotopy-groups-of-spheres" className={LINK}>homotopy group of spheres</Link>, so knowing those groups means knowing how spaces can be built from two cells.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Count What You Cannot Tell Apart" try="Each sensor says only how many things it hears. Does the sum find the right number? Show the things and drag them over one another." demo={<SensorsDemo />} minHeight={1050}>
        <Prose>
          The Euler characteristic of a space made of finitely many cells is the number of cells of even dimension minus the number of cells of odd dimension. A point has 1, a disc has 1, a circle 0, a sphere 2, a torus 1 − 2 + 1 = 0. It behaves like an area, and that can be put to work.
        </Prose>
        <TheoremProof kind="Theorem" name="Inclusion and exclusion" accent="rose" statement="If a space with finitely many cells is the union of A and B, each made of whole cells, then χ(A ∪ B) = χ(A) + χ(B) − χ(A ∩ B).">
          <p>Every cell lies in A only, in B only, or in both. In the sum χ(A) + χ(B) the cells of the first two kinds are counted once and those of the third kind twice. The last term takes one of the two away.</p>
        </TheoremProof>
        <Prose>
          Now let <em>h</em> be the number of things heard at each place. Take the places where <em>h</em> is at least 1, those where it is at least 2, and so on, and add the Euler characteristics of these layers. By the theorem this sum is additive in <em>h</em>. One thing whose footprint is a disc contributes 1, so all of them together contribute their number, however they overlap. Yuliy Baryshnikov and Robert Ghrist showed in 2009 how networks of simple sensors could use this.
        </Prose>
        <DeepDive title="The same number from holes" accentColor="rose">
          <p>That χ does not depend on how the space is cut up follows from a second way to compute it, as the alternating sum of the Betti numbers: χ = b<sub>0</sub> − b<sub>1</sub> + b<sub>2</sub> − … The proof is in <Link href="/algebraic-topology/homology" className={LINK}>Homology</Link>. For a product, χ(A × B) = χ(A) χ(B), because the cells of a product are the pairs of cells.</p>
          <p>It is not the only additive count of cells, but it is the only one that does not care about bending. For sets like open discs one has to be careful: the additive version used in the demo is the one for closed layers of a bounded picture.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>A finite list of dots, edges, triangles and solids is enough to describe a great many spaces.</li>
          <li>Discs may be glued along any loop, and only the class of that loop matters.</li>
          <li>The Euler characteristic adds up like an area, so it can count things that overlap.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">See also: <ModuleLink href="/set-theory/equivalence-relations">Equivalence Relations</ModuleLink> for what gluing means, <ModuleLink href="/topology/surfaces">Surfaces</ModuleLink> for the full list of closed surfaces, and <ModuleLink href="/tda/point-clouds-simplicial">Point Clouds</ModuleLink> for complexes built from data.</p>
      </SummaryCard>
    </AlgebraicTopologyPageLayout>
  );
}
