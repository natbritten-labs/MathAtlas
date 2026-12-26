import React from 'react';
import type { Metadata } from 'next';
import { CellularAutomataPageLayout } from '@/components/CellularAutomata/CellularAutomataPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/CellularAutomata/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { CopyAnyPicture } from '@/components/CellularAutomata/Copy/CopyAnyPicture';
import { LoopColony } from '@/components/CellularAutomata/Copy/LoopColony';
import { ReadItTwice } from '@/components/CellularAutomata/Copy/ReadItTwice';

export const metadata: Metadata = {
  title: 'Self-Replicating Cellular Automata | Cellular Automata | MathAtlas',
  description: 'Watch loops breed and evolve, copy any picture with a rule that does not know it, and see why von Neumann’s machine must use its tape twice.',
};

export default function CopyPage() {
  return (
    <CellularAutomataPageLayout slug="machines-that-copy-themselves">
      <Opening title="Machines That Copy Themselves">
        Can a machine build another machine as complicated as itself? John von Neumann took up the question in the 1940s. Following a suggestion by Stanisław Ulam, he gave his machines a world of cells to live in, and that is where cellular automata began.
      </Opening>

      <Part title="A Colony of Loops" intro={<>Signals run round a small loop and tell it how to grow an arm. The arm bends, closes, and becomes a second loop.</>} demo={<LoopColony />} minHeight={1000}>
        <Prose>Christopher Langton found the first of these loops in 1984 by giving up on von Neumann’s demand that the machine be able to build anything. It only builds itself. Hiroki Sayama’s version of 1999 can also dissolve, which makes room for new loops and lets the colony evolve.</Prose>
      </Part>

      <Part title="A Rule That Copies Anything" intro={<>Draw something small and move the step to 16. The copies come from arithmetic, with no machine at all.</>} demo={<CopyAnyPicture />} minHeight={1150}>
        <Fact kind="Theorem" name="Why it copies">
          Under “on if an odd number of neighbours were on”, 2<sup>k</sup> steps do the same as one step with neighbours 2<sup>k</sup> cells away. Once 2<sup>k</sup> is at least the width of the picture, the copies no longer overlap.
        </Fact>
        <Drawer title="Is that self-reproduction?">
          <p>It hardly deserves the name. A single live cell is copied too, and nothing in the picture has any part in the work. This is why von Neumann asked for more: a machine that carries a description of itself and uses it.</p>
        </Drawer>
      </Part>

      <Part title="Use the Tape Twice" intro={<>A body, a builder, a copier and a tape. Change them and see what the descendants inherit under three plans.</>} demo={<ReadItTwice />} minHeight={1000}>
        <Drawer title="The same plan in living cells">
          <p>There seems to be a catch: a description of the machine would have to contain a description of the description, and so on without end. Von Neumann’s way out was to use the tape in two ways. The builder reads it as instructions. The copier duplicates it without asking what it means.</p>
          <p>He presented the idea in 1948. In 1953 James Watson and Francis Crick described the structure of DNA, and it turned out that cells do the same two things with it: they read it to make proteins, and they copy it when they divide. The parallel is in the plan. The machinery of a living cell is another matter.</p>
          <p>Von Neumann’s cellular automaton has 29 states. Arthur Burks completed and published the design in 1966, after von Neumann’s death. Edgar Codd managed with 8 states in 1968.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>A pattern can carry the instructions for its own copy and act on them.</>,
          <>Copying alone is cheap. The interesting machines use a description of themselves.</>,
          <>The description is read once and copied once. Changes in it are inherited, and scars on the body are not.</>,
        ]}
      >
        <ModuleLink href="/theory-of-computation/universal-machines">Universal Machines</ModuleLink> and <ModuleLink href="/cellular-automata/growing-a-shape">Growing a Shape</ModuleLink>.
      </Closing>
    </CellularAutomataPageLayout>
  );
}
