'use client';

import { FourColorTheoremPageLayout } from '@/components/FourColorTheorem/FourColorTheoremPageLayout';
import { DualGraphBuilder } from '@/components/FourColorTheorem/GraphsAndMaps/DualGraphBuilder';
import { PlanarGraphDrawer } from '@/components/FourColorTheorem/GraphsAndMaps/PlanarGraphDrawer';
import { ColoringEquivalenceDemo } from '@/components/FourColorTheorem/GraphsAndMaps/ColoringEquivalenceDemo';
import { DeepDive } from '@/components/shared/DeepDive';

export default function GraphsAndMapsPage() {
  return (
    <FourColorTheoremPageLayout slug="graphs-and-maps">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          From Maps to Graphs
        </h2>
        <p className="text-foreground/80">
          Put a dot in every region, join neighbors with a line, and a puzzle about maps
          turns into a puzzle about graphs.
        </p>
      </section>

      {/* Demo 1: Dual Graph Builder */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Building the Dual Graph
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose a map and press Build Dual Graph. Watch a vertex land in each region,
          then an edge appear wherever two regions share a border.
        </p>
        <DualGraphBuilder />
        <DeepDive title="Building the Dual Graph" accentColor="blue">
          <p>
            The key insight that unlocked the four color problem was a change of
            perspective: instead of coloring regions on a map, we can color vertices in
            a graph. Given any map, place a vertex at the center of each region.
            Whenever two regions share a border (not just a point), connect their
            vertices with an edge. The resulting graph is called the <em>dual
            graph</em> of the map.
          </p>
          <p>
            This dual graph is always <em>planar</em> -- it can be drawn in the plane
            without any edge crossings, because we constructed it from a map on the
            plane. Coloring the map so that no two neighboring regions share a color is
            now exactly the same as coloring the vertices of the dual graph so that no
            two adjacent vertices share a color. This reformulation transforms a
            geographic puzzle into a combinatorial one, opening the door to the full
            machinery of graph theory.
          </p>
          <p>
            Notice how the graph captures all the adjacency information of the map.
          </p>
          <p>
            <strong>Key insight:</strong> Every map has a dual graph, and coloring the
            map is exactly the same as coloring the dual graph. The dual of a map drawn
            on the plane is always a planar graph.
          </p>
          <p>
            <strong>This reformulation opened the door</strong> -- attacking the problem
            with graph theory tools like Euler&apos;s formula, Kempe chains, and
            reducibility became possible once the problem was stated in the language of
            graphs
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Planar Graph Drawer */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Drawing Planar Graphs
        </h2>
        <p className="text-foreground/80 mb-4">
          Click the canvas to add vertices, click two vertices to join them, and drag
          vertices to untangle the red crossings. Then build K5 -- five vertices all
          joined to each other -- and notice one crossing always remains.
        </p>
        <PlanarGraphDrawer />
        <DeepDive title="Drawing Planar Graphs" accentColor="blue">
          <p>
            <strong>Key insight:</strong> A planar graph is one that can be drawn in the
            plane without edge crossings. Not all graphs are planar -- K5 (the complete
            graph on 5 vertices) and K3,3 (the complete bipartite graph on 3+3 vertices)
            cannot be drawn without crossings.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Coloring Equivalence */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Coloring Maps = Coloring Graphs
        </h2>
        <p className="text-foreground/80 mb-4">
          Click a region or a vertex to cycle its color. Both views change together, and a
          clash turns red in both at once.
        </p>
        <ColoringEquivalenceDemo />
        <DeepDive title="Coloring Maps = Coloring Graphs" accentColor="blue">
          <p>
            <strong>Key insight:</strong> Map coloring and graph coloring are two views
            of the same problem. The four color theorem equivalently states that every
            planar graph is 4-colorable.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-blue-50 to-sky-50 dark:from-blue-900/20 dark:to-sky-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>
            <strong>Every map has a dual graph</strong> -- one vertex per region, edges
            between neighbors
          </li>
          <li>
            <strong>Coloring the map = coloring its dual graph</strong> 
          </li>
          <li>
            <strong>Planarity is key</strong> -- maps produce graphs that can be drawn
            without crossings
          </li>
          <li>
            <strong>The theorem restated</strong> -- every planar graph is 4-colorable
          </li>
        </ul>
      </section>
    </FourColorTheoremPageLayout>
  );
}
