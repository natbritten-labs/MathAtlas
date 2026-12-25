import React from 'react';
import type { Metadata } from 'next';
import { LogicPageLayout } from '@/components/Logic/LogicPageLayout';
import { Closing, Drawer, Fact, Opening, Part, Prose } from '@/components/Logic/shared/Part';
import { ModuleLink } from '@/components/shared/ModuleLink';
import { SudokuLogicDemo } from '@/components/Logic/Practice/SudokuLogicDemo';
import { TwoAdders } from '@/components/Logic/Practice/TwoAdders';
import { SharedRoom } from '@/components/Logic/Practice/SharedRoom';

export const metadata: Metadata = {
  title: 'Logic in Practice: Sudoku, Chip Checking and Safe Programs | Mathematical Logic | MathAtlas',
  description: 'Solve sudokus by forced steps with reasons, find a hidden fault in an adder circuit, and explore every timing of two programs that share a room.',
};

export default function LogicInPracticePage() {
  return (
    <LogicPageLayout slug="logic-in-practice">
      <Opening title="Logic at Work">
        Testing shows that something works in the cases you tried. A proof covers the rest. Here are three places where that difference matters.
      </Opening>

      <Part
        title="Sudoku Is Logic"
        intro={<>No arithmetic is involved. Each digit you write is a small conclusion from the rules and the clues. Remove a clue and see whether the puzzle survives.</>}
        demo={<SudokuLogicDemo />}
        minHeight={1000}
      />

      <Part
        title="Are These Two Chips the Same?"
        intro={<>Two circuits that add. They are built quite differently, and one of them may have a wrong gate. Trying all inputs is hopeless for real chips. A solver can search for a disagreement instead.</>}
        demo={<TwoAdders />}
        minHeight={1100}
      >
        <Fact kind="Fact">
          Two circuits compute the same function exactly when “some output differs” cannot be satisfied.
        </Fact>
        <Prose>In 1994 a few missing entries in a table made Intel’s Pentium processor get some divisions slightly wrong. The replacement cost the company 475 million dollars. For how such circuits are made, see <ModuleLink href="/how-computers-work">How Computers Work</ModuleLink>.</Prose>
      </Part>

      <Part
        title="The Unlucky Moment"
        intro={<>Two programs share one room, and nobody controls which of them moves next. Put the lines in an order that is safe no matter what.</>}
        demo={<SharedRoom />}
        minHeight={960}
      >
        <Drawer title="Why two harmless lines cannot be swapped">
          <p>In Peterson’s program you first raise your flag and then say “after you”. Swap these two lines and the program looks just as polite. But now Ann may say “after you” and pause. Bo says “after you”, raises a flag, sees no other flag, and goes in. Then Ann’s flag goes up. The last “after you” came from Bo, so it is Ann’s turn, and now both are inside.</p>
          <p>Faults like this are nearly impossible to find by trying, because they need one exact order of steps. A model checker visits every reachable situation. When it finds a bad one, it hands you the steps that lead there.</p>
        </Drawer>
      </Part>

      <Closing
        points={[
          <>To prove that a puzzle has one solution, find it and then show that a different one is impossible.</>,
          <>To prove that two circuits agree, ask for an input where they differ and fail to find it.</>,
          <>To prove that a program is safe, visit every situation it can reach.</>,
        ]}
      >
        <ModuleLink href="/logic/sat-solvers">SAT Solvers</ModuleLink>, <ModuleLink href="/how-computers-work/logic-gates">Logic Gates</ModuleLink>, and <ModuleLink href="/logic/machines-that-prove">Machines That Prove</ModuleLink>.
      </Closing>
    </LogicPageLayout>
  );
}
