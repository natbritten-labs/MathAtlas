import React from 'react';
import type { Metadata } from 'next';
import { CellularAutomataPageLayout } from '@/components/CellularAutomata/CellularAutomataPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/CellularAutomata/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { ForestFires } from '@/components/CellularAutomata/Nature/ForestFires';
import { PaintedShell } from '@/components/CellularAutomata/Nature/PaintedShell';
import { SpiralWaves } from '@/components/CellularAutomata/Nature/SpiralWaves';

export const metadata: Metadata = {
  title: 'Spiral Waves, Shells and Forest Fires | Cellular Automata | MathAtlas',
  description: 'Break a wave and watch it curl into a spiral, paint a shell row by row, and grow and burn a forest.',
};

export default function NaturePage() {
  return (
    <CellularAutomataPageLayout slug="patterns-in-nature">
      <Opening title="Patterns in Nature">
        Heart muscle, seashells and forests have something in common: each small part reacts mostly to the parts next to it. Simple rules of that kind can produce patterns much like the real ones. That shows what is possible, and it leaves open whether nature does it the same way.
      </Opening>

      <Part title="Waves That Curl Up" intro={<>Each cell can be excited by its neighbours and then has to recover. Tap to start a wave, or break one with a wall.</>} demo={<SpiralWaves />} minHeight={960}>
        <Fact kind="Rule" name="An excitable cell">
          resting → excited, if enough neighbours are excited → recovering → resting
        </Fact>
        <Prose>James Greenberg and Stuart Hastings studied rules like this one in 1978. Spiral waves really occur in certain chemical mixtures and in heart muscle, where they are linked to dangerous disturbances of the rhythm. Models used in medicine are far more detailed.</Prose>
      </Part>

      <Part title="Painting a Shell" intro={<>A shell grows at its edge, one thin row at a time. Give the cells at the edge a rule for making pigment.</>} demo={<PaintedShell />} minHeight={1300}>
        <Drawer title="Triangles without a triangle rule">
          <p>Many cone shells carry triangles, and they look a little like pictures of <ModuleLink href="/cellular-automata/rule-30-and-randomness">rule 30</ModuleLink>. Here is the reason in this model: an unpigmented stretch of the edge is invaded from both sides at the same speed, so it narrows evenly and ends in a point.</p>
          <p>Hans Meinhardt showed that equations for two or three reacting substances reproduce the patterns of many species. Which substances or nerve signals do the work in the animals is still being studied.</p>
        </Drawer>
      </Part>

      <Part title="A Forest That Burns" intro={<>Trees grow slowly, lightning strikes now and then, and fire takes the whole stand. Tap a tree to light it yourself.</>} demo={<ForestFires />} minHeight={1150}>
        <Prose>Large fires need large connected stands, and those exist only if smaller fires have not cut them up. The same question, when separate patches join into one, is studied as percolation.</Prose>
      </Part>

      <Closing
        points={[
          <>Cells that fire and then recover carry waves, and a broken wave winds into a spiral.</>,
          <>A pattern laid down row by row is a history of the edge that made it.</>,
          <>Growth and fire together hold a forest near a state with fires of all sizes.</>,
        ]}
      >
        <ModuleLink href="/cellular-automata/sandpiles">Sandpiles</ModuleLink>, <ModuleLink href="/thermodynamics/critical-points">Critical Points</ModuleLink>, and <ModuleLink href="/fractals/growing-plants">Growing Plants</ModuleLink>.
      </Closing>
    </CellularAutomataPageLayout>
  );
}
