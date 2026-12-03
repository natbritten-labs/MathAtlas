import type { Metadata } from 'next';
import { AlgebraicGeometryPageLayout } from '@/components/AlgebraicGeometry/AlgebraicGeometryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { IntersectionCounter } from '@/components/AlgebraicGeometry/BezoutsTheorem/IntersectionCounter';

export const metadata: Metadata = {
  title: 'B\u00e9zout\u2019s Theorem & Intersection Theory | Algebraic Geometry | MathAtlas',
  description:
    'Explore B\u00e9zout\u2019s theorem: two projective curves of degrees d and e intersect in exactly d\u00b7e points, counted with multiplicity.',
};

export default function BezoutsTheoremPage() {
  return (
    <AlgebraicGeometryPageLayout slug="bezouts-theorem">
      <PageHeader title="B&eacute;zout&apos;s Theorem & Intersection Theory" theme="violet">
        <p>
          A line meets a conic twice, two conics meet four times: curves of degrees d and e cross
          in d &middot; e points. Making that true every time takes some careful counting.
        </p>
      </PageHeader>

      {/* Demo: Intersection Counter */}
      <section className="space-y-4">
        <SectionHeader
          title="Intersection Counter"
          theme="violet"
          description={
            <p>
              Pick two curves and compare the B&eacute;zout count d<sub>1</sub>&times;d<sub>2</sub> with the
              points you can see. The missing ones are complex or lie at infinity.
            </p>
          }
        />
        <IntersectionCounter />
        <DeepDive title="The Three Conditions for Exact Counts" accentColor="violet">
          <p>
            <strong>B&eacute;zout&apos;s theorem</strong> is one of the most elegant results in
            algebraic geometry: two projective plane curves C<sub>1</sub> and C<sub>2</sub> of
            degrees d and e, with no common component, intersect in exactly d &middot; e points
            — provided we count correctly. &quot;Counting correctly&quot; means working in
            projective space CP<sup>2</sup>, over an algebraically closed field, and assigning
            each intersection point its proper <strong>multiplicity</strong>.
          </p>
          <p>
            B&eacute;zout&apos;s theorem requires three conditions to give exact counts.
            First, <strong>work in projective space</strong>: in the affine plane, a line
            and a parabola might meet in 0, 1, or 2 points, but in CP<sup>2</sup> the
            &quot;missing&quot; intersections appear at infinity. Second, <strong>work over
            an algebraically closed field</strong>: the real curves x&sup2; + y&sup2; = 1 and
            x&sup2; + y&sup2; = -1 don&apos;t meet over R, but they do over C. Third,{' '}
            <strong>count with multiplicity</strong>: a tangent line meets a conic in one
            geometric point, but with intersection multiplicity 2.
          </p>
          <p>
            The intersection multiplicity at a point p can be defined as the dimension of the
            local ring O<sub>p</sub>/(f, g), where f and g define the two curves. For
            transverse intersections this gives 1; for tangencies, cusps, or higher-order
            contacts, it gives larger values. The sum of all multiplicities always equals
            d &middot; e.
          </p>
        </DeepDive>
        <DeepDive title="From Curves to Higher Dimensions" accentColor="violet">
          <p>
            This theorem unifies many classical results. A line meets a conic in 2 points
            (1 &middot; 2 = 2). Two conics meet in 4 points (2 &middot; 2 = 4). A line meets a
            cubic in 3 points (1 &middot; 3 = 3) — the very fact that makes the group law on
            elliptic curves possible. B&eacute;zout&apos;s theorem is the starting point of
            intersection theory, which generalizes these counts to higher dimensions.
          </p>
          <p>
            B&eacute;zout&apos;s theorem generalizes: n hypersurfaces of degrees d<sub>1</sub>,
            &hellip;, d<sub>n</sub> in CP<sup>n</sup> meet in d<sub>1</sub> &middot; d<sub>2</sub>{' '}
            &middot; &hellip; &middot; d<sub>n</sub> points (counted with multiplicity),
            provided they intersect in finitely many points. Modern intersection theory,
            developed by Fulton and MacPherson, extends these ideas to arbitrary subvarieties
            using the <strong>Chow ring</strong> — a graded ring whose multiplication encodes
            intersection products. The degree of the product class gives the intersection
            number.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>Curves of degrees d and e meet in exactly d &middot; e points, counted correctly.</li>
          <li>Count in projective space, so no points escape to infinity.</li>
          <li>Count complex points and multiplicities, so none hide or merge.</li>
          <li>In CP<sup>n</sup>, n hypersurfaces meet in the product of their degrees.</li>
        </ul>
      </SummaryCard>
    </AlgebraicGeometryPageLayout>
  );
}
