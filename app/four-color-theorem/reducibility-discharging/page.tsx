'use client';

import { FourColorTheoremPageLayout } from '@/components/FourColorTheorem/FourColorTheoremPageLayout';
import { ReducibleConfigExplorer } from '@/components/FourColorTheorem/ReducibilityDischarging/ReducibleConfigExplorer';
import { DischargingSimulator } from '@/components/FourColorTheorem/ReducibilityDischarging/DischargingSimulator';
import { UnavoidableSetDemo } from '@/components/FourColorTheorem/ReducibilityDischarging/UnavoidableSetDemo';
import { DeepDive } from '@/components/shared/DeepDive';

export default function ReducibilityDischargingPage() {
  return (
    <FourColorTheoremPageLayout slug="reducibility-discharging">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          Reducibility &amp; Discharging
        </h2>
        <p className="text-foreground/80">
          Two ideas finish the proof: some small patterns can always be colored around,
          and every planar graph is forced to contain one of them.
        </p>
      </section>

      {/* Demo 1: Reducible Configurations */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Reducible Configurations
        </h2>
        <p className="text-foreground/80 mb-4">
          Use Previous and Next to browse four reducible configurations, and press Play
          Animation to watch a coloring of the outer ring extend to the vertices inside.
        </p>
        <ReducibleConfigExplorer />
        <DeepDive title="Reducible Configurations" accentColor="blue">
          <p>
            The proof of the four color theorem rests on two pillars -- reducibility and
            discharging. A configuration is reducible if any valid 4-coloring of its
            surrounding ring of vertices can be extended to include the interior
            vertices, either directly or after Kempe chain swaps recolor the ring.
            The discharging method proves that an unavoidable set of reducible
            configurations must appear in every planar graph.
          </p>
          <p>
            Together, these two ideas complete the proof: since every planar graph must
            contain at least one configuration from the unavoidable set, and every such
            configuration is reducible, any minimal counterexample to the four color
            theorem leads to a contradiction. There can be no smallest non-4-colorable
            planar graph.
          </p>
          <p>
            A configuration is a small subgraph together with its surrounding ring of
            vertices.
          </p>
          <p>
            <strong>Key insight:</strong> A configuration is reducible when every
            possible coloring of the ring of vertices surrounding it either extends to
            a valid 4-coloring of the interior or can be changed by Kempe chain swaps
            into one that does. If we know every graph contains a
            reducible configuration, we can always make progress in a coloring proof.
          </p>
          <p>
            <strong>A configuration is reducible if ring colorings always extend
            inward, with Kempe chain swaps where needed</strong> -- it can be &quot;conquered&quot; in any coloring proof by
            handling the ring first and then filling in the interior.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: The Discharging Method */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Discharging Method
        </h2>
        <p className="text-foreground/80 mb-4">
          Every vertex starts with charge 6 minus its degree. Apply Rule 1 and Rule 2 and
          watch charge move between vertices while the total stays fixed -- then see where
          positive charge is left.
        </p>
        <DischargingSimulator />
        <DeepDive title="The Discharging Method" accentColor="blue">
          <p>
            Discharging assigns each vertex an initial charge of 6 - degree. The total
            charge is 6V - 2E, which by Euler&apos;s formula is always positive for a
            planar graph -- at least 12, and exactly 12 for a triangulation. Discharging
            rules redistribute charge between vertices without changing the total -- and
            by analyzing where positive charge ends up, we can prove that certain
            configurations must appear.
          </p>
          <p>
            <strong>Key insight:</strong> Discharging assigns charges based on vertex
            degree and redistributes them. By Euler&apos;s formula, the total charge is
            always at least 12. Since positive charge must exist somewhere, the
            discharging rules force certain structures to appear.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Unavoidable Sets */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Unavoidable Sets
        </h2>
        <p className="text-foreground/80 mb-4">
          Press Try Another Graph and see which configuration from the set turns up each
          time. No planar graph escapes all of them.
        </p>
        <UnavoidableSetDemo />
        <DeepDive title="Unavoidable Sets" accentColor="blue">
          <p>
            An unavoidable set is a collection of configurations such that every planar
            graph must contain at least one member. The discharging method is the tool
            used to prove unavoidability.
          </p>
          <p>
            <strong>Key insight:</strong> An unavoidable set is a collection of
            configurations such that every planar graph contains at least one. If every
            configuration in an unavoidable set is also reducible, the four color
            theorem follows.
          </p>
          <p>
            <strong>The four color theorem follows from finding an unavoidable set where
            every member is reducible</strong> -- this is exactly what Appel and Haken
            accomplished (with 1,936 configurations checked by computer).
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
            <strong>Reducible:</strong> every coloring of the ring extends inward,
            after Kempe chain swaps if needed
          </li>
          <li>
            <strong>Discharging:</strong> total charge is at least 12, so positive
            charge survives somewhere
          </li>
          <li>
            <strong>Unavoidable:</strong> every planar graph contains a configuration
            from the set
          </li>
          <li>
            <strong>An unavoidable set of reducible configurations</strong> proves the
            theorem
          </li>
        </ul>
      </section>
    </FourColorTheoremPageLayout>
  );
}
