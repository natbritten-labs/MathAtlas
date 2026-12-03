'use client';

import { RelativityPageLayout } from '@/components/Relativity/RelativityPageLayout';
import { DeepDive } from '@/components/shared/DeepDive';
import { LightConeExplorer } from '@/components/Relativity/SpacetimeDiagrams/LightConeExplorer';
import { TwinParadoxSimulator } from '@/components/Relativity/SpacetimeDiagrams/TwinParadoxSimulator';
import { WorldlineComposer } from '@/components/Relativity/SpacetimeDiagrams/WorldlineComposer';
import { PenroseDiagramFlat } from '@/components/Relativity/SpacetimeDiagrams/PenroseDiagramFlat';

export default function SpacetimeDiagramsPage() {
  return (
    <RelativityPageLayout slug="spacetime-diagrams">
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Language of Spacetime
        </h2>
        <p className="text-foreground/80">
          A spacetime diagram puts time up the page and space across it. Draw on one and you can
          see which events can affect which, and why travelers age differently.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Light Cones & Causality
        </h2>
        <p className="text-foreground/80 mb-4">
          Click to place events and see their light cones, then read the causal relationships
          below. Two events are causally connected only if one lies inside the other&apos;s
          light cone.
        </p>
        <LightConeExplorer />
        <DeepDive title="The Language of Spacetime" accentColor="amber">
          <p>
            Spacetime diagrams are the essential visual tool of relativity. They
            encode the causal structure of the universe: which events can influence
            which, what paths are possible for particles and light, and how
            different observers experience time.
          </p>
        </DeepDive>
        <DeepDive title="Light Cones & Causality" accentColor="amber">
          <p>
            Every event in spacetime has a <strong>light cone</strong> — the set of
            all points reachable by light signals. The future light cone contains
            everything the event can influence; the past light cone contains everything
            that could have caused it. Nothing outside the light cone can be reached.
          </p>
          <p>
            <strong>Try it:</strong> Click to place events and see their light cones.
            Drag events to check causal connections — two events are causally
            connected only if one lies inside the other&apos;s light cone.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          The Twin Paradox
        </h2>
        <p className="text-foreground/80 mb-4">
          Set the traveler&apos;s speed and press Animate. Compare the proper times at the end:
          the twin whose worldline bends at the turnaround ages less.
        </p>
        <TwinParadoxSimulator />
        <DeepDive title="The Twin Paradox" accentColor="amber">
          <p>
            One twin stays on Earth while the other flies to a distant star and
            returns. When they reunite, the traveler is younger. But wait — from
            the traveler&apos;s perspective, wasn&apos;t Earth moving? The resolution
            lies in the asymmetry: the traveler <strong>accelerates</strong> (changes
            frames), breaking the symmetry between the two worldlines.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Worldline Composer
        </h2>
        <p className="text-foreground/80 mb-4">
          Click to place points and build a worldline, then read its total proper time. Compare
          a straight path with a zigzag between the same endpoints: the straighter one
          accumulates more.
        </p>
        <WorldlineComposer />
        <DeepDive title="Worldline Composer" accentColor="amber">
          <p>
            Every object traces a <strong>worldline</strong> through spacetime.
            Stationary objects have vertical worldlines; light has 45° worldlines.
            The proper time experienced along a worldline depends on its shape —
            straighter worldlines (less acceleration) accumulate the most proper time.
          </p>
        </DeepDive>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Penrose Diagram of Flat Spacetime
        </h2>
        <p className="text-foreground/80 mb-4">
          All of flat spacetime squeezed into one diamond. Find the labeled infinities on its
          edges and notice that light still travels at 45&deg;.
        </p>
        <PenroseDiagramFlat />
        <DeepDive title="Penrose Diagram of Flat Spacetime" accentColor="amber">
          <p>
            A Penrose diagram conformally compactifies spacetime — mapping infinity
            to a finite boundary. All of Minkowski spacetime fits in a diamond shape,
            with light still traveling at 45°. This reveals the global causal
            structure at a glance.
          </p>
        </DeepDive>
      </section>

      <section className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-3">
          Key Takeaways
        </h2>
        <ul className="space-y-2 text-foreground/80">
          <li>
            <strong>Light cones</strong> — Define the causal structure of spacetime;
            nothing travels outside the light cone
          </li>
          <li>
            <strong>Twin paradox</strong> — Acceleration breaks the symmetry;
            the non-inertial twin ages less
          </li>
          <li>
            <strong>Proper time</strong> — The elapsed time along a worldline
            depends on its geometry
          </li>
          <li>
            <strong>Penrose diagrams</strong> — Compactify infinity to reveal
            global causal structure
          </li>
        </ul>
      </section>
    </RelativityPageLayout>
  );
}
