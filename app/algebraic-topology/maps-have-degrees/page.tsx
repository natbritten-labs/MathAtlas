import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { TheoremProof } from '@/components/ProofTechniques/shared/Proof';
import { AlgebraicTopologyPageLayout } from '@/components/AlgebraicTopology/AlgebraicTopologyPageLayout';
import { DemoSection, LINK, Prose } from '@/components/ConvexityAndPolytopes/shared/DemoSection';
import { CombDemo } from '@/components/AlgebraicTopology/Degree/CombDemo';
import { GaussMapDemo } from '@/components/AlgebraicTopology/Degree/GaussMapDemo';
import { WrapSphereDemo } from '@/components/AlgebraicTopology/Degree/WrapSphereDemo';

export const metadata: Metadata = {
  title: 'Maps Have Degrees | Algebraic Topology | MathAtlas',
  description:
    'Comb the hair on a ball, a torus and a two-handled surface and watch the bald spots add up. Wrap a ball round a ball and count how often it is covered.',
};

export default function MapsHaveDegreesPage() {
  return (
    <AlgebraicTopologyPageLayout slug="maps-have-degrees">
      <PageHeader title="Maps Have Degrees" theme="rose">
        <p>Try to comb a coconut so that every hair lies flat. You will always end with a crown, or with two. On a hairy ring you could do it. Is that a lack of patience, or is there a number behind it that you can’t comb away?</p>
      </PageHeader>

      <DemoSection title="Comb the Hair" try="Comb with your finger, on the ball, the torus and the surface with two handles. Then smooth it all." demo={<CombDemo />} minHeight={1100}>
        <Prose>
          Walk once round a bald spot and watch the hair. It turns a whole number of times, and this number is the <em>index</em> of the spot. A crown and a whirl have index +1, a spot like a mountain pass has −1. Comb as much as you like: the sum of the indices always is the Euler characteristic.
        </Prose>
        <TheoremProof kind="Theorem" name="Poincaré and Hopf" accent="rose" statement={<>Let M be a compact smooth manifold without boundary, and let <em>v</em> be a smooth field of tangent vectors with finitely many zeros. Then the sum of the indices of the zeros is χ(M).</>}>
          <p>Here is the argument for surfaces. <em>First</em>, the sum is the same for all fields. Take two fields <em>v</em> and <em>w</em>, and cut the surface into small triangles, with no zeros on the edges and at most one zero of each inside. Along the rim of a triangle, the index of <em>v</em> minus the index of <em>w</em> is the number of times that <em>v</em> turns relative to <em>w</em>. Add this up over all triangles. Each edge is run once in each direction, so the turns cancel, and the difference is 0.</p>
          <p><em>Second</em>, one field gives χ. Take a triangulation, and let the hair stream from the middle of each triangle to the middles of its sides and on to its corners. There is a source in each triangle, with index 1, a pass at the middle of each edge, with index −1, and a sink at each corner, with index 1. The sum is F − E + V.</p>
        </TheoremProof>
        <Prose>
          The torus is the only closed surface with two sides that can be combed. In higher dimensions the theorem holds too: a closed manifold in one piece has a field without zeros exactly when χ = 0. How many independent fields a sphere has is another matter: see <Link href="/algebraic-topology/homotopy-groups-of-spheres" className={LINK}>Homotopy Groups of Spheres</Link>.
        </Prose>
      </DemoSection>

      <DemoSection title="Wrap a Ball Round a Ball" try="Drag the coloured dots about. Count the points above the yellow one." demo={<WrapSphereDemo />} minHeight={1000}>
        <Prose>
          The index is a special case of something simpler. A map from a sphere S<sup>n</sup> to itself gives a map from H<sub>n</sub> = ℤ to itself, and such a map is multiplication by a whole number, the <em>degree</em>. To find it, pick a point below and count the points that land on it: + if the map keeps orientation there and − if it reverses it. Every point below that is not at a fold gives the same total.
        </Prose>
        <TheoremProof kind="Theorem" accent="rose" statement={<>The sphere S<sup>n</sup>, for <em>n</em> ≥ 1, has a field of tangent vectors without zeros exactly when <em>n</em> is odd.</>}>
          <p>Suppose there is one, scaled to length 1, and call it <em>v</em>. For each point <em>x</em> move along the great circle in the direction <em>v</em>(<em>x</em>): the point cos(<em>t</em>) <em>x</em> + sin(<em>t</em>) <em>v</em>(<em>x</em>) lies on the sphere. For <em>t</em> from 0 to π this bends the identity into the map <em>x</em> ↦ −<em>x</em>. So the two have the same degree.</p>
          <p>The identity has degree 1. The map <em>x</em> ↦ −<em>x</em> changes the sign of <em>n</em> + 1 coordinates, and each change is a mirror, of degree −1. So its degree is (−1)<sup>n+1</sup>. For the two to agree, <em>n</em> must be odd.</p>
          <p>If <em>n</em> is odd, there is an even number of coordinates. Take them in pairs and let <em>v</em>(<em>x</em>) = (−x<sub>2</sub>, x<sub>1</sub>, −x<sub>4</sub>, x<sub>3</sub>, …). This is at right angles to <em>x</em> and never zero.</p>
        </TheoremProof>
        <DeepDive title="Degree decides everything, for spheres" accentColor="rose">
          <p>Heinz Hopf proved that two maps from S<sup>n</sup> to S<sup>n</sup> can be bent into each other exactly when their degrees agree. So these maps, up to bending, are the whole numbers. For <em>n</em> = 1 the degree is the <ModuleLink href="/topology/winding-numbers">winding number</ModuleLink>.</p>
          <p>Degrees multiply when maps are done one after another. The map <em>z</em> ↦ <em>z</em><sup>d</sup> on the sphere of complex numbers with ∞ has degree <em>d</em>, and so has every polynomial of degree <em>d</em>. A map that misses a point has degree 0. So a polynomial of degree <em>d</em> ≥ 1 hits every point, 0 among them, and that is the fundamental theorem of algebra.</p>
          <p>The same definition works for maps between any two closed, connected, oriented manifolds of the same dimension.</p>
        </DeepDive>
      </DemoSection>

      <DemoSection title="Which Way Does It Face?" try="Dent the surface and move the arrow. Points come and go in pairs." demo={<GaussMapDemo />} minHeight={950}>
        <Prose>
          Each point of a closed surface in space faces some direction, and this gives a map from the surface to the ball of directions. It was studied by Carl Friedrich Gauss. At hills and hollows it keeps orientation, at saddles it reverses it. Its degree is half the Euler characteristic, 1 − <em>g</em> for <em>g</em> handles, however you dent the surface.
        </Prose>
        <DeepDive title="From counting to curvature" accentColor="rose">
          <p>Take the direction of the arrow as “up”. The points that face the arrow or the opposite way are the tops, bottoms and passes of the height, and by the theorem of Poincaré and Hopf, used for the slope of the height, they add up to χ. The two directions share them equally, since the degree is the same for both. So the degree is χ/2.</p>
          <p>The curvature at a point tells by how much the map stretches area there, with a sign. So the integral of the curvature over the surface is the degree times the area of the ball of directions, 4π. That gives the theorem of Gauss and Bonnet: the total curvature is 2πχ. See <ModuleLink href="/differential-geometry">Differential Geometry</ModuleLink>.</p>
        </DeepDive>
      </DemoSection>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="space-y-2 text-sm">
          <li>A map between spheres of the same dimension has a whole number, its degree, and bending cannot change it.</li>
          <li>The indices of the bald spots of a hairy closed surface add up to its Euler characteristic.</li>
          <li>Spheres of even dimension can’t be combed. Spheres of odd dimension can.</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">See also: <ModuleLink href="/topology/winding-numbers">Winding Numbers</ModuleLink> for degree on a circle, <Link href="/algebraic-topology/fixed-points-by-counting" className={LINK}>Fixed Points by Counting</Link> for a cousin of the same count, and <ModuleLink href="/complex-analysis/counting-zeros">Counting Zeros</ModuleLink> for what it does for functions.</p>
      </SummaryCard>
    </AlgebraicTopologyPageLayout>
  );
}
