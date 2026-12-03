import type { Metadata } from 'next';
import { AlgebraicGeometryPageLayout } from '@/components/AlgebraicGeometry/AlgebraicGeometryPageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { ClassicSurfaceGallery } from '@/components/AlgebraicGeometry/AlgebraicSurfaces/ClassicSurfaceGallery';
import { SingularityExplorer } from '@/components/AlgebraicGeometry/AlgebraicSurfaces/SingularityExplorer';

export const metadata: Metadata = {
  title: 'Algebraic Surfaces in 3D | Algebraic Geometry | MathAtlas',
  description:
    'Explore implicit algebraic surfaces, their singularities, and famous examples like the Cayley cubic, Clebsch diagonal, and Barth sextic.',
};

export default function AlgebraicSurfacesPage() {
  return (
    <AlgebraicGeometryPageLayout slug="algebraic-surfaces">
      <PageHeader title="Algebraic Surfaces in 3D" theme="violet">
        <p>
          Set a polynomial in x, y and z equal to zero and you get a surface. Some of the most
          beautiful ones are packed with as many singular points as their degree allows.
        </p>
      </PageHeader>

      {/* Demo 1: Classic Surface Gallery */}
      <section className="space-y-4">
        <SectionHeader
          title="Classic Algebraic Surface Gallery"
          theme="violet"
          description={
            <p>
              Pick a surface and rotate it. Find the Barth sextic&rsquo;s 65 nodes and its icosahedral
              symmetry, and turn on the clipping plane to look inside.
            </p>
          }
        />
        <ClassicSurfaceGallery />
        <DeepDive title="Famous Algebraic Surfaces" accentColor="violet">
          <p>
            An <strong>algebraic surface</strong> is the zero set V(f) of a polynomial
            f(x, y, z) = 0 in three-dimensional space. The degree of f controls the
            complexity of the surface: degree 1 gives planes, degree 2 gives quadrics
            (spheres, hyperboloids, cones), and higher degrees produce increasingly
            intricate shapes with folds, cusps, and self-intersections.
          </p>
          <p>
            The <strong>Clebsch diagonal surface</strong> is a smooth cubic surface in
            CP<sup>3</sup> on which all 27 lines are real — a rare and beautiful property.
            Its equation is symmetric in five variables (subject to their sum being zero),
            giving it the symmetry group S<sub>5</sub>. The surface can be realized as the
            blow-up of CP<sup>2</sup> at six points in general position.
          </p>
          <p>
            The <strong>Barth sextic</strong> is defined by a degree-6 polynomial involving
            the golden ratio &phi;. Its 65 nodes are arranged with icosahedral symmetry, and
            its construction relies on the fact that &phi;&sup2; = &phi; + 1. The Barth
            decic (degree 10) pushes the count even further, with 345 nodes — the current
            record for its degree, though whether it is the true maximum remains open.
            These surfaces demonstrate how algebraic constraints, symmetry, and number theory
            intertwine.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Singularity Explorer */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Singularity Explorer"
          theme="violet"
          description={
            <p>
              Switch between singularity types and compare their shapes near the orange dot at the
              origin. Brighter violet means closer to the singular point.
            </p>
          }
        />
        <SingularityExplorer />
        <DeepDive title="Degree, Singularities, and the Gradient Test" accentColor="violet">
          <p>
            A central question in classical algebraic geometry is: how many <strong>singular
            points</strong> (nodes, cusps, or worse) can a surface of degree d possess? The
            answer involves beautiful combinatorics and has connections to lattice theory,
            coding theory, and even mathematical physics. Famous surfaces like the Cayley
            cubic, Clebsch diagonal surface, and Barth sextic push these bounds to their limits.
          </p>
          <p>
            A point p on V(f) is <strong>singular</strong> if the gradient &nabla;f(p) = 0 —
            that is, all partial derivatives vanish simultaneously. At a smooth point, the
            gradient is nonzero and defines the tangent plane. The simplest singularity is an
            <strong> ordinary double point</strong> (node), where the surface looks locally
            like a cone x&sup2; + y&sup2; - z&sup2; = 0.
          </p>
          <p>
            For a surface of degree d in CP<sup>3</sup>, the maximum number of nodes is
            bounded above by roughly (4/9)d(d-1)&sup2; (Miyaoka&apos;s bound). The Cayley cubic (d = 3) has 4 nodes,
            the Kummer quartic (d = 4) has 16 nodes, and the Barth sextic (d = 6) achieves
            the maximum of 65 nodes — a record that stood as a conjecture for decades before
            being confirmed.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="violet">
        <ul className="space-y-2 text-sm">
          <li>A surface of degree d is the zero set of one polynomial of degree d in x, y, z.</li>
          <li>A point is singular when all partial derivatives of f vanish there.</li>
          <li>The simplest singularity, a node, looks locally like a cone.</li>
          <li>The Barth sextic has 65 nodes, the most a sextic can have.</li>
        </ul>
      </SummaryCard>
    </AlgebraicGeometryPageLayout>
  );
}
