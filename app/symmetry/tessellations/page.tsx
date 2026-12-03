'use client';

import { SymmetryPageLayout } from '@/components/Symmetry/SymmetryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { RegularTilingDemo } from '@/components/Symmetry/Tessellations/RegularTilingDemo';
import { ArchimedeanTilingDemo } from '@/components/Symmetry/Tessellations/ArchimedeanTilingDemo';
import { VertexFigureExplorerDemo } from '@/components/Symmetry/Tessellations/VertexFigureExplorerDemo';

export default function TessellationsPage() {
  return (
    <SymmetryPageLayout slug="tessellations">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Regular & Semi-Regular Tessellations
        </h2>
        <p className="text-foreground/80">
          Tile a floor with regular polygons, the same arrangement at every corner, and the angles
          leave you only eleven ways to do it.
        </p>
      </section>

      {/* Demo 1 */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Three Regular Tilings
        </h2>
        <p className="text-foreground/80 mb-4">
          Switch between triangles, squares, and hexagons, and hover over a tile to highlight its
          vertex figure. Count how many tiles meet at each corner.
        </p>
        <RegularTilingDemo />
        <DeepDive title="Regular & Semi-Regular Tessellations" accentColor="cyan">
          <p>
            A <strong>tessellation</strong> (or tiling) is a covering of the plane by shapes with no gaps
            or overlaps. When we restrict to regular polygons and require the same arrangement at every
            vertex, the results are remarkably constrained: there are exactly <strong>3 regular</strong> and
            {' '}<strong>8 semi-regular</strong> (Archimedean) tilings. This classification, known since
            antiquity, is a consequence of the simple fact that the angles at each vertex must sum to
            exactly 360°.
          </p>
          <p>
            Beyond these 11 vertex-transitive tilings lie infinitely many others, but these form the
            foundation of tiling theory and appear throughout art, architecture, and nature.
          </p>
        </DeepDive>
        <DeepDive title="The Three Regular Tilings" accentColor="cyan">
          <p>
            Only three regular polygons can tile the plane by themselves: <strong>equilateral triangles</strong>,
            {' '}<strong>squares</strong>, and <strong>regular hexagons</strong>. These are the Platonic tilings,
            named by analogy with the Platonic solids. The key constraint is that the interior angle
            must divide 360° evenly: 60° (triangles, 6 per vertex), 90° (squares, 4 per vertex), or
            120° (hexagons, 3 per vertex).
          </p>
          <p>
            <strong>Key insight:</strong> Why not regular pentagons? The interior angle of a regular
            pentagon is 108°, and 360°/108° = 3.33... Since you can&apos;t fit a non-integer number of
            pentagons at a vertex, regular pentagons cannot tile the plane periodically. This
            observation foreshadows the deep theory of aperiodic tilings.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2 */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Archimedean Tilings
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick an Archimedean tiling from the menu. Its label, such as (3.4.6.4), lists the polygons
          around each vertex in order.
        </p>
        <ArchimedeanTilingDemo />
        <DeepDive title="Archimedean Tilings" accentColor="cyan">
          <p>
            If we allow different regular polygons but still require the same arrangement at every vertex,
            we get the 8 <strong>Archimedean tilings</strong>. Each is described by its vertex configuration --
            the sequence of polygon sizes around each vertex. For example, (3.4.6.4) means each vertex is
            surrounded by a triangle, square, hexagon, and square in that order.
          </p>
          <p>
            <strong>Key insight:</strong> The vertex configuration determines the tiling (almost)
            uniquely. The constraint is purely arithmetic: the interior angles at each vertex must
            sum to 360°. For a regular n-gon, the interior angle is (n-2)·180°/n. Finding all
            integer sequences whose corresponding angles sum to 360° yields exactly the 3 + 8 = 11
            vertex-transitive tilings.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3 */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Vertex Figure Explorer
        </h2>
        <p className="text-foreground/80 mb-4">
          Add polygons around the central point and watch the angle budget shrink as the angles add
          up toward 360°. Use Undo and Clear to try again, and see how many of the 11 tilings you can
          find.
        </p>
        <VertexFigureExplorerDemo />
        <DeepDive title="Vertex Figure Explorer" accentColor="cyan">
          <p>
            Build your own vertex figure by adding regular polygons around a central point. The angle
            sum must reach exactly 360° for a valid tiling. Can you discover all 11 vertex-transitive
            tilings? Watch the angle budget decrease as you add each polygon.
          </p>
          <p>
            <strong>Key insight:</strong> Not every arrangement that sums to 360° can actually extend
            to tile the full plane. The vertex configuration (3.3.3.3.6) can tile the plane in two
            non-isomorphic ways, while some valid-looking configurations are impossible to extend
            beyond a single vertex. The global extension problem is subtler than the local angle constraint.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-cyan-50 to-teal-50 dark:from-cyan-900/20 dark:to-teal-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>
            <strong>3 regular tilings</strong> -- only triangles, squares, and hexagons tile on their own
          </li>
          <li>
            <strong>8 Archimedean tilings</strong> -- mixed regular polygons with identical vertices
          </li>
          <li>
            <strong>360° angle constraint</strong> -- the angles at every vertex must sum to 360°
          </li>
          <li>
            <strong>Local vs global</strong> -- a valid vertex does not guarantee a whole tiling
          </li>
        </ul>
      </section>
    </SymmetryPageLayout>
  );
}
