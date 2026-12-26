import React from 'react';
import type { Metadata } from 'next';
import { CellularAutomataPageLayout } from '@/components/CellularAutomata/CellularAutomataPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/CellularAutomata/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { GrowAndHeal } from '@/components/CellularAutomata/Growing/GrowAndHeal';
import { InsideACell } from '@/components/CellularAutomata/Growing/InsideACell';
import { ThreeTrainings } from '@/components/CellularAutomata/Growing/ThreeTrainings';

export const metadata: Metadata = {
  title: 'Growing a Shape: Neural Cellular Automata | Cellular Automata | MathAtlas',
  description: 'Grow a picture from one cell, tear it and watch it heal, read what its cells tell one another, and compare three ways of training.',
};

export default function GrowingPage() {
  return (
    <CellularAutomataPageLayout slug="growing-a-shape">
      <Opening title="Growing a Shape">
        A salamander that loses a leg grows a new one, and no cell in its body holds a drawing of a leg. With Life and its relatives one chooses a rule and looks at what comes out. This page goes the other way: we choose the picture and let a computer search for the rule.
      </Opening>

      <Part title="From One Cell" intro={<>One cell grows into a tree. Tear pieces out of it, or plant a second one next to it.</>} demo={<GrowAndHeal />} minHeight={1150}>
        <Prose>The idea is due to Alexander Mordvintsev, Ettore Randazzo, Eyvind Niklasson and Michael Levin, who published it in 2020. We drew the pictures here and trained the rules ourselves. This is a model of growth without a plan of the whole. It does not explain how a salamander does it.</Prose>
      </Part>

      <Part title="What the Cells Say" intro={<>A cell in Life holds one bit. These hold 16 numbers, and only four of them are for us to see.</>} demo={<InsideACell />} minHeight={1150}>
        <Fact kind="Rule" name="One step for one cell">
          16 own numbers + how they change across the neighbours → small network → 16 small corrections
        </Fact>
        <Drawer title="How the rule was found">
          <p>The network begins with zeros, so at first nothing happens. Let the board run for 64 to 95 steps and measure how far the picture is from the drawing. Since every step is ordinary arithmetic, the derivative of that error with respect to each of the 4,160 numbers can be worked out, back through all the steps. Change every number a little in the helpful direction, and repeat some thousands of times.</p>
          <p>All cells share the same numbers, just as all cells in Life share one rule. What differs from cell to cell is only the state.</p>
        </Drawer>
      </Part>

      <Part title="You Get What You Ask For" intro={<>Three rules were trained on the same butterfly, with different homework. Let them run, then hurt them.</>} demo={<ThreeTrainings />} minHeight={1150}>
        <Prose>The first rule did exactly what it was judged on. Keeping the picture, and mending it, had to be asked for: we let the training start from boards that had already been grown, and later from boards with a hole.</Prose>
        <Drawer title="What went wrong on the way">
          <p>Our first attempt at the second rule failed. Training it from a single cell, the error suddenly shot up, all cells died, and it never recovered. It worked when we began with the rule that could already grow.</p>
          <p>We also stored each number in a single byte at first, to keep the page small. The pictures then grew correctly and slowly drifted out of shape over thousands of steps. With two bytes for each number they hold.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>One rule, the same in every cell, can grow a chosen picture and mend it, without any cell knowing the whole.</>,
          <>Instead of designing a rule we can train one, by following the error back through all the steps.</>,
          <>A trained rule does what it was judged on. If nobody asked it to stop, it may not.</>,
        ]}
      >
        <ModuleLink href="/machine-learning">Machine Learning</ModuleLink> and <ModuleLink href="/cellular-automata/machines-that-copy-themselves">Machines That Copy Themselves</ModuleLink>.
      </Closing>
    </CellularAutomataPageLayout>
  );
}
