import React from 'react';
import type { Metadata } from 'next';
import { CellularAutomataPageLayout } from '@/components/CellularAutomata/CellularAutomataPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/CellularAutomata/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { GrowthShapes } from '@/components/CellularAutomata/Simple/GrowthShapes';
import { OneCellAtATime } from '@/components/CellularAutomata/Simple/OneCellAtATime';
import { RuleWorkshop } from '@/components/CellularAutomata/Simple/RuleWorkshop';

export const metadata: Metadata = {
  title: 'Simple Rules: What Is a Cellular Automaton? | Cellular Automata | MathAtlas',
  description: 'Write your own rule for a grid of cells and watch what it does. Follow one generation cell by cell, and grow branching shapes from a single cell.',
};

export default function SimpleRulesPage() {
  return (
    <CellularAutomataPageLayout slug="simple-rules">
      <Opening title="Simple Rules">
        Take a grid of cells, each either on or off. Every cell counts its live neighbours, looks the number up in a short list, and all of them switch at the same moment. That is a cellular automaton. The list below has eighteen entries, and you can change every one.
      </Opening>

      <Part title="A Rule You Can Write Yourself" intro={<>Pick a named rule, or press the numbers to make your own. Small changes to the list can turn a quiet board into a storm.</>} demo={<RuleWorkshop />} minHeight={960}>
        <Fact kind="Definition" name="Cellular automaton">
          A regular grid of cells, a finite set of states, a neighbourhood that is the same for every cell, and one rule that gives a cell’s next state from the states in its neighbourhood. All cells change <strong>together</strong>.
        </Fact>
        <Prose>The names on the buttons use a common shorthand: B3/S23 means born with 3 live neighbours, and survives with 2 or 3. That one is John Conway’s <ModuleLink href="/cellular-automata/the-game-of-life">Game of Life</ModuleLink>.</Prose>
      </Part>

      <Part title="One Cell at a Time" intro={<>Slow a single generation down until you can check every step. The frame shows the nine cells that decide the fate of the one in the middle.</>} demo={<OneCellAtATime />} minHeight={900}>
        <Drawer title="Why must all cells change together?">
          <p>Suppose each cell were overwritten as soon as it was worked out. The next cell would then see a mixture of the old generation and the new, and the result would depend on the order in which we go round. With two boards the order makes no difference, and the rule has no favourite direction.</p>
          <p>Some models do update one cell at a time, at random, because real cells and real people have no common clock. They often behave quite differently, so a model should always say which it uses.</p>
        </Drawer>
      </Part>

      <Part title="Growing from One Cell" intro={<>Now let cells switch on and never off. The number of neighbours that switches a cell on, and the shape of the grid, decide the whole figure.</>} demo={<GrowthShapes />} minHeight={900}>
        <Fact kind="Count" name="Ulam’s shape on four neighbours">
          Count the single first cell as generation 1. If a cell switches on when exactly one of its four neighbours is on, then in generation 2<sup>k</sup> there are (4<sup>k+1</sup> − 1) ÷ 3 cells: 1, 5, 21, 85, 341 and so on.
        </Fact>
      </Part>

      <Closing
        points={[
          <>A cellular automaton is a grid, a set of states, a neighbourhood and one rule for every cell.</>,
          <>Every cell changes at the same moment, using only what it can see nearby.</>,
          <>The rule is short. What it does can only be found out by running it, in most cases.</>,
        ]}
      >
        <ModuleLink href="/fractals/cellular-automata">Cellular Automata</ModuleLink> in the Fractals module, and <ModuleLink href="/emergent-economies/segregation">Segregation</ModuleLink>.
      </Closing>
    </CellularAutomataPageLayout>
  );
}
