import type { Metadata } from 'next';
import { GraphTheoryPageLayout } from '@/components/GraphTheory/GraphTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { ChromaticNumberExplorer } from '@/components/GraphTheory/ChromaticNumberExplorer';
import { GreedyColoringDemo } from '@/components/GraphTheory/GreedyColoringDemo';
import { MapColoringDemo } from '@/components/GraphTheory/MapColoringDemo';
import { ColoringApplications } from '@/components/GraphTheory/ColoringApplications';

export const metadata: Metadata = {
  title: 'Graph Coloring | Graph Theory',
  description:
    'Explore graph coloring through interactive demos: chromatic numbers, greedy coloring, the four color theorem, and real-world applications like scheduling.',
};

export default function ColoringPage() {
  return (
    <GraphTheoryPageLayout slug="coloring">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Coloring Graphs
        </h2>
        <p className="text-foreground/80">
          Color the vertices so that no two neighbors match, using as few colors as you can. The
          same puzzle schedules exams and colors every map.
        </p>
      </section>

      {/* Demo 1: Chromatic Number Explorer */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Chromatic Number Explorer
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a color from the palette and click vertices to paint them. Try each preset graph with
          as few colors as possible.
        </p>
        <ChromaticNumberExplorer />
        <DeepDive title="Chromatic Number Explorer" accentColor="teal">
          <p>
            <strong>Graph coloring</strong> assigns labels (called &quot;colors&quot;) to vertices
            so that no two adjacent vertices share the same color. The minimum number of colors
            needed for a proper coloring is called the <strong>chromatic number</strong> of the
            graph.
          </p>
          <p>
            Finding the chromatic number is NP-hard in general, but greedy algorithms provide fast
            approximations. The celebrated Four Color Theorem guarantees that every planar graph can
            be properly colored with at most four colors. Graph coloring also models practical
            problems such as exam scheduling and register allocation.
          </p>
          <p>
            Complete graphs Kn require exactly n colors, bipartite graphs need only 2, and odd
            cycles need 3. The chromatic number captures the essential &quot;conflict density&quot;
            of a graph.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Greedy Coloring */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Greedy Coloring Algorithm
        </h2>
        <p className="text-foreground/80 mb-4">
          Press Run Greedy, then Shuffle Order and run it again. Notice that the number of colors
          used changes with the order.
        </p>
        <GreedyColoringDemo />
        <DeepDive title="Greedy Coloring Algorithm" accentColor="teal">
          <p>
            The greedy algorithm processes vertices in a fixed order, assigning each the smallest
            color not used by its already-colored neighbors. Greedy coloring runs in O(V + E) time
            but does not always achieve the optimal chromatic number. The result depends entirely on
            the vertex ordering, and some orderings may use far more colors than necessary.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Map Coloring */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Map Coloring and the Four Color Theorem
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a color and click regions to paint the map with at most four colors. Hover over a
          region to highlight its neighbors.
        </p>
        <MapColoringDemo />
        <DeepDive title="Map Coloring and the Four Color Theorem" accentColor="teal">
          <p>
            The Four Color Theorem states that any map can be colored with at most four colors so
            that no two adjacent regions share a color. First conjectured in 1852, the Four Color
            Theorem was proven in 1976 by Appel and Haken using computer-assisted proof -- the first
            major theorem to require computational verification.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Coloring Applications */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Exam Scheduling as Graph Coloring
        </h2>
        <p className="text-foreground/80 mb-4">
          Click an exam, then choose a time slot, or press Auto Schedule. Exams joined by an edge
          share students, so they need different slots.
        </p>
        <ColoringApplications />
        <DeepDive title="Exam Scheduling as Graph Coloring" accentColor="teal">
          <p>
            Graph coloring models real scheduling problems. Here, exams are vertices and edges
            connect exams with shared students. Colors represent time slots. Graph coloring appears
            in register allocation (variables that overlap in lifetime cannot share a register),
            frequency assignment (adjacent transmitters need different frequencies), and even Sudoku
            puzzles.
          </p>
        </DeepDive>
      </section>

      {/* Summary */}
      <section className="bg-gradient-to-r from-teal-50 to-cyan-50 dark:from-teal-900/20 dark:to-cyan-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>The chromatic number is the fewest colors that keep neighbors different.</li>
          <li>Greedy coloring is fast, but its result depends on the vertex order.</li>
          <li>Every planar map can be colored with at most four colors.</li>
          <li>Coloring models scheduling, register allocation, and frequency assignment.</li>
        </ul>
      </section>
    </GraphTheoryPageLayout>
  );
}
