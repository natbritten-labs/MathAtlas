'use client';

import { FourColorTheoremPageLayout } from '@/components/FourColorTheorem/FourColorTheoremPageLayout';
import { InteractiveMapColorer } from '@/components/FourColorTheorem/MapColoringProblem/InteractiveMapColorer';
import { FiveRequiresFourDemo } from '@/components/FourColorTheorem/MapColoringProblem/FiveRequiresFourDemo';
import { HistoricalTimelineExplorer } from '@/components/FourColorTheorem/MapColoringProblem/HistoricalTimelineExplorer';
import { DeepDive } from '@/components/shared/DeepDive';

export default function MapColoringProblemPage() {
  return (
    <FourColorTheoremPageLayout slug="map-coloring-problem">
      {/* Introduction */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">
          The Map Coloring Problem
        </h2>
        <p className="text-foreground/80">
          Can every map be colored with just four colors so that no two neighbors match? A
          child can ask it, but answering it took 124 years and a computer.
        </p>
      </section>

      {/* Demo 1: Interactive Map Colorer */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          Coloring a Map
        </h2>
        <p className="text-foreground/80 mb-4">
          Pick a color from the palette and click regions to fill them in. Clashing
          neighbors light up -- can you finish the map with zero conflicts?
        </p>
        <InteractiveMapColorer />
        <DeepDive title="Coloring a Map" accentColor="blue">
          <p>
            Imagine you are coloring a political map and want to ensure that no two
            neighboring countries share the same color. How many colors do you need?
            This deceptively simple question launched one of the most famous problems in
            all of mathematics -- the four color conjecture -- and its resolution would
            eventually require an entirely new kind of proof.
          </p>
          <p>
            The four color theorem states that any map drawn on a plane (or sphere) can
            be colored with at most four colors so that no two adjacent regions --
            regions sharing a common border segment, not merely a single point --
            receive the same color. Though easy to state and simple to verify for small
            maps, proving it for every possible map turned out to be extraordinarily
            difficult.
          </p>
          <p>
            <strong>Key insight:</strong> Adjacent regions sharing a border (not just a
            point) must get different colors. Four colors always suffice for any map, no
            matter how complex.
          </p>
        </DeepDive>
      </section>

      {/* Demo 2: Chromatic Number Examples */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          How Many Colors Do You Need?
        </h2>
        <p className="text-foreground/80 mb-4">
          Color each example, using Previous and Next to move between maps that need
          exactly 2, 3, and 4 colors. Try one color fewer and see where it fails.
        </p>
        <FiveRequiresFourDemo />
        <DeepDive title="How Many Colors Do You Need?" accentColor="blue">
          <p>
            Not every map requires all four colors. Some maps can be colored with just
            two or three. The minimum number of colors needed is called
            the <em>chromatic number</em>.
          </p>
          <p>
            <strong>Key insight:</strong> Some maps genuinely require 4 colors -- you
            can always find configurations where three colors are not enough. The four
            color theorem says four always suffice.
          </p>
        </DeepDive>
      </section>

      {/* Demo 3: Historical Timeline */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-2">
          A Brief History
        </h2>
        <p className="text-foreground/80 mb-4">
          Click the events on the timeline to follow the problem from an 1852 question to
          a machine-checked proof in 2005.
        </p>
        <HistoricalTimelineExplorer />
        <DeepDive title="A Brief History" accentColor="blue">
          <p>
            The four color problem has a remarkable history stretching over 150 years.
            From its origins as a casual observation about map coloring to its
            controversial computer-assisted proof and eventual formal verification, this
            timeline traces the key moments in one of mathematics&apos; most celebrated
            stories.
          </p>
          <p>
            <strong>Key insight:</strong> The four color theorem took 124 years from
            conjecture to proof and was the first major theorem proved with significant
            computer assistance.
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
            <strong>Four colors always suffice</strong> for any map, so that neighbors
            never match
          </li>
          <li>
            <strong>Touching at a single point does not count</strong> -- only shared
            border segments make neighbors
          </li>
          <li>
            <strong>Some maps need exactly 4 colors</strong> -- three is not always
            enough
          </li>
          <li>
            <strong>Proved in 1976</strong> by Appel and Haken, who checked 1,936
            configurations by computer
          </li>
        </ul>
      </section>
    </FourColorTheoremPageLayout>
  );
}
