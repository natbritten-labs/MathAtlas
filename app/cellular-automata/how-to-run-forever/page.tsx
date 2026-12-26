import React from 'react';
import type { Metadata } from 'next';
import { CellularAutomataPageLayout } from '@/components/CellularAutomata/CellularAutomataPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/CellularAutomata/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { SquaresWithinSquares } from '@/components/CellularAutomata/Forever/SquaresWithinSquares';
import { TimeMachine } from '@/components/CellularAutomata/Forever/TimeMachine';
import { TwoPrograms } from '@/components/CellularAutomata/Forever/TwoPrograms';

export const metadata: Metadata = {
  title: 'Hashlife: a Trillion Generations of Life | Cellular Automata | MathAtlas',
  description: 'Send a glider gun a trillion generations into the future in a few milliseconds, look at the remembered squares that make it possible, and find a pattern where the trick fails.',
};

export default function HowToRunForeverPage() {
  return (
    <CellularAutomataPageLayout slug="how-to-run-forever">
      <Opening title="How to Run Forever">
        A trillion generations, one after another, would keep a computer busy for years. In 1984 Bill Gosper published a way round that: never work out the same thing twice. For patterns that repeat themselves in space and time, a trillion generations then take less time than a blink.
      </Opening>

      <Part title="A Trillion Generations From Now" intro={<>Type a generation and press Go. The answer is exact, cell by cell.</>} demo={<TimeMachine />} minHeight={860}>
        <Prose>The pattern may be a trillion cells wide, yet it takes only a few megabytes, because almost all of it consists of the same few pieces.</Prose>
      </Part>

      <Part title="Store Each Square Once" intro={<>Cut the plane into squares and look for repeats. Tap a square to find all its twins.</>} demo={<SquaresWithinSquares />} minHeight={1250}>
        <Fact kind="Theorem" name="The light cone">
          In Life nothing travels faster than one cell per generation. So the middle half of a square 2<sup>k</sup> cells wide is decided, for the next 2<sup>k−2</sup> generations, by the square alone.
        </Fact>
        <Drawer title="How the doubling works">
          <p>Four squares make a square twice as wide. A large pattern is a tree: each square points to its four quarters, down to the smallest ones. If two squares have the same quarters, the program keeps one and points to it twice.</p>
          <p>To move a square 16 cells wide on by 4 generations, look at its nine overlapping squares of 8, move each on by 2, put the results together into four squares of 8, and move those on by 2 again. Every one of these answers is remembered.</p>
          <p>A square twice as wide jumps twice as far. So in a pattern full of repeats, each doubling of the time costs only a little more work, and 40 doublings are already a trillion generations.</p>
        </Drawer>
      </Part>

      <Part title="Where the Trick Fails" intro={<>Two programs get the same computing time. Watch how far each has come, then change the pattern.</>} demo={<TwoPrograms />} minHeight={760}>
        <Prose>Remembering pays when things repeat. On a pattern that stays disordered nearly every square is new, the memory fills with squares that never return, and the simple program wins. Real programs for Life offer both.</Prose>
      </Part>

      <Closing
        points={[
          <>Two squares with the same cells have the same future, so it has to be worked out only once.</>,
          <>With enough repetition, doubling the time adds only a little work.</>,
          <>No shortcut works for every pattern: disorder defeats this one.</>,
        ]}
      >
        <ModuleLink href="/theory-of-computation/kolmogorov-complexity">Kolmogorov Complexity</ModuleLink>, <ModuleLink href="/how-computers-work/caches">Caches</ModuleLink>, and <ModuleLink href="/cellular-automata/the-game-of-life">The Game of Life</ModuleLink>.
      </Closing>
    </CellularAutomataPageLayout>
  );
}
