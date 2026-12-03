import type { Metadata } from 'next';
import { DifferentialGeometryPageLayout } from '@/components/DifferentialGeometry/DifferentialGeometryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { GaussianCurvatureMap } from '@/components/DifferentialGeometry/Curvatures/GaussianCurvatureMap';

export const metadata: Metadata = {
  title: 'Gaussian & Mean Curvature | Differential Geometry | MathAtlas',
  description:
    'Explore Gaussian and Mean curvature through stunning color-coded surface visualizations. See how curvature varies across spheres, tori, and saddles.',
};

export default function CurvaturesPage() {
  return (
    <DifferentialGeometryPageLayout slug="curvatures">
      <PageHeader title="Gaussian & Mean Curvature" theme="teal">
        <p>
          Two numbers sum up how a surface bends at a point: <strong>Gaussian curvature</strong> K
          tells bowl from saddle, and <strong>mean curvature</strong> H measures the average bend.
        </p>
      </PageHeader>

      {/* Demo 1: Gaussian Curvature Map */}
      <section className="space-y-4">
        <SectionHeader
          title="Gaussian Curvature Visualization"
          theme="teal"
          description={
            <p>
              Pick a surface and read its colors: red where K is positive (bowl-like), blue where it
              is negative (saddle-like), white where it is zero. On the torus, compare the outer and
              inner rims.
            </p>
          }
        />
        <GaussianCurvatureMap />
        <DeepDive title="Gaussian Curvature K" accentColor="teal">
          <p>
            Curvature quantifies how a surface bends at each point. There are two fundamental
            measures: <strong>Gaussian curvature</strong> K (the product of principal curvatures)
            and <strong>mean curvature</strong> H (their average).
          </p>
          <p>
            These quantities reveal deep information about the geometry of a surface.
            Gaussian curvature is <em>intrinsic</em> — it can be measured by a 2D being
            living on the surface — while mean curvature describes how the surface bends
            in the surrounding 3D space.
          </p>
          <div className="font-mono text-center py-4 bg-muted/50 rounded-md">
            K = k₁ · k₂
          </div>
          <ul className="space-y-2 text-sm">
            <li>
              <strong>K &gt; 0:</strong> Elliptic point (sphere-like, both principal curvatures same sign)
            </li>
            <li>
              <strong>K &lt; 0:</strong> Hyperbolic point (saddle-like, opposite signs)
            </li>
            <li>
              <strong>K = 0:</strong> Parabolic point (at least one k = 0, like a cylinder)
            </li>
          </ul>
        </DeepDive>
        <DeepDive title="Mean Curvature H" accentColor="teal">
          <div className="font-mono text-center py-4 bg-muted/50 rounded-md">
            H = (k₁ + k₂) / 2
          </div>
          <ul className="space-y-2 text-sm">
            <li>
              <strong>H = 0:</strong> Minimal surface (soap films, catenoid, helicoid)
            </li>
            <li>
              <strong>H &gt; 0:</strong> Surface curves toward normal direction
            </li>
            <li>
              <strong>H &lt; 0:</strong> Surface curves away from normal direction
            </li>
          </ul>
        </DeepDive>
        <DeepDive title="Intrinsic vs Extrinsic Geometry" accentColor="teal">
          <p>
            A remarkable fact: Gaussian curvature K is <strong>intrinsic</strong> — it depends
            only on measurements made within the surface itself. This is Gauss&apos;s
            &quot;Theorema Egregium&quot; (remarkable theorem).
          </p>
          <p>
            In contrast, mean curvature H is <strong>extrinsic</strong> — it depends on
            how the surface sits in 3D space. You could bend a flat sheet of paper (K = 0
            everywhere) into a cylinder without stretching it, but a 2D being on the paper
            couldn&apos;t detect the bending.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>K = k₁k₂ classifies points as elliptic (K &gt; 0), hyperbolic (K &lt; 0), or parabolic (K = 0).</li>
          <li>H = (k₁ + k₂)/2 measures average bending; H = 0 defines minimal surfaces.</li>
          <li>K is intrinsic: a 2D being can measure it without leaving the surface.</li>
          <li>H is extrinsic: it changes when you bend the surface in space.</li>
        </ul>
      </SummaryCard>
    </DifferentialGeometryPageLayout>
  );
}
