import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { Formula, TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { AlgebraicTopologyPageLayout } from '@/components/AlgebraicTopology/AlgebraicTopologyPageLayout';
import { DemoSection, LINK, Prose } from '@/components/ConvexityAndPolytopes/shared/DemoSection';
import { CupOnTrianglesDemo } from '@/components/AlgebraicTopology/Products/CupOnTrianglesDemo';
import { DualCellsDemo } from '@/components/AlgebraicTopology/Products/DualCellsDemo';
import { SameHolesDemo } from '@/components/AlgebraicTopology/Products/SameHolesDemo';

export const metadata: Metadata = {
  title: 'Products and Duality | Algebraic Topology | MathAtlas',
  description:
    'Tell a torus from a sphere with two circles by crossing curves, multiply rules triangle by triangle, and swap the corners and faces of a surface.',
};

export default function ProductsAndDualityPage() {
  return (
    <AlgebraicTopologyPageLayout slug="products-and-duality">
      <PageHeader title="Products and Duality" theme="rose">
        <p>Here are two spaces with one piece, two loops and one hollow each. All their homology groups agree. Yet one is a torus and the other a ball with two rings stuck to it, and surely these are not the same. What does the torus have that the count of holes misses?</p>
      </PageHeader>

      <DemoSection title="Same Holes, Different Shape" try="Draw two curves on the torus and count crossings with signs. Then change to the other space." demo={<SameHolesDemo />} minHeight={1100}>
        <Prose>
          On the torus, two loops that go round in different directions have to meet. Wobble them as you like, and the crossings, counted with signs, add up to the same number. On the ball with two rings the loops touch in just one point and could never cross. The way loops meet is a piece of information that no group holds. It is a product.
        </Prose>
        <Prose>
          In cohomology the product of a class in H<sup>p</sup> and one in H<sup>q</sup> lies in H<sup>p+q</sup>. It is written <em>a</em> ∪ <em>b</em> and called the <em>cup product</em>. On a surface, for two classes that belong to curves, it counts the crossings.
        </Prose>
        <TheoremProof kind="Theorem" accent="rose" statement="The torus and the sphere with two circles attached at a point have the same homology, but neither can be bent into the other.">
          <p>Both have H<sub>0</sub> = ℤ, H<sub>1</sub> = ℤ<sup>2</sup>, H<sub>2</sub> = ℤ. A homotopy equivalence would give an isomorphism of cohomology in every dimension that respects cup products.</p>
          <p>Let Y be the sphere S with the circles. The map from Y to the two circles that squeezes the sphere to a point gives an isomorphism on H<sup>1</sup>. So any two classes <em>a</em>, <em>b</em> of H<sup>1</sup>(Y) come from the two circles. There H<sup>2</sup> is 0, so their product is 0, and so is <em>a</em> ∪ <em>b</em>.</p>
          <p>On the torus the classes <em>a</em> and <em>b</em> of the two directions have a product that takes the value 1 on the whole torus. This can be added up on a square cut into two triangles, as in the next demo. So the products differ.</p>
        </TheoremProof>
      </DemoSection>

      <DemoSection title="Multiply on Triangles" try="Tap corners to bend a line. Other triangles light up. Then try the projective plane." demo={<CupOnTrianglesDemo />} minHeight={950}>
        <Prose>
          How do you multiply two rules on edges? With a formula that looks too simple. Number the corners. On a triangle, use the first rule on its first edge and the second rule on its second edge, and multiply.
        </Prose>
        <Formula>(<em>a</em> ∪ <em>b</em>)[<em>u v w</em>] = <em>a</em>[<em>u v</em>] · <em>b</em>[<em>v w</em>]</Formula>
        <Prose>
          The lines in the picture cross the edges on which a rule is not 0. Bend a line and the triangles that light up change, while the sum stays. On the projective plane, counted modulo 2, even <em>a</em> ∪ <em>a</em> is not 0: any two lines there meet.
        </Prose>
        <DeepDive title="Why the formula works" accentColor="rose">
          <p>In general, for a rule <em>a</em> of dimension <em>p</em> and <em>b</em> of dimension <em>q</em>, the product takes <em>a</em> on the first <em>p</em> + 1 corners and <em>b</em> on the last <em>q</em> + 1, which share one corner. A short calculation gives δ(<em>a</em> ∪ <em>b</em>) = δ<em>a</em> ∪ <em>b</em> + (−1)<sup>p</sup> <em>a</em> ∪ δ<em>b</em>. So products of cocycles are cocycles, and changing a factor by a coboundary changes the product by one.</p>
          <p>On rules the product is not symmetric, and it depends on the numbering. On classes it does not, and <em>b</em> ∪ <em>a</em> = (−1)<sup>pq</sup> <em>a</em> ∪ <em>b</em>. For two classes of dimension 1 on an oriented surface this is the change of sign when the curves are swapped.</p>
          <p>J. W. Alexander and Andrei Kolmogorov proposed a product independently at the Moscow conference of 1935, with a formula that landed in the wrong dimension. Eduard Čech and Hassler Whitney put it right soon after.</p>
          <p>Homology has no such product, because a space has a natural map to its square, <em>x</em> ↦ (<em>x</em>, <em>x</em>), and none back. The product needs a map that goes the way cohomology goes.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Corners for Faces" try="Move the slider and watch each edge turn into its partner." demo={<DualCellsDemo />} minHeight={950}>
        <Prose>
          Put a new corner in the middle of every face and join the new corners across the edges. Each old corner is now in the middle of a new face. The new pattern lies on the same surface, but its boundary matrices are the old ones turned over. This gives the most beautiful symmetry of the whole theory.
        </Prose>
        <TheoremProof kind="Theorem" name="Poincaré duality" accent="rose" statement={<>Let M be a closed, connected, oriented manifold of dimension <em>n</em>. Then H<sup>k</sup>(M) ≅ H<sub>n−k</sub>(M) for every <em>k</em>. Without an orientation the same holds with coefficients ℤ/2.</>}>
          <p>This is the argument for a manifold that is cut into simplices in such a way that the dual cells are balls, which is so for every smooth triangulation. To each simplex <em>s</em> of dimension <em>k</em> belongs the dual cell <em>s</em>′ of dimension <em>n</em> − <em>k</em>, which crosses it at its middle.</p>
          <p>The simplex <em>s</em> is a side of <em>t</em> exactly when <em>t</em>′ is a side of <em>s</em>′. If M is oriented, orient each <em>s</em>′ so that <em>s</em> and <em>s</em>′ together give the orientation of M. Then the sign with which <em>s</em> occurs in ∂<em>t</em> is, up to a sign that depends only on <em>k</em>, the one with which <em>t</em>′ occurs in ∂<em>s</em>′.</p>
          <p>So sending the rule “1 on <em>s</em>, 0 elsewhere” to the cell <em>s</em>′ turns δ into ± ∂. Rules on simplices of dimension <em>k</em> become chains of dual cells of dimension <em>n</em> − <em>k</em>, and cohomology becomes homology. The dual cells are another way to cut up M, so they give its homology.</p>
        </TheoremProof>
        <DeepDive title="What follows at once" accentColor="rose">
          <p>The Betti numbers read the same from both ends: b<sub>k</sub> = b<sub>n−k</sub>. If <em>n</em> is odd, the terms of b<sub>0</sub> − b<sub>1</sub> + … cancel in pairs, so χ = 0 for every closed manifold of odd dimension. With ℤ/2 as coefficients, this also covers those that can’t be oriented.</p>
          <p>Duality and product fit together. On a closed oriented manifold, and up to torsion, the product H<sup>k</sup> × H<sup>n−k</sup> → ℤ is perfect: in suitable bases its matrix has determinant ±1. In dimension four, on H<sup>2</sup>, this is a symmetric form in whole numbers. Michael Freedman showed in 1982 that it nearly determines a closed simply connected topological manifold of dimension four. For even forms it does so completely, and for odd ones there are just two manifolds for each form.</p>
          <p>Hodge theory adds more symmetry when the manifold is a smooth projective variety: see <ModuleLink href="/hodge-conjecture">The Hodge Conjecture</ModuleLink>.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>Cohomology classes can be multiplied. On surfaces this counts how curves cross.</li>
          <li>The torus and a sphere with two circles have the same homology and different products.</li>
          <li>On a closed oriented manifold of dimension <em>n</em>, holes of dimension <em>k</em> pair up with holes of dimension <em>n</em> − <em>k</em>.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">See also: <Link href="/algebraic-topology/cohomology" className={LINK}>Cohomology</Link> for the rules themselves, <ModuleLink href="/knot-theory/linking-number">The Linking Number</ModuleLink> for crossings with signs in space, and <Link href="/algebraic-topology/applications" className={LINK}>Applications</Link> for a proof that rests on <em>a</em> ∪ <em>a</em> not being 0.</p>
      </SummaryCard>
    </AlgebraicTopologyPageLayout>
  );
}
