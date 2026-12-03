'use client';

import { GroupTheoryPageLayout } from '@/components/GroupTheory/GroupTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { CayleyDiagramBuilder } from '@/components/GroupTheory/CayleyDiagrams/CayleyDiagramBuilder';
import { CayleyDiagramExplorer } from '@/components/GroupTheory/CayleyDiagrams/CayleyDiagramExplorer';
import { PathTracer } from '@/components/GroupTheory/CayleyDiagrams/PathTracer';

export default function CayleyDiagramsPage() {
  return (
    <GroupTheoryPageLayout slug="cayley-diagrams">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Cayley Diagrams
        </h2>
        <p className="text-foreground/80">
          A Cayley diagram draws a whole group as dots joined by colored arrows.
          Start at the identity, follow the arrows, and you reach every element.
        </p>
      </section>

      {/* Demo 1: BFS Builder */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Building a Cayley Diagram
        </h2>
        <p className="text-foreground/80 mb-4">
          Choose a group and press Play, or Step through one move at a time.
          Each new dot is reached by following a colored generator arrow from a
          dot already drawn.
        </p>
        <CayleyDiagramBuilder />
        <DeepDive title="Cayley Diagrams" accentColor="teal">
          <p>
            A <strong>Cayley diagram</strong> is a directed graph that encodes the entire
            structure of a group at a glance. Each node represents a group element and each
            colored arrow represents multiplication by a generator. Follow the arrows from the
            identity to discover every element.
          </p>
          <p>
            Named after Arthur Cayley, these diagrams reveal symmetry, subgroup structure,
            and the &quot;shape&quot; of a group in a way that multiplication tables cannot.
          </p>
        </DeepDive>
        <DeepDive title="Building a Cayley Diagram" accentColor="teal">
          <p>
            Watch the diagram build itself node-by-node via BFS from the identity. Each
            step discovers a new element by multiplying an existing element by a generator.
            Colored arrows show which generator was used.
          </p>
          <p>
            <strong>Key insight:</strong> The BFS construction mirrors how generators
            create the entire group. The number of steps to reach an element from the
            identity is its &quot;word length&quot; in the generators.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Explorer */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Cayley Diagram Gallery
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a group and click any node to see its label, its order and its
          outgoing arrows. Notice how different the shapes of the groups are.
        </p>
        <CayleyDiagramExplorer />
        <DeepDive title="Cayley Diagram Gallery" accentColor="teal">
          <p>
            Browse pre-built Cayley diagrams for various groups. Click any node to highlight
            its outgoing edges and see the element&apos;s label and order.
          </p>
          <p>
            <strong>Key insight:</strong> Different groups have strikingly different diagram
            shapes. Cyclic groups form circles, dihedral groups look like polygons with
            spokes, and the quaternion group Q8 has a distinctive 3D-like structure.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Path Tracer */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Path Tracer
        </h2>
        <p className="text-foreground/80 mb-4">
          Type a word in r and s, such as rrr or ss, and press Trace. Watch
          which words loop back to the identity.
        </p>
        <PathTracer />
        <DeepDive title="Path Tracer" accentColor="teal">
          <p>
            Type a word using the generators and watch it trace a path through the Cayley
            diagram. Each letter follows the corresponding colored arrow. Different words
            can lead to the same element -- these are the group&apos;s <em>relations</em>.
          </p>
          <p>
            <strong>Key insight:</strong> A group is completely determined by its generators
            and relations. For S<sub>3</sub>: r<sup>3</sup> = e, s<sup>2</sup> = e, srs = r<sup>−1</sup>. Try words like
            &quot;rrr&quot; or &quot;ss&quot; to see them loop back to the identity.
          </p>
        </DeepDive>
      </section>

      {/* Key Takeaways */}
      <section className="bg-gradient-to-r from-teal-50 to-cyan-50 dark:from-teal-900/20 dark:to-cyan-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>
            <strong>Cayley diagrams</strong> -- directed graphs encoding the full structure of a group
          </li>
          <li>
            <strong>Colored arrows</strong> -- each color represents multiplication by a generator
          </li>
          <li>
            <strong>BFS construction</strong> -- building from identity discovers all elements
          </li>
          <li>
            <strong>Words and relations</strong> -- different generator sequences may reach the same element
          </li>
        </ul>
      </section>
    </GroupTheoryPageLayout>
  );
}
