import React from 'react';
import type { Metadata } from 'next';
import { CellularAutomataPageLayout } from '@/components/CellularAutomata/CellularAutomataPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/CellularAutomata/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { FlyThrough } from '@/components/CellularAutomata/Life/FlyThrough';
import { TimeTower } from '@/components/CellularAutomata/Life/TimeTower';
import { TinyStarts } from '@/components/CellularAutomata/Life/TinyStarts';

export const metadata: Metadata = {
  title: 'Conway’s Game of Life on an Endless Plane | Cellular Automata | MathAtlas',
  description: 'Fly over an unlimited Game of Life, jump a million generations at once, stack time into a tower, and run every pattern that fits in nine cells.',
};

export default function GameOfLifePage() {
  return (
    <CellularAutomataPageLayout slug="the-game-of-life">
      <Opening title="The Game of Life">
        John Conway’s rule of 1970 is the best known of all cellular automata. A cell is born when it has exactly three live neighbours, and stays alive with two or three. Nobody plays it: you choose the start, and the rule does the rest. Life is a name and not a claim, since these cells are not a model of living ones.
      </Opening>

      <Part title="Fly Through Life" intro={<>The plane has no edges here. Zoom from single cells to patterns millions of cells wide, draw, and jump ahead as far as you like.</>} demo={<FlyThrough />} minHeight={980}>
        <Fact kind="Rule" name="B3/S23">
          A dead cell with <strong>exactly 3</strong> live neighbours is born. A live cell with <strong>2 or 3</strong> live neighbours stays alive. Every other cell is dead in the next generation.
        </Fact>
        <Prose>Martin Gardner made the rule famous in Scientific American in October 1970. Conway offered fifty dollars for a proof that some pattern grows without limit, or that none can. Bill Gosper and his group at MIT won it that November with the gun that is running above. How the page can jump a million generations is the subject of <ModuleLink href="/cellular-automata/how-to-run-forever">How to Run Forever</ModuleLink>.</Prose>
      </Part>

      <Part title="A Tower of Time" intro={<>Stack the generations on top of one another, the first at the top, and a history becomes a solid object. Drag to turn it.</>} demo={<TimeTower />} minHeight={1100} />

      <Part title="Every Start in Nine Cells" intro={<>There are not many ways to fill a square of three by three cells. Here is every one of them, sorted by how long it takes to settle down.</>} demo={<TinyStarts />} minHeight={900}>
        <Drawer title="Can the end be read off the start?">
          <p>For these small starts we simply ran them all. For a pattern of any size there is no general method: the question “does this pattern ever die out?” cannot be answered by any program for every start. That follows because Life can carry out any computation, as long as the plane is unlimited.</p>
          <p>On a finite board the question can always be settled, at least in principle. There are finitely many positions, so sooner or later one comes back, and from then on everything repeats.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>Life has two rules, no players and no randomness: the same start always gives the same history.</>,
          <>Some small patterns die, some freeze, some travel, and a few keep growing for ever.</>,
          <>Two starts that look alike can end in completely different ways.</>,
        ]}
      >
        <ModuleLink href="/fractals/cellular-automata">Cellular Automata</ModuleLink> in the Fractals module, for damage that spreads from one changed cell, and <ModuleLink href="/theory-of-computation/the-halting-problem">The Halting Problem</ModuleLink>.
      </Closing>
    </CellularAutomataPageLayout>
  );
}
