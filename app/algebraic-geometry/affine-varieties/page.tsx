import type { Metadata } from 'next';
import { AlgebraicGeometryPageLayout } from '@/components/AlgebraicGeometry/AlgebraicGeometryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { AlgebraicCurveGallery } from '@/components/AlgebraicGeometry/AffineVarieties/AlgebraicCurveGallery';

export const metadata: Metadata = {
  title: 'What Is an Affine Variety? Explore Plane Curves | MathAtlas',
  description:
    'Pick a polynomial and plot the points where it vanishes. Compare a circle, a crossing and a loop, then see how coordinate rings describe affine varieties.',
};

export default function AffineVarietiesPage() {
  return (
    <AlgebraicGeometryPageLayout slug="affine-varieties">
      <PageHeader title="Affine Varieties & Coordinate Rings" theme="violet">
        <p>
          Write down a polynomial, ask where it equals zero, and a shape appears. Those zero
          sets are <strong>affine varieties</strong>, the basic objects of algebraic geometry.
        </p>
      </PageHeader>

      {/* Demo: Algebraic Curve Gallery */}
      <section className="space-y-4">
        <SectionHeader
          title="Plane Algebraic Curves"
          theme="violet"
          description={
            <p>
              Pick a curve from the menu to draw V(f), the points where f(x, y) = 0. Compare the
              smooth circle with the lemniscate&rsquo;s crossing and the folium&rsquo;s loop.
            </p>
          }
        />
        <AlgebraicCurveGallery />
        <DeepDive title="Zero Sets and the V(I) Functor" accentColor="violet">
          <p>
            An <strong>affine variety</strong> is the set of common zeros of a collection of
            polynomials in affine space k<sup>n</sup>. Given an ideal I &sube; k[x<sub>1</sub>,
            &hellip;, x<sub>n</sub>], the variety V(I) consists of all points where every
            polynomial in I vanishes. This simple definition — &quot;where do the polynomials
            equal zero?&quot; — is the foundation of algebraic geometry.
          </p>
          <p>
            For a single polynomial f &isin; k[x, y], the variety V(f) is a curve in the
            plane — a parabola, an ellipse, or something more exotic. For an ideal I = (f<sub>1</sub>,
            &hellip;, f<sub>r</sub>), the variety V(I) is the intersection of the individual
            zero sets. The map V sends larger ideals to smaller varieties: if I &sube; J, then
            V(J) &sube; V(I). This order-reversing correspondence is the first hint of the
            deep duality between algebra and geometry.
          </p>
          <p>
            The <strong>Zariski topology</strong> on k<sup>n</sup> declares the varieties V(I)
            to be the closed sets. Unlike the Euclidean topology, Zariski-open sets are large
            and dense — the complement of a hypersurface is open, and nonempty open sets are
            never disjoint. This coarse topology is perfectly adapted to algebraic (rather than
            analytic) questions.
          </p>
        </DeepDive>
        <DeepDive title="Coordinate Rings and Quotient Algebras" accentColor="violet">
          <p>
            The <strong>coordinate ring</strong> k[V] = k[x<sub>1</sub>, &hellip;,
            x<sub>n</sub>]/I(V) captures the algebraic structure of a variety. It is the ring
            of polynomial functions on V, and its algebraic properties (prime ideals, dimension,
            nilpotents) reflect the geometric properties of V. This tight correspondence between
            algebra and geometry — explored further in the Rings &amp; Fields module — is what
            makes algebraic geometry so powerful.
          </p>
          <p>
            The coordinate ring k[V] is the quotient k[x<sub>1</sub>, &hellip;,
            x<sub>n</sub>]/I(V), where I(V) is the ideal of all polynomials vanishing on V.
            Two polynomials define the same function on V precisely when their difference lies
            in I(V). The ring k[V] is a finitely generated reduced k-algebra, and conversely
            every such algebra arises as the coordinate ring of some affine variety.
          </p>
          <p>
            Geometric properties translate directly: V is irreducible if and only if k[V] is
            an integral domain. The dimension of V equals the Krull dimension of k[V]. Points
            of V correspond to maximal ideals of k[V] (when k is algebraically closed). This
            dictionary — the foundation of the Nullstellensatz lesson — turns geometric
            intuition into algebraic computation and vice versa.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>An affine variety is the zero set of a collection of polynomials.</li>
          <li>Bigger ideals give smaller varieties.</li>
          <li>The coordinate ring k[V] is the ring of polynomial functions on V.</li>
          <li>Points of V match maximal ideals of k[V] over an algebraically closed field.</li>
        </ul>
      </SummaryCard>
    </AlgebraicGeometryPageLayout>
  );
}
