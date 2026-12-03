import type { Metadata } from 'next';
import { DifferentialGeometryPageLayout } from '@/components/DifferentialGeometry/DifferentialGeometryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { NormalCurvatureDemo } from '@/components/DifferentialGeometry/SecondForm/NormalCurvatureDemo';

export const metadata: Metadata = {
  title: 'The Second Fundamental Form | Differential Geometry | MathAtlas',
  description:
    'Learn how the second fundamental form captures the extrinsic curvature of surfaces - how they bend in 3D space.',
};

export default function SecondFundamentalFormPage() {
  return (
    <DifferentialGeometryPageLayout slug="second-fundamental-form">
      <PageHeader title="The Second Fundamental Form" theme="teal">
        <p>
          A flat sheet and a rolled-up tube measure distances the same way, yet one is clearly bent.
          The <strong>second fundamental form</strong> captures that bending, direction by direction.
        </p>
      </PageHeader>

      {/* Demo: Normal Curvature */}
      <section className="space-y-4">
        <SectionHeader
          title="Normal Curvature Explorer"
          theme="teal"
          description={
            <p>
              Click a point on the surface, then turn the direction slider. Watch κ<sub>n</sub> change:
              red when the surface bends toward the normal, blue when it bends away.
            </p>
          }
        />
        <NormalCurvatureDemo />
        <DeepDive title="The Coefficients L, M, N" accentColor="teal">
          <p>
            While the first fundamental form measures distances <em>within</em> the surface, the
            <strong> second fundamental form</strong> captures how the surface <em>bends</em> in
            the surrounding 3D space.
          </p>
          <p>
            It encodes the <strong>normal curvature</strong> — how much the surface curves in each
            direction — via three coefficients <strong>L, M, N</strong> that describe the rate of
            change of the normal vector.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-muted/50 rounded-md p-4 text-center">
              <div className="font-mono text-lg mb-1">L = ⟨S<sub>uu</sub>, N⟩</div>
              <div className="text-sm">Curvature in u-direction</div>
            </div>
            <div className="bg-muted/50 rounded-md p-4 text-center">
              <div className="font-mono text-lg mb-1">M = ⟨S<sub>uv</sub>, N⟩</div>
              <div className="text-sm">Mixed curvature term</div>
            </div>
            <div className="bg-muted/50 rounded-md p-4 text-center">
              <div className="font-mono text-lg mb-1">N = ⟨S<sub>vv</sub>, N⟩</div>
              <div className="text-sm">Curvature in v-direction</div>
            </div>
          </div>
          <p>
            These measure the component of the second derivatives that points in the normal
            direction — i.e., how fast the surface is &ldquo;pulling away&rdquo; from the tangent plane.
          </p>
        </DeepDive>
        <DeepDive title="Normal Curvature" accentColor="teal">
          <div className="font-mono text-center py-3 bg-muted/50 rounded-md">
            κ<sub>n</sub> = II(v,v) / I(v,v)
          </div>
          <p className="text-sm">
            For a unit tangent vector v = (du, dv), the normal curvature is:
          </p>
          <div className="font-mono text-sm text-center py-2 bg-muted/50 rounded-md">
            κ<sub>n</sub> = (L du² + 2M du dv + N dv²) / (E du² + 2F du dv + G dv²)
          </div>
        </DeepDive>
        <DeepDive title="The Normal Section" accentColor="teal">
          <p className="text-sm">
            The <strong>normal section</strong> in direction v is the curve formed by slicing
            the surface with a plane containing both v and the normal N.
          </p>
          <p className="text-sm">
            The normal curvature κ<sub>n</sub> equals the ordinary curvature of this planar curve.
            It&apos;s positive if the curve bends toward N, negative if away.
          </p>
        </DeepDive>
        <DeepDive title="The Shape Operator (Weingarten Map)" accentColor="teal">
          <p>
            The <strong>shape operator</strong> S is a linear map on the tangent plane defined by:
          </p>
          <div className="font-mono text-center py-2 bg-muted/50 rounded-md">
            S(v) = -dN(v)
          </div>
          <p>
            It measures how the normal vector N changes as you move in direction v.
            The second fundamental form is related by:
          </p>
          <div className="font-mono text-center py-2 bg-muted/50 rounded-md">
            II(v, w) = ⟨S(v), w⟩ = I(S(v), w)
          </div>
        </DeepDive>
        <DeepDive title="Preview: Principal Curvatures" accentColor="teal">
          <p>
            The <strong>principal curvatures</strong> k<sub>1</sub> and k<sub>2</sub> are the
            maximum and minimum values of normal curvature κ<sub>n</sub> over all directions.
          </p>
          <p>
            They are the <em>eigenvalues</em> of the shape operator, and their corresponding
            eigenvectors are the <strong>principal directions</strong>. These will be explored
            in detail on the next page.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>L, M, N are the coefficients of the second fundamental form.</li>
          <li>Normal curvature κ<sub>n</sub> = II(v,v) / I(v,v) measures bending in direction v.</li>
          <li>The shape operator S = -dN captures how the normal changes.</li>
          <li>The second form is extrinsic: it depends on how the surface sits in 3D.</li>
        </ul>
      </SummaryCard>
    </DifferentialGeometryPageLayout>
  );
}
