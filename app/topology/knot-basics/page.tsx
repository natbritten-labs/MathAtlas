'use client';

import { TopologyPageLayout } from '@/components/Topology/TopologyPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { KnotViewer3D } from '@/components/Topology/KnotViewer3D';
import { KnotDiagram } from '@/components/Topology/KnotDiagram';
import { ReidemeisterMoves } from '@/components/Topology/ReidemeisterMoves';
import { KnotTable } from '@/components/Topology/KnotTable';

export default function KnotBasicsPage() {
  return (
    <TopologyPageLayout slug="knot-basics">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Introduction to Knot Theory
        </h2>
        <p className="text-foreground/80">
          A mathematical knot is a closed loop in 3D space with no loose ends. The big question
          is deceptively simple: when are two tangled loops secretly the same knot?
        </p>
      </section>

      {/* Demo 1: 3D Knot Viewer */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          3D Knot Viewer
        </h2>
        <p className="text-foreground/80 mb-4">
          Select a knot and watch it turn in 3D. Try to imagine untying the trefoil without
          cutting it; it can&apos;t be done.
        </p>
        <KnotViewer3D />
        <DeepDive title="3D Knot Viewer" accentColor="purple">
          <p>
            <strong>Knot theory</strong> is the mathematical study of knots -- closed loops
            embedded in 3D space. Unlike the knots you tie in shoelaces (which have loose
            ends), mathematical knots are closed curves with no endpoints. The fundamental
            question in knot theory is: when are two knots equivalent?
          </p>
          <p>
            Two knots are considered the same if one can be continuously deformed into the
            other without cutting the rope or passing it through itself. This seemingly
            simple question leads to deep mathematics and surprising applications in biology,
            chemistry, and physics.
          </p>
          <p>
            A knot is a closed curve embedded in 3D space. Explore famous knots and see how
            they differ in their 3D structure. Knots are considered equivalent if one can be
            continuously deformed into another without cutting the rope.
          </p>
          <p>
            <strong>Key insight:</strong> Two knots are equivalent if one can be
            continuously deformed into the other without cutting the rope or passing it
            through itself. The trefoil knot cannot be unknotted -- it is fundamentally
            different from the unknot.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Knot Diagrams */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Knot Diagrams
        </h2>
        <p className="text-foreground/80 mb-4">
          Select a knot to see it flattened into a diagram. At each crossing, the gap in the
          line shows which strand passes under.
        </p>
        <KnotDiagram />
        <DeepDive title="Knot Diagrams" accentColor="purple">
          <p>
            A <strong>knot diagram</strong> is a 2D projection of a knot showing which strand
            passes over or under at each crossing. The diagram records the essential
            information about the knot&apos;s structure.
          </p>
          <p>
            <strong>Key insight:</strong> The crossing number is the minimum number of
            crossings in any diagram of the knot. It is a topological invariant -- no
            matter how you deform the knot, you cannot reduce the number of crossings
            below this minimum.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Reidemeister Moves */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Reidemeister Moves
        </h2>
        <p className="text-foreground/80 mb-4">
          Select a move to see the twist, poke, or slide. Each one changes the drawing but never
          the knot.
        </p>
        <ReidemeisterMoves />
        <DeepDive title="Reidemeister Moves" accentColor="purple">
          <p>
            The <strong>Reidemeister moves</strong> are three types of local changes you can
            make to a knot diagram without changing the knot itself. Any two diagrams of the
            same knot can be connected by a sequence of these moves.
          </p>
          <p>
            <strong>Key insight:</strong> Reidemeister&apos;s Theorem states that two knot
            diagrams represent the same knot if and only if they can be connected by a
            finite sequence of twist, poke, and slide moves. This is the foundation of
            proving knot equivalence.
          </p>
        </DeepDive>
      </section>

      {/* Demo 4: Knot Table */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Knot Table
        </h2>
        <p className="text-foreground/80 mb-4">
          Search the catalog or filter by knots and links. In a name like 3<sub>1</sub>, the
          main number counts crossings.
        </p>
        <KnotTable />
        <DeepDive title="Knot Table" accentColor="purple">
          <p>
            Browse a catalog of famous knots and links organized using Alexander-Briggs
            notation. The subscript indicates the crossing number and the superscript (if
            present) indicates the number of components.
          </p>
          <p>
            <strong>Key insight:</strong> Knots are classified by their crossing number,
            chirality (whether mirror images are distinct), and whether they are alternating
            (crossings alternate over-under around the knot). Links are multi-component
            generalizations of knots.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>A mathematical knot is a closed curve in 3D space with no loose ends.</li>
          <li>Two knots are equivalent if one deforms into the other without cutting or passing through itself.</li>
          <li>The crossing number, the fewest crossings in any diagram, is a knot invariant.</li>
          <li>Twist, poke, and slide moves connect any two diagrams of the same knot.</li>
        </ul>
      </section>
    </TopologyPageLayout>
  );
}
