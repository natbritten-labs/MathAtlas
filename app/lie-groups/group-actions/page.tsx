'use client';

import { LieGroupsPageLayout } from '@/components/LieGroups/LieGroupsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { SO3ActingOnS2 } from '@/components/LieGroups/GroupActions/SO3ActingOnS2';
import { OrbitStabilizerTheorem } from '@/components/LieGroups/GroupActions/OrbitStabilizerTheorem';
import { HomogeneousSpaceExplorer } from '@/components/LieGroups/GroupActions/HomogeneousSpaceExplorer';
import { SymmetryBreakingOrbits } from '@/components/LieGroups/GroupActions/SymmetryBreakingOrbits';

export default function GroupActionsPage() {
  return (
    <LieGroupsPageLayout slug="group-actions">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Orbits, Stabilizers, and Quotient Spaces
        </h2>
        <p className="text-foreground/80">
          When a Lie group moves the points of a space, each point sweeps out an
          <strong>orbit</strong> and is held fixed by a <strong>stabilizer</strong>. Together they
          explain why a sphere looks the same everywhere.
        </p>
      </section>

      {/* Demo 1: SO(3) Acting on S² */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          SO(3) Acting on S&sup2;
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a point on the sphere. Its orbit spreads over the whole sphere in a color wave, and
          the glowing ring shows the rotations that leave the point fixed.
        </p>
        <SO3ActingOnS2 />
        <DeepDive title="Orbits, Stabilizers, and Quotient Spaces" accentColor="rose">
          <p>
            A <strong>Lie group action</strong> on a manifold is a smooth map that assigns
            to each group element a diffeomorphism of the manifold, compatible with the group
            operation. The <em>orbit</em> of a point is the set of all points reachable from
            it via the group action. The <em>stabilizer</em> (or isotropy group) is the
            subgroup that fixes the point.
          </p>
        </DeepDive>
        <DeepDive title="SO(3) Acting on S&sup2;" accentColor="rose">
          <p>
            Pick a point on the sphere. The orbit under SO(3) fills the entire sphere in a
            color wave — the action is <em>transitive</em>, meaning any point can be rotated
            to any other. The stabilizer of a point is the set of rotations that fix it:
            rotations around the axis through that point, forming an SO(2) subgroup. The
            glowing ring with orbiting particles visualizes this stabilizer. Hence
            S&sup2; = SO(3)/SO(2).
          </p>
          <p>
            <strong>Key insight:</strong> The sphere S&sup2; is a <em>homogeneous space</em> —
            it looks the same from every point. This is because SO(3) acts transitively:
            the orbit of any point is the entire sphere.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Orbit-Stabilizer Theorem */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Orbit-Stabilizer Theorem
        </h2>
        <p className="text-foreground/80 mb-4">
          Step through the preset actions and watch the bar split dim(G) into an orbit part and a
          stabilizer part.
        </p>
        <OrbitStabilizerTheorem />
        <DeepDive title="The Orbit-Stabilizer Theorem" accentColor="rose">
          <p>
            The <strong>orbit-stabilizer theorem</strong> says dim(Orbit) + dim(Stabilizer) =
            dim(Group). This gives rise to <em>homogeneous spaces</em>: the sphere
            S&sup2; = SO(3)/SO(2) because SO(3) acts transitively on the sphere with SO(2)
            stabilizer at each point. Grassmannians, flag manifolds, and many other important
            spaces arise as quotients of Lie groups.
          </p>
          <p>
            dim(Orbit) + dim(Stabilizer) = dim(Group). This fundamental equation splits the
            dimension of the group into two complementary parts. Watch the bar animation
            divide dim(G) into colored segments representing the orbit and stabilizer
            dimensions. Explore multiple preset actions to see how the split varies.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Homogeneous Space Explorer */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Famous Homogeneous Spaces
        </h2>
        <p className="text-foreground/80 mb-4">
          Select a space, such as a sphere, a projective space, or a Grassmannian, to see which group
          quotient builds it and watch the group action that generates it.
        </p>
        <HomogeneousSpaceExplorer />
        <DeepDive title="Famous Homogeneous Spaces" accentColor="rose">
          <p>
            Many important spaces in geometry arise as quotients of Lie groups: spheres
            S&#x207F; = SO(n+1)/SO(n), real projective spaces ℝP&#x207F; = O(n+1)/(O(1)
            &times; O(n)), Grassmannians, and flag manifolds. Select a homogeneous space to
            see its structure and the animated group action that generates it.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Symmetry Breaking & Orbit Types */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Symmetry Breaking &amp; Orbit Types
        </h2>
        <p className="text-foreground/80 mb-4">
          Click any point to see its orbit under SO(2). The heatmap shows orbit dimension: zero at
          the fixed origin, one everywhere else.
        </p>
        <SymmetryBreakingOrbits />
        <DeepDive title="Symmetry Breaking &amp; Orbit Types" accentColor="rose">
          <p>
            When a group acts on a space, different points can have different stabilizers —
            this is <em>symmetry breaking</em>. For SO(2) acting on ℝ&sup2;, the origin
            has the full group as its stabilizer (it&apos;s a fixed point), while every other
            point has trivial stabilizer (its orbit is a full circle). The heatmap shows
            orbit dimension across the space, with animated particle flow along the circular
            orbits.
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <section className="bg-gradient-to-r from-rose-50 to-pink-50 dark:from-rose-900/20 dark:to-pink-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>An orbit is everywhere a point can be moved; a transitive action has just one orbit.</li>
          <li>dim(Orbit) + dim(Stabilizer) = dim(G).</li>
          <li>Homogeneous spaces G/H, such as spheres and Grassmannians, look the same everywhere.</li>
          <li>Points with different stabilizers reveal fixed points and symmetry breaking.</li>
        </ul>
      </section>
    </LieGroupsPageLayout>
  );
}
