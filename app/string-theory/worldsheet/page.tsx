'use client';

import dynamic from 'next/dynamic';
import { StringTheoryPageLayout } from '@/components/StringTheory/StringTheoryPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';

const WorldlineVsWorldsheet = dynamic(
  () => import('@/components/StringTheory/Worldsheet/WorldlineVsWorldsheet').then(m => m.WorldlineVsWorldsheet),
  { ssr: false },
);
const PairOfPantsInteraction = dynamic(
  () => import('@/components/StringTheory/Worldsheet/PairOfPantsInteraction').then(m => m.PairOfPantsInteraction),
  { ssr: false },
);
const MinimalWorldsheet = dynamic(
  () => import('@/components/StringTheory/Worldsheet/MinimalWorldsheet').then(m => m.MinimalWorldsheet),
  { ssr: false },
);
const GenusExpansion = dynamic(
  () => import('@/components/StringTheory/Worldsheet/GenusExpansion').then(m => m.GenusExpansion),
  { ssr: false },
);

export default function WorldsheetPage() {
  return (
    <StringTheoryPageLayout slug="worldsheet">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          A History Written on a Surface
        </h2>
        <p className="text-foreground/80">
          A point particle traces a line through spacetime. A string traces a
          surface, the worldsheet, and that one change reshapes how strings move
          and interact.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Worldline vs Worldsheet
        </h2>
        <p className="text-foreground/80 mb-4">
          Pause mid-sweep and orbit the camera: the bright loop is the string
          now. Toggle between the closed-string tube and the open-string ribbon.
        </p>
        <WorldlineVsWorldsheet />
        <DeepDive title="Worldline vs Worldsheet" accentColor="indigo">
          <p>
            As a point particle moves through spacetime, its history is a curve —
            a one-dimensional <strong>worldline</strong>. A string is extended, so
            its history is a surface: the two-dimensional <strong>worldsheet</strong>.
            A closed string sweeps out a tube; an open string sweeps out a ribbon.
            This single upgrade — from lines to surfaces — reshapes everything:
            the action, the meaning of interactions, and the structure of quantum
            corrections.
          </p>

          <p>
            Watch time flow upward through a block of spacetime. The point
            particle draws its <strong>worldline</strong> — one dimension of
            history. The closed string extrudes a glowing tube: at every instant
            it is a loop, and stacking the loops through time builds the{' '}
            <strong>worldsheet</strong>. Switch to an open string and the tube
            becomes a ribbon whose two edges are the histories of the string&apos;s
            endpoints.
          </p>
          <p>
            <strong>Try it:</strong> Pause mid-sweep and orbit the camera. The
            bright loop is the string &quot;now&quot; — a horizontal slice of the
            worldsheet. Toggle between the closed-string tube and the
            open-string ribbon, then compare both to the particle&apos;s
            one-dimensional thread.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Interactions Are Topology
        </h2>
        <p className="text-foreground/80 mb-4">
          Sweep the time slice through the junction and watch two circles pinch
          into one. Then drag the boost slider and see the joining move
          somewhere else.
        </p>
        <PairOfPantsInteraction />
        <DeepDive title="Interactions Are Topology" accentColor="indigo">
          <p>
            When two closed strings join, their worldsheet is a smooth{' '}
            <strong>pair-of-pants</strong> surface — two tubes flowing into one.
            Unlike a Feynman vertex, there is <strong>no singular interaction
            point</strong>: every patch of the surface looks like free
            propagation. Even better, the moment and place of the &quot;split&quot;
            is observer-dependent — a boosted observer slices the same surface
            along tilted planes and sees the joining happen somewhere else.
          </p>
          <p>
            <strong>Try it:</strong> Sweep the time slice slowly through the
            junction and watch the cross-section inset: two circles pinch into a
            figure-eight, then open into one circle. Now drag the boost slider —
            the tilted plane crosses the junction at a different spot, showing
            why no single point can be called &quot;the&quot; interaction.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Nambu&ndash;Goto Action: Minimize Area
        </h2>
        <p className="text-foreground/80 mb-4">
          Perturb the surface and watch it heal back to minimal area. Then pull
          the rings apart and watch the neck thin.
        </p>
        <MinimalWorldsheet />
        <DeepDive title="The Nambu&ndash;Goto Action: Minimize Area" accentColor="indigo">
          <p>
            A relativistic particle extremizes the length of its worldline. The
            string generalizes this perfectly: the <strong>Nambu&ndash;Goto
            action</strong> is proportional to the <strong>area of the
            worldsheet</strong>, and classical string motion extremizes it. The
            best mental model is a <strong>soap film</strong>: pinned to a wire
            boundary, surface tension pulls the film into the least-area shape —
            exactly what string tension does to the worldsheet.
          </p>
          <p>
            <strong>Try it:</strong> Perturb the surface and watch it heal back
            to the minimal shape while the area readout falls. Then pull the
            rings apart: the neck thins dramatically — real soap films snap at
            this point, jumping to a different minimal configuration.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Genus Expansion
        </h2>
        <p className="text-foreground/80 mb-4">
          Raise the string coupling and watch the weights shift from the sphere
          toward the torus and beyond. Each extra handle is one more loop and
          costs a factor of g&sup2;.
        </p>
        <GenusExpansion />
        <DeepDive title="The Genus Expansion" accentColor="indigo">
          <p>
            In quantum field theory, higher-order corrections come from Feynman
            diagrams with more loops — and their number explodes combinatorially.
            For strings, all diagrams of a given order fuse into a{' '}
            <strong>single surface</strong>, classified by its <strong>genus</strong>:
            the number of handles. The sphere is tree level, the torus is one loop,
            and each handle costs a factor of the <strong>string coupling</strong>{' '}
            squared. One elegant surface per order.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-900/20 dark:to-purple-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>A string&apos;s history is a 2D worldsheet: a tube for closed strings, a ribbon for open ones.</li>
          <li>Classical strings extremize worldsheet area, like soap films.</li>
          <li>Strings join and split smoothly, with no singular interaction point.</li>
          <li>One surface per order, sorted by genus, replaces piles of Feynman diagrams.</li>
        </ul>
      </section>
    </StringTheoryPageLayout>
  );
}
