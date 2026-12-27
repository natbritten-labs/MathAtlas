import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { AlgebraicTopologyPageLayout } from '@/components/AlgebraicTopology/AlgebraicTopologyPageLayout';
import { DemoSection, LINK, Prose } from '@/components/ConvexityAndPolytopes/shared/DemoSection';
import { CrushDemo } from '@/components/AlgebraicTopology/Holes/CrushDemo';
import { HoleFinderDemo } from '@/components/AlgebraicTopology/Holes/HoleFinderDemo';
import { NearSightedCountersDemo } from '@/components/AlgebraicTopology/Holes/NearSightedCountersDemo';

export const metadata: Metadata = {
  title: 'Arithmetic That Sees Holes | Algebraic Topology | MathAtlas',
  description:
    'Carve any shape and have its holes found and ringed by whole-number arithmetic, torsion included. Then count holes with helpers who each see four squares.',
};

export default function ArithmeticThatSeesHolesPage() {
  return (
    <AlgebraicTopologyPageLayout slug="arithmetic-that-sees-holes">
      <PageHeader title="Arithmetic That Sees Holes" theme="rose">
        <p>You see at once that a ring has a hole. A computer sees a list of dots. How can a sum, done by somebody who never looks at the picture, know that there is a hole in it? And a harder one: how could it know about holes in a shape nobody can picture?</p>
      </PageHeader>

      <DemoSection title="The Hole Finder" try="Tap the shape to cut or glue, or draw in the flat picture. Every hole gets a loop round it. Then choose walls that are glued with a twist." demo={<HoleFinderDemo />} minHeight={1250}>
        <Prose>
          A yellow loop goes round a tunnel, and a closed wall wraps a hollow. The program has no idea what a tunnel looks like. It has a list of dots, edges, squares and cubes, and it asks one question about them: which loops are the rim of something in the shape? Loops that are no rim go round a hole.
        </Prose>
        <Prose>
          Counting such loops as equal when their difference is a rim gives a group, called <em>homology</em>, and this module is about what it can do. H<sub>0</sub> counts the pieces, H<sub>1</sub> the loops, H<sub>2</sub> the hollows. All of it here is worked out with whole numbers, not with fractions, because in a room with twisted walls whole numbers see more: a loop that is no rim, while the same loop run twice is one.
        </Prose>
        <DeepDive title="What exactly is counted" accentColor="rose">
          <p>Write C<sub>k</sub> for the sums, with whole-number weights, of cells of dimension <em>k</em>: dots, edges, squares, cubes. The boundary map ∂ sends each cell to the sum of its sides with signs. A sum <em>z</em> with ∂<em>z</em> = 0 is a <em>cycle</em>, a sum of the form ∂<em>c</em> is a <em>boundary</em>, and every boundary is a cycle. Then</p>
          <Formula>H<sub>k</sub> = cycles of dimension <em>k</em> ⁄ boundaries of dimension <em>k</em></Formula>
          <p>This is a finitely generated abelian group, so it is ℤ<sup>b</sup> together with a finite part. The number <em>b</em> is the Betti number, the count of holes, and the finite part is called torsion. <Link href="/algebraic-topology/chain-complexes" className={LINK}>The Boundary Operator</Link> builds this up one step at a time.</p>
          <p>The loops drawn are representatives. Any loop that differs by a rim would do as well, so “the” loop round a hole does not exist, only its class does. That is also why the shape can be cut into finer cells without changing any answer.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Counters Who See Four Squares" try="Paint shapes and watch the two totals. Try to make them differ." demo={<NearSightedCountersDemo />} minHeight={1050}>
        <Prose>
          Set a counter on every corner of the grid. Each looks only at the four squares round it and writes down a small number. The sum of these numbers is the number of pieces minus the number of holes, for every picture you can paint. Local arithmetic knows something about the whole.
        </Prose>
        <TheoremProof kind="Theorem" name="Euler, for pictures made of squares" accent="rose" statement="For a picture made of finitely many unit squares, count its corners V, edges E and squares F, each once. Then V − E + F is the number of pieces minus the number of holes.">
          <p>Look at the edges as roads between corners. Build up the roads one at a time, starting from the V corners alone. A road that joins two separate parts lowers the number of parts by 1. Any other road closes a loop. In the end there are as many parts as the picture has pieces, say <em>p</em>. So V − <em>p</em> roads joined parts, and the other E − V + <em>p</em> closed loops.</p>
          <p>A drawing of roads with that many independent loops divides the plane into E − V + <em>p</em> bounded regions. Of these, F are squares of the picture and the rest are its holes. So the number of holes is E − V + <em>p</em> − F, and <em>p</em> − holes = V − E + F.</p>
          <p>The counters share the work: a corner counts 1, takes half of each edge that ends at it, and a quarter of each square that touches it. Every edge is then taken off once and every square added once.</p>
        </TheoremProof>
        <Prose>
          With only one number coming out, one piece and one hole look the same as two pieces and two holes. To pull the two counts apart we need the groups, not just the sum. More on V − E + F, for solids, is in <ModuleLink href="/convexity-and-polytopes/eulers-formula">Euler’s Formula from Solids</ModuleLink>.
        </Prose>
      </DemoSection>

      <DemoSection title="What Survives Being Crushed" try="Crush safe edges until few are left. Then crush a forbidden one." demo={<CrushDemo />} minHeight={950}>
        <Prose>
          A count is worth something only if it does not depend on how the shape was cut up. Crush a mesh of hundreds of triangles down to a handful, and the homology stays. Break the rule once and it may change.
        </Prose>
        <Prose>
          This is the bargain that the whole module lives on. If two shapes can be bent into each other, their groups agree. So if the groups differ, no amount of bending will do it, and no clever person will ever find a way. The converse fails: shapes with the same groups may be different, and finer tools for that come in <Link href="/algebraic-topology/products-and-duality" className={LINK}>Products and Duality</Link> and <ModuleLink href="/poincare-conjecture/poincares-homology-sphere">Poincaré’s Homology Sphere</ModuleLink>.
        </Prose>
        <DeepDive title="How a shape becomes a group" accentColor="rose">
          <p>Bernhard Riemann and Enrico Betti counted cuts and holes in the nineteenth century. Henri Poincaré made a theory of it in “Analysis Situs” of 1895 and its supplements. For him the answers were numbers. That one should speak of groups instead was the view of Emmy Noether around 1925, and Heinz Hopf, Leopold Vietoris and Walther Mayer worked with groups before the decade was out.</p>
          <p>The gain is large. A continuous map from one space to another gives a map from one group to the other, and doing one map after another gives one map of groups after another. Numbers have no maps between them. This is what makes it possible to prove that some maps cannot exist, as in <Link href="/algebraic-topology/maps-have-degrees" className={LINK}>Maps Have Degrees</Link>, and it is where <ModuleLink href="/category-theory/functors">functors</ModuleLink> come from.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>Homology asks which closed things in a shape are not the rim of something else.</li>
          <li>Pieces minus holes can be added up from local reports. Pieces and holes one by one cannot.</li>
          <li>The groups do not change when the shape is bent or cut up in another way. So different groups mean different shapes.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">See also: <Link href="/algebraic-topology/building-spaces" className={LINK}>Building Spaces</Link> for what the computer’s list looks like, <ModuleLink href="/topology/surfaces">Surfaces</ModuleLink> for the shapes with handles, and <ModuleLink href="/tda">Topological Data Analysis</ModuleLink> for holes in clouds of points.</p>
      </SummaryCard>
    </AlgebraicTopologyPageLayout>
  );
}
