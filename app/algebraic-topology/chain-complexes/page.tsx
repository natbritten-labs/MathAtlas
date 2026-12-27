import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { AlgebraicTopologyPageLayout } from '@/components/AlgebraicTopology/AlgebraicTopologyPageLayout';
import { DemoSection, LINK, Prose } from '@/components/ConvexityAndPolytopes/shared/DemoSection';
import { LeakDemo } from '@/components/AlgebraicTopology/Boundary/LeakDemo';
import { PaintBoundaryDemo } from '@/components/AlgebraicTopology/Boundary/PaintBoundaryDemo';
import { SmithReduceDemo } from '@/components/AlgebraicTopology/Boundary/SmithReduceDemo';

export const metadata: Metadata = {
  title: 'The Boundary Operator | Algebraic Topology | MathAtlas',
  description:
    'Paint triangles and see their rims cancel, balance the flow in a network of pipes, and reduce a boundary matrix by hand until its holes are left over.',
};

export default function ChainComplexesPage() {
  return (
    <AlgebraicTopologyPageLayout slug="chain-complexes">
      <PageHeader title="The Boundary Operator" theme="rose">
        <p>What is the edge of a country? Add up the borders of its provinces, each run through with the land on the left. Every inner border is run through twice, in opposite directions, and drops out. Only the outer edge is left. Can a rule as plain as this be turned into algebra that finds holes?</p>
      </PageHeader>

      <DemoSection title="Paint and See the Rim" try="Paint triangles and watch the edges light up. Then lay edges by hand and ask what they surround. Change the surface." demo={<PaintBoundaryDemo />} minHeight={1100}>
        <Prose>
          Give each triangle a direction of turning. Its rim is then the sum of three directed edges, and an edge run backwards counts as minus the edge. This sum is written ∂, and it is all the geometry we need. Paint as you like: what you get never has ends. An edge with ends is a different matter, and the orange corners show where.
        </Prose>
        <Formula>∂[v<sub>0</sub> v<sub>1</sub> … v<sub>n</sub>] = Σ<sub>i</sub> (−1)<sup>i</sup> [v<sub>0</sub> … v<sub>i−1</sub> v<sub>i+1</sub> … v<sub>n</sub>]</Formula>
        <TheoremProof kind="Theorem" accent="rose" statement="The boundary of a boundary is zero: ∂∂ = 0.">
          <p>Take a simplex with corners v<sub>0</sub>, …, v<sub>n</sub>, and choose two numbers <em>i</em> &lt; <em>j</em>. In ∂∂ of it, the simplex without v<sub>i</sub> and v<sub>j</sub> appears twice. If v<sub>j</sub> is left out first, with sign (−1)<sup>j</sup>, then v<sub>i</sub> is still in place <em>i</em> and leaves with sign (−1)<sup>i</sup>. If v<sub>i</sub> goes first, then v<sub>j</sub> has moved up to place <em>j</em> − 1 and leaves with sign (−1)<sup>j−1</sup>. The two signs together are opposite, and the terms cancel. This is true for every pair, so nothing is left.</p>
        </TheoremProof>
        <Prose>
          Sums with no boundary are called <em>cycles</em>. By the theorem, every rim is a cycle. The interesting cycles are the others, the ones that are not the rim of anything. On the torus you can lay such a loop of edges, and the demo will tell you that no patch has it as its rim.
        </Prose>
      </DemoSection>

      <DemoSection title="No Leaks" try="Tap pipes or loops to change the flow. Can you find a flow without leaks that is not a sum of the loops?" demo={<LeakDemo />} minHeight={850}>
        <Prose>
          In dimension one there is an old picture for all of this. A sum of edges is a flow of water in pipes. The number on an edge says how much runs through it, and the boundary says how much piles up at each junction. A cycle is a flow that leaks nowhere. Gustav Kirchhoff showed in 1847 that such flows are built from finitely many loops, and how to find them: take a tree, and each remaining pipe closes one loop.
        </Prose>
      </DemoSection>

      <DemoSection title="Reduce the Matrix" try="Tap coloured entries until none is left. What survives is the homology. Then try the projective plane." demo={<SmithReduceDemo />} minHeight={1000}>
        <Prose>
          Which cycles are rims? That is a question about a table of whole numbers. Put one row for each edge, or for each loop in a one-dot plan, and one column for each disc. Changing names of loops and discs means adding rows and columns to each other. In the end every row and column has at most one number left, and the answer can be read off.
        </Prose>
        <TheoremProof kind="Theorem" name="Homology from two matrices" accent="rose" statement={<>Let ∂<sub>k</sub> and ∂<sub>k+1</sub> be the boundary matrices of a finite complex, with ranks r<sub>k</sub> and r<sub>k+1</sub>, and let there be n<sub>k</sub> cells of dimension <em>k</em>. Let d<sub>1</sub>, d<sub>2</sub>, … be the numbers left on the diagonal when ∂<sub>k+1</sub> is reduced. Then H<sub>k</sub> is ℤ<sup>b</sup> ⊕ ℤ/d<sub>1</sub> ⊕ ℤ/d<sub>2</sub> ⊕ …, where b = n<sub>k</sub> − r<sub>k</sub> − r<sub>k+1</sub>.</>}>
          <p>The image of ∂<sub>k</sub> is a group of whole-number vectors, so it is free, of rank r<sub>k</sub>. Hence the cycles, the kernel of ∂<sub>k</sub>, split off as a direct summand of C<sub>k</sub>, and they form a free group of rank n<sub>k</sub> − r<sub>k</sub>.</p>
          <p>All columns of ∂<sub>k+1</sub> are cycles. Reduce it by row and column operations over the whole numbers. In the new names, the boundaries are generated by d<sub>1</sub>z<sub>1</sub>, d<sub>2</sub>z<sub>2</sub>, …, where the z<sub>i</sub> belong to a basis of the cycles. So the quotient has a cyclic part of order d<sub>i</sub> for each of the r<sub>k+1</sub> numbers, which is trivial if d<sub>i</sub> = 1, and one ℤ for each basis element that is left.</p>
        </TheoremProof>
        <DeepDive title="Why the reduction always works" accentColor="rose">
          <p>Take a non-zero entry of smallest size. Use it to subtract from the others in its row and column. Either they all become 0, or a smaller entry appears, and you start again with that. Sizes are whole numbers, so this comes to an end. Then go on with the rest of the matrix. Henry Smith described the form in 1861. If one wants each number to divide the next, as he did, a few more steps of the same kind do it, and then the numbers are unique.</p>
          <p>With fractions allowed, every non-zero entry could be made 1, and the numbers d<sub>i</sub> would be lost. That is why this module works with whole numbers, and says so when it does not. Computers reduce such matrices for complexes with millions of cells. The entries can grow very large on the way, which is why programs that only want Betti numbers often count modulo a prime. That can add to a Betti number when the prime divides some d<sub>i</sub>.</p>
        </DeepDive>
        <DeepDive title="Chain complexes in general" accentColor="rose">
          <p>A sequence of abelian groups and maps … → C<sub>2</sub> → C<sub>1</sub> → C<sub>0</sub> in which any two maps in a row give 0 is a <em>chain complex</em>. A chain map between two complexes is a map in each dimension that commutes with ∂. It carries cycles to cycles and boundaries to boundaries, and so gives a map on homology.</p>
          <p>Nothing here needs triangles. Any complex, from algebra or logic or number theory, has homology, and it measures how far the sequence is from being exact. A sequence is <em>exact</em> when its homology is zero everywhere. <Link href="/algebraic-topology/cut-and-compute" className={LINK}>Cut and Compute</Link> lives on such sequences.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>With signs, inner borders cancel and only the rim is left. A rim has no rim.</li>
          <li>Cycles that are not rims go round holes.</li>
          <li>Row and column operations on whole-number matrices find the holes, together with any twists.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">See also: <Link href="/algebraic-topology/homology" className={LINK}>Homology</Link> for what the leftover groups mean, <ModuleLink href="/linear-algebra">Linear Algebra</ModuleLink> for rank and row operations, and <ModuleLink href="/hodge-conjecture/counting-holes">Counting Holes</ModuleLink> for the same count on a mesh you can grow.</p>
      </SummaryCard>
    </AlgebraicTopologyPageLayout>
  );
}
