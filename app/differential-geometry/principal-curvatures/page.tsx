import type { Metadata } from 'next';
import { DifferentialGeometryPageLayout } from '@/components/DifferentialGeometry/DifferentialGeometryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { PrincipalDirectionField } from '@/components/DifferentialGeometry/Principal/PrincipalDirectionField';
import { CurvatureLinesDemo } from '@/components/DifferentialGeometry/Principal/CurvatureLinesDemo';
import { EulerFormulaDemo } from '@/components/DifferentialGeometry/Principal/EulerFormulaDemo';

export const metadata: Metadata = {
  title: 'Principal Curvatures | Differential Geometry | MathAtlas',
  description:
    'Explore principal curvatures, principal directions, curvature lines, and Euler\'s formula for normal curvature.',
};

export default function PrincipalCurvaturesPage() {
  return (
    <DifferentialGeometryPageLayout slug="principal-curvatures">
      <PageHeader title="Principal Curvatures" theme="teal">
        <p>
          Turn around at a point on a surface and the bend changes with direction. The steepest and
          gentlest bends, the <strong>principal curvatures</strong>, always sit at right angles.
        </p>
      </PageHeader>

      {/* Demo 1: Principal Direction Field */}
      <section className="space-y-4">
        <SectionHeader
          title="Principal Direction Field"
          theme="teal"
          description={
            <p>
              Each cross marks the two principal directions, colored red or blue by the sign of the
              curvature. Switch surfaces and look for yellow circles: umbilical points, where every
              direction bends equally.
            </p>
          }
        />
        <PrincipalDirectionField />
        <DeepDive title="Principal Curvatures" accentColor="teal">
          <p>
            At each point on a surface, the <strong>principal curvatures</strong> k<sub>1</sub> and
            k<sub>2</sub> are the maximum and minimum values of normal curvature over all tangent
            directions.
          </p>
          <p>
            The corresponding directions are called <strong>principal directions</strong>, and they
            are always perpendicular (except at <em>umbilical points</em> where k<sub>1</sub> = k
            <sub>2</sub>).
          </p>
        </DeepDive>
        <DeepDive title="Eigenvalues of the Shape Operator" accentColor="teal">
          <p>
            The principal curvatures are the <strong>eigenvalues</strong> of the shape operator S,
            and the principal directions are the corresponding <strong>eigenvectors</strong>.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-muted/50 rounded-md p-4 text-center">
              <div className="font-mono text-lg mb-1">S(e<sub>1</sub>) = k<sub>1</sub> e<sub>1</sub></div>
              <div className="text-sm">
                e<sub>1</sub> is the direction of maximum curvature
              </div>
            </div>
            <div className="bg-muted/50 rounded-md p-4 text-center">
              <div className="font-mono text-lg mb-1">S(e<sub>2</sub>) = k<sub>2</sub> e<sub>2</sub></div>
              <div className="text-sm">
                e<sub>2</sub> is the direction of minimum curvature
              </div>
            </div>
          </div>
        </DeepDive>
      </section>

      {/* Demo 2: Curvature Lines */}
      <section className="space-y-4 mt-12">
        <SectionHeader
          title="Curvature Lines"
          theme="cyan"
          description={
            <p>
              These curves always follow a principal direction. Toggle the k₁ and k₂ lines to see
              them cross at right angles, and notice how they swirl around umbilical points.
            </p>
          }
        />
        <CurvatureLinesDemo />
        <DeepDive title="Curvature Lines" accentColor="teal">
          <p>
            <strong>Curvature lines</strong> (or lines of curvature) are curves on the surface
            that always point in a principal direction. They form an orthogonal network that
            reveals the intrinsic geometry of the surface.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Euler&apos;s Formula */}
      <section className="space-y-4 mt-12">
        <SectionHeader
          title="Euler's Formula"
          theme="teal"
          description={
            <p>
              Sweep the direction slider θ and watch the normal curvature trace a smooth wave
              between k<sub>2</sub> and k<sub>1</sub>.
            </p>
          }
        />
        <EulerFormulaDemo />
        <DeepDive title="Euler&apos;s Formula" accentColor="teal">
          <p>
            <strong>Euler&apos;s formula</strong> tells us the normal curvature in any direction:
            it&apos;s a weighted average of the principal curvatures, with weights determined by
            the angle to the principal directions.
          </p>
        </DeepDive>
        <DeepDive title="Classification of Surface Points" accentColor="teal">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-card rounded-lg p-4 border border-border">
              <div className="font-medium text-red-600 dark:text-red-400 mb-2">Elliptic</div>
              <div className="font-mono text-sm mb-2">k<sub>1</sub>k<sub>2</sub> &gt; 0</div>
              <p className="text-xs">
                Both curvatures same sign (bowl-like). K &gt; 0.
              </p>
            </div>
            <div className="bg-card rounded-lg p-4 border border-border">
              <div className="font-medium text-blue-600 dark:text-blue-400 mb-2">Hyperbolic</div>
              <div className="font-mono text-sm mb-2">k<sub>1</sub>k<sub>2</sub> &lt; 0</div>
              <p className="text-xs">
                Opposite signs (saddle-like). K &lt; 0.
              </p>
            </div>
            <div className="bg-card rounded-lg p-4 border border-border">
              <div className="font-medium text-muted-foreground mb-2">Parabolic</div>
              <div className="font-mono text-sm mb-2">k<sub>1</sub>k<sub>2</sub> = 0</div>
              <p className="text-xs">
                One curvature is zero (cylinder-like). K = 0.
              </p>
            </div>
            <div className="bg-card rounded-lg p-4 border border-border">
              <div className="font-medium text-yellow-600 dark:text-yellow-400 mb-2">Umbilical</div>
              <div className="font-mono text-sm mb-2">k<sub>1</sub> = k<sub>2</sub></div>
              <p className="text-xs">
                Equal curvatures (sphere-like). All directions are principal.
              </p>
            </div>
          </div>
        </DeepDive>
        <DeepDive title="Relating to Gaussian and Mean Curvature" accentColor="teal">
          <p>
            The principal curvatures are the fundamental building blocks. All other curvature
            quantities can be expressed in terms of k<sub>1</sub> and k<sub>2</sub>:
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-muted/50 rounded-md p-4 text-center">
              <div className="font-mono text-lg mb-1">K = k<sub>1</sub> · k<sub>2</sub></div>
              <div className="text-sm">
                Gaussian curvature (intrinsic)
              </div>
            </div>
            <div className="bg-muted/50 rounded-md p-4 text-center">
              <div className="font-mono text-lg mb-1">H = (k<sub>1</sub> + k<sub>2</sub>) / 2</div>
              <div className="text-sm">
                Mean curvature (extrinsic)
              </div>
            </div>
          </div>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="teal">
        <ul className="space-y-2 text-sm">
          <li>k<sub>1</sub> and k<sub>2</sub> are the largest and smallest normal curvatures at a point.</li>
          <li>Principal directions are perpendicular eigenvectors of the shape operator.</li>
          <li>Euler&apos;s formula: κ(θ) = k<sub>1</sub>cos²θ + k<sub>2</sub>sin²θ.</li>
          <li>At umbilical points k<sub>1</sub> = k<sub>2</sub>, so every direction is principal.</li>
        </ul>
      </SummaryCard>
    </DifferentialGeometryPageLayout>
  );
}
