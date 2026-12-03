'use client';

import { CombinatoricsPageLayout } from '@/components/Combinatorics/CombinatoricsPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { DyckPathDemo } from '@/components/Combinatorics/DyckPathDemo';
import { PolygonTriangulationDemo } from '@/components/Combinatorics/PolygonTriangulationDemo';
import { BalancedParenthesesDemo } from '@/components/Combinatorics/BalancedParenthesesDemo';

export default function CatalanNumbersPage() {
  return (
    <CombinatoricsPageLayout slug="catalan-numbers">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Catalan Numbers
        </h2>
        <p className="text-foreground/80">
          One sequence, 1, 1, 2, 5, 14, 42, &hellip;, counts staircase paths, cut-up polygons, and balanced parentheses alike.
        </p>
      </section>

      {/* Demo 1: Dyck Paths */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Dyck Paths
        </h2>
        <p className="text-foreground/80 mb-4">
          Set the grid size and step through every path that stays below the diagonal, or show them all at once.
        </p>
        <DyckPathDemo />
        <DeepDive title="Dyck Paths" accentColor="orange">
          <p>
            The <strong>Catalan numbers</strong> 1, 1, 2, 5, 14, 42, 132, ... are one of the
            most ubiquitous sequences in combinatorics. They count an astonishing variety of
            seemingly unrelated structures: paths that stay below a diagonal, ways to
            triangulate a polygon, matched parenthesizations, and full binary trees, among
            over 200 known interpretations.
          </p>
          <p>
            The n-th Catalan number is C&#x2099; = C(2n, n) / (n+1).
          </p>
          <p>
            A <strong>Dyck path</strong> of order n is a lattice path from (0, 0) to (n, n)
            using right and up steps that never crosses above the diagonal y = x. The number
            of such paths is exactly the Catalan number C&#x2099;. Step through all valid
            paths and see how the diagonal constraint shapes the count.
          </p>
          <p>
            <strong>Key insight:</strong> The reflection principle proves the formula.
            Total paths from (0,0) to (n,n) = C(2n,n). Bad paths (those crossing the
            diagonal) biject with paths from (0,0) to (n-1,n+1) = C(2n,n-1). So valid
            paths = C(2n,n) - C(2n,n-1) = C(2n,n)/(n+1).
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Polygon Triangulation */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Polygon Triangulations
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose the number of sides and step through every way to cut the polygon into triangles with non-crossing diagonals.
        </p>
        <PolygonTriangulationDemo />
        <DeepDive title="Polygon Triangulations" accentColor="orange">
          <p>
            How many ways can you divide a convex (n+2)-gon into triangles using non-crossing
            diagonals? The answer is C&#x2099;, the n-th Catalan number. A triangle needs
            no diagonals (C&#x2081; = 1), a quadrilateral has 2 triangulations (C&#x2082; = 2),
            a pentagon has 5 (C&#x2083; = 5), and so on.
          </p>
          <p>
            <strong>Key insight:</strong> The recurrence mirrors the Catalan recurrence:
            fixing one edge of the polygon, each triangulation splits the remaining
            polygon into two smaller polygons, giving C&#x2099; = &Sigma; C&#x1D62; &middot;
            C&#x2099;&#x208B;&#x2081;&#x208B;&#x1D62;.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Balanced Parentheses */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Parentheses, Paths, and Trees
        </h2>
        <p className="text-foreground/80 mb-4">
          Click any row to see the same structure as parentheses, a Dyck path, and a binary tree.
        </p>
        <BalancedParenthesesDemo />
        <DeepDive title="Parentheses, Paths, and Trees" accentColor="orange">
          <p>
            Perhaps the most elegant aspect of Catalan numbers is that their many
            interpretations are connected by explicit bijections. Balanced parenthesizations
            of n pairs correspond one-to-one with Dyck paths of length 2n and with full
            binary trees having n internal nodes. Click any row to see the same structure
            across all three representations.
          </p>
          <p>
            <strong>Key insight:</strong> The bijection works by reading a parenthesization
            left to right: &quot;(&quot; becomes a right step (or a &quot;go down to left child&quot;),
            and &quot;)&quot; becomes an up step (or &quot;go back up&quot;). This same encoding
            connects dozens of Catalan structures.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-orange-50 to-amber-50 dark:from-orange-900/20 dark:to-amber-900/20 rounded-lg p-6">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>The Catalan numbers C&#x2099; = C(2n,n)/(n+1) count over 200 different combinatorial structures.</li>
          <li>Dyck paths, polygon triangulations, and balanced parentheses are three visual incarnations.</li>
          <li>Explicit bijections connect these structures, revealing deep unity.</li>
          <li>The reflection principle provides an elegant proof of the closed-form formula.</li>
        </ul>
      </section>
    </CombinatoricsPageLayout>
  );
}
