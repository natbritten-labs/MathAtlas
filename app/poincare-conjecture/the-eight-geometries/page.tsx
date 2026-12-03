import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PoincarePageLayout } from '@/components/Poincare/PoincarePageLayout';
import { PageHeader, SectionHeader, SummaryCard } from '@/components/Algorithms/ui/Cards';
import { DeepDive } from '@/components/shared/DeepDive';
import { FlyInsideGeometries } from '@/components/Poincare/Geometries/FlyInsideGeometries';
import { TrianglesAndCircles } from '@/components/Poincare/Geometries/TrianglesAndCircles';
import { WhichGeometry } from '@/components/Poincare/Geometries/WhichGeometry';

export const metadata: Metadata = {
  title: 'The Eight Geometries | Poincaré Conjecture | MathAtlas',
  description:
    'Fly through a flat 3-torus, the Poincaré dodecahedral space and a honeycomb of right-angled dodecahedra in hyperbolic space, traced live in your browser; measure triangles and circles to tell curvature from inside; and type a matrix to build a torus bundle and find which of Thurston’s eight geometries it carries.',
};

const LINK = 'text-primary underline underline-offset-2';

export default function TheEightGeometriesPage() {
  return (
    <PoincarePageLayout slug="the-eight-geometries">
      <PageHeader title="The Eight Geometries" theme="rose">
        <p>
          Around 1982 William Thurston proposed a sweeping answer to what 3-dimensional spaces can be: cut any closed one along spheres and tori, and every piece carries one
          of exactly eight uniform geometries. The Poincaré conjecture is the simplest case. Here you fly inside three of those geometries and learn to tell them apart from
          within.
        </p>
      </PageHeader>

      {/* Demo 1 */}
      <section className="space-y-4">
        <SectionHeader
          title="Fly inside three geometries"
          theme="rose"
          description={
            <p>
              Drag to look around and hold the fly button, or switch on Auto-fly, in each of the three spaces. The flat rooms repeat in a straight grid, the spherical
              ones close up around you, and the hyperbolic ones multiply without end.
            </p>
          }
        />
        <FlyInsideGeometries />
        <DeepDive title="What “uniform” means, and the eight geometries" accentColor="rose">
          <p>
            <strong>Uniform geometry.</strong> A geometry here is a simply connected space with a way of measuring lengths that looks the same at every point: for any two
            points there is a symmetry, a distance-preserving map of the whole space, carrying one to the other. Thurston also asked that the symmetries fixing a point form
            a compact group (they are rotations of some kind), that the geometry cannot be enlarged to one with more symmetry, and that at least one closed 3-manifold is
            built on it. Exactly eight geometries pass these tests. A closed manifold carries a geometry when it is a quotient of the model space by a group of its
            symmetries, like the 3-torus, which is ℝ³ divided by the translations through whole numbers.
          </p>
          <p>
            <strong>The isotropic three.</strong> Three of the eight also look the same in every direction: the round 3-sphere S³ (curvature +1), flat space E³ (curvature
            0) and hyperbolic space H³ (curvature −1). These are the three you fly through. The flat room is the 3-torus, a cube with opposite faces glued. The spherical one
            is the Poincaré dodecahedral space: the 3-sphere divided by the 120 elements of the binary icosahedral group, whose 120 copies of a dodecahedral room make up
            the 120-cell. The hyperbolic one is the regular honeycomb of right-angled dodecahedra, called {'{'}5, 3, 4{'}'}: a dodecahedron whose faces meet at 90° cannot
            exist in flat space, where the angle is about 116.6°, but fits in hyperbolic space, where large polyhedra have smaller angles.
          </p>
          <p>
            <strong>The five others.</strong> S² × ℝ and H² × ℝ are products, a round sphere or a hyperbolic plane times a line; they look different along the line and
            across it. Nil is the Heisenberg group of upper-triangular matrices, where moving round a small loop in one plane shifts you along the third direction. Sol has
            one direction that stretches exponentially while another shrinks. The last is the universal cover of SL(2, ℝ), the twisted cousin of H² × ℝ. Six of the eight
            (all but H³ and Sol) describe Seifert fibred manifolds, which are made of circles.
          </p>
          <p>
            <strong>How the view is drawn.</strong> Every pixel follows a geodesic of the space: a great circle of S³ inside ℝ⁴, or a curve on the hyperboloid model of
            H³. The ray only ever travels inside one room. When it reaches a wall, the gluing carries it back in through the partner wall (a translation in the 3-torus, a
            quaternion rotation in the dodecahedral space, a reflection in the honeycomb), exactly as the camera itself is carried. The copies you see are never modelled;
            they are what a straight line of sight does in a space with that shape. The triangle in the readout joins your room’s centre to two neighbouring centres:
            its angle sum is 180° in the cube grid, 190.3° among the spherical dodecahedra and 126.9° among the hyperbolic ones.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Triangles and circles tell you where you are"
          theme="rose"
          description={
            <p>
              Drag the corners of any triangle and watch the angle sums: with “Same side lengths” on, all three triangles share their sides and only the curvature differs.
              Then open Circles and slide the radius out to see the hyperbolic circle run away.
            </p>
          }
        />
        <TrianglesAndCircles />
        <DeepDive title="Measuring curvature from inside" accentColor="rose">
          <p>
            <strong>The laws of cosines.</strong> For a triangle with sides a, b, c and angle C opposite c, the flat law is c² = a² + b² − 2ab cos C. On the unit sphere it
            becomes cos c = cos a cos b + sin a sin b cos C, and in the hyperbolic plane of curvature −1, cosh c = cosh a cosh b − sinh a sinh b cos C. For tiny triangles all
            three agree, which is why a small enough region of any of these spaces looks flat. The demo finds each angle from the three sides this way.
          </p>
          <p>
            <strong>Gauss–Bonnet for a triangle.</strong> If the curvature is a constant K, a geodesic triangle with angles α, β, γ has α + β + γ − π = K × area. On the unit
            sphere the angles add to more than π by exactly the area; in the hyperbolic plane they fall short by exactly the area, so no hyperbolic triangle has area more
            than π. The demo computes the area separately, from l’Huilier’s formulas (tan(E/4)² is the product of tan(s/2), tan((s − a)/2), tan((s − b)/2) and
            tan((s − c)/2) on the sphere, with tanh in place of tan in the hyperbolic plane, s being half the perimeter), so the agreement you see is a check, not a
            definition. Gauss proved the spherical case and saw that curvature could be measured without leaving the surface.
          </p>
          <p>
            <strong>Circles.</strong> A circle of radius r has circumference 2π sin r on the unit sphere, 2πr in the plane and 2π sinh r in the hyperbolic plane, and the
            area inside is 2π(1 − cos r), πr² or 2π(cosh r − 1). In three dimensions the same functions appear, squared, in the areas of spheres: 4π sin² r, 4πr² and
            4π sinh² r. That exponential growth is what you see in the hyperbolic honeycomb: the number of rooms within distance r grows like e<sup>2r</sup>.
          </p>
          <p>
            <strong>Why a nearly flat universe is hard to rule out.</strong> These effects scale with size: on a sphere of radius R a triangle of area A has excess A/R². A
            space that is curved on a vast scale looks flat in any small region, which is why the question of the shape of physical space is a question about very large
            triangles. See also the{' '}
            <Link href="/hyperbolic-geometry/parallel-postulate" className={LINK}>
              Parallel Postulate
            </Link>{' '}
            and{' '}
            <Link href="/hyperbolic-geometry/poincare-disk" className={LINK}>
              Poincaré Disk
            </Link>{' '}
            lessons in Hyperbolic Geometry, and{' '}
            <Link href="/differential-geometry/theorema-egregium" className={LINK}>
              Theorema Egregium
            </Link>{' '}
            in Differential Geometry.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mt-12 space-y-4">
        <SectionHeader
          title="Which geometry? Torus bundles"
          theme="rose"
          description={
            <p>
              Type a 2 × 2 matrix of whole numbers, or pick a preset, and press Play to apply it to the torus again and again. The trace decides the geometry: watch the
              highlight in the list move between flat, Nil and Sol.
            </p>
          }
        />
        <WhichGeometry />
        <DeepDive title="Geometrisation, and where Poincaré fits" accentColor="rose">
          <p>
            <strong>Torus bundles.</strong> Take a torus times an interval and glue the top to the bottom by a map of the torus. Up to deformation, the maps of the torus
            ℝ²/ℤ² to itself are the integer matrices A with det A = ±1, and the result, the mapping torus, is a closed 3-manifold. Its fundamental group is ℤ² extended by ℤ
            acting through A, so H₁ = ℤ ⊕ coker(A − I). When A has finite order (orientable: |trace A| &lt; 2, or A = ±I), the manifold is flat: it is covered by the
            3-torus. When |trace A| = 2 and A ≠ ±I, A is a shear and the manifold carries Nil geometry; the shear by 1 gives the Heisenberg nilmanifold. When |trace A| &gt; 2,
            A is Anosov, stretching one direction by its larger eigenvalue and squeezing another, and the manifold carries Sol geometry. Three geometries from one
            number.
          </p>
          <p>
            <strong>The geometrisation conjecture.</strong> First cut a closed orientable 3-manifold along embedded spheres into prime pieces; Hellmuth Kneser showed in
            1929 that this stops, and John Milnor proved in 1962 that the pieces are unique. Then cut each prime piece along a minimal collection of incompressible tori,
            tori that do not bound a solid torus or otherwise squash down; William Jaco and Peter Shalen, and independently Klaus Johannson, showed in 1979 that this
            collection is unique up to deformation. Thurston conjectured that every piece left over carries one of the eight geometries. He proved it for a large class,
            the Haken manifolds, which contain a suitable incompressible surface, and received the Fields Medal for this work (the medals for 1982 were presented in 1983).
          </p>
          <p>
            <strong>Poincaré as a special case.</strong> Cut a closed, simply connected 3-manifold along spheres and each prime piece is still simply connected. None of
            them contains an incompressible torus, since such a torus would carry loops that cannot shrink, so there is no second cut: each piece must be geometric on
            its own. Of the eight geometries, only the
            spherical one has closed quotients with finite fundamental group; a closed spherical manifold is S³ divided by a finite group of rotations, and that group is
            its π₁. Trivial π₁ leaves S³ itself, and a connected sum of copies of S³ is S³. Thurston’s methods did not reach these manifolds, because they contain no incompressible surface to start from.
            Perelman’s proof, by Ricci flow with surgery, proved the whole geometrisation conjecture, Poincaré included; see{' '}
            <Link href="/poincare-conjecture/perelmans-proof" className={LINK}>
              Perelman’s Proof
            </Link>{' '}
            and{' '}
            <Link href="/poincare-conjecture/geometrisation-in-action" className={LINK}>
              Geometrisation in Action
            </Link>
            .
          </p>
          <p>
            <strong>Most pieces are hyperbolic.</strong> Thurston showed that for a knot whose complement is hyperbolic, such as the figure-eight knot, all but finitely many
            Dehn surgeries give hyperbolic manifolds, so hyperbolic geometry is by far the most common. And hyperbolic manifolds are rigid: by Mostow’s rigidity theorem
            (1968), a closed hyperbolic 3-manifold’s shape is determined by its fundamental group. So its volume, which looks like a geometric quantity, is a topological
            invariant, a fact the next lessons use. See also{' '}
            <Link href="/hyperbolic-geometry/hyperbolic-surfaces" className={LINK}>
              Hyperbolic Surfaces
            </Link>{' '}
            and{' '}
            <Link href="/poincare-conjecture/building-three-manifolds" className={LINK}>
              Building 3-Manifolds
            </Link>
            , where the 3-torus and Dehn surgery are built.
          </p>
        </DeepDive>
      </section>

      <SummaryCard title="Key Takeaways" theme="rose">
        <ul className="list-disc space-y-2 pl-5">
          <li>Thurston: cut any closed 3-manifold along spheres and tori, and each piece carries one of eight uniform geometries.</li>
          <li>From inside, triangles and circles reveal curvature: angle sums above, at or below 180°, circles growing like sin r, r or sinh r.</li>
          <li>Torus bundles show three geometries at once: the trace of the gluing matrix picks flat, Nil or Sol.</li>
          <li>The Poincaré conjecture is the simply connected case: one spherical piece with trivial π₁, which must be S³.</li>
        </ul>
      </SummaryCard>
    </PoincarePageLayout>
  );
}
