'use client';

import { LieGroupsPageLayout } from '@/components/LieGroups/LieGroupsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { DeterminantLandscape } from '@/components/LieGroups/MatrixGroups/DeterminantLandscape';
import { MatrixGroupTopology } from '@/components/LieGroups/MatrixGroups/MatrixGroupTopology';
import { OrthogonalityConstraints } from '@/components/LieGroups/MatrixGroups/OrthogonalityConstraints';
import { GroupInclusionDiagram } from '@/components/LieGroups/MatrixGroups/GroupInclusionDiagram';

export default function MatrixLieGroupsPage() {
  return (
    <LieGroupsPageLayout slug="matrix-lie-groups">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Classical Matrix Groups
        </h2>
        <p className="text-foreground/80">
          Most Lie groups you meet are groups of matrices. Each classical group is carved out of
          the space of all matrices by a simple rule, such as det = 1.
        </p>
      </section>

      {/* Demo 1: Determinant Landscape */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Determinant Landscape
        </h2>
        <p className="text-foreground/80 mb-4">
          Explore a 2D slice of the 2&times;2 matrices, colored by determinant. Find the glowing
          det = 0 boundary and the rose det = 1 curve that is SL(2,ℝ).
        </p>
        <DeterminantLandscape />
        <DeepDive title="Classical Matrix Groups" accentColor="rose">
          <p>
            Most Lie groups that arise in practice are <strong>matrix Lie groups</strong> —
            groups of invertible matrices with smooth dependence on their entries. The
            &ldquo;classical&rdquo; families GL(n), SL(n), O(n), SO(n), U(n), and SU(n) each
            arise by imposing algebraic constraints on matrices, carving out smooth
            submanifolds of the space of all matrices.
          </p>
          <p>
            Each constraint has a geometric meaning: det(A) = 1 confines you to a
            hypersurface, A&#x1D40;A = I forces orthogonality, and A&dagger;A = I adds
            unitarity. Understanding these constraints as geometric conditions is key
            to visualizing the topology of these groups.
          </p>
        </DeepDive>
        <DeepDive title="The Determinant Landscape" accentColor="rose">
          <p>
            The space of 2&times;2 real matrices is 4-dimensional. Here we visualize a
            2D slice through this space, colored by the determinant. The <em>det = 0</em> boundary
            (where the matrix becomes singular) glows hot, while the <em>det = 1</em> surface
            (SL(2,ℝ)) appears as a crystalline rose curve. The orthogonality constraint
            A&#x1D40;A = I carves out an even smaller submanifold.
          </p>
          <p>
            <strong>Key insight:</strong> Matrix groups are defined by polynomial equations
            (det = 1, A&#x1D40;A = I), and the implicit function theorem guarantees these
            level sets are smooth manifolds — hence Lie groups.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Matrix Group Topology */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Topology of Matrix Groups
        </h2>
        <p className="text-foreground/80 mb-4">
          Select a group to see its dimension, whether it is compact, how many pieces it has, and
          its fundamental group. Compare SO(3) with SU(2).
        </p>
        <MatrixGroupTopology />
        <DeepDive title="Topology of Matrix Groups" accentColor="rose">
          <p>
            Each classical matrix group has a distinctive topology: some are connected,
            some have multiple components; some are compact (bounded and closed), some
            are not. The fundamental group &pi;&#x2081; tells you about loops that cannot
            be contracted — SO(3) has &pi;&#x2081; = ℤ/2ℤ (the basis of the
            belt trick), while SU(2) is simply connected.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Orthogonality Constraints */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Peeling Away Constraints
        </h2>
        <p className="text-foreground/80 mb-4">
          Move the slider to add constraints one at a time: invertible, orthogonal, then special
          orthogonal. Watch the space shrink at each step.
        </p>
        <OrthogonalityConstraints />
        <DeepDive title="Peeling Away Constraints" accentColor="rose">
          <p>
            Starting from the full general linear group GL(2,ℝ), we can progressively
            impose constraints: det &ne; 0 (invertibility), A&#x1D40;A = I (orthogonality),
            and det = 1 (special orthogonality). Each constraint reduces the dimension,
            carving out a smaller submanifold. Watch the layers peel away as constraints
            are tightened.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Group Inclusion Diagram */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Hierarchy of Classical Groups
        </h2>
        <p className="text-foreground/80 mb-4">
          Click any node to learn about that group, and change the dimension to see how the
          subgroup relationships shift.
        </p>
        <GroupInclusionDiagram />
        <DeepDive title="The Hierarchy of Classical Groups" accentColor="rose">
          <p>
            The classical matrix groups sit inside each other in a rich hierarchy of
            subgroup relationships. SO(n) &sub; O(n) &sub; GL(n,ℝ), and similarly
            SU(n) &sub; U(n) &sub; GL(n,ℂ). Click any node to learn more about
            that group, and toggle the dimension to see how the relationships change.
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <section className="bg-gradient-to-r from-rose-50 to-pink-50 dark:from-rose-900/20 dark:to-pink-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>Matrix Lie groups are cut out by polynomial rules, so they are automatically smooth.</li>
          <li>det = 1 gives SL(n), A&#x1D40;A = I gives O(n), and both together give SO(n).</li>
          <li>Connectedness, compactness, and the fundamental group tell the classical groups apart.</li>
          <li>The classical groups nest inside each other, such as SO(n) &sub; O(n) &sub; GL(n,ℝ).</li>
        </ul>
      </section>
    </LieGroupsPageLayout>
  );
}
